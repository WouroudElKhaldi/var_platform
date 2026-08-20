import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { Prisma, NewsTickerItem } from '@prisma/client';
import Parser from 'rss-parser';
import { PrismaService } from '../prisma/prisma.service';
import { NewsTickerGateway } from './news-ticker.gateway';

interface FeedConfig {
  url: string;
  language: string;
  sourceName: string;
}

// Google News RSS: free, unlimited, no API key or signup, and it only
// aggregates real headlines from indexed publishers — not a source itself,
// so nothing here is AI-generated or user-submitted content. One feed per
// language VAR's audience reads in; the detail page always links back to the
// original publisher rather than presenting this as VAR's own reporting.
const FEEDS: FeedConfig[] = [
  { url: 'https://news.google.com/rss?hl=ar&gl=LB&ceid=LB:ar', language: 'ar', sourceName: 'Google News' },
  { url: 'https://news.google.com/rss?hl=en&gl=US&ceid=US:en', language: 'en', sourceName: 'Google News' },
];

const POLL_INTERVAL_MS = 5 * 60 * 1000;
const MAX_ITEMS_PER_FEED = 20;
const LIST_LIMIT = 30;
const MAX_RELATED_COVERAGE = 6;

interface RelatedCoverageEntry {
  title: string;
  url: string;
  source: string;
}

@Injectable()
export class NewsTickerService implements OnModuleInit {
  private readonly logger = new Logger(NewsTickerService.name);
  private readonly parser = new Parser();

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NewsTickerGateway,
  ) {}

  // Poll once immediately at boot so the ticker has content right away,
  // rather than showing empty for up to POLL_INTERVAL_MS after a fresh start.
  async onModuleInit() {
    await this.poll();
  }

  @Interval(POLL_INTERVAL_MS)
  async poll() {
    for (const feed of FEEDS) {
      try {
        await this.pollFeed(feed);
      } catch (err) {
        this.logger.warn(`Failed to poll ${feed.url}: ${(err as Error).message}`);
      }
    }
  }

  private async pollFeed(feed: FeedConfig) {
    const parsed = await this.parser.parseURL(feed.url);
    const items = (parsed.items ?? []).slice(0, MAX_ITEMS_PER_FEED);
    const newItems: NewsTickerItem[] = [];

    for (const item of items) {
      if (!item.link || !item.title) continue;

      try {
        // Skip the first entry — Google always lists the main story itself
        // first in its own "related coverage" block, which would just
        // duplicate this item's own title/link.
        const relatedCoverage = this.parseRelatedCoverage(item.content).slice(1, 1 + MAX_RELATED_COVERAGE);

        const created = await this.prisma.newsTickerItem.create({
          data: {
            title: item.title,
            link: item.link,
            sourceName: this.extractSourceName(item.title) ?? feed.sourceName,
            language: feed.language,
            publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
            relatedCoverage: relatedCoverage.length > 0 ? (relatedCoverage as unknown as Prisma.InputJsonValue) : undefined,
          },
        });
        newItems.push(created);
      } catch (err) {
        // Unique constraint on `link` — we've already stored this one, skip it.
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
        throw err;
      }
    }

    if (newItems.length > 0) {
      this.gateway.broadcastNewItems(newItems);
    }
  }

  // Google News formats titles as "Headline - Publisher Name".
  private extractSourceName(title: string): string | undefined {
    const match = title.match(/ - ([^-]+)$/);
    return match?.[1]?.trim();
  }

  // Google News RSS doesn't carry article bodies (it's aggregator-only), but
  // each item's <description> is an HTML list of other real outlets covering
  // the same story — a genuine "story cluster" Google's own UI shows, not
  // something we're scraping or generating. Parsed with a regex rather than
  // a full HTML parser since the structure is a small, consistent snippet
  // Google generates itself, not arbitrary third-party HTML.
  private parseRelatedCoverage(html: string | undefined): RelatedCoverageEntry[] {
    if (!html) return [];
    const entries: RelatedCoverageEntry[] = [];
    const liPattern = /<a href="([^"]+)"[^>]*>(.*?)<\/a>.*?<font[^>]*>(.*?)<\/font>/gs;
    let match: RegExpExecArray | null;
    while ((match = liPattern.exec(html)) !== null) {
      entries.push({
        url: match[1],
        title: this.decodeHtmlEntities(match[2]),
        source: this.decodeHtmlEntities(match[3]),
      });
    }
    return entries;
  }

  private decodeHtmlEntities(value: string): string {
    return value
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  list(language?: string) {
    return this.prisma.newsTickerItem.findMany({
      where: language ? { language } : undefined,
      orderBy: { publishedAt: 'desc' },
      take: LIST_LIMIT,
    });
  }

  findOne(id: string) {
    return this.prisma.newsTickerItem.findUnique({ where: { id } });
  }
}
