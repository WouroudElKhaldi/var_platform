import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('auth')
@Controller('me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "Current user's profile and role assignments" })
  async me(@Session() session: UserSession) {
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId: session.user.id },
      include: { role: true },
    });

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      roles: userRoles.map((ur) => ({ id: ur.role.id, name: ur.role.name })),
    };
  }
}
