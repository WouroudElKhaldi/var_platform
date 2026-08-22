import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Imports the frontend's mock fixtures into Postgres.
 *
 * The UI was built ahead of the API against `web/src/mocks/data/*.json`, so
 * that content is the demo dataset everyone has been reviewing — the Arabic
 * copy in particular was written and revised by hand. Re-typing it into a new
 * seed would lose that work, so this reads the same files instead.
 *
 * Idempotent: every write is an upsert keyed on the mock's own id, so running
 * it repeatedly converges rather than duplicating. Safe to re-run after adding
 * more collections as later stages land.
 *
 * Run: npx ts-node --compiler-options '{"module":"commonjs"}' prisma/seed-content.ts
 */

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const MOCK_DIR = join(__dirname, '..', '..', 'web', 'src', 'mocks', 'data');

function readMock<T>(name: string): T[] {
  // Explicit utf8 — these files are full of Arabic, and a wrong encoding here
  // corrupts every label silently rather than failing loudly.
  return JSON.parse(readFileSync(join(MOCK_DIR, `${name}.json`), 'utf8')) as T[];
}

interface MockCategory { id: string; nameAr: string; nameEn: string; slug: string; order: number }
interface MockVerdict { id: string; labelAr: string; labelEn: string; color: string; order: number }
interface MockTag { id: string; nameAr: string; nameEn: string; slug: string }

/**
 * Clears a row that holds the slug we're about to claim under a different id.
 *
 * Ids from the fixtures are meaningful — fact-checks and articles reference
 * categories by them — but a row can drift: deleting a category through the API
 * and recreating it keeps the slug while generating a fresh cuid. Without this,
 * the upsert below tries to insert a duplicate slug and the whole seed aborts.
 */
async function clearSlugConflict(
  model: { findUnique: (a: never) => Promise<{ id: string } | null>; delete: (a: never) => Promise<unknown> },
  slug: string,
  keepId: string,
) {
  const existing = await model.findUnique({ where: { slug } } as never);
  if (existing && existing.id !== keepId) {
    await model.delete({ where: { slug } } as never);
  }
}

async function seedCategories() {
  const categories = readMock<MockCategory>('categories');
  for (const c of categories) {
    await clearSlugConflict(prisma.category as never, c.slug, c.id);
    await prisma.category.upsert({
      where: { id: c.id },
      create: { id: c.id, nameAr: c.nameAr, nameEn: c.nameEn, slug: c.slug, order: c.order },
      update: { nameAr: c.nameAr, nameEn: c.nameEn, slug: c.slug, order: c.order },
    });
  }
  console.log(`  categories: ${categories.length}`);
}

async function seedVerdicts() {
  const verdicts = readMock<MockVerdict>('verdicts');
  for (const v of verdicts) {
    await prisma.verdict.upsert({
      where: { id: v.id },
      create: { id: v.id, labelAr: v.labelAr, labelEn: v.labelEn, color: v.color, order: v.order },
      update: { labelAr: v.labelAr, labelEn: v.labelEn, color: v.color, order: v.order },
    });
  }
  console.log(`  verdicts:   ${verdicts.length}`);
}

async function seedTags() {
  const tags = readMock<MockTag>('tags');
  for (const t of tags) {
    await clearSlugConflict(prisma.tag as never, t.slug, t.id);
    await prisma.tag.upsert({
      where: { id: t.id },
      create: { id: t.id, nameAr: t.nameAr, nameEn: t.nameEn, slug: t.slug },
      update: { nameAr: t.nameAr, nameEn: t.nameEn, slug: t.slug },
    });
  }
  console.log(`  tags:       ${tags.length}`);
}

interface MockStaticPageSection {
  id: string; icon: string; variant: string;
  titleAr: string; titleEn: string; bodyAr: string; bodyEn: string;
}
interface MockStaticPage {
  id: string; slug: string; layout: string; icon: string;
  eyebrowAr: string; eyebrowEn: string; titleAr: string; titleEn: string;
  introAr: string; introEn: string; sections: MockStaticPageSection[];
}
interface MockResource {
  id: string; titleAr: string; titleEn: string;
  descriptionAr: string | null; descriptionEn: string | null;
  fileUrl: string | null; externalUrl: string | null; videoUrl: string | null;
  category: string | null;
}

async function seedStaticPages() {
  const pages = readMock<MockStaticPage>('static-pages');
  for (const p of pages) {
    await clearSlugConflict(prisma.staticPage as never, p.slug, p.id);
    const data = {
      slug: p.slug, layout: p.layout, icon: p.icon,
      eyebrowAr: p.eyebrowAr, eyebrowEn: p.eyebrowEn,
      titleAr: p.titleAr, titleEn: p.titleEn,
      introAr: p.introAr, introEn: p.introEn,
    };
    await prisma.staticPage.upsert({
      where: { id: p.id },
      create: { id: p.id, ...data },
      update: data,
    });

    // Sections are replaced rather than upserted individually: the mock file is
    // the source of truth for this import, and leaving stale rows behind would
    // silently duplicate content on re-run.
    await prisma.staticPageSection.deleteMany({ where: { pageId: p.id } });
    await prisma.staticPageSection.createMany({
      data: p.sections.map((s, i) => ({
        pageId: p.id, icon: s.icon, variant: s.variant,
        titleAr: s.titleAr, titleEn: s.titleEn,
        bodyAr: s.bodyAr, bodyEn: s.bodyEn, order: i + 1,
      })),
    });
  }
  const sectionCount = pages.reduce((n, p) => n + p.sections.length, 0);
  console.log(`  static pages: ${pages.length} (${sectionCount} sections)`);
}

