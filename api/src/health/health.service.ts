import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check() {
    const { checkedAt } = await this.prisma.healthCheck.create({
      data: {},
      select: { checkedAt: true },
    });

    return {
      status: 'ok',
      timestamp: checkedAt.toISOString(),
    };
  }
}
