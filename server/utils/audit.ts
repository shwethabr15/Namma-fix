import mongoose from 'mongoose';
import { ActivityLog } from '../models/ActivityLog.ts';
import { Notification } from '../models/Notification.ts';

export async function recordActivity(params: {
  userId: mongoose.Types.ObjectId;
  action: string;
  details?: string;
  complaintId?: mongoose.Types.ObjectId | null;
  complaintCode?: string;
}): Promise<void> {
  try {
    await ActivityLog.create({
      userId: params.userId,
      action: params.action,
      details: params.details || '',
      complaintId: params.complaintId || null,
      complaintCode: params.complaintCode || '',
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record activity:', err);
  }
}

export async function createNotification(params: {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  complaintId?: mongoose.Types.ObjectId | null;
  complaintCode?: string;
}): Promise<void> {
  try {
    await Notification.create({
      userId: params.userId,
      title: params.title,
      message: params.message,
      complaintId: params.complaintId || null,
      complaintCode: params.complaintCode || '',
      isRead: false,
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err);
  }
}
