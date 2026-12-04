import { createHmac } from 'node:crypto';

export const TRIAL_DAILY_GRANTS = 20;
export const TRIAL_DAILY_TASKS = -1;
export const TRIAL_DAILY_CREDITS = 1000;
export const TRIAL_SOURCE_GRANTS = 2;

export function trialEmailIdentity(email: string) {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf('@');
  if (at <= 0) return '';
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return `${local.split('+')[0].replaceAll('.', '')}@gmail.com`;
  }
  return normalized;
}

export function trialIdentityHash(identity: string, secret: string) {
  if (!identity || !secret) return '';
  return createHmac('sha256', secret)
    .update(`trial:v1:${identity}`)
    .digest('hex');
}

export function trialWindow(now = new Date()) {
  return now.toISOString().slice(0, 10);
}
