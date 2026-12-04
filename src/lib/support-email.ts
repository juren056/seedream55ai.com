import { z } from 'zod';

export const supportEmailFields = z.object({
  recipient: z
    .string()
    .trim()
    .email()
    .max(254)
    .refine((v) => !/[\r\n]/.test(v)),
  subject: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((v) => !/[\r\n\x00-\x1f\x7f]/.test(v)),
  body: z
    .string()
    .trim()
    .min(1)
    .max(20000)
    .refine((v) => !v.includes('\0')),
});
export const sendSupportEmailSchema = supportEmailFields.extend({
  requestId: z.string().uuid(),
});
export type SupportEmailStatus =
  | 'queued'
  | 'skipped'
  | 'sending'
  | 'accepted'
  | 'failed'
  | 'unknown';
export interface SupportEmailRecord {
  id: string;
  actorEmail: string;
  recipient: string;
  sender: string;
  subject: string;
  body?: string;
  status: SupportEmailStatus;
  providerId: string | null;
  errorCode: string | null;
  createdAt: string;
  completedAt: string | null;
}
export interface SupportEmailList {
  items: SupportEmailRecord[];
  total: number;
  sender: string;
  configured: boolean;
}
