import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { loadAndValidateEnv } from '@domate/config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly env = loadAndValidateEnv();

  constructor() {
    this.initTransporter();
  }

  private initTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: this.env.SMTP_HOST,
        port: this.env.SMTP_PORT,
        secure: this.env.SMTP_SECURE,
        auth: this.env.SMTP_USER
          ? {
              user: this.env.SMTP_USER,
              pass: this.env.SMTP_PASS,
            }
          : undefined,
      });
      this.logger.log(`SMTP transporter initialized (${this.env.SMTP_HOST}:${this.env.SMTP_PORT})`);
    } catch (err) {
      this.logger.error('Failed to initialize SMTP transporter', err);
    }
  }

  async sendPasswordResetOtp(email: string, otp: string): Promise<boolean> {
    const subject = `[Do.mate] Your Password Reset OTP: ${otp}`;
    const html = `
      <div style="font-family: sans-serif; max-width: 500px; margin: auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px;">
        <h2 style="color: #3b82f6;">Do.mate Password Reset</h2>
        <p>You requested a password reset. Use the following 6-digit OTP code to complete the request:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; background: #f3f4f6; padding: 15px; text-align: center; border-radius: 6px; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 13px;">This code will expire in 10 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `;

    return this.sendMail(email, subject, html);
  }

  async sendMail(to: string, subject: string, html: string): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(`Email not sent to ${to}: Transporter not ready`);
      return false;
    }

    try {
      await this.transporter.sendMail({
        from: this.env.SMTP_FROM,
        to,
        subject,
        html,
      });
      this.logger.log(`Email successfully sent to ${to} [${subject}]`);
      return true;
    } catch (err) {
      this.logger.error(`Error sending email to ${to}`, err);
      return false;
    }
  }
}
