// // backend/src/routes/chat.js (Corrected and Updated)

// import express from 'express';
// import { body, validationResult } from 'express-validator';
// import logger from '../utils/logger.js';
// import Chat from '../models/Chat.js';
// import User from '../models/User.js';

// // --- (PREMIUM/STANDARD) IMPORT FOR FAST CHAT ---
// // This is your fast, reactive brain, used for paying customers.
// import synapseFabricInstance from '../services/synapseFabric.js';

// // --- (DEEP ANALYSIS) IMPORT FOR RESEARCH MODE ---
// // This is your deep, contemplative brain.
// import reasoningEngine from '../services/reasoning_engine/index.js';

// // +++ (CORRECTED IMPORT) +++
// // Make sure you are importing aiService from the correct file.
// import aiService from '../services/aiService.js';


// const router = express.Router();


// // --- RESEARCH ENDPOINT (UNCHANGED) ---
// // This endpoint remains dedicated to the Aura Deep Reasoning Engine.
// router.post('/research', async (req, res) => {
//     const { query } = req.body;
//     const { user } = req;

//     if (!query) {
//         return res.status(400).json({ message: 'A research query is required.' });
//     }

//     // This business logic for usage limits is correct and remains.
//     if (user.plan === 'free' && user.apiUsage.monthly >= 50) {
//         return res.status(403).json({
//             message: 'Monthly usage limit reached. Please upgrade to use research mode.',
//             upgrade: true
//         });
//     }

//     res.setHeader('Content-Type', 'text/event-stream');
//     res.setHeader('Cache-Control', 'no-cache');
//     res.setHeader('Connection', 'keep-alive');
//     res.flushHeaders();

//     const sendStreamData = (type, data) => {
//         if (!res.writableEnded) {
//             try {
//                 res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
//             } catch (e) {
//                 logger.warn('SSE write failed for research stream. Client may have disconnected.');
//             }
//         }
//     };

//     try {
//         logger.info(`[ADRE Route] Research request received from user ${user._id} for query: "${query}"`);
        
//         await reasoningEngine.runCognitiveFlywheel({
//             query: query,
//             userId: user._id,
//             sendStreamData: sendStreamData
//         });
        
//         logger.info(`[ADRE Route] Cognitive Flywheel complete for user ${user._id}.`);

//         await User.findByIdAndUpdate(user._id, {
//             $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 }
//         });

//     } catch (error) {
//         logger.error(`[ADRE Route] Catastrophic failure in research route for user ${user._id}: ${error.message}`, { stack: error.stack });
//         sendStreamData('error', { message: `The reasoning process encountered a critical failure: ${error.message}` });
//     } finally {
//         if (!res.writableEnded) {
//             res.end();
//         }
//     }
// });


// // --- 🔄 UNIFIED AI STREAMING ENDPOINT (UPDATED WITH TIERED LOGIC) ---
// // This route now acts as a dispatcher, sending requests to the appropriate
// // AI service based on the user's subscription plan.
// router.post('/stream', async (req, res) => {
//     const { prompt, chatId } = req.body;
//     const { user } = req; // Assuming auth middleware provides this

//     if (!prompt) {
//         return res.status(400).json({ message: 'Prompt is required.' });
//     }

//     // Dynamic usage limit based on user plan (e.g., 50 for free, 500 for premium)
//     const monthlyLimit = user.plan === 'free' ? 50 : 500;
//     if (user.apiUsage.monthly >= monthlyLimit) {
//         return res.status(403).json({
//             message: 'Monthly usage limit reached. Please upgrade for more.',
//             upgrade: true
//         });
//     }

//     res.setHeader('Content-Type', 'text/event-stream');
//     res.setHeader('Cache-Control', 'no-cache');
//     res.setHeader('Connection', 'keep-alive');
//     res.flushHeaders();

//     const sendStreamData = (type, data) => {
//         if (!res.writableEnded) {
//             try {
//                 res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
//             } catch (e) {
//                 logger.warn('SSE write failed. Client may have disconnected.');
//             }
//         }
//     };

//     try {
//         // +++ DYNAMIC DISPATCH BASED ON USER PLAN +++
//         if (user.plan === 'free') {
//             // --- FREE TIER: Use the new Hybrid Fusion Engine ---
//             logger.info(`[ChatRoute/Free] Routing user ${user._id} to HybridAIService.`);
            
