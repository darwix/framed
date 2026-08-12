import { randomBytes } from 'crypto';

export function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = randomBytes(4).toString('hex').slice(0, 6);
  return `${base}-${suffix}`;
}

export function generateAdminToken(): string {
  return randomBytes(24).toString('base64url').slice(0, 32);
}
