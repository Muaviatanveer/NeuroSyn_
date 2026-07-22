/**
 * @file src/quantix/index.js
 * @description Entry point for the Quantix proof engine.
 */
import express from 'express';
import OpenAI from 'openai';
import { body, validationResult } from 'express-validator';
import { CognitiveReactor } from './orchestrator.js'; // FIX: Corrected class name to CognitiveReactor
import logger from '../utils/logger.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';

// --- 1. Initialize API Clients ---
const clients = {
  openai: process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null,
  deepseek: process.env.DEEPSEEK_API_KEY ? new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: 'https://api.deepseek.com/v1' }) : null,
  xai: process.env.XAI_API_KEY ? new OpenAI({ apiKey: process.env.XAI_API_KEY, baseURL: 'https://api.x.ai/v1' }) : null,
};

// ENHANCEMENT: Startup validation to ensure the engine is configured.
if (!Object.values(clients).some(client => client !== null)) {
  logger.fatal('FATAL ERROR: No LLM API clients are configured. Please provide at least one API key (e.g., OPENAI_API_KEY).');
  process.exit(1); // Exit if no clients are available
} else {
  logger.info('LLM clients initialized successfully.');
}


// --- 2. Initialize the Quantix Orchestrator ---
const quantix = new CognitiveReactor({ clients, logger }); // FIX: Corrected class name

// --- 3. Set up Express Router ---
const router = express.Router();
const solveValidationRules = [
  body('problem').isString().notEmpty().withMessage('Problem statement must be a non-empty string.'),
  body('chatId').optional().isString().withMessage('chatId must be a string.'),
];

// Helper for cleaner async route handling in Express < 5
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post('/solve', solveValidationRules, asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    
    // Setup Server-Sent Events (SSE) stream
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendStreamData = (type, data) => {
      if (!res.writableEnded) {
        try {
          res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
        } catch (e) {
          logger.warn(`SSE write failed for Quantix stream: ${e.message}`);
        }
      }
    };

    const { problem, chatId } = req.body;
    const { user } = req; // Assuming user is populated by auth middleware

    try {
      // The main call to the cognitive engine
      const result = await quantix.process(problem, sendStreamData);

      // Persist the final successful result to the database
      if (result && result.success) {
        const formattedContent = formatQuantixResultForDB(result);
        const userMessage = { role: 'user', content: problem, timestamp: new Date() };
        const assistantMessage = { role: 'assistant', content: formattedContent, timestamp: new Date() };

        let chat;
        if (chatId) {
          chat = await Chat.findByIdAndUpdate(
            chatId,
            { $push: { messages: { $each: [userMessage, assistantMessage] } } },
            { new: true }
          );
        } else {
          const title = problem.length > 50 ? problem.substring(0, 47) + '...' : problem;
          chat = new Chat({ userId: user._id, title, messages: [userMessage, assistantMessage] });
          await chat.save();
        }
        
        if (chat) {
          await User.findByIdAndUpdate(user._id, { $inc: { 'apiUsage.monthly': 1 } });
          sendStreamData('persist', { chatId: chat._id.toString() });
        }
      }
    } catch (error) {
      logger.error(`[Quantix API] Unhandled error in /solve route: ${error.message}`, { stack: error.stack });
      sendStreamData('error', { message: `A critical error occurred in the Quantix engine: ${error.message}` });
    } finally {
      sendStreamData('done', { message: 'Quantix process complete.' });
      if (!res.writableEnded) {
        res.end();
      }
    }
}));

/**
 * Formats the final result from the Quantix engine into a Markdown string for database storage.
 * @param {object} data The result object from the orchestrator.
 * @returns {string} A formatted Markdown string.
 */
function formatQuantixResultForDB(data) {
    // ENHANCEMENT: Defensive coding against malformed result objects.
    if (!data || !data.solution) {
      return "### ⚛️ Quantix Engine\n\n_An error occurred while formatting the result._";
    }
    const { problem, solution, confidence, attempts } = data;
    const problemText = problem?.naturalText || "Not specified";
    const confidenceText = confidence ? `**Confidence:** ${(confidence * 100).toFixed(1)}%\n\n` : '';
    const attemptsText = attempts ? `**Attempts:** ${attempts}\n\n` : '';

    let markdown = `### ⚛️ Quantix Engine Solution\n\n`;
    markdown += `**Problem:** ${problemText}\n\n`;
    markdown += confidenceText;
    markdown += attemptsText;
    markdown += `---\n\n`;
    markdown += `#### Final Solution\n${solution}`;
    return markdown;
}

export default router;