import { Router } from "express";
import { getPrinterSettings, updatePrinterSettings } from "../controllers/printerSettingsController.js";

const router = Router();

router.get("/", getPrinterSettings);
router.put("/", updatePrinterSettings);

export default router;
