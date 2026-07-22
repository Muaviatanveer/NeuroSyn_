import express from 'express';
import multer from 'multer';
import { processSketchToCode } from '../controllers/sketchController.js';
const router = express.Router();
const upload = multer({ dest: 'uploads/' });
router.post('/sketch-to-code', upload.single('sketchImage'), processSketchToCode);
export default router; 