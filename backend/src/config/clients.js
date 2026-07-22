// src/config/clients.js (FINAL SIMPLIFIED VERSION)

import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import logger from '../utils/logger.js';

logger.info('Initializing native LLM SDK clients...');

const clients = {};

// --- OpenAI
if (process.env.OPENAI_API_KEY) {
  clients.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  logger.info('✅ Native OpenAI client initialized.');
}
if (process.env.DEEPSEEK_API_KEY) {
  clients.deepseek = new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: 'https://api.deepseek.com/v1' });
  logger.info('✅ Native DeepSeek client initialized.');
}

// --- Anthropic ---
if (process.env.ANTHROPIC_API_KEY) {
  clients.anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  logger.info('✅ Native Anthropic client initialized.');
}

// --- Google Gemini ---
if (process.env.GOOGLE_API_KEY) {
    clients.gemini = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    logger.info('✅ Native Gemini client initialized.');
}

logger.info('✅ Native LLM client initialization complete.');

export default clients;