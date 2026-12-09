import mongoose from 'mongoose';

const remediationStepSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    priority: { type: String, enum: ['critical', 'high', 'recommended'], default: 'high' },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const watchlistEntrySchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    label: {
      type: String,
      default: 'Monitored Account',
      trim: true,
    },
    status: {
      type: String,
      enum: ['clean', 'breached', 'pending'],
      default: 'pending',
    },
    breachCount: {
      type: Number,
      default: 0,
    },
    pasteCount: {
      type: Number,
      default: 0,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    severity: {
      type: String,
      enum: ['safe', 'low', 'medium', 'high', 'critical'],
      default: 'safe',
    },
    breachNames: {
      type: [String],
      default: [],
    },
    remediationSteps: {
      type: [remediationStepSchema],
      default: [],
    },
    mode: {
      type: String,
      enum: ['live', 'test-live', 'domain-live', 'demo'],
      default: 'live',
    },
    lastCheckedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export const WatchlistEntry =
  mongoose.models.WatchlistEntry || mongoose.model('WatchlistEntry', watchlistEntrySchema);
