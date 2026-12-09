import mongoose, { Document, Schema } from 'mongoose';

export interface IActivityLog extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  action: string;
  details?: string;
  complaintId?: mongoose.Types.ObjectId | null;
  complaintCode?: string;
  timestamp: Date;
}

const activityLogSchema = new Schema<IActivityLog>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  action: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  details: {
    type: String,
    trim: true,
    default: '',
    maxlength: 500,
  },
  complaintId: {
    type: Schema.Types.ObjectId,
    ref: 'Complaint',
    default: null,
    index: true,
  },
  complaintCode: {
    type: String,
    default: '',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

activityLogSchema.index({ timestamp: -1 });

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