//             // The hybrid service is self-contained: it handles streaming, persistence, and usage updates.
//             await aiService.processFreeTierQuery(prompt, {
//                 userId: user._id.toString(),
//                 chatId,
//                 sendStreamData
//             });

//         } else {
//             // --- PREMIUM TIER: Use the existing high-performance Synapse Fabric ---
//             logger.info(`[ChatRoute/Premium] Routing user ${user._id} to SynapseFabric.`);

//             const result = await synapseFabricInstance.processPrompt(prompt, { 
//                 sendStreamData: sendStreamData 
//             });

//             const finalAnswer = result?.finalResponse;

//             if (finalAnswer) {
//                 // Persistence logic for the premium path
//                 const userMessage = { role: 'user', content: prompt };
//                 const assistantMessage = { role: 'assistant', content: finalAnswer };

//                 let chat = null;
//                 if (chatId) {
//                     chat = await Chat.findOne({ _id: chatId, userId: user._id, isActive: true });
//                     if (chat) {
//                         chat.messages.push(userMessage, assistantMessage);
//                     }
//                 }

//                 if (!chat) {
//                     const title = prompt.length > 50 ? prompt.substring(0, 47) + '...' : prompt;
//                     chat = new Chat({
//                         userId: user._id,
//                         title,
//                         messages: [userMessage, assistantMessage],
//                     });
//                 }
                
//                 await chat.save();
//                 await User.findByIdAndUpdate(user._id, {
//                     $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 }
//                 });
                
//                 sendStreamData('done', {
//                     message: 'Stream complete.',
//                     chatId: chat._id.toString()
//                 });
//             } else {
//                 sendStreamData('error', { message: 'Failed to generate a valid final answer.' });
//             }
//         }

//     } catch (error) {
//         logger.error(`[ChatRoute] Unhandled error in stream for user ${user._id}: ${error.message}`, { stack: error.stack });
//         if (!res.writableEnded) {
//             sendStreamData('error', { message: error.message || 'Stream failed due to an internal error.' });
//         }
//     } finally {
//         if (!res.writableEnded) {
//             res.end();
//         }
//     }
// });


// // ----- ALL OTHER CHAT CRUD ROUTES ARE UNCHANGED AND CORRECT -----

// // Get all chats for the logged-in user
// router.get('/', async (req, res) => {
//     try {
//         const { page = 1, limit = 20, tag } = req.query;
//         const filter = { userId: req.user._id, isActive: true };
//         if (tag) filter.tag = tag;
//         const chats = await Chat.find(filter).sort({ updatedAt: -1 }).limit(limit * 1).skip((page - 1) * limit).select('title updatedAt messages');
//         const chatsWithMeta = chats.map(chat => ({ ...chat.toObject(), messageCount: chat.messages.length, lastMessage: chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].content.substring(0, 100) + '...' : null }));
//         res.json(chatsWithMeta);
//     } catch (error) {
//         logger.error('Get chats error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// // Get chat statistics for the logged-in user
// router.get('/stats', async (req, res) => {
//     try {
//         const totalChats = await Chat.countDocuments({ userId: req.user._id, isActive: true });
//         res.json({ totalChats });
//     } catch (error) {
//         logger.error('Get chat stats error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// // Get a specific chat by its ID
// router.get('/:chatId', async (req, res) => {
//     try {
//         const chat = await Chat.findOne({ _id: req.params.chatId, userId: req.user._id, isActive: true });
//         if (!chat) {
//             return res.status(404).json({ message: 'Chat not found' });
//         }
//         res.json(chat);
//     } catch (error) {
//         logger.error('Get chat error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// // Create a new, empty chat
// router.post('/', [body('title').optional().trim().isLength({ min: 1, max: 100 })], async (req, res) => {
//     try {
//         const errors = validationResult(req);
//         if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
//         const chat = new Chat({ userId: req.user._id, title: req.body.title || 'New Chat' });
//         await chat.save();
//         res.status(201).json(chat);
//     } catch (error) {
//         logger.error('Create chat error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// // Update a chat's title
// router.patch('/:chatId', [body('title').trim().isLength({ min: 1, max: 100 })], async (req, res) => {
//     try {
//         const chat = await Chat.findOneAndUpdate({ _id: req.params.chatId, userId: req.user._id, isActive: true }, { title: req.body.title }, { new: true });
//         if (!chat) return res.status(404).json({ message: 'Chat not found or permission denied.' });
//         res.json(chat);
//     } catch (error) {
//         logger.error('Update chat error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// // Soft delete a chat (sets isActive to false)
// router.delete('/:chatId', async (req, res) => {
//     try {
//         const chat = await Chat.findOneAndUpdate({ _id: req.params.chatId, userId: req.user._id, isActive: true }, { isActive: false }, { new: true });
//         if (!chat) return res.status(404).json({ message: 'Chat not found or already deleted.' });
//         res.json({ message: 'Chat deleted successfully' });
//     } catch (error) {
//         logger.error('Delete chat error:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// export default router;
import express from 'express';
import { body, validationResult } from 'express-validator';
import logger from '../utils/logger.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';
// import { synapseFabricInstance } from '../app.js';
import synapseFabricInstance from '../services/synapseFabric.js';
import reasoningEngine from '../services/reasoning_engine/index.js';
import aiService from '../services/aiService.js';

