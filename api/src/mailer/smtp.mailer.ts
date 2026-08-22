import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { MailerService, type OutboundEmail } from './mailer.interface';

/** Production mailer: real SMTP via nodemailer. */
@Injectable()
export class SmtpMailer extends MailerService {
  private readonly logger = new Logger(SmtpMailer.name);
  private readonly transporter: Transporter;
  private readonly from = process.env.SMTP_FROM ?? 'VAR <noreply@var.org>';

  constructor() {
    super();
    const port = Number(process.env.SMTP_PORT ?? 587);
    this.transporter = createTransport({
      host: process.env.SMTP_HOST,
      port,
      // 465 is implicit TLS; 587 negotiates STARTTLS after connecting.
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  }

  async send(email: OutboundEmail): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text ?? stripHtml(email.html),
      });
    } catch (error) {
      // Swallowed by design — see MailerService's contract. A failed
      // notification must not roll back the publish/registration that caused it.
      this.logger.error(
        `Failed to send "${email.subject}" to ${email.to}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  describe(): string {
    return `smtp (${process.env.SMTP_HOST}:${process.env.SMTP_PORT ?? 587})`;
  }

  get isReal(): boolean {
    return true;
  }
}

/** Crude text fallback — real templates supply their own text part. */
function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
