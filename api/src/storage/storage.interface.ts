export interface StoredFile {
  /** Storage key (path within the bucket). Stable identifier for the file. */
  key: string;
  /**
   * URL to hand the browser. For public files this is a CDN URL served
   * directly by Spaces — architecture.md is explicit that published media must
   * never be proxied through this API.
   */
  url: string;
  size: number;
  contentType: string;
}

export interface PutFileOptions {
  /** Original filename, used only to derive an extension. */
  filename: string;
  contentType: string;
  body: Buffer;
  /**
   * 'public' files go to the CDN with a long cache lifetime and a
   * content-hashed name. 'private' files (a submission's attachment before its
   * fact-check is published, a registrant's upload) are never public — they're
   * reached through short-lived signed URLs instead.
   */
  visibility: 'public' | 'private';
  /** Logical folder, e.g. 'fact-checks' or 'submissions'. */
  prefix: string;
}

/**
 * Storage contract. Two implementations exist — local disk for development and
 * DigitalOcean Spaces for real deployments — so the missing SPACES_* credentials
 * never block the modules that need to store a file. Swapping is configuration,
 * not code.
 */
export abstract class StorageService {
  abstract put(options: PutFileOptions): Promise<StoredFile>;
  abstract delete(key: string): Promise<void>;
  /** Short-lived URL for a private file. Public files use their CDN url directly. */
  abstract signedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  /** Names the active backend, so /health and startup logs can say which is in use. */
  abstract describe(): string;
}
