import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Prisma } from '@prisma/client';
import { RequireArea } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.service';
import { paginate, PaginationQueryDto } from '../common/dto/pagination.dto';

const CATEGORIES = [
  'SUBMISSIONS', 'CONTENT', 'COMMENTS', 'USERS_ROLES',
  'COMMUNICATIONS', 'REGISTRATIONS', 'SETTINGS_BRANDING', 'AUTHENTICATION',
] as const;

export class ActivityLogQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CATEGORIES })
  @IsOptional() @IsIn(CATEGORIES as readonly string[])
  category?: (typeof CATEGORIES)[number];

  @ApiPropertyOptional() @IsOptional() @IsString() actorUserId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() entityType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() entityId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() from?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() to?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) q?: string;
}

/**
 * Read side of the activity log. The write side lives in ActivityLogService,
 * injected into every mutating module.
 *
 * Permission-gated on `manage_users_roles`: the log records who did what across
 * the whole system, including which accounts were created and whose permissions
 * changed. That's administrative visibility, not general staff reading.
 */
@ApiTags('activity-log')
@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequireArea('activity_log')
  @ApiOperation({ summary: 'Filterable system activity log' })
  async findAll(@Query() query: ActivityLogQueryDto) {
    const where: Prisma.ActivityLogWhereInput = {
      ...(query.category ? { category: query.category } : {}),
      ...(query.actorUserId ? { actorUserId: query.actorUserId } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.entityId ? { entityId: query.entityId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              // Inclusive end-of-day: a user filtering "to 5 June" means
              // through the 5th, not up to midnight at its start.
              ...(query.to ? { lte: endOfDay(new Date(query.to)) } : {}),
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { entityLabel: { contains: query.q, mode: 'insensitive' as const } },
              { action: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { id: true, name: true, image: true } } },
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return paginate(items, total, query);
  }

  @Get('categories')
  @RequireArea('activity_log')
  @ApiOperation({ summary: 'Entry counts per category, for the filter sidebar' })
  async categories() {
    const grouped = await this.prisma.activityLog.groupBy({
      by: ['category'],
      _count: { _all: true },
    });
    return CATEGORIES.map((category) => ({
      category,
      count: grouped.find((g) => g.category === category)?._count._all ?? 0,
    }));
  }
}

function endOfDay(date: Date): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}
