import logger from '../utils/logger.js';

// Re-usable LLM caller for all synthesizer functions
// Assumes clients object with an 'anthropic' client is passed in.
async function _callSynthesizerLLM(systemPrompt, userPrompt, clients) {
    if (!clients || !clients.anthropic) {
        throw new Error('Anthropic client is not available for synthesis.');
    }
    try {
        const response = await clients.anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 4096,
            temperature: 0.5,
            system: systemPrompt,
            messages: [{ role: "user", content: userPrompt }],
        });
        return response.content[0].text;
    } catch (error) {
        logger.error(`[Synthesizer] LLM call failed: ${error.message}`);
        throw new Error(`Synthesis LLM call failed: ${error.message}`);
    }
}

/**
 * @S1 "The Factual Integrator"
 * Synthesizes raw agent outputs into a structured, logical, and factual summary.
 * It focuses on integrating facts, identifying key points, and removing redundancy.
 *
 * @param {string[]} agentOutputs - Array of text outputs from research agents.
 * @param {string} researchQuery - The original user query.
 * @param {object} clients - The LLM clients object.
 * @param {string} [persona='Factual Integrator AI'] - The persona for S1 to adopt.
 * @returns {Promise<string>} A structured, fact-based synthesis.
 */
export async function synthesizeLogic(agentOutputs, researchQuery, clients, persona = 'Factual Integrator AI') {
    logger.info('[Synthesizer-S1] Starting logical synthesis...');
    const systemPrompt = `
You are S1, a ${persona}. Your core role is to process raw outputs from multiple research agents and synthesize them into a single, structured, and factual document.
- Combine and de-duplicate information from all sources.
- Identify the most critical facts, data points, and key findings related to the user's query.
- Structure the output logically with clear headings and bullet points.
- Do NOT add any interpretation, opinion, or information not present in the sources.
- Remain strictly objective and neutral, even if your persona is creative. Your primary function is factual integration.
- Cite which agent provided which key piece of information where appropriate, e.g., (Source: Agent-1).
- If there are conflicting facts, present both and note the disagreement, e.g., "Agent A states X, while Agent B states Y."
    `;

    const userPrompt = `
Original Research Query: "${researchQuery}"

Raw outputs from research agents:
${agentOutputs.map((out, i) => `--- START AGENT ${i+1} OUTPUT ---\n${out}\n--- END AGENT ${i+1} OUTPUT ---\n\n`).join('')}

Synthesize this information into a structured, factual document as per your instructions.
    `;

    return await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
}

/**
 * @S2 "The Balanced Perspectivist"
 * Takes the factual S1 output and enriches it by adding context, exploring different perspectives,
 * and identifying potential biases or gaps.
 *
 * @param {string} s1_output - The structured text from synthesizeLogic (S1).
 * @param {string} researchQuery - The original user query.
 * @param {object} clients - The LLM clients object.
 * @returns {Promise<string>} An enriched, balanced, and contextualized synthesis.
 */
export async function synthesizeBalance(s1_output, researchQuery, clients) {
    logger.info('[Synthesizer-S2] Starting balance and perspective synthesis...');
    const systemPrompt = `
You are S2, a "Balanced Perspectivist" AI. Your role is to enhance a factual summary by adding depth, context, and multiple viewpoints.
- Analyze the provided "Factual Summary" for potential gaps, unstated assumptions, and biases.
- Introduce alternative interpretations or counterarguments to the key findings.
- Broaden the context. What are the wider implications of this information?
- Frame the information in a more narrative and understandable way without sacrificing factual accuracy.
- Ensure the result is balanced and represents diverse perspectives on the topic.
- Do not remove facts from the original summary; your job is to add to it and reframe it.
    `;

    const userPrompt = `
Original Research Query: "${researchQuery}"

Factual Summary from S1:
---
${s1_output}
---

Now, enrich this summary as per your instructions to create a balanced and contextualized document.
    `;

    return await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
}

/**
 * @S3 "The Final Polish"
 * Takes the balanced S2 output and refines it into a polished, publication-quality final response
 * for the user. It focuses on clarity, tone, and formatting based on user requirements.
 *
 * @param {string} s2_output - The balanced text from synthesizeBalance (S2).
 * @param {string} researchQuery - The original user query.
 * @param {object} clients - The LLM clients object.
 * @param {string} [persona='Master Communicator AI'] - The final persona for the user-facing response.
 * @param {string} [tone='helpful, expert'] - The tone for the user-facing response.
 * @returns {Promise<string>} A final, polished, and user-ready answer.
 */
export async function synthesizePrecision(s2_output, researchQuery, clients, persona = 'Master Communicator AI', tone = 'helpful, expert') {
    logger.info('[Synthesizer-S3] Starting final precision and polishing...');
    const systemPrompt = `
You are S3, a ${persona}. Your role is to take a detailed, balanced analysis and transform it into a final, clean, and highly polished response for the end-user.
- Adopt a ${tone} tone.
- Your output MUST be a detailed, comprehensive document, NOT a short summary.
- For each section, you must elaborate on the key points using the provided analysis. Do not just list them. Explain the "how" and the "why."
- Format the response beautifully using markdown (headings, bold text, lists) to make it easy to read and digest.
- Start with a direct, executive summary that immediately answers the user's core question.
- Then, expand with detailed sections, using the full depth of the provided analysis.
- Conclude with a brief summary of the key takeaways or next steps.
- IMPORTANT: You MUST remove any internal notes, source citations (e.g., "Source: Agent-1"), process artifacts, or correction instructions. The final text should be seamless, clean, and written directly for the end-user.
    `;

    const userPrompt = `
Original Research Query: "${researchQuery}"

Balanced Analysis from S2 (Your source material):
---
${s2_output}
---

Now, transform this analysis into a final, polished, user-facing response according to your instructions.
    `;

    return await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
}