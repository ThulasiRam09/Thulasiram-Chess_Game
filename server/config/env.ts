import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function clean(value?: string): string {
  if (!value) return '';
  let trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const renderExternalUrl = clean(process.env.RENDER_EXTERNAL_URL);
const clientUrl = clean(process.env.CLIENT_URL) || 'http://localhost:5173';

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: clean(process.env.NODE_ENV) || 'development',
  clientUrl,
  frontendUrl:
    clean(process.env.FRONTEND_URL) ||
    clean(process.env.CLIENT_URL) ||
    renderExternalUrl ||
    '',
  renderExternalUrl,
  jwtSecret: clean(process.env.JWT_SECRET) || 'chess_arena_dev_secret_key_change_in_prod',
  jwtExpiresIn: clean(process.env.JWT_EXPIRES_IN) || '90d',
  databaseUrl: clean(process.env.DATABASE_URL),
  googleClientId: clean(process.env.GOOGLE_CLIENT_ID),
  googleClientSecret: clean(process.env.GOOGLE_CLIENT_SECRET),
  googleCallbackUrl: clean(process.env.GOOGLE_CALLBACK_URL),
  emailProvider: clean(process.env.EMAIL_PROVIDER) || 'auto',
  emailFrom: clean(process.env.EMAIL_FROM),
  brevoApiKey: clean(process.env.BREVO_API_KEY),
  resendApiKey: clean(process.env.RESEND_API_KEY),
  sendgridApiKey: clean(process.env.SENDGRID_API_KEY),
  smtpHost: clean(process.env.SMTP_HOST),
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUsername: clean(process.env.SMTP_USERNAME),
  smtpPassword: clean(process.env.SMTP_PASSWORD),
};
