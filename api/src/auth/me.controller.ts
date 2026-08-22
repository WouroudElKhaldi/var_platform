import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators';
import type { RequestUser } from '../common/permissions';

@ApiTags('auth')
@Controller('me')
export class MeController {
  @Get()
  @ApiOperation({ summary: "The signed-in user's profile, roles and permissions" })
  me(@CurrentUser() user: RequestUser) {
    // Resolved by PermissionsGuard, which already loaded and flattened the
    // user's roles for this request — so this needs no query of its own.
    //
    // The permission keys are sent so the dashboard can hide what the caller
    // cannot use. That's presentation only: every one of these is enforced
    // again server-side, and a client that lies about them gains nothing.
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roleIds.map((id, i) => ({ id, name: user.roleNames[i] })),
      permissions: [...user.permissions],
    };
  }
}
