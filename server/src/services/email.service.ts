import { sendMail } from '../config/mailer.js';
import { env } from '../config/env.js';

const brand = '#6366f1';

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f8;font-family:Inter,Arial,sans-serif;padding:24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:32px auto;background:#fff;border:1px solid #ececf1;border-radius:16px;overflow:hidden">
      <tr><td style="padding:28px;border-bottom:1px solid #f0f0f5">
        <span style="font-weight:800;font-size:20px;color:#111">Life<span style="color:${brand}">OS</span></span>
      </td></tr>
      <tr><td style="padding:32px 28px;color:#17171c">
        <h1 style="font-size:20px;margin:0 0 12px;color:#111">${title}</h1>
        ${bodyHtml}
      </td></tr>
      <tr><td style="padding:16px 28px;background:#fafafc;font-size:12px;color:#8a8a93">
        LifeOS · Premium productivity & CRM workspace
      </td></tr>
    </table></body></html>`;
}

function button(url: string, label: string): string {
  return `<p style="margin:24px 0 8px"><a href="${url}" style="display:inline-block;padding:12px 24px;background:${brand};color:#fff;text-decoration:none;border-radius:10px;font-weight:600">${label}</a></p>`;
}

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const url = `${env.CLIENT_URL}/verify-email?token=${token}`;
  await sendMail(
    to,
    'Verify your LifeOS account',
    shell(
      'Confirm your email',
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.7">Welcome to LifeOS. Please confirm your email address to activate your account. This link expires in 24 hours.</p>
      ${button(url, 'Verify email')}
      <p style="font-size:12px;color:#8a8a93;margin-top:20px">If the button doesn't work, paste this URL in your browser:<br/><code style="word-break:break-all">${url}</code></p>`,
    ),
  );
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const url = `${env.CLIENT_URL}/reset-password?token=${token}`;
  await sendMail(
    to,
    'Reset your LifeOS password',
    shell(
      'Reset your password',
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.7">We received a request to reset your LifeOS password. Click below to choose a new one. This link expires in 60 minutes.</p>
      ${button(url, 'Reset password')}
      <p style="font-size:12px;color:#8a8a93;margin-top:20px">If you didn't request this, you can safely ignore this email.</p>`,
    ),
  );
}