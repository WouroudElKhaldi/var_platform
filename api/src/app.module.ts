import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { CommonModule } from './common/common.module';
import { StorageModule } from './storage/storage.module';
import { MailerModule } from './mailer/mailer.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { NewsTickerModule } from './news-ticker/news-ticker.module';
import { TaxonomyModule } from './taxonomy/taxonomy.module';
import { IdentityModule } from './identity/identity.module';
import { EditorialModule } from './editorial/editorial.module';
import { ContentModule } from './content/content.module';
import { CommunityModule } from './community/community.module';
import { EventsModule } from './events/events.module';
import { InsightsModule } from './insights/insights.module';
import { permissionsGuardProvider } from './common/guards/permissions.guard';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    // Baseline rate limit for every route. Public write endpoints (submit a
    // claim, contact, newsletter, workshop registration) tighten this further
    // with their own @Throttle decorators.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    CommonModule,
    StorageModule,
    MailerModule,
    AuthModule,
    HealthModule,
    NewsTickerModule,
    TaxonomyModule,
    IdentityModule,
    EditorialModule,
    ContentModule,
    CommunityModule,
    EventsModule,
    InsightsModule,
  ],
  providers: [
    // Order matters: throttling runs before authorization, so a flood of
    // unauthenticated requests is rejected without hitting the database for a
    // permission lookup it was never going to pass.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    permissionsGuardProvider,
  ],
})
export class AppModule {}
