import mongoose, { Document, Schema } from 'mongoose';

export interface ICategory extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  defaultDepartment?: mongoose.Types.ObjectId | null;
  slaHours: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: [80, 'Category name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    defaultDepartment: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    slaHours: {
      type: Number,
      default: 72,
      min: [4, 'SLA must be at least 4 hours'],
      max: [720, 'SLA cannot exceed 720 hours'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Category = mongoose.model<ICategory>('Category', categorySchema);
