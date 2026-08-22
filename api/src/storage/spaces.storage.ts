import { createHash, randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { Injectable } from '@nestjs/common';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  StorageService,
  type PutFileOptions,
  type StoredFile,
} from './storage.interface';

/**
 * Production storage backend: DigitalOcean Spaces via its S3-compatible API.
 *
 * The S3 client is only the protocol — the endpoint points at Spaces, never at
 * AWS, per the stack's explicit constraint.
 *
 * Public objects get a 30-day Cache-Control and a content-hashed filename, so a
 * replaced image becomes a new URL instead of overwriting an old one. That's
 * what makes cache invalidation unnecessary: there is never a stale URL to
 * purge, because URLs are never reused.
 */
@Injectable()
export class SpacesStorage extends StorageService {
  private readonly client: S3Client;
  private readonly bucket = process.env.SPACES_BUCKET!;
  private readonly cdnBase =
    process.env.SPACES_CDN_BASE ??
    `https://${process.env.SPACES_BUCKET}.${(process.env.SPACES_ENDPOINT ?? '').replace(/^https?:\/\//, '')}`;

  constructor() {
    super();
    this.client = new S3Client({
      endpoint: process.env.SPACES_ENDPOINT,
      region: process.env.SPACES_REGION ?? 'us-east-1',
      credentials: {
        accessKeyId: process.env.SPACES_ACCESS_KEY_ID!,
        secretAccessKey: process.env.SPACES_SECRET_ACCESS_KEY!,
      },
    });
  }

  async put(options: PutFileOptions): Promise<StoredFile> {
    const key = this.buildKey(options);
    const isPublic = options.visibility === 'public';

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: options.body,
        ContentType: options.contentType,
        ACL: isPublic ? 'public-read' : 'private',
        // Safe precisely because filenames are content-hashed and never reused.
        CacheControl: isPublic ? 'public, max-age=2592000, immutable' : 'private, no-store',
      }),
    );

    return {
      key,
      // Public files are handed to the browser as a direct CDN URL. Private
      // ones get no usable url here — callers must request a signed one, which
      // is the only case where media access goes through this API.
      url: isPublic ? `${this.cdnBase}/${key}` : '',
      size: options.body.byteLength,
      contentType: options.contentType,
    };
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async signedUrl(key: string, expiresInSeconds = 300): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: expiresInSeconds },
    );
  }

  describe(): string {
    return `digitalocean-spaces (${this.bucket})`;
  }

  private buildKey(options: PutFileOptions): string {
    const hash = createHash('sha256').update(options.body).digest('hex').slice(0, 16);
    const ext = extname(options.filename) || '';
    const scope = options.visibility === 'private' ? 'private' : 'public';
    return `${scope}/${options.prefix}/${hash}-${randomUUID().slice(0, 8)}${ext}`;
  }
}
