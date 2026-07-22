/**
 * @file src/quantix/synthesis/synthesizer.js
 * @description Creates a final mathematical proof by first constructing the logical steps (S1) 
 *              and then explaining and formatting them (S2), maintaining full context throughout.
 */
// --- FIX: Removed local logger import, assuming appLogger is passed from a central point. ---
// import logger from '../../utils/logger.js';

export class Synthesizer {
  constructor({ client, logger: appLogger }) {
    if (!client) {
      throw new Error("Synthesizer requires an LLM client.");
    }
    this.client = client;
    this.logger = appLogger;
    // --- FIX: Standardized model selection. ---
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
  }

  /**
   * Orchestrates the mathematical synthesis pipeline, passing full context to each stage.
   */
  async synthesize(problemContext, acceptedThoughts, feedback) {
    this.logger.info(`[Synthesizer] Starting 2-stage mathematical synthesis with ${acceptedThoughts.length} accepted thoughts.`);
    if (acceptedThoughts.length === 0) {
      this.logger.warn("[Synthesizer] Synthesis halted: No thoughts were accepted by the critic.");
      return `The Quantix engine was unable to produce a satisfactory solution. The final critique was: "${feedback}"`;
    }

    try {
      // STAGE 1: Construct the raw, logical proof using the full context.
      const s1_logicalProof = await this._stage1_constructProof(problemContext, acceptedThoughts, feedback);
      this.logger.info("[Synthesizer] S1: Logical Proof construction complete.");

      // STAGE 2: Explain and format the proof, also using the full context to guide the explanation.
      const s2_finalAnswer = await this._stage2_explainAndFormat(problemContext, s1_logicalProof, feedback);
      this.logger.info("[Synthesizer] S2: Final explanation and formatting complete.");

      return s2_finalAnswer;
    } catch (error) {
      this.logger.error(`[Synthesizer] An error occurred during the synthesis pipeline: ${error.message}`);
      return `An error occurred during the final synthesis stage: ${error.message}`;
    }
  }

  /**
   * S1: "The Proof Constructor"
   * Assembles agent thoughts into a step-by-step logical argument.
   * @private
   */
  async _stage1_constructProof(problemContext, thoughts, feedback) {
    const thoughtsText = thoughts.map(t => `--- Contribution from ${t.agent} on task "${t.taskName}" ---\n${t.content}\n---`).join('\n\n');

    const systemPrompt = `
      You are S1, a hyper-logical AI specializing in mathematical proofs. Your task is to analyze a collection of thoughts from other AI agents and construct a single, rigorous, step-by-step proof.
      - Your output must ONLY be the logical steps of the proof. Do not add introductions, conclusions, or lengthy explanations.
      - Discard any thoughts that are irrelevant, incorrect, or redundant.
      - Arrange the correct logical statements in their proper deductive order, from premises to conclusion.
      - Use clear, unambiguous mathematical language. LaTeX is encouraged for formulas.
      - The result should be a raw but perfectly structured logical argument that directly addresses the goal.`;

    const userPrompt = `
      **Original Problem:** "${problemContext.naturalText}"
      **Primary Goal:** "${problemContext.goal}"
      **Guiding Feedback from Critique:** "${feedback}"

      **Agent Thoughts to Assemble:**
      ${thoughtsText}

      Now, construct the raw, step-by-step logical proof.`;

    return this._callLLM(systemPrompt, userPrompt);
  }

  /**
   * S2: "The Explainer & Formatter"
   * Takes a raw proof and turns it into a polished, human-readable document, guided by the original context and feedback.
   * @private
   */
  async _stage2_explainAndFormat(problemContext, logicalProof, feedback) {
    const systemPrompt = `
      You are S2, an expert mathematics communicator and teacher. Your task is to take a raw, step-by-step logical proof and transform it into a beautifully formatted, comprehensive, and easy-to-understand final answer for a user.
      - Write a clear introduction that states the problem and the overall proof strategy.
      - Go through each step of the provided "Raw Logical Proof" and write a clear, explanatory paragraph for it. Explain the reasoning behind the step.
      - Use the "Guiding Feedback" to inform the tone and focus of your explanation. For example, if the feedback mentions simplicity, make the explanation accessible.
      - Format all mathematical notation using LaTeX within Markdown.
      - Structure the entire response with clear headings (e.g., "Introduction", "Proof", "Conclusion").
      - Write a concluding paragraph that summarizes the result.
      - The final output should be a complete, standalone document.`;
      
    const userPrompt = `
      **Original Problem:** "${problemContext.naturalText}"
      **Primary Goal:** "${problemContext.goal}"
      **Guiding Feedback from Critique:** "${feedback}"

      **Raw Logical Proof to Explain and Format:**
      ---
      ${logicalProof}
      ---

      Now, produce the final, polished, human-readable explanation of this proof, keeping all context in mind.`;

    return this._callLLM(systemPrompt, userPrompt);
  }

  /**
   * A reusable LLM caller for all synthesizer functions.
   * @private
   */
  async _callLLM(systemPrompt, userPrompt) {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      // --- FIX: Removed 'temperature' parameter to prevent API errors. ---
    });
    // --- FIX: Added validation for the API response. ---
    const content = response?.choices?.[0]?.message?.content;
    if (!content) {
        throw new Error("Synthesizer received an empty response from the LLM.");
    }
    return content;
  }
}