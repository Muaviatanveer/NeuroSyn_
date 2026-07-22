// src/config/modelConfig.js

/**
 * @file Centralized configuration for model selection within the ADRE.
 * This allows for easy swapping of models for different tasks without
 * changing the core logic of the agents or orchestrator.
 *
 * NOTE FOR DEBUGGING: We are temporarily switching all Anthropic models
 * to OpenAI to test for API connection stability.
 */
export const MODEL_CONFIG = {
    // Models for specific high-level reasoning tasks
    REASONING: {
        TOP_TIER: { client: 'openai', model: process.env.OPENAI_TOP_TIER_MODEL || 'gpt-4-turbo' },

        // --- CHANGE #1 ---
        // Was: { client: 'anthropic', model: process.env.ANTHROPIC_OPUS_MODEL }
        CRITIC: { client: 'openai', model: process.env.OPENAI_TOP_TIER_MODEL || 'gpt-4-turbo' },
        
        // --- CHANGE #2 ---
        // Was: { client: 'anthropic', model: process.env.ANTHROPIC_SONNET_MODEL }
        SYNTHESIZER: { client: 'openai', model: 'gpt-4o' }, // Switched to a strong OpenAI model
    },
    
    // Models for delegated tasks within the exploration loop
    DELEGATION: {
        // DeepSeek has been stable, so we leave it.
        COMPLEX_REASONING: { client: 'deepseek', model: process.env.DEEPSEEK_REASONER_MODEL },
        
        // --- CHANGE #3 ---
        // Was: { client: 'anthropic', model: process.env.FAST_MODEL } (Haiku)
        FAST_ANALYSIS: { client: 'openai', model: 'gpt-3.5-turbo-0125' }, // A fast and reliable OpenAI model for task decomposition
    },
};