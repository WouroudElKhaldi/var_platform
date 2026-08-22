import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequireAction } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { RolesService } from './roles.service';
import { CreateRoleDto, SetRolePermissionsDto, UpdateRoleDto } from '../dto/identity.dto';

// Whole controller is admin-only: even reading the role list exposes the
// system's permission structure, which isn't public information.
@ApiTags('identity')
@Controller('roles')
@RequireAction('permissions.manage')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @ApiOperation({ summary: 'List roles with their permissions and user counts' })
  findAll() {
    return this.roles.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'A single role' })
  findOne(@Param('id') id: string) {
    return this.roles.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a custom role' })
  create(@Body() dto: CreateRoleDto, @CurrentUser() user: RequestUser) {
    return this.roles.create(dto, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename or re-describe a role' })
  update(@Param('id') id: string, @Body() dto: UpdateRoleDto, @CurrentUser() user: RequestUser) {
    return this.roles.update(id, dto, user);
  }

  @Put(':id/permissions')
  @ApiOperation({ summary: "Replace a role's permission set" })
  setPermissions(
    @Param('id') id: string,
    @Body() dto: SetRolePermissionsDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.roles.setPermissions(id, dto.permissions, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a role that nobody holds' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.roles.remove(id, user);
  }
}
