import Tag from "../models/Tag.js";

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export const getTags = asyncHandler(async (req, res) => {
  const { search = "", metal = "All", status = "All" } = req.query;
  const filter = {};

  if (metal !== "All") filter.metal = metal;
  if (status !== "All") filter.status = status;
  if (search.trim()) {
    const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { tagNo: { $regex: safeSearch, $options: "i" } },
      { product: { $regex: safeSearch, $options: "i" } }
    ];
  }

  const tags = await Tag.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: tags.length, data: tags });
});

export const getStats = asyncHandler(async (_req, res) => {
  const [totalTags, availableTags, outTags, weightResult] = await Promise.all([
    Tag.countDocuments(),
    Tag.countDocuments({ status: "Available" }),
    Tag.countDocuments({ status: "Out" }),
    Tag.aggregate([
      { $match: { status: "Available" } },
      { $group: { _id: null, netWeight: { $sum: "$net" } } }
    ])
  ]);

  res.json({
    success: true,
    data: {
      totalTags,
      availableTags,
      outTags,
      availableWeight: weightResult[0]?.netWeight || 0
    }
  });
});

export const createTag = asyncHandler(async (req, res) => {
  const { tagNo, product, metal, gross, net, diamond = 0, pcs = 0, stone = 0 } = req.body;

  if (!tagNo || !product || !metal || gross === undefined || net === undefined) {
    return res.status(400).json({ success: false, message: "Please fill all required fields." });
  }
  if (Number(net) > Number(gross)) {
    return res.status(400).json({ success: false, message: "Net weight cannot be greater than gross weight." });
  }

  const tag = await Tag.create({
    tagNo: String(tagNo).trim().toUpperCase(),
    product: String(product).trim(),
    metal,
    gross: Number(gross),
    net: Number(net),
    diamond: Number(diamond),
    pcs: Number(pcs),
    stone: Number(stone)
  });

  res.status(201).json({ success: true, data: tag });
});

export const updateTagStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["Available", "Out"].includes(status)) {
    return res.status(400).json({ success: false, message: "Status must be Available or Out." });
  }

  const tag = await Tag.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!tag) return res.status(404).json({ success: false, message: "Tag not found." });

  res.json({ success: true, data: tag });
});

export const deleteTag = asyncHandler(async (req, res) => {
  const tag = await Tag.findByIdAndDelete(req.params.id);
  if (!tag) return res.status(404).json({ success: false, message: "Tag not found." });
  res.json({ success: true, message: "Tag deleted." });
});