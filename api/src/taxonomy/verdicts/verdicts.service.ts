import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Verdict } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import type { CreateVerdictDto, UpdateVerdictDto } from './dto/verdict.dto';

/**
 * Verdict labels (True, Misleading, Satire, …).
 *
 * These are data, not an enum — product.md is explicit that VAR can add,
 * rename, recolour and reorder them. Nothing in the codebase may branch on a
 * verdict's label or assume a fixed set; the frontend already derives its badge
 * text colour from whatever `color` is stored, so an admin can invent a new
 * verdict without any code change.
 */
@Injectable()
export class VerdictsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  findAll(): Promise<Verdict[]> {
    return this.prisma.verdict.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] });
  }

  async findOne(id: string): Promise<Verdict> {
    const verdict = await this.prisma.verdict.findUnique({ where: { id } });
    if (!verdict) throw new NotFoundException(`Verdict ${id} not found`);
    return verdict;
  }

  /** Published fact-check counts per verdict, for the homepage's verdict widget. */
  async counts(): Promise<{ verdict: Verdict; count: number }[]> {
    const [verdicts, grouped] = await Promise.all([
      this.findAll(),
      this.prisma.factCheck.groupBy({
        by: ['verdictId'],
        where: { status: 'PUBLISHED' },
        _count: { _all: true },
      }),
    ]);

    const counts = new Map(grouped.map((row) => [row.verdictId, row._count._all]));
    // Every verdict is returned, including zero-count ones — the widget shows
    // the full scale, and omitting empties would make it change shape as
    // content is published.
    return verdicts.map((verdict) => ({ verdict, count: counts.get(verdict.id) ?? 0 }));
  }

  async create(dto: CreateVerdictDto, actor: RequestUser): Promise<Verdict> {
    const order = dto.order ?? (await this.nextOrder());

    const verdict = await this.prisma.verdict.create({
      data: {
        labelAr: dto.labelAr,
        labelEn: dto.labelEn,
        color: dto.color ?? '#6b7280',
        order,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'verdict_created',
      entityType: 'Verdict',
      entityId: verdict.id,
      entityLabel: verdict.labelEn,
      actor,
      after: diffableFields(verdict),
    });

    return verdict;
  }

  async update(id: string, dto: UpdateVerdictDto, actor: RequestUser): Promise<Verdict> {
    const existing = await this.findOne(id);

    const updated = await this.prisma.verdict.update({
      where: { id },
      data: {
        labelAr: dto.labelAr ?? existing.labelAr,
        labelEn: dto.labelEn ?? existing.labelEn,
        color: dto.color ?? existing.color,
        order: dto.order ?? existing.order,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'verdict_updated',
      entityType: 'Verdict',
      entityId: updated.id,
      entityLabel: updated.labelEn,
      actor,
      before: diffableFields(existing),
      after: diffableFields(updated),
    });

    return updated;
  }

  async remove(id: string, actor: RequestUser): Promise<void> {
    const existing = await this.findOne(id);

    // Deleting a verdict in use would strip the verdict off published
    // fact-checks — for a fact-checking site, that's the single most meaningful
    // field on the record. Refuse and make the caller reassign.
    const inUse = await this.prisma.factCheck.count({ where: { verdictId: id } });
    if (inUse > 0) {
      throw new ConflictException(
        `Cannot delete '${existing.labelEn}': ${inUse} fact-check(s) carry this verdict. Reassign them first.`,
      );
    }

    await this.prisma.verdict.delete({ where: { id } });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'verdict_deleted',
      entityType: 'Verdict',
      entityId: id,
      entityLabel: existing.labelEn,
      actor,
      before: diffableFields(existing),
    });
  }

  async reorder(orderedIds: string[], actor: RequestUser): Promise<Verdict[]> {
    const existing = await this.prisma.verdict.findMany({ select: { id: true } });
    const known = new Set(existing.map((v) => v.id));

    const unknown = orderedIds.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new NotFoundException(`Unknown verdict id(s): ${unknown.join(', ')}`);
    }
    if (orderedIds.length !== existing.length) {
      throw new ConflictException(
        `Reorder must include every verdict (got ${orderedIds.length}, expected ${existing.length})`,
      );
    }

    await this.prisma.$transaction(
      orderedIds.map((id, index) =>
        this.prisma.verdict.update({ where: { id }, data: { order: index + 1 } }),
      ),
    );

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'verdicts_reordered',
      entityType: 'Verdict',
      entityId: 'collection',
      entityLabel: 'Verdict labels',
      actor,
      after: { orderedIds },
    });

    return this.findAll();
  }

  private async nextOrder(): Promise<number> {
    const last = await this.prisma.verdict.findFirst({ orderBy: { order: 'desc' } });
    return (last?.order ?? 0) + 1;
  }
}

function diffableFields(verdict: Verdict) {
  return {
    labelAr: verdict.labelAr,
    labelEn: verdict.labelEn,
    color: verdict.color,
    order: verdict.order,
  };
}
