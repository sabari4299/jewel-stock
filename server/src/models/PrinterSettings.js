import mongoose from "mongoose";

const printerSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    brand: { type: String, default: "JEWEL STOCK", trim: true, maxlength: 36 },
    width: { type: Number, default: 90, min: 40, max: 120 },
    height: { type: Number, default: 15, min: 15, max: 80 },
    copies: { type: Number, default: 1, min: 1, max: 100 },
    bodyWidth: { type: Number, default: 65, min: 40, max: 90 },
    offsetX: { type: Number, default: 0, min: -5, max: 5 },
    offsetY: { type: Number, default: 0, min: -3, max: 3 }
  },
  { timestamps: true }
);

export default mongoose.model("PrinterSettings", printerSettingsSchema);
