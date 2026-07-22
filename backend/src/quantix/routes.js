/**
 * @file Defines the API routes for the Quantix computational engine.
 * This module exports a factory function to create a configurable and testable router.
 */

import express from 'express';
import { body, validationResult } from 'express-validator';
import Chat from '../models/Chat.js';
import User from '../models/User.js';

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function createQuantixRouter({ orchestrator, authMiddleware, logger = console }) {
  const router = express.Router();

  const solveValidationRules = [
    body('problem')
      .isString().withMessage('"problem" must be a string.')
      .notEmpty().withMessage('"problem" field is required and cannot be empty.'),
    body('chatId')
      .optional()
      .isString().withMessage('"chatId" must be a string when provided.')
  ];

  router.post(
    '/solve',
    authMiddleware,
    solveValidationRules,
    asyncHandler(async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      // --- SSE Setup ---
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      // --- FIX: Implement the Keep-Alive Ping to prevent network timeouts ---
      const keepAliveInterval = setInterval(() => {
        if (!res.writableEnded) {
          // SSE comments (starting with ':') are ignored by the client's EventSource,
          // but they count as data transfer and keep the connection alive.
          res.write(': ping\n\n');
        }
      }, 20000); // Send a ping every 20 seconds

      let finalResult = null;

      const sendStreamData = (type, data) => {
        if (type === 'success') {
          finalResult = data.result; // Store the successful result for DB operations
        }
        if (!res.writableEnded) {
          try {
            res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
          } catch (e) {
            logger.warn('SSE write failed. Client may have disconnected.', { error: e.message });
          }
        }
      };
      
      // --- FIX: Handle client disconnection to clean up the interval ---
      req.on('close', () => {
        logger.info('[Quantix API] Client disconnected from SSE stream.');
        clearInterval(keepAliveInterval);
        res.end();
      });

      const { problem, chatId } = req.body;
      const { user } = req;

      logger.info(`[Quantix API] Starting solution process for problem: "${problem}"`, {
        userId: user._id,
        chatId: chatId || 'new-chat'
      });
      
      try {
        await orchestrator.process(problem, sendStreamData);

        if (finalResult && finalResult.success) {
          await saveQuantixResult(finalResult, problem, user, chatId, sendStreamData, logger);
        } else {
            logger.warn(`[Quantix API] Orchestrator finished without a successful final result for user ${user._id}.`);
        }
        
      } catch (error) {
        logger.error(`[Quantix API] Critical error in orchestrator process: ${error.message}`, { 
          stack: error.stack,
          userId: user._id 
        });
        sendStreamData('error', { 
          message: `The Quantix engine encountered a critical error: ${error.message}` 
        });
      } finally {
        // --- FIX: Cleanup and Finalization ---
        // Clear the keep-alive interval
        clearInterval(keepAliveInterval);
        // Send a final 'done' event to signal the frontend to close the connection.
        sendStreamData('done', { message: 'Stream complete.' });
        // End the response if it's not already ended.
        if (!res.writableEnded) {
          res.end();
        }
        logger.info(`[Quantix API] Completed SSE stream for problem: "${problem}"`, { userId: user._id });
      }
    })
  );
  
  // --- FIX: Extracted DB logic into its own async function for clarity and robustness ---
  async function saveQuantixResult(result, problem, user, chatId, sendStreamData, logger) {
    try {
      const formattedContent = formatQuantixResultForDB(result);
      const userMessage = { role: 'user', content: problem, timestamp: new Date() };
      const assistantMessage = {
        role: 'assistant',
        content: formattedContent,
        timestamp: new Date(),
        metadata: {
          engine: 'quantix',
          confidence: result.confidence,
          attempts: result.attempts
        }
      };

      let chat;
      if (chatId) {
        chat = await Chat.findByIdAndUpdate(
          chatId,
          { $push: { messages: { $each: [userMessage, assistantMessage] } }, $set: { updatedAt: new Date() } },
          { new: true }
        );
      } else {
        const title = result.problem?.goal || (problem.length > 50 ? problem.substring(0, 47) + '...' : problem);
        chat = new Chat({
          userId: user._id,
          title,
          messages: [userMessage, assistantMessage],
          engine: 'quantix'
        });
        await chat.save();
      }
      
      if (chat) {
        await User.findByIdAndUpdate(user._id, {
          $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 },
          $set: { lastActive: new Date() }
        });
        
        sendStreamData('persist', { chatId: chat._id.toString(), title: chat.title });
        logger.info(`[Quantix API] Successfully saved result to chat ID ${chat._id}`);
      } else {
        throw new Error(`Could not find or create chat for user ${user._id}`);
      }
    } catch (dbError) {
      logger.error('[Quantix API] Failed to save result to database.', { error: dbError.message, userId: user._id });
      sendStreamData('error', { message: 'Failed to save the result after generation.' });
    }
  }

  // --- FIX: Updated formatting function to use the new result structure ---
  function formatQuantixResultForDB(result) {
    if (!result || !result.solution) {
      return "### ⚛️ Quantix Engine\n\nReceived an invalid or empty response from the engine.";
    }

    const { problem, confidence, attempts, solution } = result;

    let markdown = `### ⚛️ Quantix Engine Solution\n\n`;
    markdown += `**Problem:** ${problem.naturalText}\n\n`;
    markdown += `**Confidence:** ${(confidence * 100).toFixed(1)}%\n\n`;
    markdown += `**Attempts:** ${attempts}\n\n---\n\n`;
    markdown += `#### Final Solution\n${solution}`;

    return markdown;
  }

  return router;
}