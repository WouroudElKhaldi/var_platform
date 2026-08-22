import { Module } from '@nestjs/common';
import { UsersService } from './users/users.service';
import { UsersController } from './users/users.controller';
import { RolesService } from './roles/roles.service';
import { RolesController } from './roles/roles.controller';
import { PermissionsController } from './permissions/permissions.controller';

/** Accounts, roles, and the permission catalogue they draw from. */
@Module({
  controllers: [UsersController, RolesController, PermissionsController],
  providers: [UsersService, RolesService],
  exports: [UsersService, RolesService],
})
export class IdentityModule {}
