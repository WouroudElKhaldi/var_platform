import { createHash, randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import {
  StorageService,
  type PutFileOptions,
  type StoredFile,
} from './storage.interface';

/**
 * Development storage backend: writes to a folder on disk and serves files
 * back through the API.
 *
 * This exists so media-dependent modules can be built and tested before real
 * DigitalOcean Spaces credentials are available. It is NOT how production
 * works — architecture.md requires public media to be served straight from the
 * Spaces CDN, never proxied through this API. SpacesStorage does that; this
 * one deliberately does the "wrong" thing because it's the only option without
 * a bucket.
 */
@Injectable()
export class LocalDiskStorage extends StorageService {
  private readonly logger = new Logger(LocalDiskStorage.name);
  private readonly root = process.env.LOCAL_STORAGE_DIR ?? './storage-dev';
  private readonly publicBase =
    process.env.LOCAL_STORAGE_PUBLIC_BASE ?? '/api/v1/media/file';

  async put(options: PutFileOptions): Promise<StoredFile> {
    const key = this.buildKey(options);
    const target = join(this.root, key);

    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, options.body);

    return {
      key,
      url: `${this.publicBase}/${key}`,
      size: options.body.byteLength,
      contentType: options.contentType,
    };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(join(this.root, key));
    } catch (error) {
      // Deleting an already-absent file is the desired end state, not an error.
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code !== 'ENOENT') throw error;
      this.logger.warn(`delete() on missing key: ${key}`);
    }
  }

  /**
   * No real signing locally — there's no bucket to sign against. Returns the
   * plain path so private-media code paths are exercisable in development,
   * while being clear this provides no actual access control.
   */
  async signedUrl(key: string): Promise<string> {
    return `${this.publicBase}/${key}`;
  }

  describe(): string {
    return `local-disk (${this.root})`;
  }

  /**
   * Content-hashed name, matching the production rule: a replaced image becomes
   * a new URL rather than overwriting an existing one, so there is never any
   * cache to invalidate. Keeping the same scheme in both backends means the
   * behaviour doesn't change when the credentials land.
   */
  private buildKey(options: PutFileOptions): string {
    const hash = createHash('sha256')
      .update(options.body)
      .digest('hex')
      .slice(0, 16);
    const ext = extname(options.filename) || '';
    const scope = options.visibility === 'private' ? 'private' : 'public';
    return `${scope}/${options.prefix}/${hash}-${randomUUID().slice(0, 8)}${ext}`;
  }
}
