import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import { MailerService } from '../../mailer/mailer.interface';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import type {
  ContactQueryDto, CreateContactMessageDto, CreateErrorReportDto,
  ErrorReportQueryDto, NewsletterQueryDto, SubscribeDto,
  UpdateContactMessageDto, UpdateErrorReportDto,
} from '../dto/community.dto';

/**
 * The three inbound channels that aren't comments: correction reports, contact
 * messages, and newsletter signups.
 *
 * Grouped together because they share a shape — anonymous public write, staff
 * triage queue, status field — and splitting them into three near-identical
 * modules would be more ceremony than clarity.
 */
@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
    private readonly mailer: MailerService,
  ) {}

  /* ---------------- Error reports (corrections) ---------------- */

  async createErrorReport(dto: CreateErrorReportDto, user: RequestUser | undefined) {
    if (dto.factCheckId) {
      const exists = await this.prisma.factCheck.count({ where: { id: dto.factCheckId } });
      if (!exists) throw new NotFoundException('Fact-check not found');
    }

    const report = await this.prisma.errorReport.create({
      data: {
        factCheckId: dto.factCheckId ?? null,
        // Fall back to the signed-in user's details, but never require them —
        // an anonymous correction is still a correction worth acting on.
        reporterName: dto.reporterName ?? user?.name ?? null,
        reporterEmail: dto.reporterEmail ?? user?.email ?? null,
        message: dto.message,
        status: 'NEW',
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'error_report_received',
      entityType: 'ErrorReport',
      entityId: report.id,
      entityLabel: dto.message.slice(0, 120),
      actor: user ?? null,
      after: { factCheckId: dto.factCheckId ?? null },
    });

    return report;
  }

  async findErrorReports(query: ErrorReportQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ErrorReportWhereInput = query.status ? { status: query.status } : {};
    const [items, total] = await Promise.all([
      this.prisma.errorReport.findMany({
        where, skip: query.skip, take: query.take, orderBy: { createdAt: 'asc' },
        include: { factCheck: { select: { id: true, slug: true, titleAr: true, titleEn: true } } },
      }),
      this.prisma.errorReport.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  async updateErrorReport(id: string, dto: UpdateErrorReportDto, user: RequestUser) {
    const existing = await this.prisma.errorReport.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Error report not found');

    const updated = await this.prisma.errorReport.update({
      where: { id }, data: { status: dto.status },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: `error_report_${dto.status.toLowerCase()}`,
      entityType: 'ErrorReport',
      entityId: id,
      entityLabel: existing.message.slice(0, 120),
      actor: user,
      before: { status: existing.status },
      after: { status: dto.status },
    });

    return updated;
  }

  /* ---------------- Contact ---------------- */

  async createContactMessage(dto: CreateContactMessageDto) {
    const message = await this.prisma.contactMessage.create({
      data: {
        name: dto.name, email: dto.email,
        subject: dto.subject ?? null, message: dto.message,
        isJoinTeamRequest: dto.isJoinTeamRequest ?? false,
        status: 'NEW',
      },
    });

    await this.activityLog.record({
      category: 'COMMUNICATIONS',
      action: 'contact_message_received',
      entityType: 'ContactMessage',
      entityId: message.id,
      entityLabel: dto.subject ?? dto.message.slice(0, 120),
      actor: null,
      after: { isJoinTeamRequest: message.isJoinTeamRequest },
    });

    return message;
  }

  async findContactMessages(query: ContactQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ContactMessageWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.isJoinTeamRequest !== undefined
        ? { isJoinTeamRequest: query.isJoinTeamRequest }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where, skip: query.skip, take: query.take, orderBy: { createdAt: 'asc' },
      }),
      this.prisma.contactMessage.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  async updateContactMessage(id: string, dto: UpdateContactMessageDto, user: RequestUser) {
    const existing = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Message not found');

    const updated = await this.prisma.contactMessage.update({
      where: { id }, data: { status: dto.status },
    });

    await this.activityLog.record({
      category: 'COMMUNICATIONS',
      action: `contact_message_${dto.status.toLowerCase()}`,
      entityType: 'ContactMessage',
      entityId: id,
      entityLabel: existing.subject ?? existing.message.slice(0, 120),
      actor: user,
      before: { status: existing.status },
      after: { status: dto.status },
    });

    return updated;
  }

  /* ---------------- Newsletter ---------------- */

  /**
   * Subscribing is deliberately idempotent and always reports success.
   *
   * Returning "already subscribed" would turn this endpoint into an oracle for
   * checking whether a given address is on VAR's list — a real privacy leak for
   * an organisation whose subscribers may not want that association known.
   */
  async subscribe(dto: SubscribeDto) {
    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: dto.email },
    });

    if (existing?.status === 'SUBSCRIBED') {
      return { ok: true };
    }

    await this.prisma.newsletterSubscriber.upsert({
      where: { email: dto.email },
      // PENDING, not SUBSCRIBED: nobody should be added to a mailing list
      // because someone else typed their address into a form.
      create: { email: dto.email, source: dto.source ?? null, status: 'PENDING' },
      update: { status: 'PENDING', source: dto.source ?? existing?.source ?? null },
    });

    await this.mailer.send({
      to: dto.email,
      subject: 'Confirm your VAR newsletter subscription',
      html: '<p>Please confirm your subscription to the VAR newsletter.</p>',
    });

    await this.activityLog.record({
      category: 'COMMUNICATIONS',
      action: 'newsletter_subscribe_requested',
      entityType: 'NewsletterSubscriber',
      entityId: dto.email,
      entityLabel: dto.email,
      actor: null,
      after: { source: dto.source ?? null },
    });

    return { ok: true };
  }

  /** Confirms a pending signup. Idempotent for the same reason as subscribe. */
  async confirm(email: string) {
    const subscriber = await this.prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (subscriber) {
      await this.prisma.newsletterSubscriber.update({
        where: { email }, data: { status: 'SUBSCRIBED' },
      });
    }
    return { ok: true };
  }

  async unsubscribe(email: string) {
    const subscriber = await this.prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (subscriber) {
      // Kept as a row with UNSUBSCRIBED rather than deleted, so a later bulk
      // import can't silently re-add someone who opted out.
      await this.prisma.newsletterSubscriber.update({
        where: { email }, data: { status: 'UNSUBSCRIBED' },
      });
      await this.activityLog.record({
        category: 'COMMUNICATIONS',
        action: 'newsletter_unsubscribed',
        entityType: 'NewsletterSubscriber',
        entityId: subscriber.id,
        entityLabel: email,
        actor: null,
      });
    }
    return { ok: true };
  }

  async findSubscribers(query: NewsletterQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.NewsletterSubscriberWhereInput = query.status ? { status: query.status } : {};
    const [items, total] = await Promise.all([
      this.prisma.newsletterSubscriber.findMany({
        where, skip: query.skip, take: query.take, orderBy: { createdAt: 'desc' },
      }),
      this.prisma.newsletterSubscriber.count({ where }),
    ]);
    return paginate(items, total, query);
  }
}
