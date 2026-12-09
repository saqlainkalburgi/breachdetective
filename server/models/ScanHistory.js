import mongoose from 'mongoose';

const scanHistorySchema = new mongoose.Schema(
  {
    scanType: {
      type: String,
      enum: ['email', 'password', 'domain'],
      required: true,
    },
    targetLabel: {
      type: String,
      required: true,
      trim: true,
    },
    breachCount: {
      type: Number,
      default: 0,
    },
    pasteCount: {
      type: Number,
      default: 0,
    },
    pwnedOccurrences: {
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
    mode: {
      type: String,
      enum: ['live', 'test-live', 'domain-live', 'demo'],
      default: 'live',
    },
    exposedClasses: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const ScanHistory =
  mongoose.models.ScanHistory || mongoose.model('ScanHistory', scanHistorySchema);
