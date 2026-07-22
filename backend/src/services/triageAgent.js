// backend/src/services/triageAgent.js

import logger from '../utils/logger.js';
import OpenAI from 'openai';

/**
 * The TriageAgent is the intelligent "cognitive router" for the SynapseFabric.
 * Its sole responsibility is to analyze an incoming prompt and decide which
 * reasoning pipeline is best suited to handle it:
 * 
 * - 'fast_research': For standard content generation, summarization, and direct questions.
 *                    This path is optimized for speed and efficiency.
 * 
 * - 'deep_reasoning': For complex problems requiring multi-step reasoning, self-correction,
 *                     formal logic, or strict protocol adherence. This path is
 *                     optimized for robustness and accuracy.
 */
export class TriageAgent {
  constructor({ clients }) {
    if (!clients || !clients.openai) {
      throw new Error("TriageAgent requires an OpenAI client instance.");
    }
    // We use a fast and cheap model for this decision-making process.
    this.client = clients.openai;
    this.model = 'gpt-5-mini';
  }

  /**
   * Assesses the user's prompt to determine the optimal processing path.
   * @param {string} prompt - The user's input prompt.
   * @returns {Promise<{reasoning_path: 'fast_research' | 'deep_reasoning', complexity: 'low' | 'medium' | 'high'}>} The determined path and complexity.
   */
  async assess(prompt) {
    const systemPrompt = `You are a TriageAgent, a component in a larger AI system. Your task is to analyze the user's prompt and determine the correct processing pipeline.
You must choose between two paths:
1.  'fast_research': Use for standard requests like summarization, explanation, report generation, creative writing, and answering general knowledge questions. This path is fast and efficient.
2.  'deep_reasoning': Use for complex, multi-step problems, mathematical proofs, logical puzzles, algorithm generation, code verification, or requests that demand high levels of rigor, self-correction, and formal reasoning.

You MUST respond ONLY with a JSON object in the following format:
{"reasoning_path": "your_choice", "complexity": "low|medium|high"}`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1, // We want deterministic, consistent decisions
      });

      const decisionJson = response.choices[0].message.content;
      const decision = JSON.parse(decisionJson);

      // Validate the response from the LLM
      if ((decision.reasoning_path === 'fast_research' || decision.reasoning_path === 'deep_reasoning') && decision.complexity) {
        logger.info(`[TriageAgent] Decision for prompt: Path='${decision.reasoning_path}', Complexity='${decision.complexity}'`);
        return decision;
      } else {
        throw new Error("Invalid JSON structure received from TriageAgent LLM.");
      }

    } catch (error) {
      logger.error(`[TriageAgent] LLM-based triage failed: ${error.message}. Defaulting to deep_reasoning path for safety.`);
      // If the intelligent triage fails, we MUST default to the most robust path.
      return { reasoning_path: 'deep_reasoning', complexity: 'high' };
    }
  }
}