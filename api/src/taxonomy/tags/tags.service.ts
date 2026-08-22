import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Tag } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { slugify } from '../slug';
import type { CreateTagDto, UpdateTagDto } from './dto/tag.dto';

/**
 * Free-form tags applied to fact-checks.
 *
 * Unlike categories and verdicts these have no `order` column — tags are a flat
 * keyword set displayed alphabetically, not a curated sequence, so there's no
 * reorder endpoint here.
 */
@Injectable()
export class TagsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  findAll(): Promise<Tag[]> {
    return this.prisma.tag.findMany({ orderBy: { nameEn: 'asc' } });
  }

  async findOne(id: string): Promise<Tag> {
    const tag = await this.prisma.tag.findUnique({ where: { id } });
    if (!tag) throw new NotFoundException(`Tag ${id} not found`);
    return tag;
  }

  async findBySlug(slug: string): Promise<Tag> {
    const tag = await this.prisma.tag.findUnique({ where: { slug } });
    if (!tag) throw new NotFoundException(`Tag '${slug}' not found`);
    return tag;
  }

  async create(dto: CreateTagDto, actor: RequestUser): Promise<Tag> {
    const slug = dto.slug?.trim() || slugify(dto.nameEn || dto.nameAr);
    await this.assertSlugAvailable(slug);

    const tag = await this.prisma.tag.create({
      data: { nameAr: dto.nameAr, nameEn: dto.nameEn, slug },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'tag_created',
      entityType: 'Tag',
      entityId: tag.id,
      entityLabel: tag.nameEn,
      actor,
      after: diffableFields(tag),
    });

    return tag;
  }

  async update(id: string, dto: UpdateTagDto, actor: RequestUser): Promise<Tag> {
    const existing = await this.findOne(id);

    const slug = dto.slug?.trim() || existing.slug;
    if (slug !== existing.slug) await this.assertSlugAvailable(slug);

    const updated = await this.prisma.tag.update({
      where: { id },
      data: {
        nameAr: dto.nameAr ?? existing.nameAr,
        nameEn: dto.nameEn ?? existing.nameEn,
        slug,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'tag_updated',
      entityType: 'Tag',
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

    // Unlike category/verdict, deleting a tag is non-destructive: FactCheckTag
    // is a pure join row and cascades away, leaving the fact-check itself
    // intact and merely less tagged. So this one deletes rather than refusing —
    // the count is reported in the log for traceability.
    const usageCount = await this.prisma.factCheckTag.count({ where: { tagId: id } });

    await this.prisma.tag.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'tag_deleted',
      entityType: 'Tag',
      entityId: id,
      entityLabel: existing.nameEn,
      actor,
      before: { ...diffableFields(existing), removedFromFactChecks: usageCount },
    });
  }

  private async assertSlugAvailable(slug: string): Promise<void> {
    const clash = await this.prisma.tag.findUnique({ where: { slug } });
    if (clash) throw new ConflictException(`Slug '${slug}' is already in use`);
  }
}

function diffableFields(tag: Tag) {
  return { nameAr: tag.nameAr, nameEn: tag.nameEn, slug: tag.slug };
}
