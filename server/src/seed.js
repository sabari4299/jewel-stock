import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import Tag from "./models/Tag.js";

dotenv.config();

const sampleTags = [
  { tagNo: "GLD001", product: "Gold Chain", metal: "Gold", gross: 12.450, net: 11.800, diamond: 0 },
  { tagNo: "GLD002", product: "Gold Ring", metal: "Gold", gross: 5.250, net: 4.900, diamond: 0.120 },
  { tagNo: "GLD003", product: "Gold Bangle", metal: "Gold", gross: 18.600, net: 18.200, diamond: 0, status: "Out" },
  { tagNo: "GLD004", product: "Gold Bracelet", metal: "Gold", gross: 8.750, net: 8.300, diamond: 0 },
  { tagNo: "SLV001", product: "Silver Chain", metal: "Silver", gross: 24, net: 24, diamond: 0 },
  { tagNo: "GLD005", product: "Gold Necklace", metal: "Gold", gross: 22.150, net: 21.600, diamond: 0.250 },
  { tagNo: "GLD007", product: "Gold Pendant", metal: "Gold", gross: 3.850, net: 3.600, diamond: 0, status: "Out" },
  { tagNo: "SLV003", product: "Silver Anklet", metal: "Silver", gross: 32, net: 32, diamond: 0 }
];

try {
  await connectDB();
  const count = await Tag.countDocuments();
  if (count === 0) {
    await Tag.insertMany(sampleTags);
    console.log("Sample tags inserted.");
  } else {
    console.log(`Seed skipped: ${count} tags already exist.`);
  }
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  process.exit();
}