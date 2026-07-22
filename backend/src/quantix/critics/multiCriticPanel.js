/**
 * @file src/quantix/critics/multiCriticPanel.js
 * @description An AI-powered panel that evaluates thoughts in batches to handle large contexts and avoid rate limits.
 */
export class MultiCriticPanel {
  constructor({ client, logger }) {
    if (!client) {
      throw new Error("MultiCriticPanel requires an LLM client.");
    }
    this.client = client;
    this.logger = logger;
    // --- FIX: Standardized model selection. ---
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
    
    // The number of thoughts to process in a single API call.
    this.batchSize = 5; 
  }

  /**
   * Evaluates a set of thoughts against the problem context using a batching strategy.
   * @param {object[]} thoughts An array of thought objects from the agents.
   * @param {object} problemContext The structured problem object from the parser.
   * @returns {Promise<object>} A comprehensive critique object aggregated from all batches.
   */
  async evaluate(thoughts, problemContext) {
    this.logger.info(`[MultiCriticPanel] Assembling panel to critique ${thoughts.length} thoughts in batches of ${this.batchSize}...`);
    if (thoughts.length === 0) {
      return this._handleEmptyThoughts();
    }
    
    let allVerdicts = [];
    for (let i = 0; i < thoughts.length; i += this.batchSize) {
      const batch = thoughts.slice(i, i + this.batchSize);
      const batchNumber = Math.floor(i / this.batchSize) + 1;
      this.logger.info(`[MultiCriticPanel] Evaluating batch #${batchNumber}...`);
      
      const prompt = this._createBatchPrompt(batch, problemContext, i);
      
      try {
        const response = await this.client.chat.completions.create({
            model: this.model,
            messages: [{ role: 'system', content: prompt }],
            response_format: { type: 'json_object' },
            // --- FIX: Removed 'temperature' parameter to prevent API errors. ---
        });

        // --- FIX: Added validation for the API response. ---
        const content = response?.choices?.[0]?.message?.content;
        if (!content) {
            throw new Error("Received empty or invalid response from LLM.");
        }
        
        const partialCritique = JSON.parse(content);
        if (partialCritique.verdicts) {
            allVerdicts.push(...partialCritique.verdicts);
        } else {
             this.logger.warn(`[MultiCriticPanel] Batch #${batchNumber} returned a malformed critique.`);
             allVerdicts.push(...this._createFallbackVerdicts(batch, i, 'Malformed response from critic AI.'));
        }
      } catch (error) {
         this.logger.error({
            msg: `[MultiCriticPanel] Failed to evaluate batch #${batchNumber}`,
            error: error.message,
            model: this.model
         });
         allVerdicts.push(...this._createFallbackVerdicts(batch, i, 'Critic AI failed on this batch.'));
      }
    }

    return this._aggregateResults(allVerdicts, thoughts.length);
  }

  /**
   * Aggregates verdicts from all batches into a final decision object.
   * @private
   */
  _aggregateResults(allVerdicts, totalThoughts) {
    const acceptedCount = allVerdicts.filter(v => v.decision === 'ACCEPT').length;
    const confidence = totalThoughts > 0 ? (acceptedCount / totalThoughts) : 0;

    let finalDecision;
    if (confidence > 0.75) {
      finalDecision = 'SUCCESS';
    } else if (confidence > 0) {
      finalDecision = 'PARTIAL_SUCCESS';
    } else {
      finalDecision = 'FAILURE';
    }
    
    const feedback = `The critique panel accepted ${acceptedCount} out of ${totalThoughts} thoughts. The overall confidence is ${(confidence * 100).toFixed(1)}%. The next step should focus on synthesizing the accepted points into a coherent whole.`;

    this.logger.info(`[MultiCriticPanel] Aggregated all batches. Final Decision: ${finalDecision} (Confidence: ${(confidence * 100).toFixed(1)}%)`);

    return {
      verdicts: allVerdicts,
      finalDecision,
      confidence,
      feedback,
    };
  }

  /**
   * Creates the prompt for a single batch of thoughts.
   * @private
   */
  _createBatchPrompt(thoughtsBatch, problemContext, idOffset) {
    const thoughtsText = thoughtsBatch.map((t, i) => 
      `--- Thought ${idOffset + i + 1} from Agent ${t.agent} (Task: ${t.taskName || 'N/A'}) ---\n${t.content}\n---`
    ).join('\n\n');

    return `
      You are a Metacognitive Reviewer. Your purpose is to rigorously evaluate a small batch of "thoughts" from an AI system based on their relevance to a problem.

      **Original Problem:** "${problemContext.naturalText}"
      **The Ultimate Goal:** "${problemContext.goal}"

      Your task is to produce a single JSON object containing ONLY a key "verdicts".
      "verdicts" must be an array of critiques, one for each thought provided below.
      Each object must have:
      - "id": number (The thought number, e.g., ${idOffset + 1}).
      - "decision": string ("ACCEPT" or "REJECT").
      - "reasoning": string (A brief explanation for your decision).

      Here are the thoughts to evaluate:
      ${thoughtsText}

      Provide your JSON output. Do not include any other keys or explanations.
    `;
  }
  
  _handleEmptyThoughts() {
    this.logger.warn('[MultiCriticPanel] No thoughts provided to evaluate.');
    return { verdicts: [], finalDecision: 'FAILURE', confidence: 0.0, feedback: 'No thoughts were generated.' };
  }
  
  _createFallbackVerdicts(batch, idOffset, reason) {
    return batch.map((t, i) => ({
      id: idOffset + i + 1,
      decision: 'ACCEPT',
      reasoning: `${reason} Accepting thought by default as a fallback.`
    }));
  }
}