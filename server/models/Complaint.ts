import mongoose, { Document, Schema } from 'mongoose';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ComplaintStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface IComplaintRemark {
  text: string;
  status: ComplaintStatus;
  updatedBy: mongoose.Types.ObjectId;
  updatedByName: string;
  updatedByRole: string;
  createdAt: Date;
}

export interface IComplaint extends Document {
  _id: mongoose.Types.ObjectId;
  complaintId: string;
  citizenId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: string;
  priority: ComplaintPriority;
  location: string;
  area: string;
  images: string[];
  assignedDepartment?: mongoose.Types.ObjectId | null;
  assignedOfficial?: mongoose.Types.ObjectId | null;
  status: ComplaintStatus;
  remarks: IComplaintRemark[];
  rejectionReason?: string;
  resolutionEvidence: string[];
  resolvedAt?: Date | null;
  dueAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const remarkSchema = new Schema<IComplaintRemark>(
  {
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['Submitted', 'Acknowledged', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
      required: true,
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedByName: { type: String, required: true },
    updatedByRole: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new Schema<IComplaint>(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    citizenId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Street address or landmark is required'],
      trim: true,
      maxlength: [250, 'Location cannot exceed 250 characters'],
    },
    area: {
      type: String,
      required: [true, 'Bangalore area/ward is required'],
      trim: true,
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    assignedDepartment: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    assignedOfficial: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['Submitted', 'Acknowledged', 'Assigned', 'In Progress', 'Resolved', 'Rejected'],
      default: 'Submitted',
      index: true,
    },
    remarks: {
      type: [remarkSchema],
      default: [],
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    resolutionEvidence: {
      type: [String],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    dueAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ area: 1, category: 1, status: 1 });
complaintSchema.index({ assignedDepartment: 1, status: 1 });

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema);
