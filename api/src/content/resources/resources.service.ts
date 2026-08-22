import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult } from '../../common/dto/pagination.dto';
import type { CreateResourceDto, ResourceQueryDto, UpdateResourceDto } from './dto/resource.dto';

/**
 * Downloadable guides and toolkits.
 *
 * No draft/review workflow — resources are reference material published
 * directly by staff, not editorial claims needing verification, so the
 * ContentStatus machine would be ceremony without meaning here.
 */
@Injectable()
export class ResourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  async findAll(query: ResourceQueryDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ResourceWhereInput = {
      ...(query.category ? { category: query.category } : {}),
      ...(query.q
        ? {
            OR: [
              { titleAr: { contains: query.q, mode: 'insensitive' as const } },
              { titleEn: { contains: query.q, mode: 'insensitive' as const } },
              { descriptionAr: { contains: query.q, mode: 'insensitive' as const } },
              { descriptionEn: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.resource.findMany({
        where, skip: query.skip, take: query.take, orderBy: { createdAt: 'desc' },
      }),
      this.prisma.resource.count({ where }),
    ]);
    return paginate(items, total, query);
  }

  /** Distinct grouping labels, for the public page's filter chips. */
  async categories(): Promise<string[]> {
    const rows = await this.prisma.resource.findMany({
      where: { category: { not: null } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    return rows.map((r) => r.category!).filter(Boolean);
  }

  async findOne(id: string) {
    const resource = await this.prisma.resource.findUnique({ where: { id } });
    if (!resource) throw new NotFoundException('Resource not found');
    return resource;
  }

  async create(dto: CreateResourceDto, user: RequestUser) {
    const resource = await this.prisma.resource.create({
      data: {
        titleAr: dto.titleAr, titleEn: dto.titleEn,
        descriptionAr: dto.descriptionAr ?? null, descriptionEn: dto.descriptionEn ?? null,
        fileUrl: dto.fileUrl ?? null, externalUrl: dto.externalUrl ?? null,
        videoUrl: dto.videoUrl ?? null, category: dto.category ?? null,
        createdById: user.id,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT', action: 'resource_created', entityType: 'Resource',
      entityId: resource.id, entityLabel: resource.titleEn, actor: user,
      after: { titleEn: resource.titleEn, category: resource.category },
    });

    return resource;
  }

  async update(id: string, dto: UpdateResourceDto, user: RequestUser) {
    const existing = await this.findOne(id);

    const updated = await this.prisma.resource.update({
      where: { id },
      data: {
        titleAr: dto.titleAr ?? undefined, titleEn: dto.titleEn ?? undefined,
        descriptionAr: dto.descriptionAr ?? undefined, descriptionEn: dto.descriptionEn ?? undefined,
        fileUrl: dto.fileUrl ?? undefined, externalUrl: dto.externalUrl ?? undefined,
        videoUrl: dto.videoUrl ?? undefined, category: dto.category ?? undefined,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT', action: 'resource_updated', entityType: 'Resource',
      entityId: id, entityLabel: updated.titleEn, actor: user,
      before: { titleEn: existing.titleEn, category: existing.category },
      after: { titleEn: updated.titleEn, category: updated.category },
    });

    return updated;
  }

  async remove(id: string, user: RequestUser) {
    const existing = await this.findOne(id);
    await this.prisma.resource.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT', action: 'resource_deleted', entityType: 'Resource',
      entityId: id, entityLabel: existing.titleEn, actor: user,
      before: { titleEn: existing.titleEn },
    });
  }
}
