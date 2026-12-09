import mongoose from 'mongoose';

const breachCatalogSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, unique: true },
    Title: { type: String, required: true },
    Domain: { type: String, default: '' },
    Industry: { type: String, default: '' },
    BreachDate: { type: String, default: '' },
    AddedDate: { type: String, default: '' },
    ModifiedDate: { type: String, default: '' },
    PwnCount: { type: Number, default: 0 },
    Description: { type: String, default: '' },
    LogoPath: { type: String, default: '' },
    PasswordRisk: { type: String, default: 'unknown' },
    DataClasses: { type: [String], default: [] },
    IsVerified: { type: Boolean, default: true },
    IsSensitive: { type: Boolean, default: false },
    cachedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const BreachCatalog =
  mongoose.models.BreachCatalog || mongoose.model('BreachCatalog', breachCatalogSchema);
