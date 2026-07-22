// src/services/reasoning_engine/globalCritic.js

/**
 * @file This module acts as the global critic for the ADRE. After each exploration
 * cycle, it reviews and compares all active hypothesis workspaces to make strategic
 * decisions about which paths to continue exploring and which to prune.
 */

import logger from '../../utils/logger.js';
import { MODEL_CONFIG } from '../../config/modelConfig.js';

export class GlobalCritic {
  /**
   * @param {object} dependencies - The core dependencies.
   * @param {object} dependencies.clients - The initialized LLM clients.
   */
  constructor({ clients }) {
    this.clients = clients;
  }

  /**
   * Reviews all active workspaces, updates their confidence, and decides their fate.
   * @param {object} params
   * @param {Array<object>} params.workspaces - The current state of all workspaces from the WorkspaceManager.
   * @returns {Promise<object>} An object containing the list of hypotheses for the next cycle and a count of pruned ones.
   */
  async review({ workspaces }) {
    logger.info(`[ADRE|GlobalCritic] Starting review of ${workspaces.length} workspaces.`);

    if (workspaces.length <= 1) {
      logger.info('[ADRE|GlobalCritic] Only one or zero hypotheses remain, skipping comparative review.');
      return {
        nextActiveHypotheses: workspaces.map(ws => ws.hypothesis),
        prunedCount: 0,
      };
    }

    const summaries = workspaces.map(ws => ({
      id: ws.id,
      title: ws.hypothesis.title,
      initial_confidence: ws.hypothesis.initial_confidence,
      current_confidence: ws.confidence,
      status: ws.status,
      evidence_summary: ws.evidence.length > 0
        ? ws.evidence.map(e => e.summary).join('. ')
        : "No evidence gathered yet.",
      reasoning_summary: ws.reasoningLog.slice(-3).join('. ')
    }));

    const prompt = `
      You are a Chief Strategy Officer AI. Your task is to critically evaluate a portfolio of competing strategic hypotheses based on their progress.
      
      **Hypothesis Portfolio Status:**
      ${JSON.stringify(summaries, null, 2)}

      **Instructions:**
      Analyze the portfolio and for each hypothesis, provide an updated confidence score (from 0.0 to 1.0) and a brief justification for the new score.
      - Reward hypotheses that gather strong, supporting evidence.
      - Penalize hypotheses that encounter contradictions, gather weak evidence, or seem stalled.
      - A hypothesis with a confidence score below 0.2 should be marked for pruning.

      Return a single, valid JSON object. The object should have hypothesis IDs as keys.

      **JSON Output Structure:**
      {
        "hypothesis_id_1": {
          "updated_confidence": 0.85,
          "justification": "This hypothesis is strongly supported by the web search results and the prototype was successful."
        },
        "hypothesis_id_2": {
          "updated_confidence": 0.15,
          "justification": "This path has hit a dead-end. The academic search revealed this approach is outdated and impractical."
        }
      }
    `;
    
    // --- FINAL, ROBUST FIX ---
    // Get the preferred model for this task from the centralized config.
    let modelChoice = MODEL_CONFIG.REASONING.CRITIC;
    let llmClient = this.clients[modelChoice.client];

    // Check if the preferred client is unavailable (e.g., missing API key).
    if (!llmClient) {
        logger.warn(`[ADRE|GlobalCritic] Preferred client '${modelChoice.client}' is unavailable. Falling back to TOP_TIER model.`);
        modelChoice = MODEL_CONFIG.REASONING.TOP_TIER; // Use the most powerful reasoning model as a fallback.
        llmClient = this.clients[modelChoice.client];
    }
    
    // Check if even the fallback is unavailable.
    if (!llmClient) {
        logger.error(`[ADRE|GlobalCritic] CRITICAL: No available LLM clients for critique phase. Skipping review.`);
        // Gracefully exit without changing anything. The fallback in the catch block will handle this.
        return {
            nextActiveHypotheses: workspaces.filter(ws => ws.status === 'active').map(ws => ws.hypothesis),
            prunedCount: 0,
        };
    }
    // --- END OF FIX ---

    try {
        const response = await llmClient.chat.completions.create({
            model: modelChoice.model,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' }, // Enforce JSON output
        });
        
        const reviewResults = JSON.parse(response.choices[0].message.content);

        const nextActiveHypotheses = [];
        let prunedCount = 0;

        for (const ws of workspaces) {
            const review = reviewResults[ws.id];
            if (review && typeof review.updated_confidence === 'number') {
                ws.confidence = review.updated_confidence;
                ws.reasoningLog.push(`[GlobalCritic Review] New Confidence: ${ws.confidence}. Justification: ${review.justification || 'No justification provided.'}`);
                
                if (ws.confidence < 0.2) {
                    ws.status = 'pruned';
                    prunedCount++;
                }
            }

            if (ws.status === 'active') {
                ws.hypothesis.confidence = ws.confidence; // Update original hypothesis object for orchestrator
                nextActiveHypotheses.push(ws.hypothesis);
            }
        }
        
        logger.info(`[ADRE|GlobalCritic] Review complete. Pruned: ${prunedCount}. Remaining active: ${nextActiveHypotheses.length}.`);

        return { nextActiveHypotheses, prunedCount };

    } catch (error) {
        logger.error(`[ADRE|GlobalCritic] Failed to review hypotheses during LLM call: ${error.message}`, { stack: error.stack });
        // Fallback: If the critic fails for any reason, don't prune anything.
        return {
            nextActiveHypotheses: workspaces.filter(ws => ws.status === 'active').map(ws => ws.hypothesis),
            prunedCount: 0,
        };
    }
  }
}