export interface OutboundEmail {
  to: string;
  subject: string;
  /** Rendered HTML body. Templating lives in EmailModule, not here. */
  html: string;
  /** Plain-text alternative. Generated from html when omitted. */
  text?: string;
}

/**
 * Mail contract. Two implementations — a console logger for development and
 * SMTP for real deployments — so modules that send mail (password reset,
 * newsletter confirmation, workshop registration) can be built and tested
 * before SMTP_* credentials exist.
 *
 * Sending is fire-and-forget from the caller's perspective: a failed email must
 * never roll back the action that triggered it. Failures are logged and, once
 * EmailModule exists, recorded in the email log table.
 */
export abstract class MailerService {
  abstract send(email: OutboundEmail): Promise<void>;
  /** Names the active backend, for startup logs and /health. */
  abstract describe(): string;
  /** False when mail is only being logged, so callers can be honest in the UI. */
  abstract get isReal(): boolean;
}
