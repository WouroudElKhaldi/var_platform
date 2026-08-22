import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { ContentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import { slugify } from '../../taxonomy/slug';
import { allowedTransitions, canTransition } from '../../editorial/fact-checks/publish-rules';
import type {
  ArticleQueryDto, CreateArticleDto, TransitionArticleDto, UpdateArticleDto,
} from './dto/article.dto';

const DETAIL_INCLUDE = {
  category: true,
  author: { select: { id: true, name: true, image: true } },
  reviewer: { select: { id: true, name: true, image: true } },
} satisfies Prisma.ArticleInclude;

/**
 * Articles — VAR examining a news item and writing it up.
 *
 * Shares the fact-check state machine (same ContentStatus, same transitions) but
 * deliberately *not* the publication bar: the Trainee rule in product.md is
 * scoped to fact-checks, whose `is_publishable` column is the mechanism. Adding
 * an equivalent bar here would be inventing policy the spec doesn't state.
 */
@Injectable()
export class ArticlesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async findPublished(query: ArticleQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ArticleWhereInput = {
      status: 'PUBLISHED',
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q ? this.searchClause(query.q) : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.article.findMany({
        where, skip: query.skip, take: query.take,
        orderBy: { publishedAt: 'desc' }, include: DETAIL_INCLUDE,
      }),
      this.prisma.article.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  async findForStaff(query: ArticleQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ArticleWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q ? this.searchClause(query.q) : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.article.findMany({
        where, skip: query.skip, take: query.take,
        orderBy: { updatedAt: 'desc' }, include: DETAIL_INCLUDE,
      }),
      this.prisma.article.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  async findBySlug(slug: string) {
    const article = await this.prisma.article.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: DETAIL_INCLUDE,
    });
    if (!article) throw new NotFoundException('Article not found');
    return article;
  }

  async findOne(id: string) {
    const article = await this.prisma.article.findUnique({ where: { id }, include: DETAIL_INCLUDE });
    if (!article) throw new NotFoundException('Article not found');
    return article;
  }

  async create(dto: CreateArticleDto, user: RequestUser) {
    const article = await this.prisma.article.create({
      data: {
        slug: await this.uniqueSlug(dto.titleEn || dto.titleAr),
        titleAr: dto.titleAr,
        titleEn: dto.titleEn,
        summaryAr: dto.summaryAr ?? null,
        summaryEn: dto.summaryEn ?? null,
        bodyAr: dto.bodyAr,
        bodyEn: dto.bodyEn,
        categoryId: dto.categoryId ?? null,
        authorId: user.id,
        status: 'DRAFT',
        coverImageUrl: dto.coverImageUrl ?? null,
        videoUrl: dto.videoUrl ?? null,
        originalNewsSummaryAr: dto.originalNewsSummaryAr ?? null,
        originalNewsSummaryEn: dto.originalNewsSummaryEn ?? null,
        originalNewsUrl: dto.originalNewsUrl ?? null,
        originalNewsOrigin: dto.originalNewsOrigin ?? null,
        originalNewsSubmittedByAr: dto.originalNewsSubmittedByAr ?? null,
        originalNewsSubmittedByEn: dto.originalNewsSubmittedByEn ?? null,
        seoTitleAr: dto.seoTitleAr ?? null,
        seoTitleEn: dto.seoTitleEn ?? null,
        seoDescriptionAr: dto.seoDescriptionAr ?? null,
        seoDescriptionEn: dto.seoDescriptionEn ?? null,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT', action: 'article_created', entityType: 'Article',
      entityId: article.id, entityLabel: article.titleEn, actor: user,
      after: { status: article.status, slug: article.slug },
    });

    return article;
  }

  async update(id: string, dto: UpdateArticleDto, user: RequestUser) {
    const existing = await this.findOne(id);
    this.assertCanEdit(existing, user);

    const updated = await this.prisma.article.update({
      where: { id },
      data: {
        titleAr: dto.titleAr ?? undefined,
        titleEn: dto.titleEn ?? undefined,
        summaryAr: dto.summaryAr ?? undefined,
        summaryEn: dto.summaryEn ?? undefined,
        bodyAr: dto.bodyAr ?? undefined,
        bodyEn: dto.bodyEn ?? undefined,
        categoryId: dto.categoryId ?? undefined,
        coverImageUrl: dto.coverImageUrl ?? undefined,
        videoUrl: dto.videoUrl ?? undefined,
        originalNewsSummaryAr: dto.originalNewsSummaryAr ?? undefined,
        originalNewsSummaryEn: dto.originalNewsSummaryEn ?? undefined,
        originalNewsUrl: dto.originalNewsUrl ?? undefined,
        originalNewsOrigin: dto.originalNewsOrigin ?? undefined,
        originalNewsSubmittedByAr: dto.originalNewsSubmittedByAr ?? undefined,
        originalNewsSubmittedByEn: dto.originalNewsSubmittedByEn ?? undefined,
        seoTitleAr: dto.seoTitleAr ?? undefined,
        seoTitleEn: dto.seoTitleEn ?? undefined,
        seoDescriptionAr: dto.seoDescriptionAr ?? undefined,
        seoDescriptionEn: dto.seoDescriptionEn ?? undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT', action: 'article_updated', entityType: 'Article',
      entityId: id, entityLabel: updated.titleEn, actor: user,
      before: { titleEn: existing.titleEn, status: existing.status },
      after: { titleEn: updated.titleEn, status: updated.status },
    });

    return updated;
  }

  async transition(id: string, dto: TransitionArticleDto, user: RequestUser) {
    const existing = await this.findOne(id);
    const next = dto.status as ContentStatus;

    if (existing.status === next) throw new BadRequestException(`Article is already ${next}`);
    if (!canTransition(existing.status, next)) {
      throw new BadRequestException(
        `Cannot move from ${existing.status} to ${next}. Allowed: ${
          allowedTransitions(existing.status).join(', ') || 'none (terminal state)'
        }`,
      );
    }
    if (next === 'PUBLISHED' && !user.hasAction('content.publish')) {
      throw new ForbiddenException('You do not have permission to publish content');
    }
    if (next === 'REVIEWED' && !user.hasAction('content.review')) {
      throw new ForbiddenException('You do not have permission to review content');
    }

    const updated = await this.prisma.article.update({
      where: { id },
      data: {
        status: next,
        publishedAt: next === 'PUBLISHED' && !existing.publishedAt ? new Date() : undefined,
        reviewerId: next === 'REVIEWED' ? user.id : undefined,
      },
      include: DETAIL_INCLUDE,
    });

    await this.activityLog.record({
      category: 'CONTENT', action: `article_${next.toLowerCase()}`, entityType: 'Article',
      entityId: id, entityLabel: updated.titleEn, actor: user,
      before: { status: existing.status }, after: { status: next },
    });

    return updated;
  }

  async remove(id: string, user: RequestUser) {
    const existing = await this.findOne(id);
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException(
        'Published articles cannot be deleted. Unpublish or archive it instead.',
      );
    }
    this.assertCanEdit(existing, user);

    await this.prisma.article.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT', action: 'article_deleted', entityType: 'Article',
      entityId: id, entityLabel: existing.titleEn, actor: user,
      before: { titleEn: existing.titleEn, status: existing.status },
    });
  }

  private assertCanEdit(record: { authorId: string }, user: RequestUser): void {
    const isOwn = record.authorId === user.id;
    if (isOwn && user.can('articles', 'edit')) return;
    if (user.hasAction('content.edit_others')) return;
    throw new ForbiddenException('You do not have permission to edit this article');
  }

  private async uniqueSlug(source: string): Promise<string> {
    const base = slugify(source);
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
      const taken = await this.prisma.article.findUnique({ where: { slug: candidate } });
      if (!taken) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  private searchClause(q: string): Prisma.ArticleWhereInput {
    const contains = { contains: q, mode: 'insensitive' as const };
    return {
      OR: [
        { titleAr: contains }, { titleEn: contains },
        { summaryAr: contains }, { summaryEn: contains },
        { bodyAr: contains }, { bodyEn: contains },
      ],
    };
  }
}
