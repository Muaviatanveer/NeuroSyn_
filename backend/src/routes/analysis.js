// In your document analysis route file (e.g., src/routes/analysis.js)

import express from 'express';
import multer from 'multer';
import { checkPlan } from '../middleware/auth.js';
import logger from '../utils/logger.js';
import documentQAService from '../services/DocumentQAService.js';
// We now need SynapseFabric here to handle the final request
import synapseFabric from '../services/synapseFabric.js'; 
import Chat from '../models/Chat.js'; // Import Chat for persistence

const router = express.Router();
const memoryStorage = multer.memoryStorage();
const upload = multer({ storage: memoryStorage, limits: { fileSize: 25 * 1024 * 1024 } }); // 25MB limit

router.post('/analyze-document', checkPlan('premium'), upload.single('document'), async (req, res) => {
    if (!req.file || !req.body.query) {
        return res.status(400).json({ message: 'File and query are required.' });
    }
    
    const { query, chatId } = req.body;
    const { buffer: documentBuffer, mimetype } = req.file;
    const userId = req.user?._id;

    if (!userId) { return res.status(401).json({ message: 'User authentication invalid.' }); }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendStreamData = (type, data) => {
        try {
            res.write(`event: ${type}\n`);
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        } catch (error) {
            logger.warn(`[SSE Route] Could not write to a closed stream for user ${userId}. Client likely disconnected.`);
        }
    };

    let currentChatId = chatId;

    try {
        // STEP 1: Use the pre-processor to create the enhanced prompt.
        sendStreamData('phase', { name: 'Perceiving Document', status: 'in_progress' });
        const enhancedPrompt = await documentQAService.createEnhancedPrompt({
            query, document: documentBuffer, mimetype
        });
        sendStreamData('phase', { name: 'Perceiving Document', status: 'complete' });

        // STEP 2: Persist the original user query.
        const userMessage = { role: 'user', content: `(File Analysis): ${query}` };
        if (!currentChatId) {
            const newChat = new Chat({ userId, title: `File: ${req.file.originalname || query.substring(0, 30)}...`, messages: [userMessage] });
            await newChat.save();
            currentChatId = newChat._id.toString();
            sendStreamData('persist', { chatId: currentChatId, title: newChat.title });
        } else {
            await Chat.findByIdAndUpdate(currentChatId, { $push: { messages: userMessage } });
        }

        // --- STEP 3: THE DEFINITIVE FIX ---
        // Call the new, unified processPrompt method on the Nexus Core.
        // The Nexus Core will now decide the best strategy (Fast-Path, PRA, Forging, etc.)
        // based on the richness of the enhanced prompt.
        sendStreamData('phase', { name: 'Engaging Cognitive Architecture', status: 'in_progress' });

        const result = await synapseFabric.processPrompt(enhancedPrompt, {
            userId,
            sendStreamData,
            // We don't pass 'context' here because the DocumentQAService has already
            // masterfully embedded the context directly into the 'enhancedPrompt'.
        });
        
        const fullResponse = result.finalResponse;
        sendStreamData('phase', { name: 'Engaging Cognitive Architecture', status: 'complete' });

        // STEP 4: Persist the final answer from SynapseFabric.
        if (fullResponse && currentChatId) {
            const assistantMessage = { role: 'assistant', content: fullResponse };
            await Chat.findByIdAndUpdate(currentChatId, { $push: { messages: assistantMessage } });
        }

    } catch (error) {
        logger.error(`[Analysis Route] Error in document analysis pipeline: ${error.message}`, { stack: error.stack });
        sendStreamData('error', { message: error.message });
    } finally {
        sendStreamData('end', { message: 'Stream closed.' });
        res.end();
    }
});

export default router;