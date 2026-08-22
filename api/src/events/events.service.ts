import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { EventFormField, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityLogService } from '../common/services/activity-log.service';
import { MailerService } from '../mailer/mailer.interface';
import type { RequestUser } from '../common/permissions';
import { paginate, type PaginatedResult } from '../common/dto/pagination.dto';
import { slugify } from '../taxonomy/slug';
import type {
  CreateEventDto, EventFormFieldDto, EventQueryDto, RegisterDto,
  RegistrationQueryDto, SetFormFieldsDto, UpdateEventDto, UpdateRegistrationDto,
} from './dto/event.dto';

const FORM_INCLUDE = { formFields: { orderBy: { displayOrder: 'asc' as const } } };

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
    private readonly mailer: MailerService,
  ) {}

  /**
   * Public listing.
   *
   * `onlineLink` is stripped from every public response — it's the join URL,
   * and publishing it would let anyone into a workshop without registering.
   * Only confirmed registrants receive it.
   */
  async findAllPublic(query: EventQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.EventWhereInput = {
      ...(query.upcoming ? { startsAt: { gte: new Date() } } : {}),
      ...(query.format ? { format: query.format } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where, skip: query.skip, take: query.take,
        orderBy: { startsAt: 'asc' },
        include: { ...FORM_INCLUDE, _count: { select: { registrations: true } } },
      }),
      this.prisma.event.count({ where }),
    ]);

    return paginate(items.map((e) => this.presentPublic(e)), total, query);
  }

  async findBySlugPublic(slug: string) {
    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: { ...FORM_INCLUDE, _count: { select: { registrations: true } } },
    });
    if (!event) throw new NotFoundException('Workshop not found');
    return this.presentPublic(event);
  }

  async findOne(id: string) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: { ...FORM_INCLUDE, _count: { select: { registrations: true } } },
    });
    if (!event) throw new NotFoundException('Workshop not found');
    return event;
  }

  async create(dto: CreateEventDto, user: RequestUser) {
    const event = await this.prisma.event.create({
      data: {
        slug: await this.uniqueSlug(dto.titleEn || dto.titleAr),
        titleAr: dto.titleAr, titleEn: dto.titleEn,
        descriptionAr: dto.descriptionAr, descriptionEn: dto.descriptionEn,
        format: dto.format,
        locationOrPlatformNote: dto.locationOrPlatformNote ?? null,
        onlineLink: dto.onlineLink ?? null,
        capacity: dto.capacity ?? null,
        registrationOpen: dto.registrationOpen ?? true,
        registrationDeadline: dto.registrationDeadline ? new Date(dto.registrationDeadline) : null,
        startsAt: new Date(dto.startsAt),
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
        coverImageUrl: dto.coverImageUrl ?? null,
        createdById: user.id,
        formFields: dto.formFields?.length
          ? { create: dto.formFields.map((f, i) => this.fieldCreateData(f, i)) }
          : undefined,
      },
      include: FORM_INCLUDE,
    });

    await this.activityLog.record({
      category: 'REGISTRATIONS', action: 'workshop_created', entityType: 'Event',
      entityId: event.id, entityLabel: event.titleEn, actor: user,
      after: { startsAt: event.startsAt, format: event.format },
    });

    return event;
  }

  async update(id: string, dto: UpdateEventDto, user: RequestUser) {
    const existing = await this.findOne(id);

    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        titleAr: dto.titleAr ?? undefined, titleEn: dto.titleEn ?? undefined,
        descriptionAr: dto.descriptionAr ?? undefined, descriptionEn: dto.descriptionEn ?? undefined,
        format: dto.format ?? undefined,
        locationOrPlatformNote: dto.locationOrPlatformNote ?? undefined,
        onlineLink: dto.onlineLink ?? undefined,
        capacity: dto.capacity ?? undefined,
        registrationOpen: dto.registrationOpen ?? undefined,
        registrationDeadline: dto.registrationDeadline ? new Date(dto.registrationDeadline) : undefined,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : undefined,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
        coverImageUrl: dto.coverImageUrl ?? undefined,
      },
      include: FORM_INCLUDE,
    });

    await this.activityLog.record({
      category: 'REGISTRATIONS', action: 'workshop_updated', entityType: 'Event',
      entityId: id, entityLabel: updated.titleEn, actor: user,
      before: { titleEn: existing.titleEn, registrationOpen: existing.registrationOpen },
      after: { titleEn: updated.titleEn, registrationOpen: updated.registrationOpen },
    });

    return updated;
  }

  /**
   * Replaces an event's registration form.
   *
   * Refused once anyone has registered: existing answers are keyed by field id,
   * so deleting a field would orphan the answers already collected and silently
   * change what past registrants appear to have agreed to.
   */
  async setFormFields(id: string, dto: SetFormFieldsDto, user: RequestUser) {
    const event = await this.findOne(id);

    const registrationCount = await this.prisma.eventRegistration.count({ where: { eventId: id } });
    if (registrationCount > 0) {
      throw new BadRequestException(
        `Cannot change the form: ${registrationCount} registration(s) already answered it. ` +
          'Close this workshop and create a new one instead.',
      );
    }

    await this.prisma.$transaction([
      this.prisma.eventFormField.deleteMany({ where: { eventId: id } }),
      ...dto.fields.map((f, i) =>
        this.prisma.eventFormField.create({ data: { eventId: id, ...this.fieldCreateData(f, i) } }),
      ),
    ]);

    await this.activityLog.record({
      category: 'REGISTRATIONS', action: 'workshop_form_changed', entityType: 'Event',
      entityId: id, entityLabel: event.titleEn, actor: user,
      before: { fieldCount: event.formFields.length },
      after: { fieldCount: dto.fields.length },
    });

    return this.findOne(id);
  }

  /**
   * Public registration.
   *
   * Guests may register without an account (product.md), so `user` is optional.
   * Answers are validated against the event's own form definition — required
   * fields present, choice answers within the offered options, unknown keys
   * rejected.
   */
  async register(slug: string, dto: RegisterDto, user: RequestUser | undefined) {
    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: { ...FORM_INCLUDE, _count: { select: { registrations: true } } },
    });
    if (!event) throw new NotFoundException('Workshop not found');

    if (!event.registrationOpen) {
      throw new BadRequestException('Registration for this workshop is closed');
    }
    if (event.registrationDeadline && event.registrationDeadline < new Date()) {
      throw new BadRequestException('The registration deadline for this workshop has passed');
    }

    const alreadyRegistered = await this.prisma.eventRegistration.findFirst({
      where: { eventId: event.id, email: dto.email, status: { not: 'CANCELLED' } },
    });
    if (alreadyRegistered) {
      throw new BadRequestException('This email address is already registered for this workshop');
    }

    this.validateAnswers(event.formFields, dto.answers);

    // Over capacity goes to the waitlist rather than being refused — the seat
    // may free up, and turning people away outright loses them entirely.
    const atCapacity = event.capacity !== null && event._count.registrations >= event.capacity;

    const registration = await this.prisma.eventRegistration.create({
      data: {
        eventId: event.id,
        userId: user?.id ?? null,
        fullName: dto.fullName,
        email: dto.email,
        answers: dto.answers as Prisma.InputJsonValue,
        status: atCapacity ? 'WAITLISTED' : 'REGISTERED',
      },
    });

    await this.mailer.send({
      to: dto.email,
      subject: atCapacity
        ? `You are on the waitlist for ${event.titleEn}`
        : `You are registered for ${event.titleEn}`,
      html: atCapacity
        ? `<p>This workshop is full. We will contact you if a place opens up.</p>`
        : `<p>Your place is confirmed.</p>${event.onlineLink ? `<p>Join link: ${event.onlineLink}</p>` : ''}`,
    });

    await this.activityLog.record({
      category: 'REGISTRATIONS', action: 'registration_received', entityType: 'EventRegistration',
      entityId: registration.id, entityLabel: `${dto.fullName} — ${event.titleEn}`,
      actor: user ?? null,
      after: { status: registration.status },
    });

    // The join link is only ever handed out here, to a confirmed registrant.
    return {
      id: registration.id,
      status: registration.status,
      onlineLink: registration.status === 'REGISTERED' ? event.onlineLink : null,
    };
  }

  async findRegistrations(
    eventId: string,
    query: RegistrationQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const where: Prisma.EventRegistrationWhereInput = {
      eventId,
      ...(query.status ? { status: query.status } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.eventRegistration.findMany({
        where, skip: query.skip, take: query.take, orderBy: { createdAt: 'asc' },
      }),
      this.prisma.eventRegistration.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  async updateRegistration(id: string, dto: UpdateRegistrationDto, user: RequestUser) {
    const existing = await this.prisma.eventRegistration.findUnique({
      where: { id }, include: { event: { select: { titleEn: true } } },
    });
    if (!existing) throw new NotFoundException('Registration not found');

    const updated = await this.prisma.eventRegistration.update({
      where: { id }, data: { status: dto.status },
    });

    await this.activityLog.record({
      category: 'REGISTRATIONS', action: `registration_${dto.status.toLowerCase()}`,
      entityType: 'EventRegistration', entityId: id,
      entityLabel: `${existing.fullName} — ${existing.event.titleEn}`, actor: user,
      before: { status: existing.status }, after: { status: dto.status },
    });

    return updated;
  }

  /* ---------------- internals ---------------- */

  private fieldCreateData(field: EventFormFieldDto, index: number) {
    return {
      fieldType: field.fieldType,
      labelAr: field.labelAr,
      labelEn: field.labelEn,
      isRequired: field.isRequired ?? false,
      options: (field.options ?? null) as Prisma.InputJsonValue,
      displayOrder: field.displayOrder ?? index + 1,
      helpTextAr: field.helpTextAr ?? null,
      helpTextEn: field.helpTextEn ?? null,
    };
  }

  /**
   * Checks submitted answers against the event's form definition.
   *
   * Done here rather than in a DTO because the valid shape is defined by data
   * (this event's fields), not by a type — there is no static schema to
   * validate against.
   */
  private validateAnswers(fields: EventFormField[], answers: Record<string, unknown>): void {
    const byId = new Map(fields.map((f) => [f.id, f]));

    const unknownKeys = Object.keys(answers).filter((key) => !byId.has(key));
    if (unknownKeys.length > 0) {
      throw new BadRequestException(`Unknown form field(s): ${unknownKeys.join(', ')}`);
    }

    for (const field of fields) {
      const value = answers[field.id];
      const isEmpty =
        value === undefined || value === null || value === '' ||
        (Array.isArray(value) && value.length === 0);

      if (field.isRequired && isEmpty) {
        throw new BadRequestException(`"${field.labelEn}" is required`);
      }
      if (isEmpty) continue;

      if (field.fieldType === 'MULTI_SELECT' && !Array.isArray(value)) {
        throw new BadRequestException(`"${field.labelEn}" expects a list of values`);
      }

      // Choice answers must come from the offered options — otherwise a
      // registrant could submit any string and it would be stored as if it
      // were a real choice.
      if (['SELECT', 'RADIO', 'MULTI_SELECT'].includes(field.fieldType)) {
        const options = (field.options as { valueAr: string; valueEn: string }[] | null) ?? [];
        const allowed = new Set(options.flatMap((o) => [o.valueAr, o.valueEn]));
        if (allowed.size > 0) {
          const chosen = Array.isArray(value) ? value : [value];
          const invalid = chosen.filter((v) => !allowed.has(String(v)));
          if (invalid.length > 0) {
            throw new BadRequestException(
              `"${field.labelEn}" has invalid option(s): ${invalid.join(', ')}`,
            );
          }
        }
      }
    }
  }

  /** Strips the private join link and flattens the registration count. */
  private presentPublic(event: {
    onlineLink: string | null;
    _count: { registrations: number };
    [key: string]: unknown;
  }) {
    const { onlineLink: _onlineLink, _count, ...rest } = event;
    return { ...rest, registeredCount: _count.registrations };
  }

  private async uniqueSlug(source: string): Promise<string> {
    const base = slugify(source);
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
      const taken = await this.prisma.event.findUnique({ where: { slug: candidate } });
      if (!taken) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
  }
}
