import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityLogService } from '../../common/services/activity-log.service';
import { StorageService } from '../../storage/storage.interface';
import type { RequestUser } from '../../common/permissions';
import { paginate, type PaginatedResult, type PaginationQueryDto } from '../../common/dto/pagination.dto';

/** What the editor may attach. Deliberately a small allowlist. */
const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
  'video/mp4', 'video/webm',
  'application/pdf',
]);

const MAX_BYTES = 25 * 1024 * 1024;

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly activityLog: ActivityLogService,
  ) {}

  /**
   * Stores an upload and records it.
   *
   * `visibility` decides far more than a flag suggests: public files get a CDN
   * URL the browser fetches directly, while private ones (a submission's
   * attachment before its fact-check is published) get no usable URL at all and
   * must be requested through `signedUrlFor` — the one case where media access
   * legitimately goes through this API.
   */
  async upload(
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number },
    options: { submissionId?: string; visibility?: 'public' | 'private' },
    user: RequestUser,
  ) {
    if (!file?.buffer?.length) throw new BadRequestException('No file provided');

    // Trusting the client's Content-Type is a known weakness — it's
    // caller-supplied and easily spoofed. Magic-byte sniffing belongs here
    // before real uploads go live; noted rather than silently assumed safe.
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported file type '${file.mimetype}'. Allowed: ${[...ALLOWED_MIME].join(', ')}`,
      );
    }
    if (file.size > MAX_BYTES) {
      throw new BadRequestException(`File exceeds the ${MAX_BYTES / 1024 / 1024}MB limit`);
    }

    // Anything attached to a submission is private until its fact-check
    // publishes — a reported photo may be someone's personal material, and
    // defaulting it to a public CDN URL would leak it the moment it's uploaded.
    const visibility = options.visibility ?? (options.submissionId ? 'private' : 'public');

    const stored = await this.storage.put({
      filename: file.originalname,
      contentType: file.mimetype,
      body: file.buffer,
      visibility,
      prefix: options.submissionId ? 'submissions' : 'content',
    });

    const media = await this.prisma.media.create({
      data: {
        url: stored.url,
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        submissionId: options.submissionId ?? null,
        uploadedById: user.id,
      },
    });

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'media_uploaded',
      entityType: 'Media',
      entityId: media.id,
      entityLabel: file.originalname,
      actor: user,
      after: { filename: file.originalname, sizeBytes: file.size, visibility },
    });

    return media;
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResult<unknown>> {
    const [items, total] = await Promise.all([
      this.prisma.media.findMany({
        skip: query.skip,
        take: query.take,
        orderBy: { createdAt: 'desc' },
        include: { uploadedBy: { select: { id: true, name: true } } },
      }),
      this.prisma.media.count(),
    ]);
    return paginate(items, total, query);
  }

  async findOne(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException('Media not found');
    return media;
  }

  /** Short-lived URL for a private file. */
  async signedUrlFor(id: string): Promise<{ url: string; expiresInSeconds: number }> {
    const media = await this.findOne(id);
    const key = this.keyFromUrl(media.url);
    const expiresInSeconds = 300;
    return { url: await this.storage.signedUrl(key, expiresInSeconds), expiresInSeconds };
  }

  async remove(id: string, user: RequestUser) {
    const media = await this.findOne(id);

    const usedBy = await this.prisma.factCheckMedia.count({ where: { mediaId: id } });
    if (usedBy > 0) {
      throw new BadRequestException(
        `This file is attached to ${usedBy} fact-check(s). Detach it before deleting.`,
      );
    }

    // Database row first: an orphaned object in storage is invisible and
    // cheap, whereas a row pointing at a deleted object renders as a broken
    // image on the public site.
    await this.prisma.media.delete({ where: { id } });
    await this.storage.delete(this.keyFromUrl(media.url));

    await this.activityLog.record({
      category: 'CONTENT',
      action: 'media_deleted',
      entityType: 'Media',
      entityId: id,
      entityLabel: media.filename,
      actor: user,
      before: { filename: media.filename, url: media.url },
    });
  }

  /**
   * Recovers the storage key from a stored URL.
   *
   * The key isn't persisted separately — it's derivable, and a second column
   * could drift out of sync with the URL actually being served. Both adapters
   * build URLs as `<base>/<key>` with key beginning `public/` or `private/`.
   */
  private keyFromUrl(url: string): string {
    const match = url.match(/(public|private)\/.+$/);
    if (!match) {
      throw new BadRequestException(`Cannot derive a storage key from URL: ${url}`);
    }
    return match[0];
  }
}
