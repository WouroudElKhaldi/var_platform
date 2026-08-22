import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, SubmissionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { FactChecksService } from '../fact-checks/fact-checks.service';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import type {
  AssignSubmissionDto,
  CreateSubmissionDto,
  SubmissionQueryDto,
  UpdateSubmissionDto,
} from './dto/submission.dto';

const DETAIL_INCLUDE = {
  submitter: { select: { id: true, name: true, email: true, image: true } },
  createdByStaff: { select: { id: true, name: true, image: true } },
  assignee: { select: { id: true, name: true, image: true } },
  notes: {
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { id: true, name: true, image: true } } },
  },
  media: true,
  factChecks: { select: { id: true, titleEn: true, titleAr: true, status: true } },
} satisfies Prisma.SubmissionInclude;

/**
 * Incoming claims, from two lanes that share one table (product.md, "Where
 * investigations come from"):
 *
 * - a member of the public reporting something → `submitterUserId`
 * - a staff member flagging something they spotted → `createdByStaffId`
 *
 * Which lane a row came from is derived from which of those is set, rather than
 * a separate type column that could drift out of sync with reality.
 */
@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
    private readonly factChecks: FactChecksService,
  ) {}

  /**
   * Public intake, and also the staff-flagged lane — the difference is whether
   * the caller holds `create_draft`, not a separate endpoint.
   */
  async create(dto: CreateSubmissionDto, user: RequestUser | undefined) {
    const isStaff = Boolean(user?.can('submissions', 'edit'));

    const submission = await this.prisma.submission.create({
      data: {
        reportType: dto.reportType,
        claimText: dto.claimText ?? null,
        linkUrl: dto.linkUrl ?? null,
        priority: dto.priority ?? 'NORMAL',
        status: 'NEW',
        submitterUserId: isStaff ? null : (user?.id ?? null),
        createdByStaffId: isStaff ? user!.id : null,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'SUBMISSIONS',
      action: 'submission_created',
      entityType: 'Submission',
      entityId: submission.id,
      entityLabel: (dto.claimText ?? dto.linkUrl ?? 'Submission').slice(0, 120),
      actor: user ?? null,
      after: { reportType: dto.reportType, lane: isStaff ? 'staff' : 'public' },
    });

    return submission;
  }

  async findAll(query: SubmissionQueryDto, user: RequestUser): Promise<PaginatedResult<unknown>> {
    // Same row-level scoping as fact-checks: holders of view_reports_assigned
    // see only their own queue.
    const scope: Prisma.SubmissionWhereInput = user.hasAction('submissions.view_all')
      ? {}
      : { assigneeId: user.id };

    const where: Prisma.SubmissionWhereInput = {
      AND: [
        scope,
        {
          ...(query.status ? { status: query.status } : {}),
          ...(query.priority ? { priority: query.priority } : {}),
          ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
          ...(query.reportType ? { reportType: query.reportType } : {}),
          ...(query.q
            ? {
                OR: [
                  { claimText: { contains: query.q, mode: 'insensitive' as const } },
                  { linkUrl: { contains: query.q, mode: 'insensitive' as const } },
                ],
              }
            : {}),
        },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.submission.findMany({
        where,
        skip: query.skip,
        take: query.take,
        // Urgent first, then oldest — a triage queue should surface what's been
        // waiting, not what arrived most recently.
        orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
        include: DETAIL_INCLUDE,
      }),
      this.prisma.submission.count({ where }),
    ]);

    return paginate(items, total, query);
  }

  /** A public user's own reports — the "My Reports" page. */
  async findMine(userId: string) {
    return this.prisma.submission.findMany({
      where: { submitterUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        factChecks: { select: { id: true, slug: true, status: true, titleAr: true, titleEn: true } },
      },
    });
  }

  async findOne(id: string, user: RequestUser) {
    const submission = await this.prisma.submission.findUnique({
      where: { id },
      include: DETAIL_INCLUDE,
    });
    if (!submission) throw new NotFoundException('Submission not found');

    if (!user.hasAction('submissions.view_all') && submission.assigneeId !== user.id) {
      throw new ForbiddenException('This report is not assigned to you');
    }

    return submission;
  }

  async update(id: string, dto: UpdateSubmissionDto, user: RequestUser) {
    const existing = await this.findOne(id, user);

    const updated = await this.prisma.submission.update({
      where: { id },
      data: {
        status: dto.status ?? undefined,
        priority: dto.priority ?? undefined,
        claimText: dto.claimText ?? undefined,
        linkUrl: dto.linkUrl ?? undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'SUBMISSIONS',
      action: 'submission_updated',
      entityType: 'Submission',
      entityId: id,
      entityLabel: (existing.claimText ?? existing.linkUrl ?? 'Submission').slice(0, 120),
      actor: user,
      before: { status: existing.status, priority: existing.priority },
      after: { status: updated.status, priority: updated.priority },
    });

    return updated;
  }

  async assign(id: string, dto: AssignSubmissionDto, user: RequestUser) {
    const existing = await this.prisma.submission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Submission not found');

    const assignee = dto.assigneeId
      ? await this.prisma.user.findUnique({ where: { id: dto.assigneeId } })
      : null;
    if (dto.assigneeId && !assignee) throw new NotFoundException('Assignee not found');

    const updated = await this.prisma.submission.update({
      where: { id },
      data: {
        assigneeId: dto.assigneeId ?? null,
        // Assigning is what moves a NEW report into the triaged lane; leaving it
        // NEW would keep it showing up as untriaged in every queue view.
        status: dto.assigneeId && existing.status === 'NEW' ? 'TRIAGED' : undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'SUBMISSIONS',
      action: dto.assigneeId ? 'submission_assigned' : 'submission_unassigned',
      entityType: 'Submission',
      entityId: id,
      entityLabel: (existing.claimText ?? existing.linkUrl ?? 'Submission').slice(0, 120),
      actor: user,
      before: { assigneeId: existing.assigneeId },
      after: { assigneeId: dto.assigneeId ?? null, assigneeName: assignee?.name ?? null },
    });

    return updated;
  }

  async addNote(id: string, body: string, user: RequestUser) {
    await this.findOne(id, user);

    const note = await this.prisma.submissionNote.create({
      data: { submissionId: id, authorId: user.id, body },
      include: { author: { select: { id: true, name: true, image: true } } },
    });

    await this.activityLog.record({
      category: 'SUBMISSIONS',
      action: 'submission_note_added',
      entityType: 'Submission',
      entityId: id,
      entityLabel: body.slice(0, 120),
      actor: user,
    });

    return note;
  }

  /**
   * Turns a triaged submission into a draft fact-check.
   *
   * Carries the reported claim across as the starting `claimBody` rather than
   * leaving the writer to copy-paste it — the claim as it actually circulated is
   * the one piece of text that must survive verbatim, and retyping it is how
   * wording drifts from what was really said.
   *
   * The draft is created through FactChecksService, not directly, so it goes
   * through the same creation path as any other — which is what snapshots the
   * publication bar. Bypassing it here would silently produce Trainee drafts
   * with no bar set.
   */
  async convertToDraft(id: string, user: RequestUser) {
    const submission = await this.findOne(id, user);

    const existingDraft = await this.prisma.factCheck.findFirst({ where: { submissionId: id } });
    if (existingDraft) {
      throw new ForbiddenException(
        'This report already has a fact-check draft. Open that instead of starting a second one.',
      );
    }

    const claim = submission.claimText ?? submission.linkUrl ?? '';
    const draft = await this.factChecks.create(
      {
        // Placeholder titles — the writer replaces these. Deliberately not
        // derived from the claim text: a headline that repeats a false claim
        // verbatim is exactly what a fact-checking outlet must not publish.
        titleAr: 'مسودة تحقق جديدة',
        titleEn: 'New fact-check draft',
        claimBodyAr: claim,
        claimBodyEn: claim,
        responseBodyAr: '',
        responseBodyEn: '',
        submissionId: id,
      },
      user,
    );

    await this.prisma.submission.update({ where: { id }, data: { status: 'IN_DRAFT' } });

    await this.activityLog.record({
      category: 'SUBMISSIONS',
      action: 'submission_converted_to_draft',
      entityType: 'Submission',
      entityId: id,
      entityLabel: claim.slice(0, 120),
      actor: user,
      before: { status: submission.status },
      after: { status: 'IN_DRAFT', factCheckId: draft.id },
    });

    return draft;
  }

  /** Counts per status, for the dashboard's queue badges. */
  async statusCounts(user: RequestUser): Promise<Record<SubmissionStatus, number>> {
    const scope: Prisma.SubmissionWhereInput = user.hasAction('submissions.view_all')
      ? {}
      : { assigneeId: user.id };

    const grouped = await this.prisma.submission.groupBy({
      by: ['status'],
      where: scope,
      _count: { _all: true },
    });

    const counts = {} as Record<SubmissionStatus, number>;
    for (const row of grouped) counts[row.status] = row._count._all;
    return counts;
  }
}
