import { Global, Logger, Module } from '@nestjs/common';
import { StorageService } from './storage.interface';
import { LocalDiskStorage } from './local-disk.storage';
import { SpacesStorage } from './spaces.storage';

/**
 * Picks the storage backend from configuration, not from a build flag.
 *
 * Spaces is used whenever its credentials are actually present; otherwise it
 * falls back to local disk so development and CI work with no bucket. The
 * choice is logged at startup — a silent fallback would let a misconfigured
 * production deploy quietly write uploads to a container filesystem that
 * disappears on the next restart.
 */
function createStorage(): StorageService {
  const logger = new Logger('StorageModule');
  const configured =
    process.env.SPACES_ENDPOINT &&
    process.env.SPACES_BUCKET &&
    process.env.SPACES_ACCESS_KEY_ID &&
    process.env.SPACES_SECRET_ACCESS_KEY;

  if (configured) {
    const storage = new SpacesStorage();
    logger.log(`Using ${storage.describe()}`);
    return storage;
  }

  const storage = new LocalDiskStorage();
  logger.warn(
    `SPACES_* not configured — using ${storage.describe()}. ` +
      'Uploads are NOT durable and are not served from a CDN.',
  );
  return storage;
}

@Global()
@Module({
  providers: [{ provide: StorageService, useFactory: createStorage }],
  exports: [StorageService],
})
export class StorageModule {}