const router = express.Router();

// --- RESEARCH ENDPOINT (UNCHANGED) ---
// This endpoint remains dedicated to the Aura Deep Reasoning Engine.
router.post('/research', async (req, res) => {
    const { query } = req.body;
    const { user } = req;

    if (!query) {
        return res.status(400).json({ message: 'A research query is required.' });
    }

    if (user.plan === 'free' && user.apiUsage.monthly >= 50) {
        return res.status(403).json({
            message: 'Monthly usage limit reached. Please upgrade to use research mode.',
            upgrade: true
        });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendStreamData = (type, data) => {
        if (!res.writableEnded) {
            try {
                res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
            } catch (e) {
                logger.warn('SSE write failed for research stream. Client may have disconnected.');
            }
        }
    };

    try {
        logger.info(`[ADRE Route] Research request received from user ${user._id} for query: "${query}"`);
        
        await reasoningEngine.runCognitiveFlywheel({
            query: query,
            userId: user._id,
            sendStreamData: sendStreamData
        });
        
        logger.info(`[ADRE Route] Cognitive Flywheel complete for user ${user._id}.`);

        await User.findByIdAndUpdate(user._id, {
            $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 }
        });

    } catch (error) {
        logger.error(`[ADRE Route] Catastrophic failure in research route for user ${user._id}: ${error.message}`, { stack: error.stack });
        sendStreamData('error', { message: `The reasoning process encountered a critical failure: ${error.message}` });
    } finally {
        if (!res.writableEnded) {
            res.end();
        }
    }
});

// --- UNIFIED AI STREAMING ENDPOINT (UNCHANGED) ---
// This route acts as a dispatcher based on the user's subscription plan.
router.post('/stream', async (req, res) => {
    // --- 1. READ THE NEW 'model' PARAMETER FROM THE REQUEST BODY ---
    const { prompt, chatId, model } = req.body;
    const { user } = req;

    if (!prompt) {
        return res.status(400).json({ message: 'Prompt is required.' });
    }

    const monthlyLimit = user.plan === 'free' ? 50 : 500;
    if (user.apiUsage.monthly >= monthlyLimit) {
        return res.status(403).json({
            message: 'Monthly usage limit reached. Please upgrade for more.',
            upgrade: true
        });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendStreamData = (type, data) => {
        if (!res.writableEnded) {
            try {
                res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
            } catch (e) {
                logger.warn('SSE write failed. Client may have disconnected.');
            }
        }
    };

    try {
        // --- 2. DETERMINE WHICH MODEL TO USE WITH NEW LOGIC ---
        let useFreeTier = true; // Default to the free tier

        if (user.plan === 'premium' && model === 'premium') {
            // Only use the premium tier if the user IS premium AND they CHOSE premium.
            useFreeTier = false;
        }
        
        // This logic also correctly handles free users who can only ever use the free tier.
        // It also handles premium users who explicitly choose the free tier.

        // --- 3. EXECUTE BASED ON THE DECISION ---
        if (useFreeTier) {
            logger.info(`[ChatRoute/Free] User ${user._id} (Plan: ${user.plan}) is using the Free Tier Model.`);
            await aiService.processFreeTierQuery(prompt, {
                userId: user._id.toString(),
                chatId,
                sendStreamData
            });
        } else {
            logger.info(`[ChatRoute/Premium] User ${user._id} (Plan: ${user.plan}) is using the Premium Tier Model.`);
            const result = await synapseFabricInstance.processPrompt(prompt, { 
                sendStreamData: sendStreamData 
            });
            const finalAnswer = result?.finalResponse;
            if (finalAnswer) {
                const userMessage = { role: 'user', content: prompt };
                const assistantMessage = { role: 'assistant', content: finalAnswer };
                let chat = null;
                if (chatId) {
                    chat = await Chat.findOne({ _id: chatId, userId: user._id, isActive: true });
                    if (chat) {
                        chat.messages.push(userMessage, assistantMessage);
                    }
                }
                if (!chat) {
                    const title = prompt.length > 50 ? prompt.substring(0, 47) + '...' : prompt;
                    chat = new Chat({
                        userId: user._id,
                        title,
                        messages: [userMessage, assistantMessage],
                    });
                }
                await chat.save();
                await User.findByIdAndUpdate(user._id, {
                    $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 }
                });
                sendStreamData('done', {
                    message: 'Stream complete.',
                    chatId: chat._id.toString()
                });
            } else {
                sendStreamData('error', { message: 'Failed to generate a valid final answer.' });
            }
        }
    } catch (error) {
        logger.error(`[ChatRoute] Unhandled error in stream for user ${user._id}: ${error.message}`, { stack: error.stack });
        if (!res.writableEnded) {
            sendStreamData('error', { message: error.message || 'Stream failed due to an internal error.' });
        }
    } finally {
        if (!res.writableEnded) {
            res.end();
        }
    }
});

