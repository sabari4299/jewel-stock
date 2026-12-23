import mongoose from "mongoose";

const tagSchema = new mongoose.Schema(
  {
    tagNo: {
      type: String,
      required: [true, "Tag number is required"],
      unique: true,
      trim: true,
      uppercase: true
    },
    product: {
      type: String,
      required: [true, "Product name is required"],
      trim: true
    },
    metal: {
      type: String,
      enum: ["Gold", "Silver"],
      required: true
    },
    gross: {
      type: Number,
      required: true,
      min: [0.001, "Gross weight must be greater than zero"]
    },
    net: {
      type: Number,
      required: true,
      min: [0.001, "Net weight must be greater than zero"]
    },
    diamond: {
      type: Number,
      default: 0,
      min: 0
    },
    pcs: {
      type: Number,
      default: 0,
      min: 0
    },
    stone: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ["Available", "Out"],
      default: "Available"
    }
  },
  { timestamps: true }
);

tagSchema.pre("validate", function () {
  if (this.net > this.gross) {
    this.invalidate("net", "Net weight cannot be greater than gross weight");
  }
});

export default mongoose.model("Tag", tagSchema);