async function seedResources() {
  const resources = readMock<MockResource>('resources');
  for (const r of resources) {
    const data = {
      titleAr: r.titleAr, titleEn: r.titleEn,
      descriptionAr: r.descriptionAr, descriptionEn: r.descriptionEn,
      fileUrl: r.fileUrl, externalUrl: r.externalUrl,
      videoUrl: r.videoUrl ?? null, category: r.category,
    };
    await prisma.resource.upsert({
      where: { id: r.id },
      create: { id: r.id, ...data },
      update: data,
    });
  }
  console.log(`  resources:  ${resources.length}`);
}

interface MockFactCheck {
  id: string; slug: string; titleAr: string; titleEn: string;
  summaryAr: string | null; summaryEn: string | null;
  claimBodyAr?: string; claimBodyEn?: string;
  responseBodyAr?: string; responseBodyEn?: string;
  category: { id: string } | null; verdict: { id: string } | null;
  status: string; isPublishable: boolean; publishedAt: string | null;
  coverImageUrl: string | null; videoUrl: string | null;
  sources?: { labelAr: string; labelEn: string; url: string; type: string | null;
    archivedUrl: string | null; isRightOfReply: boolean; order: number }[];
  tags?: { id: string }[];
}
interface MockArticle {
  id: string; slug: string; titleAr: string; titleEn: string;
  summaryAr: string | null; summaryEn: string | null; bodyAr: string; bodyEn: string;
  category: { id: string } | null; status: string; publishedAt: string | null;
  coverImageUrl: string | null; videoUrl: string | null;
  originalNewsSummaryAr: string | null; originalNewsSummaryEn: string | null;
  originalNewsUrl: string | null; originalNewsOrigin: string | null;
  originalNewsSubmittedByAr: string | null; originalNewsSubmittedByEn: string | null;
}
interface MockWorkshop {
  id: string; slug: string; titleAr: string; titleEn: string;
  descriptionAr: string; descriptionEn: string; format: string;
  locationOrPlatformNote: string | null; capacity: number | null;
  registrationOpen: boolean; registrationDeadline: string | null;
  startsAt: string; endsAt: string | null; coverImageUrl: string | null;
  formFields?: { fieldType: string; labelAr: string; labelEn: string; isRequired: boolean;
    options: unknown; displayOrder: number; helpTextAr: string | null; helpTextEn: string | null }[];
}

/**
 * The mocks reference authors by invented ids (`u-rana`) that don't exist as
 * real accounts. Content is attributed to a seeded demo account instead — the
 * editorial *shape* is what matters for a demo dataset, and inventing User rows
 * would create accounts nobody can sign into.
 */
async function resolveAuthorId(): Promise<string> {
  const editor = await prisma.user.findUnique({ where: { email: 'editor@var.org' } });
  if (!editor) {
    throw new Error('Run prisma/seed.ts first — demo accounts must exist before content.');
  }
  return editor.id;
}

async function seedFactChecks(authorId: string) {
  const factChecks = readMock<MockFactCheck>('fact-checks');
  let skipped = 0;

  for (const fc of factChecks) {
    // The Claim/Response halves are required by the schema. Some mock records
    // predate those fields; skip rather than inventing text for a fact-check.
    if (!fc.claimBodyAr || !fc.responseBodyAr) { skipped++; continue; }
    await clearSlugConflict(prisma.factCheck as never, fc.slug, fc.id);

    const data = {
      slug: fc.slug,
      titleAr: fc.titleAr, titleEn: fc.titleEn,
      summaryAr: fc.summaryAr, summaryEn: fc.summaryEn,
      claimBodyAr: fc.claimBodyAr, claimBodyEn: fc.claimBodyEn ?? fc.claimBodyAr,
      responseBodyAr: fc.responseBodyAr, responseBodyEn: fc.responseBodyEn ?? fc.responseBodyAr,
      categoryId: fc.category?.id ?? null,
      verdictId: fc.verdict?.id ?? null,
      authorId,
      status: fc.status as never,
      // Preserved from the fixture rather than recomputed: this is the
      // snapshotted publication bar, and re-deriving it here would be exactly
      // the mistake the rule warns against.
      isPublishable: fc.isPublishable ?? true,
      publishedAt: fc.publishedAt ? new Date(fc.publishedAt) : null,
      coverImageUrl: fc.coverImageUrl, videoUrl: fc.videoUrl,
    };

    await prisma.factCheck.upsert({
      where: { id: fc.id },
      create: { id: fc.id, ...data },
      update: data,
    });

    const realSources = (fc.sources ?? []).filter((s) => s.url && s.labelEn);
    await prisma.factCheckSource.deleteMany({ where: { factCheckId: fc.id } });
    if (realSources.length) {
      await prisma.factCheckSource.createMany({
        data: realSources.map((s, i) => ({
          factCheckId: fc.id, labelAr: s.labelAr, labelEn: s.labelEn, url: s.url,
          type: s.type, archivedUrl: s.archivedUrl,
          isRightOfReply: s.isRightOfReply, order: s.order ?? i + 1,
        })),
      });
    }

    await prisma.factCheckTag.deleteMany({ where: { factCheckId: fc.id } });
    if (fc.tags?.length) {
      await prisma.factCheckTag.createMany({
        data: fc.tags.map((t) => ({ factCheckId: fc.id, tagId: t.id })),
        skipDuplicates: true,
      });
    }
  }
  console.log(`  fact-checks: ${factChecks.length - skipped}${skipped ? ` (${skipped} skipped — missing claim/response)` : ''}`);
}

