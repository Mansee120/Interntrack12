import mongoose from 'mongoose';

export const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    jobUrl: { type: String, trim: true, maxlength: 500, default: '' },
    salary: { type: String, trim: true, maxlength: 60, default: '' },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    appliedDate: { type: Date, default: Date.now },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.user;
        return ret;
      },
    },
  }
);

applicationSchema.index({ user: 1, appliedDate: -1 });

export default mongoose.model('Application', applicationSchema);
