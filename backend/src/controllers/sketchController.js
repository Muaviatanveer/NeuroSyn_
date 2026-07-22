// controllers/sketchController.js

import fs from 'fs';
import { analyzeSketchLayout } from '../services/openaiService.js';
import hybridEngine from '../services/hybridEngine.js';
import logger from '../utils/logger.js';

export const processSketchToCode = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No image file was uploaded.' });
    }

    const imagePath = req.file.path;

    try {
        logger.info(`[Step 1/2] Analyzing sketch for layout: ${req.file.originalname}`);
        const layoutJson = await analyzeSketchLayout(imagePath);
        
        logger.info(`[Step 2/2] Passing layout to Hybrid Engine for code generation...`);
        const finalCode = await hybridEngine.generateCodeFromLayout(layoutJson);

        res.status(200).json(finalCode);

    } catch (error) {
        logger.error('Error in sketch-to-code pipeline:', { message: error.message, stack: error.stack });
        res.status(500).json({ error: error.message || 'An internal server error occurred.' });
    } finally {
        fs.unlink(imagePath, (err) => {
            if (err) logger.error('Failed to delete temporary image file:', err);
        });
    }
};