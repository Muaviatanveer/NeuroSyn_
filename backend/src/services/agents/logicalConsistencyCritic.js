// src/agents/logicalConsistencyCritic.js (MERGED & ENHANCED)

import { BaseAgent } from '../baseAgent.js';
import logger from '../../utils/logger.js';

const BATCH_SIZE = 10; // Process 10 thoughts at a time. This is tunable.

export class LogicalConsistencyCritic extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "LogicalConsistencyCritic",
            capabilities: ["critique", "logical_reasoning"],
            clients,
            type: "Specialized"
        });
    }

    async think({ thoughts }) {
        if (!thoughts || thoughts.length === 0) {
            logger.warn(`[${this.name}] No thoughts provided to critique.`);
            return { summary: "No thoughts were available to critique.", evaluations: [] };
        }

        logger.info(`[${this.name}] Critiquing ${thoughts.length} thoughts...`);

        // --- BATCHING LOGIC INTEGRATION ---
        // If the number of thoughts is too large, switch to batch processing mode.
        if (thoughts.length > BATCH_SIZE) {
            logger.info(`[${this.name}] Large input detected (${thoughts.length} thoughts). Activating internal batch processing.`);
            return await this._critiqueInBatches(thoughts);
        } else {
            // Otherwise, use the standard single-request method (which still has fallbacks).
            return await this._critiqueSingleBatch(thoughts);
        }
    }

    /**
     * Handles the critique process for a single batch of thoughts, with built-in fallbacks.
     * @param {Array} thoughtBatch - A slice of the thoughts array.
     * @param {number} batchNum - The current batch number for logging.
     * @param {number} totalBatches - The total number of batches for logging.
     * @returns {Promise<object>} - The structured verdict from an LLM.
     */
    async _critiqueSingleBatch(thoughtBatch, batchNum = 1, totalBatches = 1) {
        const formattedThoughts = thoughtBatch.map((t, index) =>
            `--- Thought ${index + 1} from ${t.agentName || 'Unknown'} ---\n${t.content}`
        ).join('\n\n');

        const systemPrompt = `
You are a meticulous Logical Consistency Critic. Your task is to analyze the provided "thoughts" from different AI agents.
IMPORTANT: You are seeing a batch of thoughts. Your critique should focus exclusively on the thoughts presented to you here.

Identify any logical fallacies, internal contradictions, or inconsistencies between the thoughts in this batch.
Evaluate each thought on a scale of 1 (poor) to 10 (excellent) for its logical rigor.
Your output must be ONLY a single, valid JSON object that adheres to the specified schema.

JSON Schema:
{
  "summary": "A brief, one-sentence summary of your overall findings for THIS BATCH.",
  "evaluations": [
    {
      "agentName": "Name of the agent who wrote the thought",
      "score": "Your logical consistency score from 1-10",
      "critique": "Your specific critique of this thought's logic. Be concise."
    }
  ]
}`;

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Please analyze these thoughts for logical consistency:\n\n${formattedThoughts}` }
        ];

        try {
            // Attempt 1: Use the primary client (OpenAI)
            const openai = this.getClient('openai');
            logger.info(`[${this.name}] Attempting critique with OpenAI for batch ${batchNum}/${totalBatches}...`);
            const response = await openai.chat.completions.create({
                model: 'gpt-5.5',
                response_format: { type: "json_object" },
                messages,
                temperature: 0.2,
            });
            return JSON.parse(response.choices[0].message.content);

        } catch (openaiError) {
            logger.warn(`[${this.name}] OpenAI call failed for batch ${batchNum}/${totalBatches}: ${openaiError.message}. Attempting fallback to Grok...`);

            try {
                // Attempt 2: Use the Grok client as a fallback
                const grok = this.getClient('grok');
                if (!grok) {
                    throw new Error("Grok fallback client is not available in this agent.");
                }

                logger.info(`[${this.name}] Attempting critique with Grok for batch ${batchNum}/${totalBatches}...`);
                const response = await grok.chat.completions.create({
                    model: 'grok-5', // Or whichever model you prefer
                    response_format: { type: "json_object" },
                    messages,
                    temperature: 0.2,
                });
                return JSON.parse(response.choices[0].message.content);

            } catch (grokError) {
                logger.error(`[${this.name}] Grok fallback also failed for batch ${batchNum}/${totalBatches}: ${grokError.message}`);
                // Return a structured error that conforms to the expected JSON schema.
                return {
                    summary: `Critique for this batch failed. Primary error: ${openaiError.message}. Fallback error: ${grokError.message}`,
                    evaluations: thoughtBatch.map(t => ({
                        agentName: t.agentName || 'Unknown',
                        score: 0,
                        critique: "Could not be evaluated due to multiple API failures."
                    })),
                };
            }
        }
    }

    /**
     * Splits thoughts into batches and processes them in parallel, then aggregates the results.
     * @param {Array} allThoughts - The full list of thoughts.
     * @returns {Promise<object>} - A single, aggregated critique from all batches.
     */
    async _critiqueInBatches(allThoughts) {
        const batches = [];
        for (let i = 0; i < allThoughts.length; i += BATCH_SIZE) {
            batches.push(allThoughts.slice(i, i + BATCH_SIZE));
        }

        logger.info(`[${this.name}] Split into ${batches.length} batches of up to ${BATCH_SIZE} thoughts each.`);

        // Process all batches in parallel for maximum efficiency.
        const batchPromises = batches.map((batch, index) =>
            this._critiqueSingleBatch(batch, index + 1, batches.length)
        );
        
        const batchResults = await Promise.all(batchPromises);

        // --- AGGREGATION LOGIC ---
        // Combine the results from all batches into one final, coherent object.
        const finalEvaluations = [];
        const summaryPoints = [];
        
        for (const result of batchResults) {
            if (result.evaluations) {
                finalEvaluations.push(...result.evaluations);
            }
            if (result.summary) {
                summaryPoints.push(result.summary);
            }
        }
        
        const finalSummary = `Overall critique synthesized from ${batches.length} batches: ${summaryPoints.join(' ')}`;
        
        logger.info(`[${this.name}] Aggregated critique from all batches successfully.`);

        return {
            summary: finalSummary,
            evaluations: finalEvaluations,
        };
    }
}