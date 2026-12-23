import { Router } from "express";
import {
  getTags,
  getStats,
  createTag,
  updateTagStatus,
  deleteTag
} from "../controllers/tagController.js";

const router = Router();

router.get("/", getTags);
router.get("/stats", getStats);
router.post("/", createTag);
router.patch("/:id/status", updateTagStatus);
router.delete("/:id", deleteTag);

export default router;