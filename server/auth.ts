import crypto from 'crypto';
import type express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const PRIMARY_ADMIN_EMAIL = 'faridamzil48@gmail.com';

let cachedCerts: Record<string, string> | null = null;
let certsExpiresAtMs = 0;

function readFirebaseProjectId(): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(__dirname, '../firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      return parsed.projectId.trim();
    }
  } catch {
    // Fallback handled below
  }
  return '';
}

export function isAuthorizedAdminEmail(email: string, emailVerified: boolean): boolean {
  if (!emailVerified || typeof email !== 'string') return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < certsExpiresAtMs) {
    return cachedCerts;
  }
  const response = await fetch(GOOGLE_CERTS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.min(21600, Math.max(60, Number(maxAgeMatch[1]))) : 3600;
  cachedCerts = certs;
  certsExpiresAtMs = now + ttlSeconds * 1000;
  return certs;
}

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const parsed: unknown = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export async function verifyBearerFirebaseToken(
  req: express.Request,
): Promise<{ status: 'ok'; user: VerifiedFirebaseUser } | { status: 'missing' | 'invalid' }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return { status: 'missing' };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length > 8192) {
    return { status: 'invalid' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { status: 'invalid' };
  }

  const header = decodeBase64UrlJson(parts[0]);
  const payload = decodeBase64UrlJson(parts[1]);
  if (!header || !payload) {
    return { status: 'invalid' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { status: 'invalid' };
  }

  const projectId = readFirebaseProjectId();
  if (!projectId) {
    return { status: 'invalid' };
  }

  let certPem: string | undefined;
  try {
    const certs = await getGooglePublicCerts();
    certPem = certs[header.kid];
  } catch {
    return { status: 'invalid' };
  }
  if (!certPem) {
    return { status: 'invalid' };
  }

  let isValidSignature = false;
  try {
    const signatureBuffer = Buffer.from(
      parts[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parts[2].length / 4) * 4, '='),
      'base64',
    );
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    isValidSignature = verifier.verify(certPem, signatureBuffer);
  } catch {
    return { status: 'invalid' };
  }
  if (!isValidSignature) {
    return { status: 'invalid' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;
  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const sub = typeof payload.sub === 'string' ? payload.sub : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = payload.email_verified === true;

  if (
    !sub ||
    aud !== projectId ||
    iss !== `https://securetoken.google.com/${projectId}` ||
    exp <= nowSeconds ||
    iat > nowSeconds + 60
  ) {
    return { status: 'invalid' };
  }

  const isAdmin = isAuthorizedAdminEmail(email, emailVerified);

  return {
    status: 'ok',
    user: {
      uid: sub,
      email,
      emailVerified,
      isAdmin,
    },
  };
}
