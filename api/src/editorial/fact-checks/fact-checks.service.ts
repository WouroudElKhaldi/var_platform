import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ContentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import { allowedTransitions, canTransition, violatesPublicationBar } from './publish-rules';
import { slugify } from '../../taxonomy/slug';
import type {
  CreateFactCheckDto,
  FactCheckQueryDto,
  TransitionFactCheckDto,
  UpdateFactCheckDto,
} from './dto/fact-check.dto';

const DETAIL_INCLUDE = {
  category: true,
  verdict: true,
  author: { select: { id: true, name: true, image: true } },
  reviewer: { select: { id: true, name: true, image: true } },
  authoredUnderRole: { select: { id: true, name: true } },
  sources: { orderBy: { order: 'asc' } },
  tags: { include: { tag: true } },
} satisfies Prisma.FactCheckInclude;

@Injectable()
export class FactChecksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  /** Public listing — published only, never drafts. */
  async findPublished(query: FactCheckQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.FactCheckWhereInput = {
      status: 'PUBLISHED',
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.categorySlug ? { category: { slug: query.categorySlug } } : {}),
      ...(query.verdictId ? { verdictId: query.verdictId } : {}),
      ...(query.q ? this.searchClause(query.q) : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.factCheck.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { publishedAt: 'desc' },
        include: DETAIL_INCLUDE,
      }),
      this.prisma.factCheck.count({ where }),
    ]);

    return paginate(items.map((fc) => this.present(fc)), total, query);
  }

  /**
   * Dashboard listing, scoped to what the caller may see.
   *
   * `view_reports_all` sees everything; `view_reports_assigned` sees only work
   * they authored or are assigned to. That row-level scoping is the service's
   * job — the guard only decides whether the route opens at all, and can't
   * express "these rows but not those".
   */
  async findForStaff(query: FactCheckQueryDto, user: RequestUser): Promise<PaginatedResult<unknown>> {
    const scope: Prisma.FactCheckWhereInput = user.hasAction('submissions.view_all')
      ? {}
      : { OR: [{ authorId: user.id }, { reviewerId: user.id }, { supervisorId: user.id }] };

    const where: Prisma.FactCheckWhereInput = {
      AND: [
        scope,
        {
          ...(query.status ? { status: query.status } : {}),
          ...(query.categoryId ? { categoryId: query.categoryId } : {}),
          ...(query.verdictId ? { verdictId: query.verdictId } : {}),
          ...(query.authorId ? { authorId: query.authorId } : {}),
          ...(query.q ? this.searchClause(query.q) : {}),
        },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.factCheck.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { updatedAt: 'desc' },
        include: DETAIL_INCLUDE,
      }),
      this.prisma.factCheck.count({ where }),
    ]);

    return paginate(items.map((fc) => this.present(fc)), total, query);
  }

  async findOnePublished(id: string) {
    const factCheck = await this.prisma.factCheck.findFirst({
      where: { id, status: 'PUBLISHED' },
      include: DETAIL_INCLUDE,
    });
    if (!factCheck) throw new NotFoundException('Fact-check not found');
    return this.present(factCheck);
  }

  async findOne(id: string, user: RequestUser) {
    const factCheck = await this.prisma.factCheck.findUnique({
      where: { id },
      include: DETAIL_INCLUDE,
    });
    if (!factCheck) throw new NotFoundException('Fact-check not found');

    // Restricted viewers can only open their own work.
    if (!user.hasAction('submissions.view_all')) {
      const isTheirs =
        factCheck.authorId === user.id ||
        factCheck.reviewerId === user.id ||
        factCheck.supervisorId === user.id;
      if (!isTheirs) throw new ForbiddenException('You do not have access to this fact-check');
    }

    return this.present(factCheck);
  }

  /**
   * Creates a draft and, critically, snapshots the publication bar.
   *
   * `isPublishable` and `authoredUnderRoleId` are written exactly once, here,
   * from the author's roles *at this moment*. Nothing recalculates them
   * afterwards — not promotion, not a permission change, not an admin edit.
   * That is the entire Trainee/Intern rule (product.md), and the reason it is a
   * stored column rather than a check performed at publish time.
   */
  async create(dto: CreateFactCheckDto, user: RequestUser) {
    const authorRoles = await this.prisma.role.findMany({
      where: { id: { in: user.roleIds } },
      select: { id: true, name: true, barsPublication: true },
    });

    // Any barring role bars the content — the safe direction when someone holds
    // both a training role and another one.
    const barringRole = authorRoles.find((role) => role.barsPublication);
    const isPublishable = !barringRole;

    // Record which role the snapshot came from, so the log can explain *why* a
    // record is barred years later.
    const authoredUnderRoleId = barringRole?.id ?? authorRoles[0]?.id ?? null;

    const factCheck = await this.prisma.factCheck.create({
      data: {
        slug: await this.uniqueSlug(dto.titleEn || dto.titleAr),
        titleAr: dto.titleAr,
        titleEn: dto.titleEn,
        summaryAr: dto.summaryAr ?? null,
        summaryEn: dto.summaryEn ?? null,
        claimBodyAr: dto.claimBodyAr,
        claimBodyEn: dto.claimBodyEn,
        responseBodyAr: dto.responseBodyAr,
        responseBodyEn: dto.responseBodyEn,
        categoryId: dto.categoryId ?? null,
        verdictId: dto.verdictId ?? null,
        submissionId: dto.submissionId ?? null,
        authorId: user.id,
        status: 'DRAFT',
        isPublishable,
        authoredUnderRoleId,
        seoTitleAr: dto.seoTitleAr ?? null,
        seoTitleEn: dto.seoTitleEn ?? null,
        seoDescriptionAr: dto.seoDescriptionAr ?? null,
        seoDescriptionEn: dto.seoDescriptionEn ?? null,
        coverImageUrl: dto.coverImageUrl ?? null,
        sources: dto.sources?.length
          ? {
              create: dto.sources.map((s, i) => ({
                labelAr: s.labelAr,
                labelEn: s.labelEn,
                url: s.url,
                type: s.type ?? null,
                archivedUrl: s.archivedUrl ?? null,
                isRightOfReply: s.isRightOfReply ?? false,
                order: s.order ?? i + 1,
              })),
            }
          : undefined,
        tags: dto.tagIds?.length
          ? { create: dto.tagIds.map((tagId) => ({ tagId })) }
          : undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'fact_check_created',
      entityType: 'FactCheck',
      entityId: factCheck.id,
      entityLabel: factCheck.titleEn,
      actor: user,
      after: {
        status: factCheck.status,
        // product.md wants the author's role at the time recorded on content
        // actions — this is that, and it is also the audit trail for the bar.
        authoredUnderRole: barringRole?.name ?? authorRoles[0]?.name ?? null,
        isPublishable,
      },
    });

    return this.present(factCheck);
  }

  async update(id: string, dto: UpdateFactCheckDto, user: RequestUser) {
    const existing = await this.prisma.factCheck.findUnique({
      where: { id },
      include: { sources: true, tags: true },
    });
    if (!existing) throw new NotFoundException('Fact-check not found');

    this.assertCanEdit(existing, user);

    // Note what is absent: isPublishable and authoredUnderRoleId are never
    // written here. They are creation-time facts, and an update path that could
    // touch them would be a way to lift the bar.
    const updated = await this.prisma.factCheck.update({
      where: { id },
      data: {
        titleAr: dto.titleAr ?? undefined,
        titleEn: dto.titleEn ?? undefined,
        summaryAr: dto.summaryAr ?? undefined,
        summaryEn: dto.summaryEn ?? undefined,
        claimBodyAr: dto.claimBodyAr ?? undefined,
        claimBodyEn: dto.claimBodyEn ?? undefined,
        responseBodyAr: dto.responseBodyAr ?? undefined,
        responseBodyEn: dto.responseBodyEn ?? undefined,
        categoryId: dto.categoryId ?? undefined,
        verdictId: dto.verdictId ?? undefined,
        seoTitleAr: dto.seoTitleAr ?? undefined,
        seoTitleEn: dto.seoTitleEn ?? undefined,
        seoDescriptionAr: dto.seoDescriptionAr ?? undefined,
        seoDescriptionEn: dto.seoDescriptionEn ?? undefined,
        coverImageUrl: dto.coverImageUrl ?? undefined,
        ...(dto.sources
          ? {
              // Replace wholesale: sources are edited as a list in the UI, and
              // diffing them server-side would need stable client-side ids the
              // editor doesn't have.
              sources: {
                deleteMany: {},
                create: dto.sources.map((s, i) => ({
                  labelAr: s.labelAr,
                  labelEn: s.labelEn,
                  url: s.url,
                  type: s.type ?? null,
                  archivedUrl: s.archivedUrl ?? null,
                  isRightOfReply: s.isRightOfReply ?? false,
                  order: s.order ?? i + 1,
                })),
              },
            }
          : {}),
        ...(dto.tagIds
          ? { tags: { deleteMany: {}, create: dto.tagIds.map((tagId) => ({ tagId })) } }
          : {}),
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'fact_check_updated',
      entityType: 'FactCheck',
      entityId: id,
      entityLabel: updated.titleEn,
      actor: user,
      before: this.diffable(existing),
      after: this.diffable(updated),
    });

    return this.present(updated);
  }

  /**
   * Moves a fact-check through its lifecycle.
   *
   * The only route that changes status, so it is the single choke point where
   * the publication bar and the publish permission are enforced.
   */
  async transition(id: string, dto: TransitionFactCheckDto, user: RequestUser) {
    const existing = await this.prisma.factCheck.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Fact-check not found');

    const next = dto.status as ContentStatus;

    if (existing.status === next) {
      throw new BadRequestException(`Fact-check is already ${next}`);
    }
    if (!canTransition(existing.status, next)) {
      throw new BadRequestException(
        `Cannot move from ${existing.status} to ${next}. Allowed: ${
          allowedTransitions(existing.status).join(', ') || 'none (terminal state)'
        }`,
      );
    }

    // THE hard rule. Checked against the record's own snapshotted flag, before
    // any permission consideration — an Admin who "can override any gate in the
    // system" still cannot publish training content, because the spec says
    // "permanently barred... no matter what".
    if (violatesPublicationBar(existing, next)) {
      throw new ForbiddenException(
        'This content was authored under a training role and is permanently barred from publication. ' +
          'It can be reviewed and archived, but never published.',
      );
    }

    if (next === 'PUBLISHED' && !user.hasAction('content.publish')) {
      throw new ForbiddenException('You do not have permission to publish content');
    }
    if (next === 'REVIEWED' && !user.hasAction('content.review')) {
      throw new ForbiddenException('You do not have permission to review content');
    }

    const updated = await this.prisma.factCheck.update({
      where: { id },
      data: {
        status: next,
        // Stamped on first publish only — a later unpublish/republish shouldn't
        // rewrite the original publication date and reorder the public archive.
        publishedAt: next === 'PUBLISHED' && !existing.publishedAt ? new Date() : undefined,
        reviewerId: next === 'REVIEWED' ? user.id : undefined,
        supervisorId: next === 'APPROVED' ? user.id : undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: `fact_check_${next.toLowerCase()}`,
      entityType: 'FactCheck',
      entityId: id,
      entityLabel: updated.titleEn,
      actor: user,
      before: { status: existing.status },
      after: { status: next, note: dto.note ?? null },
    });

    return this.present(updated);
  }

  async remove(id: string, user: RequestUser) {
    const existing = await this.prisma.factCheck.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Fact-check not found');

    // Published work is part of the public record — archive it instead, so
    // corrections stay traceable rather than vanishing.
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException(
        'Published fact-checks cannot be deleted. Unpublish or archive it instead.',
      );
    }
    this.assertCanEdit(existing, user);

    await this.prisma.factCheck.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'fact_check_deleted',
      entityType: 'FactCheck',
      entityId: id,
      entityLabel: existing.titleEn,
      actor: user,
      before: { status: existing.status, titleEn: existing.titleEn },
    });
  }

  private assertCanEdit(
    record: { authorId: string; status: ContentStatus },
    user: RequestUser,
  ): void {
    const isOwn = record.authorId === user.id;
    if (isOwn && user.can('fact_checks', 'edit')) return;
    if (user.hasAction('content.edit_others')) return;
    throw new ForbiddenException(
      isOwn
        ? 'You do not have permission to edit your drafts'
        : "You do not have permission to edit others' drafts",
    );
  }

  /**
   * Generates a slug that isn't already taken.
   *
   * Derived once at creation and never regenerated on title edits: published
   * URLs get shared, indexed and cited by other outlets, so silently changing
   * one to match a reworded headline breaks every existing link to it.
   */
  private async uniqueSlug(source: string): Promise<string> {
    const base = slugify(source);
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
      const taken = await this.prisma.factCheck.findUnique({ where: { slug: candidate } });
      if (!taken) return candidate;
    }
    // Practically unreachable; a random suffix beats throwing on a title that
    // genuinely has 50 near-identical siblings.
    return `${base}-${Date.now().toString(36)}`;
  }

  /** Public lookup by slug — how every published fact-check URL resolves. */
  async findBySlug(slug: string) {
    const factCheck = await this.prisma.factCheck.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: DETAIL_INCLUDE,
    });
    if (!factCheck) throw new NotFoundException('Fact-check not found');
    return this.present(factCheck);
  }

  /**
   * Bilingual search across title, summary and both body halves.
   *
   * `contains` rather than Postgres full-text for now: FTS needs per-language
   * configurations (Arabic isn't covered by the default dictionaries) and its
   * own indexes, which is stage 07's job. This is correct, just not fast at
   * scale, and swapping it later changes nothing outside this method.
   */
  private searchClause(q: string): Prisma.FactCheckWhereInput {
    const contains = { contains: q, mode: 'insensitive' as const };
    return {
      OR: [
        { titleAr: contains },
        { titleEn: contains },
        { summaryAr: contains },
        { summaryEn: contains },
        { claimBodyAr: contains },
        { claimBodyEn: contains },
      ],
    };
  }

  private diffable(fc: {
    titleAr: string; titleEn: string; status: ContentStatus;
    categoryId: string | null; verdictId: string | null;
  }) {
    return {
      titleAr: fc.titleAr,
      titleEn: fc.titleEn,
      status: fc.status,
      categoryId: fc.categoryId,
      verdictId: fc.verdictId,
    };
  }

  /** Flattens the tag join rows; the frontend expects a plain tag array. */
  private present(fc: any) {
    const { tags, ...rest } = fc;
    return { ...rest, tags: (tags ?? []).map((t: { tag: unknown }) => t.tag) };
  }
}
