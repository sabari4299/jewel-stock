import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import tagRoutes from "./routes/tagRoutes.js";
import printerSettingsRoutes from "./routes/printerSettingsRoutes.js";

dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Jewel Stock API is running" });
});
app.use("/api/tags", tagRoutes);
app.use("/api/settings/printer", printerSettingsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "This tag number already exists." });
  }
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map(item => item.message).join(", ");
    return res.status(400).json({ success: false, message });
  }
  res.status(500).json({ success: false, message: err.message || "Server error." });
});

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  app.listen(PORT, "0.0.0.0", () => console.log(`Jewel Stock API running on http://localhost:${PORT}`));
} catch (error) {
  console.error("Unable to start server:", error.message);
  process.exit(1);
}