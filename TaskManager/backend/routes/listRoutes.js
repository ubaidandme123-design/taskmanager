
import express from "express";

import {
  createList,
  getLists,
  updateList,
  deleteList
} from "../controllers/listController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", createList);
router.get("/", getLists);
router.put("/:id", updateList);
router.delete("/:id", deleteList);

export default router;
