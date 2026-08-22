import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Category } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { slugify } from '../slug';
import type { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

/**
 * Topics (categories) used to classify fact-checks and articles.
 *
 * This is the reference implementation for the CRUD + activity-log pattern the
 * other feature modules follow: validate, mutate, log, return. Two conventions
 * worth carrying forward:
 *
 * - Activity log entries record a *diff* of what changed, not whole entities.
 *   Dumping full records into an audit table admins can read is how sensitive
 *   fields leak into places they were never reviewed for.
 *
 * - Reads are ordered explicitly. Postgres gives no ordering guarantee without
 *   an ORDER BY, so an unordered list would shuffle between requests and make
 *   the dashboard's drag-ordering look broken.
 */
@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  findAll(): Promise<Category[]> {
    return this.prisma.category.findMany({
      // id as a tiebreaker so equal `order` values still sort deterministically.
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    });
  }

  async findOne(id: string): Promise<Category> {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }

  async findBySlug(slug: string): Promise<Category> {
    const category = await this.prisma.category.findUnique({ where: { slug } });
    if (!category) throw new NotFoundException(`Category '${slug}' not found`);
    return category;
  }

  async create(dto: CreateCategoryDto, actor: RequestUser): Promise<Category> {
    const slug = dto.slug?.trim() || slugify(dto.nameEn || dto.nameAr);
    await this.assertSlugAvailable(slug);

    // Append to the end when no position is given, rather than defaulting to 0
    // and silently tying with whatever already sits there.
    const order = dto.order ?? (await this.nextOrder());

    const category = await this.prisma.category.create({
      data: { nameAr: dto.nameAr, nameEn: dto.nameEn, slug, order },
    });

    await this.activityLog.record({
      // product.md's log table doesn't name taxonomy explicitly. CONTENT is the
      // closest fit — a topic change alters how published content is classified
      // and browsed, which is nothing like a branding or integration setting.
      category: 'CONTENT',
      action: 'category_created',
      entityType: 'Category',
      entityId: category.id,
      entityLabel: category.nameEn,
      actor,
      after: { nameAr: category.nameAr, nameEn: category.nameEn, slug: category.slug },
    });

    return category;
  }

  async update(id: string, dto: UpdateCategoryDto, actor: RequestUser): Promise<Category> {
    const existing = await this.findOne(id);

    const slug = dto.slug?.trim() || existing.slug;
    if (slug !== existing.slug) await this.assertSlugAvailable(slug);

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        nameAr: dto.nameAr ?? existing.nameAr,
        nameEn: dto.nameEn ?? existing.nameEn,
        slug,
        order: dto.order ?? existing.order,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'category_updated',
      entityType: 'Category',
      entityId: updated.id,
      entityLabel: updated.nameEn,
      actor,
      before: diffableFields(existing),
      after: diffableFields(updated),
    });

    return updated;
  }

  async remove(id: string, actor: RequestUser): Promise<void> {
    const existing = await this.findOne(id);

    // Category is optional on both FactCheck and Article, so deleting one would
    // succeed and quietly orphan its content into an uncategorised state. Refuse
    // instead and make the caller reassign — a destructive side effect is not
    // something a delete button should imply.
    const [factChecks, articles] = await Promise.all([
      this.prisma.factCheck.count({ where: { categoryId: id } }),
      this.prisma.article.count({ where: { categoryId: id } }),
    ]);
    const inUse = factChecks + articles;
    if (inUse > 0) {
      throw new ConflictException(
        `Cannot delete '${existing.nameEn}': still used by ${inUse} item(s). Reassign them first.`,
      );
    }

    await this.prisma.category.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'category_deleted',
      entityType: 'Category',
      entityId: id,
      entityLabel: existing.nameEn,
      actor,
      before: diffableFields(existing),
    });
  }

  /**
   * Persists a new drag order.
   *
   * Runs in a transaction so a partial write can't leave the list in a
   * half-reordered state that looks like data corruption to the user.
   */
  async reorder(orderedIds: string[], actor: RequestUser): Promise<Category[]> {
    const existing = await this.prisma.category.findMany({ select: { id: true } });
    const known = new Set(existing.map((c) => c.id));

    const unknown = orderedIds.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new NotFoundException(`Unknown category id(s): ${unknown.join(', ')}`);
    }
    // A partial list would leave omitted rows keeping stale positions and
    // interleaving unpredictably with the new ones.
    if (orderedIds.length !== existing.length) {
      throw new ConflictException(
        `Reorder must include every category (got ${orderedIds.length}, expected ${existing.length})`,
      );
    }

    await this.prisma.$transaction(
      orderedIds.map((id, index) =>
        this.prisma.category.update({ where: { id }, data: { order: index + 1 } }),
      ),
    );

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'categories_reordered',
      entityType: 'Category',
      entityId: 'collection',
      entityLabel: 'Topics',
      actor,
      after: { orderedIds },
    });

    return this.findAll();
  }

  private async assertSlugAvailable(slug: string): Promise<void> {
    const clash = await this.prisma.category.findUnique({ where: { slug } });
    // Checked explicitly rather than relying on the unique-constraint violation,
    // so the message names the field instead of a Postgres constraint.
    if (clash) throw new ConflictException(`Slug '${slug}' is already in use`);
  }

  private async nextOrder(): Promise<number> {
    const last = await this.prisma.category.findFirst({ orderBy: { order: 'desc' } });
    return (last?.order ?? 0) + 1;
  }
}

/** The fields worth recording in an audit diff — timestamps are noise. */
function diffableFields(category: Category) {
  return {
    nameAr: category.nameAr,
    nameEn: category.nameEn,
    slug: category.slug,
    order: category.order,
  };
}
