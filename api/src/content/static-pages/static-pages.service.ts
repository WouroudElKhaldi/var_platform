import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import type { RequestUser } from '../../common/permissions';
import type { UpdateStaticPageDto } from './dto/static-page.dto';

const PAGE_INCLUDE = { sections: { orderBy: { order: 'asc' as const } } };

/**
 * The About-menu pages.
 *
 * Create and delete are deliberately absent: these seven pages are fixed points
 * in the site's navigation, and a missing one would 404 a link in the header.
 * Staff edit their content and layout; adding a genuinely new page is a routing
 * change, not a content change.
 */
@Injectable()
export class StaticPagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  findAll() {
    return this.prisma.staticPage.findMany({ orderBy: { slug: 'asc' }, include: PAGE_INCLUDE });
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.staticPage.findUnique({ where: { slug }, include: PAGE_INCLUDE });
    if (!page) throw new NotFoundException(`Page '${slug}' not found`);
    return page;
  }

  async findOne(id: string) {
    const page = await this.prisma.staticPage.findUnique({ where: { id }, include: PAGE_INCLUDE });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async update(id: string, dto: UpdateStaticPageDto, user: RequestUser) {
    const existing = await this.findOne(id);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.sections) {
        // Replace wholesale rather than diffing: the editor sends the final
        // ordered list after any mix of adds, edits, deletes and drags, and
        // reconstructing that intent server-side would be guesswork.
        await tx.staticPageSection.deleteMany({ where: { pageId: id } });
        await tx.staticPageSection.createMany({
          data: dto.sections.map((s, i) => ({
            pageId: id,
            icon: s.icon,
            variant: s.variant,
            titleAr: s.titleAr,
            titleEn: s.titleEn,
            bodyAr: s.bodyAr,
            bodyEn: s.bodyEn,
            order: s.order ?? i + 1,
          })),
        });
      }

      return tx.staticPage.update({
        where: { id },
        data: {
          titleAr: dto.titleAr ?? undefined,
          titleEn: dto.titleEn ?? undefined,
          eyebrowAr: dto.eyebrowAr ?? undefined,
          eyebrowEn: dto.eyebrowEn ?? undefined,
          introAr: dto.introAr ?? undefined,
          introEn: dto.introEn ?? undefined,
          layout: dto.layout ?? undefined,
          icon: dto.icon ?? undefined,
        },
        include: PAGE_INCLUDE,
      });
    });

    await this.activityLog.record({
      // These pages carry VAR's methodology and policies — the text a reader
      // judges the organisation's credibility by — so edits are audited like
      // any other content change.
      category: 'CONTENT',
      action: 'static_page_updated',
      entityType: 'StaticPage',
      entityId: id,
      entityLabel: updated.titleEn,
      actor: user,
      before: { titleEn: existing.titleEn, layout: existing.layout, sectionCount: existing.sections.length },
      after: { titleEn: updated.titleEn, layout: updated.layout, sectionCount: updated.sections.length },
    });

    return updated;
  }
}
