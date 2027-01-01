import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { recordEmailDeliveryEvent } from '../models/userModel.js';

export type EmailProviderMode = 'brevo' | 'resend' | 'sendgrid' | 'smtp' | 'none';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function resolveEmailProvider(): EmailProviderMode {
  const raw = env.emailProvider.toLowerCase();
  if (raw === 'brevo' || raw === 'resend' || raw === 'sendgrid' || raw === 'smtp' || raw === 'none') {
    return raw;
  }
  if (env.brevoApiKey) return 'brevo';
  if (env.resendApiKey) return 'resend';
  if (env.sendgridApiKey) return 'sendgrid';
  if (env.smtpHost) return 'smtp';
  return 'none';
}

export function isEmailConfigured(): boolean {
  return resolveEmailProvider() !== 'none';
}

function resolveFromAddress(mode: EmailProviderMode): string {
  if (env.emailFrom) return env.emailFrom;
  if (mode === 'brevo' && env.smtpUsername) return `Chess Arena <${env.smtpUsername}>`;
  if (mode === 'resend') return 'Chess Arena <onboarding@resend.dev>';
  if (mode === 'smtp' && env.smtpUsername) return `Chess Arena <${env.smtpUsername}>`;
  return 'noreply@chess-arena.com';
}

function parseFromHeader(sender: string): { name: string; email: string } {
  const match = sender.match(/^(.*?)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^"|"$/g, '') || 'Chess Arena',
      email: match[2].trim(),
    };
  }
  return { name: 'Chess Arena', email: sender.trim() };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapLayout(params: {
  badge: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote: string;
}): string {
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:28px 0;">
           <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:linear-gradient(135deg,#8B5CF6,#38BDF8);color:#FFFFFF;font-weight:700;font-size:14px;text-decoration:none;padding:13px 28px;border-radius:999px;">
             ${escapeHtml(params.ctaLabel)}
           </a>
         </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:24px;background-color:#080B14;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#E2E8F0;">
  <div style="max-width:580px;margin:0 auto;background:#0F172A;border-radius:20px;overflow:hidden;border:1px solid rgba(255,255,255,0.12);box-shadow:0 20px 50px rgba(0,0,0,0.5);">
    <div style="background:linear-gradient(135deg,#1E1B4B 0%,#0F172A 100%);padding:28px 32px;border-bottom:3px solid #8B5CF6;">
      <div style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.45);color:#7DD3FC;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">${escapeHtml(params.badge)}</div>
      <h1 style="margin:14px 0 4px;font-size:24px;font-weight:800;color:#FFFFFF;">CHESS <span style="color:#38BDF8;">ARENA</span></h1>
      <p style="margin:0;font-size:12px;color:#94A3B8;">Think Ahead. Play Smart.</p>
    </div>
    <div style="padding:32px;">
      <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#FFFFFF;">${escapeHtml(params.heading)}</h2>
      <div style="font-size:14px;line-height:1.65;color:#CBD5E1;">${params.bodyHtml}</div>
      ${ctaBlock}
      <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:#94A3B8;">${escapeHtml(params.footerNote)}</p>
    </div>
  </div>
</body>
</html>`;
}

export function buildWelcomeEmail(params: {
  displayName: string;
  username: string;
  frontendUrl: string;
}): { subject: string; html: string } {
  const baseUrl = params.frontendUrl.replace(/\/+$/, '');
  const bodyHtml = `
    <p style="margin:0 0 12px;">Hi <strong style="color:#FFFFFF;">${escapeHtml(params.displayName)}</strong> (@${escapeHtml(params.username)}),</p>
    <p style="margin:0 0 16px;">Your Chess Arena account is live and ready for action. Your starting rating is <strong style="color:#38BDF8;">1200 ELO</strong>.</p>
    <div style="background:rgba(255,255,255,0.04);border-left:4px solid #38BDF8;padding:14px 16px;border-radius:10px;margin:16px 0;">
      <p style="margin:0 0 8px;color:#FFFFFF;font-weight:700;">Quick Start Guide</p>
      <ul style="margin:0;padding-left:18px;color:#CBD5E1;">
        <li style="margin-bottom:4px;"><strong style="color:#F8FAFC;">Play vs Stockfish AI:</strong> 5 difficulty levels from Beginner to Expert.</li>
        <li style="margin-bottom:4px;"><strong style="color:#F8FAFC;">Private Friend Rooms:</strong> Share a 6-character code with live chat &amp; 3 undos per player.</li>
        <li style="margin-bottom:4px;"><strong style="color:#F8FAFC;">Custom Themes &amp; Replays:</strong> Save your board colors and review every finished match.</li>
      </ul>
    </div>`;

  return {
    subject: 'Welcome to Chess Arena!',
    html: wrapLayout({
      badge: 'Onboarding Pass',
      heading: 'Welcome to Chess Arena!',
      bodyHtml,
      ctaLabel: 'Start Your First Match',
      ctaUrl: `${baseUrl}/play`,
      footerNote: 'You are receiving this email because you created an account on Chess Arena.',
    }),
  };
}

export function buildSignInAlertEmail(params: {
  displayName: string;
  methodLabel: string;
  frontendUrl: string;
}): { subject: string; html: string } {
  const baseUrl = params.frontendUrl.replace(/\/+$/, '');
  const bodyHtml = `
    <p style="margin:0 0 12px;">Hi <strong style="color:#FFFFFF;">${escapeHtml(params.displayName)}</strong>,</p>
    <p style="margin:0 0 12px;">You just signed in to Chess Arena using <strong style="color:#38BDF8;">${escapeHtml(params.methodLabel)}</strong>.</p>
    <p style="margin:0;font-size:12px;color:#94A3B8;">If this wasn't you, please review your account activity.</p>`;

  return {
    subject: 'Signed in to Chess Arena',
    html: wrapLayout({
      badge: 'Sign-In Confirmation',
      heading: 'Welcome Back to the Board!',
      bodyHtml,
      ctaLabel: 'Open Your Profile',
      ctaUrl: `${baseUrl}/profile`,
      footerNote: 'Chess Arena Account Notification',
    }),
  };
}

