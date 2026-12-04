import { z } from 'zod';

import type { SystemNotice } from './system-notifications';

export const sendNotificationSchema = z.object({
  requestId: z.string().uuid(),
  recipientId: z.string().min(1).max(191),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
});
export const notificationActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('read') }),
  z.object({ action: z.literal('acknowledge') }),
  z.object({
    action: z.literal('appeal'),
    content: z.string().trim().min(10).max(5000),
  }),
]);
export type NotificationView = Partial<SystemNotice> & {
  id: string;
  recipientId: string;
  senderId: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  acknowledgedAt: string | null;
  appealTicketId: string | null;
  senderName?: string | null;
};
export type NotificationList = {
  items: NotificationView[];
  total: number;
  unread: number;
};
