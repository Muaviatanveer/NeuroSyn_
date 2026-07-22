import { BaseAgent } from '../../baseAgent.js';
import logger from '../../../utils/logger.js';

/**
 * @class DeepSeekAgent
 * An agent that connects to the DeepSeek API to perform cognitive tasks.
 * It's designed to be versatile and can be used for reasoning, critique,
 * or synthesis depending on the prompt it receives.
 */
export class DeepSeekAgent extends BaseAgent {
    constructor({ model = 'deepseek-reasoner', apiKey, clients }) {
        super({
            name: `DeepSeekAgent-${model}`,
            provider: 'DeepSeek', // Set the provider name
            capabilities: [], // Capabilities are assigned during registration, not here.
            clients: clients,
            type: 'LLM'
        });
        this.model = model;
        // The actual API key is managed by the client, which should be initialized elsewhere.
        logger.info(`DeepSeekAgent instance created for model: ${this.model}`);
    }

    /**
     * The core cognitive function of the agent.
     * @param {object} input - The input package for the agent.
     * @param {string} input.prompt - The main prompt or question.
     * @param {string} [input.context] - Optional contextual information.
     * @param {string} [input.systemPromptVariant] - An overriding system prompt.
     * @returns {Promise<object>} A promise that resolves to a structured output.
     */
    async think({ prompt, context = null, systemPromptVariant = null }) {
        const deepseek = this.getClient('deepseek');
        if (!deepseek) {
            throw new Error('DeepSeek client has not been initialized or provided.');
        }

        const systemPrompt = systemPromptVariant || "You are a helpful and brilliant AI assistant, skilled in reasoning, analysis, and communication.";
        
        const messages = [
            { role: 'system', content: systemPrompt }
        ];

        if (context) {
            messages.push({ role: 'system', content: `Relevant Context:\n${context}` });
        }

        messages.push({ role: 'user', content: prompt });

        try {
            logger.info(`[DeepSeekAgent] Sending request to model ${this.model}.`);

            const response = await deepseek.chat.completions.create({
                model: this.model,
                messages: messages,
                max_tokens: 4096,
                temperature: 0.7,
                stream: false // Non-streaming for standard think/critique tasks
            });
            
            const content = response.choices[0]?.message?.content;
            if (!content) {
                throw new Error("API response did not contain valid content.");
            }

            logger.info(`[DeepSeekAgent] Received successful response.`);

            // Return a standardized object that other services expect
            return {
                content: content,
                tokens: {
                    prompt_tokens: response.usage.prompt_tokens,
                    completion_tokens: response.usage.completion_tokens,
                    total_tokens: response.usage.total_tokens,
                },
                model: this.model
            };
        } catch (error) {
            logger.error(`[DeepSeekAgent] API call failed: ${error.message}`);
            // Re-throw the error so the AgentLifecycleManager can catch it and trigger a fallback.
            throw error; 
        }
    }
}