async function seedArticles(authorId: string) {
  const articles = readMock<MockArticle>('articles');
  for (const a of articles) {
    await clearSlugConflict(prisma.article as never, a.slug, a.id);
    const data = {
      slug: a.slug, titleAr: a.titleAr, titleEn: a.titleEn,
      summaryAr: a.summaryAr, summaryEn: a.summaryEn,
      bodyAr: a.bodyAr, bodyEn: a.bodyEn,
      categoryId: a.category?.id ?? null,
      authorId,
      status: a.status as never,
      publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
      coverImageUrl: a.coverImageUrl, videoUrl: a.videoUrl,
      originalNewsSummaryAr: a.originalNewsSummaryAr,
      originalNewsSummaryEn: a.originalNewsSummaryEn,
      originalNewsUrl: a.originalNewsUrl,
      originalNewsOrigin: (a.originalNewsOrigin ?? null) as never,
      originalNewsSubmittedByAr: a.originalNewsSubmittedByAr,
      originalNewsSubmittedByEn: a.originalNewsSubmittedByEn,
    };
    await prisma.article.upsert({
      where: { id: a.id },
      create: { id: a.id, ...data },
      update: data,
    });
  }
  console.log(`  articles:   ${articles.length}`);
}

async function seedWorkshops(createdById: string) {
  const workshops = readMock<MockWorkshop>('workshops');
  for (const w of workshops) {
    await clearSlugConflict(prisma.event as never, w.slug, w.id);
    const data = {
      slug: w.slug, titleAr: w.titleAr, titleEn: w.titleEn,
      descriptionAr: w.descriptionAr, descriptionEn: w.descriptionEn,
      format: w.format as never,
      locationOrPlatformNote: w.locationOrPlatformNote,
      capacity: w.capacity,
      registrationOpen: w.registrationOpen,
      registrationDeadline: w.registrationDeadline ? new Date(w.registrationDeadline) : null,
      startsAt: new Date(w.startsAt),
      endsAt: w.endsAt ? new Date(w.endsAt) : null,
      coverImageUrl: w.coverImageUrl,
      createdById,
    };
    await prisma.event.upsert({
      where: { id: w.id },
      create: { id: w.id, ...data },
      update: data,
    });

    await prisma.eventFormField.deleteMany({ where: { eventId: w.id } });
    if (w.formFields?.length) {
      await prisma.eventFormField.createMany({
        data: w.formFields.map((f, i) => ({
          eventId: w.id, fieldType: f.fieldType as never,
          labelAr: f.labelAr, labelEn: f.labelEn,
          isRequired: f.isRequired,
          options: (f.options ?? null) as never,
          displayOrder: f.displayOrder ?? i + 1,
          helpTextAr: f.helpTextAr, helpTextEn: f.helpTextEn,
        })),
      });
    }
  }
  const fieldCount = workshops.reduce((n, w) => n + (w.formFields?.length ?? 0), 0);
  console.log(`  workshops:  ${workshops.length} (${fieldCount} form fields)`);
}

async function main() {
  console.log('Importing mock content into Postgres...');
  await seedCategories();
  await seedVerdicts();
  await seedTags();
  await seedResources();
  await seedStaticPages();

  const authorId = await resolveAuthorId();
  await seedFactChecks(authorId);
  await seedArticles(authorId);
  await seedWorkshops(authorId);

  // Sanity check that Arabic survived the round trip. A wrong client encoding
  // stores literal '?' characters, which is invisible in a row count and only
  // shows up as mojibake on the public site much later.
  const sample = await prisma.category.findFirst({ where: { nameAr: { not: '' } } });
  if (sample) {
    const bytes = Buffer.byteLength(sample.nameAr, 'utf8');
    const chars = [...sample.nameAr].length;
    console.log(
      bytes > chars
        ? `  encoding OK (${chars} chars / ${bytes} bytes)`
        : `  WARNING: Arabic may be mangled — '${sample.nameAr}' is ${bytes} bytes for ${chars} chars`,
    );
  }
  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
