/**
 * @file aiService.js
 * @description Implements the AI Service, featuring a hybrid architecture for free-tier users.
 */

// --- (CHANGED) ---
// We now import the single default export from clients.js and name it 'clients'.
// This 'clients' object contains all the pre-configured universal clients.
import clients from '../config/clients.js';

// --- (REMOVED) ---
// We no longer need the factory function here, because clients.js already used it.
// import { createUniversalClient } from '../config/universalClient.js';
// import { openai, anthropic, deepseek } from '../config/clients.js';

import logger from '../utils/logger.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';

class AIService {
    constructor() {
        // --- (CHANGED & SIMPLIFIED) ---
        // The imported 'clients' object already contains the fully-formed universal clients.
        // We just need to assign them directly.
        
        this.gptClient = clients.openai;
        this.claudeClient = clients.anthropic;
        this.deepseekClient = clients.deepseek;

        // The high-power fusion engine is Claude Opus, which uses the same anthropic client.
        this.fusionEngineClient = clients.anthropic;

        // Null check to ensure all clients were initialized correctly
        if (!this.gptClient || !this.claudeClient || !this.deepseekClient || !this.fusionEngineClient) {
            const missing = [
                !this.gptClient && 'OpenAI',
                !this.claudeClient && 'Anthropic',
                !this.deepseekClient && 'DeepSeek'
            ].filter(Boolean).join(', ');
            logger.error(`[AIService] CRITICAL: Could not initialize. Missing required clients: ${missing}. Check API keys.`);
            throw new Error(`AIService failed to initialize due to missing clients: ${missing}`);
        }
        
        logger.info('AI Service (Hybrid Free Tier Engine) initialized successfully.');
    }

    /**
     * Creates the specialized prompt for the Claude 3 Opus Fusion Engine.
     * (This function is correct and does not need to change)
     */
    _createFusionPrompt(originalQuery, { gptResponse, claudeResponse, deepseekResponse }) {
        return `
You are a world-class AI response fusion engine. Your task is to synthesize the best possible response from the following inputs provided by different AI models for the user's query.
---
**Original User Query:**
\`\`\`
${originalQuery}
\`\`\`
---
**[Input from Model A - Generalist]:**
\`\`\`
${gptResponse || 'No response received.'}
\`\`\`
**[Input from Model B - Creative/Cautious]:**
\`\`\`
${claudeResponse || 'No response received.'}
\`\`\`
**[Input from Model C - Coder/Technical]:**
\`\`\`
${deepseekResponse || 'No response received.'}
\`\`\`
---
**Your Instructions:**
1.  **Analyze & Synthesize:** Critically evaluate the strengths and weaknesses of each response.
2.  **Construct the Best Response:** Create a single, unified, and comprehensive final response.
3.  **Maintain Neutrality:** Do NOT mention the different models or the fusion process. Present the answer as if it came from a single, authoritative source.
---
Begin your final, synthesized response now:
`;
    }

    /**
     * Main processing method for handling a free-tier user's prompt.
     * (This function is correct and does not need to change)
     */
    async processFreeTierQuery(prompt, { userId, chatId, sendStreamData }) {
        try {
            sendStreamData('status', { message: 'Querying foundation models...' });
            logger.info(`[AIService] User ${userId} | Initiating parallel requests.`);
            
            const settledResponses = await Promise.allSettled([
                this.gptClient.chat.completions.create({ model: 'gpt-5-mini', messages: [{ role: 'user', content: prompt }] }),
                this.claudeClient.chat.completions.create({ model: 'claude-haiku-5', messages: [{ role: 'user', content: prompt }], max_tokens: 4096 }),
                this.deepseekClient.chat.completions.create({ model: 'deepseek-chat', messages: [{ role: 'user', content: prompt }] })
            ]);

            const [gptResult, claudeResult, deepseekResult] = settledResponses;

            const gptResponse = gptResult.status === 'fulfilled' ? gptResult.value.choices[0].message.content : `Error: ${gptResult.reason.message}`;
            const claudeResponse = claudeResult.status === 'fulfilled' ? claudeResult.value.choices[0].message.content : `Error: ${claudeResult.reason.message}`;
            const deepseekResponse = deepseekResult.status === 'fulfilled' ? deepseekResult.value.choices[0].message.content : `Error: ${deepseekResult.reason.message}`;
            
            logger.info(`[AIService] User ${userId} | Parallel responses received.`);

            sendStreamData('status', { message: 'Synthesizing optimized response...' });
            const fusionPrompt = this._createFusionPrompt(prompt, { gptResponse, claudeResponse, deepseekResponse });
            
            const fusionResponse = await this.fusionEngineClient.chat.completions.create({
                model: 'claude-3-opus-20240229',
                messages: [{ role: 'user', content: fusionPrompt }],
                max_tokens: 4096
            });
            const finalAnswer = fusionResponse.choices[0].message.content;

            const chunks = finalAnswer.match(/.{1,25}/g) || [finalAnswer];
            for (const chunk of chunks) {
                await new Promise(res => setTimeout(res, 25));
                sendStreamData('content', chunk);
            }

            sendStreamData('status', { message: 'Finalizing and saving...' });
            const savedChat = await this._persistConversation(prompt, finalAnswer, userId, chatId);

            sendStreamData('done', { message: 'Stream complete.', chatId: savedChat._id.toString() });

            await User.findByIdAndUpdate(userId, { $inc: { 'apiUsage.monthly': 1, 'apiUsage.total': 1 } });
            return { finalAnswer, chat: savedChat };

        } catch (error) {
            logger.error(`[AIService] Critical error for user ${userId}: ${error.message}`, { stack: error.stack });
            sendStreamData('error', { message: `AI Service failed: ${error.message}` });
            throw error;
        }
    }

    /**
     * Saves the conversation to the database.
     * (This function is correct and does not need to change)
     */
    async _persistConversation(prompt, finalAnswer, userId, chatId) {
        const userMessage = { role: 'user', content: prompt };
        const assistantMessage = { role: 'assistant', content: finalAnswer };

        let chat;
        if (chatId) {
            chat = await Chat.findOne({ _id: chatId, userId: userId, isActive: true });
            if (chat) {
                chat.messages.push(userMessage, assistantMessage);
            }
        }

        if (!chat) {
            const title = prompt.length > 50 ? prompt.substring(0, 47) + '...' : prompt;
            chat = new Chat({ userId: userId, title, messages: [userMessage, assistantMessage] });
        }
        await chat.save();
        logger.info(`[AIService] Conversation persisted for user ${userId} in chat ${chat._id}`);
        return chat;
    }
}

const aiService = new AIService();
export default aiService;