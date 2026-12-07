import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config/env';

/**
 * Feature-specific mail sender (security rule 35): recipients always come from the user record
 * on the server, never from the request. Codes are never logged (rule 37).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.port === 465,
      auth: config.mail.user ? { user: config.mail.user, pass: config.mail.password } : undefined,
    });
  }

  async sendPasswordResetCode(to: string, username: string, code: string, ttlMinutes: number): Promise<void> {
    await this.send(
      to,
      'Your password reset code',
      `Hi ${username},\n\nYour password reset code is: ${code}\n\n` +
        `It expires in ${ttlMinutes} minutes and can be used once. ` +
        `If you did not ask to reset your password, you can ignore this email.\n`,
    );
  }

  async sendPasswordChangedNotice(to: string, username: string): Promise<void> {
    await this.send(
      to,
      'Your password was changed',
      `Hi ${username},\n\nThe password for your account was just changed and all other sessions were signed out.\n` +
        `If this wasn't you, reset your password immediately.\n`,
    );
  }

  /** Sent when someone tries to sign up with an email that already has an account. */
  async sendSignupAttemptNotice(to: string, username: string): Promise<void> {
    await this.send(
      to,
      'Sign-up attempt with your email',
      `Hi ${username},\n\nSomeone tried to create a new account with this email address. ` +
        `You already have an account, so nothing was changed. ` +
        `If you forgot your password, use "Forgot password" on the login page.\n`,
    );
  }

  private async send(to: string, subject: string, text: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: config.mail.from, to, subject, text });
      this.logger.log(`Mail sent: ${subject}`);
    } catch (err) {
      // Log the failure type only: no recipient, body or code.
      this.logger.error(`Mail delivery failed (${subject}): ${(err as Error).name}`);
    }
  }
}
