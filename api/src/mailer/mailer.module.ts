import { Global, Logger, Module } from '@nestjs/common';
import { MailerService } from './mailer.interface';
import { ConsoleMailer } from './console.mailer';
import { SmtpMailer } from './smtp.mailer';

/**
 * Picks the mail backend from configuration. SMTP when its credentials are
 * present, console logging otherwise — and says which at startup, so nobody
 * mistakes a quiet development run for working email.
 */
function createMailer(): MailerService {
  const logger = new Logger('MailerModule');
  const configured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD;

  if (configured) {
    const mailer = new SmtpMailer();
    logger.log(`Using ${mailer.describe()}`);
    return mailer;
  }

  const mailer = new ConsoleMailer();
  logger.warn(`SMTP_* not configured — using ${mailer.describe()}.`);
  return mailer;
}

@Global()
@Module({
  providers: [{ provide: MailerService, useFactory: createMailer }],
  exports: [MailerService],
})
export class MailerModule {}
