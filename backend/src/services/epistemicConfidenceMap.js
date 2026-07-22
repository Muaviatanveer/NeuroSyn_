// backend/src/services/epistemicConfidence.js

import logger from '../utils/logger.js';

/**
 * @class EpistemicConfidence
 * @description Evaluates the system's final output to assign an explainable confidence score.
 * This is a critical component of Phase 5.
 */
export class EpistemicConfidence {
    constructor({ clients }) {
        if (!clients?.openai) {
            throw new Error("[EpistemicConfidence] Requires OpenAI client for evaluation.");
        }
        this.openai = clients.openai;
        logger.info('EpistemicConfidence v2 initialized.');
    }

    /**
     * Assigns a confidence score and provides a reason for it.
     * @param {object} cognitiveTrace - The complete record of the cognitive cycle.
     * @returns {Promise<{score: number, reason: string}>} A confidence object.
     */
    async evaluate(cognitiveTrace) {
        logger.info('[EpistemicConfidence] Evaluating final synthesis for confidence score...');

        const { finalAnswer, thoughts, critique, retrievedContext } = cognitiveTrace;

        const systemPrompt = `
You are a meticulous and impartial Epistemic Confidence evaluation agent. Your purpose is to assess the system's final answer and provide a single confidence score from 0.00 to 1.00, along with a concise justification for that score.

You must return a valid JSON object with ONLY the following two keys:
1. "score": A single float representing overall confidence.
2. "reason": A single, concise sentence explaining the score.

Follow these reasoning steps to determine the score:
1.  **Source Congruence:** Does the answer align with the provided context and thoughts? Penalize hallucinations or unsupported claims.
2.  **Critique Alignment:** Did the answer successfully address the points raised by the Critique Council?
3.  **Logical Cohesion:** Is the answer logically sound and free of contradictions?
4.  **Completeness:** Does the answer fully address the original user prompt?
5.  **Ambiguity & Hedging:** High confidence answers are assertive. Low confidence answers should be flagged if the system didn't acknowledge its own uncertainty.
`;

        const userPrompt = `
# Cognitive Cycle Data for Evaluation

## 1. Retrieved Context Summary:
- Data retrieved: ${retrievedContext?.length > 0 ? 'Yes' : 'No'}
- Number of documents: ${retrievedContext?.length || 0}
- Potential for knowledge gaps: ${cognitiveTrace.knowledgeVoidSignal ? 'High' : 'Low'}

## 2. Agent Thoughts & Critique Summary:
- Number of agents contributing: ${thoughts?.length || 0}
- Critique consensus: ${critique?.finalDecision || 'N/A'}
- Contradicting thoughts noted: ${critique?.conflicts > 0 ? 'Yes' : 'No'}

## 3. Final Synthesized Answer to Evaluate:
\`\`\`
${finalAnswer}
\`\`\`
---
Based on your analysis of the data above, respond ONLY with the required JSON object containing your final confidence "score" and "reason".
`;

        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-5.5", // Strong model for reliable evaluation
                messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
                temperature: 0.1,
                // The prompt is structured to force JSON output reliably
            });

            // Clean the response to ensure it's valid JSON
            let responseText = response.choices[0].message.content.trim();
            responseText = responseText.replace(/```json/g, '').replace(/```/g, '');

            const confidence = JSON.parse(responseText);

            // Basic validation
            if (typeof confidence.score !== 'number' || typeof confidence.reason !== 'string') {
                 throw new Error("Generated confidence object is missing required keys.");
            }
            confidence.score = Math.max(0, Math.min(1, confidence.score)); // Clamp score between 0 and 1

            logger.info(`[EpistemicConfidence] Generated confidence: ${confidence.score.toFixed(2)} - Reason: ${confidence.reason}`);
            return confidence;

        } catch (error) {
            logger.error(`[EpistemicConfidence] LLM-based evaluation failed: ${error.message}. Returning fallback.`);
            return {
                score: 0.5,
                reason: "Confidence evaluation failed due to an internal error; this score is a default."
            };
        }
    }
}