async function sendViaBrevo(params: {
  sender: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      'api-key': env.brevoApiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: parseFromHeader(params.sender),
      to: [{ email: params.to }],
      subject: params.subject,
      htmlContent: params.html,
    }),
  });
  if (!resp.ok) {
    const body = (await resp.text().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 220);
    throw new Error(`Brevo API returned status ${resp.status}: ${body || '(empty response)'}`);
  }
}

async function sendViaResend(params: {
  sender: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.sender,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!resp.ok) {
    const body = (await resp.text().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 220);
    throw new Error(`Resend API returned status ${resp.status}: ${body || '(empty response)'}`);
  }
}

async function sendViaSendGrid(params: {
  sender: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const parsedFrom = parseFromHeader(params.sender);
  const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${env.sendgridApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: params.to }] }],
      from: { email: parsedFrom.email, name: parsedFrom.name },
      subject: params.subject,
      content: [{ type: 'text/html', value: params.html }],
    }),
  });
  if (!resp.ok) {
    const body = (await resp.text().catch(() => '')).replace(/\s+/g, ' ').trim().slice(0, 220);
    throw new Error(`SendGrid API returned status ${resp.status}: ${body || '(empty response)'}`);
  }
}

async function sendViaSmtp(params: {
  sender: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 8000,
    auth:
      env.smtpUsername && env.smtpPassword
        ? { user: env.smtpUsername, pass: env.smtpPassword }
        : undefined,
  });

  await transporter.sendMail({
    from: params.sender,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
}

export async function sendEmailNow(params: {
  to: string;
  subject: string;
  html: string;
  templateType: string;
}): Promise<boolean> {
  const recipient = (params.to || '').trim().toLowerCase();
  if (!EMAIL_PATTERN.test(recipient)) {
    console.warn(`[Email] Skipped ${params.templateType} due to invalid recipient address.`);
    return false;
  }

  const mode = resolveEmailProvider();
  const sender = resolveFromAddress(mode);

  try {
    if (mode === 'brevo') {
      if (!env.brevoApiKey) {
        await recordEmailDeliveryEvent({
          recipient,
          templateType: params.templateType,
          provider: 'BREVO',
          status: 'SKIPPED_UNCONFIGURED',
          errorMessage: 'BREVO_API_KEY not set',
        });
        return false;
      }
      await sendViaBrevo({ sender, to: recipient, subject: params.subject, html: params.html });
      await recordEmailDeliveryEvent({
        recipient,
        templateType: params.templateType,
        provider: 'BREVO',
        status: 'SENT',
      });
      return true;
    }

    if (mode === 'resend') {
      if (!env.resendApiKey) {
        await recordEmailDeliveryEvent({
          recipient,
          templateType: params.templateType,
          provider: 'RESEND',
          status: 'SKIPPED_UNCONFIGURED',
          errorMessage: 'RESEND_API_KEY not set',
        });
        return false;
      }
      await sendViaResend({ sender, to: recipient, subject: params.subject, html: params.html });
      await recordEmailDeliveryEvent({
        recipient,
        templateType: params.templateType,
        provider: 'RESEND',
        status: 'SENT',
      });
      return true;
    }

    if (mode === 'sendgrid') {
      if (!env.sendgridApiKey) {
        await recordEmailDeliveryEvent({
          recipient,
          templateType: params.templateType,
          provider: 'SENDGRID',
          status: 'SKIPPED_UNCONFIGURED',
          errorMessage: 'SENDGRID_API_KEY not set',
        });
        return false;
      }
      await sendViaSendGrid({ sender, to: recipient, subject: params.subject, html: params.html });
      await recordEmailDeliveryEvent({
        recipient,
        templateType: params.templateType,
        provider: 'SENDGRID',
        status: 'SENT',
      });
      return true;
    }

    if (mode === 'smtp') {
      await sendViaSmtp({ sender, to: recipient, subject: params.subject, html: params.html });
      await recordEmailDeliveryEvent({
        recipient,
        templateType: params.templateType,
        provider: 'SMTP',
        status: 'SENT',
      });
      return true;
    }

    await recordEmailDeliveryEvent({
      recipient,
      templateType: params.templateType,
      provider: 'NONE',
      status: 'SKIPPED_UNCONFIGURED',
      errorMessage: 'Configure EMAIL_PROVIDER (resend|sendgrid|smtp) for live delivery',
    });
    return false;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[Email] Failed to deliver ${params.templateType} via ${mode} to ${recipient}:`, message);
    await recordEmailDeliveryEvent({
      recipient,
      templateType: params.templateType,
      provider: mode.toUpperCase(),
      status: 'FAILED',
      errorMessage: message,
    });
    return false;
  }
}

export function sendEmailAsync(params: {
  to: string;
  subject: string;
  html: string;
  templateType: string;
}): void {
  void sendEmailNow(params).catch(() => undefined);
}

export async function sendEmailWithTimeout(
  params: {
    to: string;
    subject: string;
    html: string;
    templateType: string;
  },
  timeoutMs = 4500
): Promise<boolean> {
  const sendPromise = sendEmailNow(params).catch(() => false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  try {
    return await Promise.race([sendPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
