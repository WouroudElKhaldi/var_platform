import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { NewsTickerModule } from './news-ticker/news-ticker.module';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, AuthModule, HealthModule, NewsTickerModule],
})
export class AppModule {}
