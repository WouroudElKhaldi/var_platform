import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import type { CommentQueryDto, ModerateCommentDto } from '../dto/community.dto';

const PUBLIC_SELECT = {
  id: true,
  body: true,
  createdAt: true,
  user: { select: { id: true, name: true, image: true } },
} satisfies Prisma.CommentSelect;

/**
 * Reader comments on published fact-checks.
 *
 * Pre-moderated: new comments land as PENDING and are invisible publicly until
 * approved. For an organisation whose subject matter attracts coordinated
 * abuse, post-moderation would mean the abuse is live while it waits to be
 * caught.
 */
@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  /** Approved comments on one fact-check — the public thread. */
  findForFactCheck(factCheckId: string) {
    return this.prisma.comment.findMany({
      where: { factCheckId, status: 'APPROVED' },
      orderBy: { createdAt: 'asc' },
      select: PUBLIC_SELECT,
    });
  }

  async create(factCheckId: string, body: string, user: RequestUser) {
    // Only published fact-checks accept comments: a draft isn't public, so a
    // comment on one would be invisible to everyone including its author.
    const factCheck = await this.prisma.factCheck.findFirst({
      where: { id: factCheckId, status: 'PUBLISHED' },
      select: { id: true, titleEn: true },
    });
    if (!factCheck) throw new NotFoundException('Fact-check not found');

    const comment = await this.prisma.comment.create({
      data: { factCheckId, userId: user.id, body, status: 'PENDING' },
      select: PUBLIC_SELECT,
    });

    await this.activityLog.record({
      category: 'COMMENTS',
      action: 'comment_posted',
      entityType: 'Comment',
      entityId: comment.id,
      entityLabel: body.slice(0, 120),
      actor: user,
      after: { factCheck: factCheck.titleEn, status: 'PENDING' },
    });

    return comment;
  }

  /** Moderation queue. */
  async findAll(query: CommentQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.CommentWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.factCheckId ? { factCheckId: query.factCheckId } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        skip: query.skip,
        take: query.take,
        // Oldest first — a moderation queue should drain, and newest-first
        // leaves the oldest reports permanently at the bottom.
        orderBy: { createdAt: 'asc' },
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          factCheck: { select: { id: true, slug: true, titleAr: true, titleEn: true } },
        },
      }),
      this.prisma.comment.count({ where }),
    ]);

    return paginate(items, total, query);
  }

  async moderate(id: string, dto: ModerateCommentDto, user: RequestUser) {
    const existing = await this.prisma.comment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Comment not found');

    const updated = await this.prisma.comment.update({
      where: { id },
      data: { status: dto.status },
      include: { user: { select: { id: true, name: true } } },
    });

    await this.activityLog.record({
      category: 'COMMENTS',
      action: `comment_${dto.status.toLowerCase()}`,
      entityType: 'Comment',
      entityId: id,
      entityLabel: existing.body.slice(0, 120),
      actor: user,
      before: { status: existing.status },
      after: { status: dto.status },
    });

    return updated;
  }

  /**
   * Deletion is permitted to a moderator, or to the comment's own author.
   * Someone should be able to withdraw their own words without needing staff.
   */
  async remove(id: string, user: RequestUser) {
    const existing = await this.prisma.comment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Comment not found');

    const isAuthor = existing.userId === user.id;
    if (!isAuthor && !user.hasAction('comments.moderate')) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.prisma.comment.delete({ where: { id } });

    await this.activityLog.record({
      category: 'COMMENTS',
      action: 'comment_deleted',
      entityType: 'Comment',
      entityId: id,
      entityLabel: existing.body.slice(0, 120),
      actor: user,
      before: { status: existing.status, byAuthor: isAuthor },
    });
  }

  /** Pending count, for the dashboard's moderation badge. */
  pendingCount() {
    return this.prisma.comment.count({ where: { status: 'PENDING' } });
  }
}
