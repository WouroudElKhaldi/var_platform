import { Injectable, Logger } from '@nestjs/common';
import type { ActivityLogCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequestUser } from '../permissions';

export interface ActivityLogEntry {
  category: ActivityLogCategory;
  /** Verb-ish key, e.g. 'created', 'published', 'role_assigned'. */
  action: string;
  /** Prisma model name, e.g. 'FactCheck'. */
  entityType: string;
  entityId: string;
  /** Human-readable label captured at write time, so the log survives the record being deleted. */
  entityLabel: string;
  actor?: RequestUser | null;
  before?: unknown;
  after?: unknown;
}

/**
 * Write-side of the activity log.
 *
 * Injected into every mutating module from the beginning rather than added at
 * the end: product.md's category table expects most create/edit/publish/delete
 * actions to produce an entry, and retrofitting that across a dozen finished
 * services reliably misses some.
 *
 * Two design points:
 *
 * - `entityLabel` is denormalised on purpose. The log has to stay readable
 *   after the thing it describes is deleted, so it stores the label rather than
 *   joining to fetch one.
 *
 * - Logging never breaks the operation it describes. A failed audit write is
 *   reported to the server log, not raised to the caller — losing one audit row
 *   is bad, but rolling back a successful publish because the audit write
 *   failed is worse.
 */
@Injectable()
export class ActivityLogService {
  private readonly logger = new Logger(ActivityLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(entry: ActivityLogEntry): Promise<void> {
    try {
      await this.prisma.activityLog.create({
        data: {
          category: entry.category,
          action: entry.action,
          actorUserId: entry.actor?.id ?? null,
          entityType: entry.entityType,
          entityId: entry.entityId,
          entityLabel: entry.entityLabel,
          beforeValue: this.toJson(entry.before),
          afterValue: this.toJson(entry.after),
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to record activity: ${entry.action} on ${entry.entityType}/${entry.entityId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Prisma's Json column rejects `undefined`, and storing whole entities would
   * put password hashes and other sensitive fields into an audit table that
   * admins can read. Callers pass an explicit diff of the fields that changed.
   */
  private toJson(value: unknown): Prisma.InputJsonValue | undefined {
    if (value === undefined || value === null) return undefined;
    return value as Prisma.InputJsonValue;
  }
}
