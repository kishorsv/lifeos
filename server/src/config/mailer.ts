import nodemailer from 'nodemailer';
import { env } from './env.js';

let transporter: nodemailer.Transporter | null = null;

if (env.MAIL_ENABLED && env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
      : undefined,
  });
}

/**
 * Sends an email. When SMTP is not configured (MAIL_ENABLED=false) the message
 * is printed to stdout in development so you can copy the token URL into a
 * browser. Plug in real SMTP credentials to send real email.
 */
export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  if (transporter) {
    await transporter.sendMail({ from: env.SMTP_FROM, to, subject, html });
    return;
  }
  console.log(`\n📧 [Mail transport disabled] would send to ${to}`);
  console.log(`   Subject: ${subject}`);
  console.log(`${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n`);
}