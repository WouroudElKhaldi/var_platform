import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequireAction } from '../../common/decorators';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Read-only catalogue backing the role editor's permission checklist.
 *
 * There is no write surface: permissions are defined in code (they're what the
 * guards actually check) and seeded from there. Letting an admin invent one
 * through the API would create a row no route ever requires — a permission that
 * appears grantable but means nothing.
 */
@ApiTags('identity')
@Controller('permissions')
@RequireAction('permissions.manage')
export class PermissionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'The permission catalogue, for the role editor' })
  findAll() {
    // Ordered the way the sidebar is, so the matrix reads in the same order as
    // the thing it governs.
    return this.prisma.permission.findMany({ orderBy: { sortOrder: 'asc' } });
  }
}
