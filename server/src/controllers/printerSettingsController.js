import PrinterSettings from "../models/PrinterSettings.js";

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const DEFAULTS = {
  key: "default",
  brand: "JEWEL STOCK",
  width: 90,
  height: 15,
  copies: 1,
  bodyWidth: 65,
  offsetX: 0,
  offsetY: 0
};

export const getPrinterSettings = asyncHandler(async (_req, res) => {
  const settings = await PrinterSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: DEFAULTS },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, data: settings });
});

export const updatePrinterSettings = asyncHandler(async (req, res) => {
  const fields = ["brand", "width", "height", "copies", "bodyWidth", "offsetX", "offsetY"];
  const updates = {};

  for (const field of fields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (updates.brand !== undefined) {
    updates.brand = String(updates.brand).trim();
    if (!updates.brand || updates.brand.length > 36) {
      return res.status(400).json({ success: false, message: "Brand name must contain 1 to 36 characters." });
    }
  }

  const numericRules = {
    width: [40, 120], height: [15, 80], copies: [1, 100],
    bodyWidth: [40, 90], offsetX: [-5, 5], offsetY: [-3, 3]
  };
  for (const [field, [min, max]] of Object.entries(numericRules)) {
    if (updates[field] === undefined) continue;
    const value = Number(updates[field]);
    if (!Number.isFinite(value) || value < min || value > max) {
      return res.status(400).json({ success: false, message: `${field} must be between ${min} and ${max}.` });
    }
    updates[field] = value;
  }

  const current = await PrinterSettings.findOne({ key: "default" });
  const nextWidth = updates.width ?? current?.width ?? DEFAULTS.width;
  const nextBodyWidth = updates.bodyWidth ?? current?.bodyWidth ?? DEFAULTS.bodyWidth;
  if (nextBodyWidth > nextWidth) {
    return res.status(400).json({ success: false, message: "Body width cannot exceed label width." });
  }

  const settings = await PrinterSettings.findOneAndUpdate(
    { key: "default" },
    { $set: updates, $setOnInsert: DEFAULTS },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, data: settings });
});
