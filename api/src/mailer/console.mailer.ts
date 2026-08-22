import { Injectable, Logger } from '@nestjs/common';
import { MailerService, type OutboundEmail } from './mailer.interface';

/**
 * Development mailer: writes the message to the server log instead of sending.
 *
 * Deliberately logs the subject and recipient but not the full HTML body —
 * password-reset and confirmation links are credentials, and dumping them into
 * a shared log is how they leak. The link is logged separately and explicitly
 * by the flow that generates it, where that trade-off is a conscious one.
 */
@Injectable()
export class ConsoleMailer extends MailerService {
  private readonly logger = new Logger(ConsoleMailer.name);

  async send(email: OutboundEmail): Promise<void> {
    this.logger.log(`[not sent — console mailer] to=${email.to} subject="${email.subject}"`);
  }

  describe(): string {
    return 'console (no mail is actually sent)';
  }

  get isReal(): boolean {
    return false;
  }
}
