// src/utils/llmClient.js (FINAL, CORRECTED VERSION)

import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import logger from './logger.js';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

// Create a dedicated client for OpenAI
export const openAIClient = new OpenAI({
    apiKey: OPENAI_API_KEY,
});
logger.info('[LLM Client] OpenAI client initialized successfully.');

// Create a dedicated client for Anthropic (Claude)
export const anthropicClient = new Anthropic({
    apiKey: ANTHROPIC_API_KEY,
});
logger.info('[LLM Client] Anthropic client initialized successfully.');

// For backwards compatibility, you can keep a default export,
// but we will now use the specific clients in our services.
export const llmClient = openAIClient;