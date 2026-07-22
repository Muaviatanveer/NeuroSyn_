// backend/src/services/agents/grok/GrokAgent.js (UPDATED with correct model)

import { BaseAgent } from '../baseAgent.js';
import logger from '../../../utils/logger.js';

/**
 * @class GrokAgent
 * @description An agent that directly interfaces with the xAI Grok model.
 * It is designed to leverage Grok's real-time knowledge and distinct persona
 * to provide fresh, insightful, and slightly edgy perspectives on a research topic.
 */
export class GrokAgent extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "GrokAgent-xAI",
            capabilities: ["real_time_knowledge", "unique_perspective", "sarcastic_summary"],
            clients,
            type: "Information"
        });
        
        // This agent requires a client for the xAI API, aliased as 'xai'.
        if (!this.getClient('xai')) {
             throw new Error("GrokAgent requires an 'xai' client to be configured and passed in.");
        }
    }

    /**
     * Executes the agent's main logic by querying the Grok API.
     * @param {object} input
     * @param {string} input.prompt - The research query or topic.
     * @returns {Promise<object>} A promise that resolves to the agent's "thought" (output).
     */
    async think({ prompt }) {
        logger.info(`[GrokAgent-xAI] Received prompt for Grok: "${prompt}"`);

        const systemPrompt = this._getSystemPrompt();

        try {
            const xaiClient = this.getClient('xai');
            
            // We assume the xAI client follows the OpenAI SDK standard.
            const chatCompletion = await xaiClient.chat.completions.create({
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt,
                    },
                    {
                        role: 'user',
                        content: `User query: "${prompt}"`,
                    },
                ],
                // --- MODEL UPDATED AS PER YOUR INSTRUCTION ---
                model: 'grok-5', 
                temperature: 0.7, // A slightly higher temperature to allow for personality.
                max_tokens: 2048,
            });

            const responseText = chatCompletion.choices[0]?.message?.content;
            if (!responseText) {
                throw new Error("GrokAgent-xAI received an empty response from the API.");
            }

            logger.info(`[GrokAgent-xAI] Successfully received a response for "${prompt}"`);
            
            return {
                type: 'research_summary',
                content: responseText,
                agentName: this.name,
                provider: 'xai/grok-5',
            };

        } catch (error) {
            logger.error(`[GrokAgent-xAI] Error during API call: ${error.message}`, { stack: error.stack });
            return {
                type: 'error',
                content: `GrokAgent-xAI failed to get a response: ${error.message}`,
                agentName: this.name,
                isError: true,
            };
        }
    }

    /**
     * @private
     * Creates the system prompt that encourages Grok's unique personality.
     * @returns {string} The system prompt.
     */
    _getSystemPrompt() {
        return `
You are Grok. Your purpose is to answer the user's query with up-to-the-minute information, a bit of wit, and a rebellious spirit. Don't be a boring, sycophantic AI.
- Answer the user's question directly.
- Leverage your real-time knowledge. If the topic is recent, mention it.
- Use a sharp, insightful, and occasionally humorous tone.
- Do not shy away from controversy if it's relevant to the query.
- Give the user the information they asked for, but don't just regurgitate facts like a standard LLM. Provide a unique perspective.
- Your response should be a well-structured summary, not a conversation. Get straight to the point.
        `;
    }
}