// --- ✅ GET ALL CHATS FOR USER (UPDATED WITH SEARCH FUNCTIONALITY) ---
router.get('/', async (req, res) => {
    try {
        const { page = 1, limit = 20, search, tag } = req.query;
        const filter = { userId: req.user._id, isActive: true };
        
        if (tag) {
            filter.tag = tag;
        }

        // If a search query is provided, add a case-insensitive regex search to the filter
        if (search) {
            filter.title = { $regex: search, $options: 'i' };
        }

        // Prepare queries to run in parallel
        const chatsQuery = Chat.find(filter)
            .sort({ updatedAt: -1 })
            .limit(parseInt(limit))
            .skip((page - 1) * parseInt(limit))
            .select('title updatedAt'); // Optimized to select only necessary fields for the list

        const totalChatsQuery = Chat.countDocuments(filter);

        // Execute both queries at the same time for better performance
        const [chats, total] = await Promise.all([chatsQuery, totalChatsQuery]);

        // Send a structured response that the frontend expects
        res.status(200).json({
            chats,
            total,
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
        });
    } catch (error) {
        logger.error('Get chats error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// --- GET CHAT STATISTICS (UNCHANGED) ---
router.get('/stats', async (req, res) => {
    try {
        const totalChats = await Chat.countDocuments({ userId: req.user._id, isActive: true });
        res.json({ totalChats });
    } catch (error) {
        logger.error('Get chat stats error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// --- GET A SPECIFIC CHAT BY ID (UNCHANGED) ---
router.get('/:chatId', async (req, res) => {
    try {
        const chat = await Chat.findOne({ _id: req.params.chatId, userId: req.user._id, isActive: true });
        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }
        res.json(chat);
    } catch (error) {
        logger.error('Get chat error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// --- CREATE A NEW, EMPTY CHAT (UNCHANGED) ---
router.post('/', [body('title').optional().trim().isLength({ min: 1, max: 100 })], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
        const chat = new Chat({ userId: req.user._id, title: req.body.title || 'New Chat' });
        await chat.save();
        res.status(201).json(chat);
    } catch (error) {
        logger.error('Create chat error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// --- UPDATE A CHAT'S TITLE (UNCHANGED) ---
router.patch('/:chatId', [body('title').trim().isLength({ min: 1, max: 100 })], async (req, res) => {
    try {
        const chat = await Chat.findOneAndUpdate({ _id: req.params.chatId, userId: req.user._id, isActive: true }, { title: req.body.title }, { new: true });
        if (!chat) return res.status(404).json({ message: 'Chat not found or permission denied.' });
        res.json(chat);
    } catch (error) {
        logger.error('Update chat error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// --- SOFT DELETE A CHAT (UNCHANGED) ---
router.delete('/:chatId', async (req, res) => {
    try {
        const chat = await Chat.findOneAndUpdate({ _id: req.params.chatId, userId: req.user._id, isActive: true }, { isActive: false }, { new: true });
        if (!chat) return res.status(404).json({ message: 'Chat not found or already deleted.' });
        res.json({ message: 'Chat deleted successfully' });
    } catch (error) {
        logger.error('Delete chat error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

export default router;