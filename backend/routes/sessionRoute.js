import express from "express"
import { createSession,getSession,getSessionById,deleteSession,submitAnswer,endSession} from "../controllers/sessionController.js"

import { protect } from "../middleware/authMiddleware.js"
import {uploadSingleAudio} from "../middleware/uploadMiddleware.js"
const router = express.Router()

router.post("/", protect, createSession)
router.get("/",protect, getSession)
router.get("/:id",protect,getSessionById)
router.delete("/:id",protect,deleteSession)


// action routes
router.post("/:id/submit-answer",protect,uploadSingleAudio,submitAnswer)

router.post("/:id/end",protect,endSession)
export default router