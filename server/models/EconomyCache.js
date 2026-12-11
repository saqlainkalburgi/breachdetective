import mongoose from 'mongoose';

const economyCacheSchema = new mongoose.Schema(
  {
    cacheKey: { type: String, required: true, unique: true },
    source: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    cachedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const EconomyCache =
  mongoose.models.EconomyCache || mongoose.model('EconomyCache', economyCacheSchema);
