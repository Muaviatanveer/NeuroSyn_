// src/services/reasoning_engine/hypothesisGenerator.js

/**
 * @file Responsible for generating multiple, diverse, and plausible strategic hypotheses
 * to solve a given problem definition. This is a critical step in the "Cognitive Flywheel"
 * that enables parallel exploration of different solution paths.
 */

import { v4 as uuidv4 } from 'uuid';
import logger from '../../utils/logger.js';
// Assume a config file for model selection exists to keep code clean
// import { MODEL_CONFIG } from '../../config/modelConfig.js';

export class HypothesisGenerator {
  /**
   * @param {object} dependencies - The core dependencies.
   * @param {object} dependencies.clients - The initialized LLM clients.
   */
  constructor({ clients }) {
    this.clients = clients;
  }

  /**
   * Generates a set of distinct strategic hypotheses.
   * @param {object} params
   * @param {object} params.problemDefinition - The detailed problem definition object from the orchestrator.
   * @returns {Promise<Array<object>>} A promise that resolves to an array of hypothesis objects.
   */
  async generate({ problemDefinition }) {
    logger.info('[ADRE|HypothesisGenerator] Generating strategic hypotheses...');

    const prompt = `
      You are an expert strategist and system architect. Your task is to devise 3-4 distinct, high-level, and plausible strategic hypotheses to solve the following complex problem. Each hypothesis must represent a genuinely different approach.

      **Problem Definition:**
      ${JSON.stringify(problemDefinition, null, 2)}

      **Instructions:**
      1.  Generate 3 to 4 unique strategic hypotheses.
      2.  For each hypothesis, create a high-level plan with 3-5 major steps.
      3.  Crucially, for each step in the plan, identify the primary tool that would be required (e.g., 'web_search', 'arxiv_search', 'code_execution', 'llm_reasoning').
      4.  Provide an initial confidence score (from 0.1 to 0.9) for each hypothesis based on your expert judgment.
      5.  Return the output as a single, valid JSON object with a key "hypotheses", which is an array of hypothesis objects.

      **JSON Output Structure:**
      {
        "hypotheses": [
          {
            "title": "A concise, descriptive title for the hypothesis.",
            "description": "A brief explanation of the core strategic approach.",
            "initial_confidence": 0.7,
            "plan": [
              { "step_title": "First major step", "description": "Details of the first step.", "required_tool": "tool_name" },
              { "step_title": "Second major step", "description": "Details of the second step.", "required_tool": "tool_name" }
            ]
          }
        ]
      }
    `;

    // Use a top-tier model for this creative and structured task.
    // In a real system, this would be read from MODEL_CONFIG
    const modelInfo = { client: 'openai', model: process.env.OPENAI_TOP_TIER_MODEL || 'gpt-5.5' }; // Example fallback

    try {
      const response = await this.clients[modelInfo.client].chat.completions.create({
        model: modelInfo.model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const result = JSON.parse(response.choices[0].message.content);

      if (!result.hypotheses || !Array.isArray(result.hypotheses)) {
        throw new Error("LLM returned an invalid format for hypotheses.");
      }

      // Finalize each hypothesis object with a unique ID.
      const finalizedHypotheses = result.hypotheses.map(h => ({
        id: uuidv4(),
        status: 'active', // All hypotheses start as active
        ...h
      }));

      logger.info(`[ADRE|HypothesisGenerator] Successfully generated ${finalizedHypotheses.length} hypotheses.`);
      return finalizedHypotheses;

    } catch (error) {
      logger.error(`[ADRE|HypothesisGenerator] Failed to generate hypotheses: ${error.message}`, { stack: error.stack });
      // In a production system, you might want to retry or have a simpler fallback.
      // For now, we throw to halt the reasoning cycle if this critical step fails.
      throw new Error(`Hypothesis generation failed: ${error.message}`);
    }
  }
}