import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireAction, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { UsersService } from './users.service';
import { AssignRolesDto, UpdateUserDto } from '../dto/identity.dto';

@ApiTags('identity')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /**
   * Public: the About page's team grid. Returns only staff (users holding a
   * role) and only presentational fields — never the full user list, which
   * would expose every registered public account's email address.
   */
  @Get('team')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Public team list for the About page' })
  async team() {
    const team = await this.users.findTeam();
    return team.map((member) => ({
      id: member.id,
      name: member.name,
      image: member.image,
      roles: member.roles.map((r) => r.name),
    }));
  }

  @Get()
  @RequireArea('team')
  @ApiOperation({ summary: 'List all accounts' })
  findAll(@Query() query: PaginationQueryDto, @Query('search') search?: string) {
    return this.users.findAll(query, search);
  }

  @Get(':id')
  @RequireArea('team')
  @ApiOperation({ summary: 'A single account with its roles' })
  findOne(@Param('id') id: string) {
    return this.users.findOne(id);
  }

  /**
   * Self-service profile edit — no permission required beyond being signed in,
   * but the service scopes the write to the caller's own record.
   */
  @Patch('me')
  @ApiOperation({ summary: "Update the signed-in user's own profile" })
  updateSelf(@Body() dto: UpdateUserDto, @CurrentUser() user: RequestUser) {
    return this.users.update(user.id, dto, user);
  }

  @Patch(':id')
  @RequireArea('team', 'edit')
  @ApiOperation({ summary: "Update another account's profile" })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() user: RequestUser) {
    return this.users.update(id, dto, user);
  }

  @Put(':id/roles')
  @RequireAction('team.assign_roles')
  @ApiOperation({ summary: "Replace a user's role assignments" })
  assignRoles(
    @Param('id') id: string,
    @Body() dto: AssignRolesDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.users.assignRoles(id, dto.roleIds, user);
  }
}
