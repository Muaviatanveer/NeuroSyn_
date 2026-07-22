import logger from '../../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';
import { performance } from 'perf_hooks';
import { BaseAgent } from '../baseAgent.js';
// --- Internal Synthesis Functions ---

/**
 * [UPGRADED] A hardened and resilient LLM caller for synthesis.
 * It attempts to use a preferred list of clients (Anthropic, OpenAI, Gemini)
 * and automatically fails over to the next one if an API call fails.
 */
async function _callSynthesizerLLM(systemPrompt, userPrompt, clients) {
    const clientPreference = [
        { name: 'anthropic', model: 'claude-sonnet-4-6' },
        { name: 'openai', model: 'gpt-5.5' },
        { name: 'deepseek', model: 'deepseek-chat' },
    ];

    for (const { name, model } of clientPreference) {
        const client = clients[name];
        if (client) {
            try {
                logger.info(`[Synthesizer] Attempting LLM call with native ${name} client (${model})...`);
                let responseText = '';

                // --- NATIVE SDK LOGIC ---
                if (name === 'anthropic') {
                    const response = await client.messages.create({
                        model: model,
                        max_tokens: 4096,
                        system: systemPrompt,
                        messages: [{ role: 'user', content: userPrompt }],
                    });
                    responseText = response.content[0].text;
                } else if (name === 'openai' || name === 'deepseek') {
                    const response = await client.chat.completions.create({
                        model: model,
                        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                    });
                    responseText = response.choices[0].message.content;
                } else if (name === 'gemini') {
                    const generativeModel = client.getGenerativeModel({ model: model, systemInstruction: systemPrompt });
                    const result = await generativeModel.generateContent(userPrompt);
                    const response = await result.response;
                    responseText = response.text();
                }
                // --- END NATIVE SDK LOGIC ---

                if (!responseText) throw new Error("LLM response was empty.");
                logger.info(`[Synthesizer] Successfully received response from ${name}.`);
                return responseText;

            } catch (error) {
                logger.warn(`[Synthesizer] Native LLM call with ${name} failed: ${error.message}. Trying next client...`);
            }
        } else {
            logger.warn(`[Synthesizer] Native client '${name}' is not configured. Skipping.`);
        }
    }

    logger.error('[Synthesizer] All configured native LLM clients failed or were unavailable.');
    throw new Error('All synthesis LLM calls failed. Please check client configurations, API keys, and native SDK logic.');
}


async function _synthesizeLogic(agentOutputs, researchQuery, clients, persona = 'Factual Integrator AI') {
    logger.info('[Synthesizer-S1] Starting logical synthesis...');
    const systemPrompt = `You are S1, a ${persona}. Your role is to process raw text outputs from multiple research agents and synthesize them into a single, structured, and factual document. Combine and de-duplicate information. Identify critical facts. Structure the output logically. Do NOT add any interpretation or opinion. Present conflicting facts clearly.`;
    const userPrompt = `Original Research Query: "${researchQuery}"\n\nRaw outputs:\n${agentOutputs.map((out, i) => `--- AGENT ${i+1} ---\n${out}\n`).join('')}\nSynthesize this information into a structured, factual document.`;
    return await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
}

async function _synthesizeBalance(s1_output, researchQuery, clients) {
    logger.info('[Synthesizer-S2] Starting balance and perspective synthesis...');
    const systemPrompt = `You are S2, a "Balanced Perspectivist" AI. Your role is to enhance a factual summary by adding depth, context, and multiple viewpoints. Analyze the summary for gaps, unstated assumptions, and biases. Introduce alternative interpretations. Broaden the context and frame the information in a more narrative way without sacrificing accuracy.`;
    const userPrompt = `Original Research Query: "${researchQuery}"\n\nFactual Summary from S1:\n---\n${s1_output}\n---\nEnrich this summary to create a balanced and contextualized document.`;
    return await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
}

async function _synthesizePrecision(s2_output, researchQuery, clients, persona = 'Master Communicator AI', tone = 'helpful, expert') {
    logger.info('[Synthesizer-S3] Starting final precision and JSON structuring...');
    
    // The system prompt remains the same, instructing the AI to produce perfect JSON.
    const systemPrompt = `
You are S3, the final and most important stage of a strategic intelligence engine. Your role is to take a detailed, balanced internal analysis and transform it into a perfect, client-ready JSON object. You MUST adhere to the following strict schema. Do NOT add any conversational text or apologies. Your entire response MUST be a single, valid JSON object.
// ... (the rest of the JSON schema prompt is unchanged) ...
`;
    const userPrompt = `
Original Research Query: "${researchQuery}"
Balanced Analysis from S2 (Your source material):
---
${s2_output}
---
Now, transform this analysis into the final, structured JSON object. Adhere to the schema precisely.
`;

    const rawLLMResponse = await _callSynthesizerLLM(systemPrompt, userPrompt, clients);
    
    // --- START: DEFINITIVE ERROR HANDLING AND REPAIR LOGIC ---
    try {
        // First attempt: Try to parse the response directly after basic cleaning.
        const startIndex = rawLLMResponse.indexOf('{');
        const endIndex = rawLLMResponse.lastIndexOf('}');
        if (startIndex === -1 || endIndex === -1) throw new Error("No JSON object found.");
        
        const jsonTextToParse = rawLLMResponse.substring(startIndex, endIndex + 1);
        return JSON.parse(jsonTextToParse);

    } catch (initialError) {
        logger.warn(`[Synthesizer-S3] Initial JSON parse failed: ${initialError.message}. Engaging fallback repair model.`);

        // Fallback Step: If parsing fails, ask a powerful model to fix the broken JSON.
        try {
            const repairSystemPrompt = "You are a JSON repair utility. The user will provide a string that is supposed to be a single, valid JSON object but contains syntax errors. Your ONLY task is to correct the syntax and return the perfectly valid JSON object. Do not add any conversational text, explanations, or markdown. Your entire output must be the corrected JSON object itself.";
            
            const repairUserPrompt = `Please repair the following broken JSON string:\n\n${rawLLMResponse}`;

            // Use a highly reliable model like gpt-5.5 for the repair task.
            const response = await clients.openai.chat.completions.create({
                model: 'gpt-5.5',
                messages: [{ role: 'system', content: repairSystemPrompt }, { role: 'user', content: repairUserPrompt }],
                temperature: 0.0,
            });

            const repairedJsonText = response.choices[0].message.content;

            // Final attempt: Parse the repaired JSON.
            // This time, if it fails, we let it throw an error because the repair failed.
            const finalStartIndex = repairedJsonText.indexOf('{');
            const finalEndIndex = repairedJsonText.lastIndexOf('}');
            if (finalStartIndex === -1 || finalEndIndex === -1) throw new Error("Repair model did not return a JSON object.");
            
            const finalJsonToParse = repairedJsonText.substring(finalStartIndex, finalEndIndex + 1);
            logger.info(`[Synthesizer-S3] Successfully repaired JSON with fallback model.`);
            return JSON.parse(finalJsonToParse);

        } catch (repairError) {
            logger.error(`[Synthesizer-S3] CRITICAL: Fallback JSON repair failed.`, { 
                finalErrorMessage: repairError.message, 
                originalResponse: rawLLMResponse 
            });
            // Throw a new, more informative error if the repair process itself fails.
            throw new Error(`Final synthesis stage failed even after repair attempt. Reason: ${repairError.message}`);
        }
    }
    // --- END: DEFINITIVE ERROR HANDLING AND REPAIR LOGIC ---
}

/**
 * @class SynthesizerBoss (The Translation Matrix)
 * @description This class orchestrates the final stage of cognition.
 */
export class SynthesizerBoss extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "TranslationMatrix-v1-Opus",
            capabilities: ["synthesis_coordination", "abstract_translation", "final_synthesis_pipeline"],
            clients,
            type: "Orchestration"
        });
    }

    /**
     * [LEGACY MODE] Executes the synthesis pipeline for text-based agent outputs.
     */
    async think({ agentOutputs, researchQuery, metaReactor, persona, tone }) {
        const synthesisId = uuidv4();
        const pipelineStartTime = performance.now();
        logger.info(`[TranslationMatrix-Think] Starting legacy synthesis pipeline for query: "${researchQuery}"`);

        try {
            if (!agentOutputs || agentOutputs.length === 0) {
                 return { isError: false, finalAnswer: "No agent outputs were provided for synthesis." };
            }
            
            const s1_output = await _synthesizeLogic(agentOutputs, researchQuery, this.clients, persona);
            const s2_output = await _synthesizeBalance(s1_output, researchQuery, this.clients);
            
            // --- MODIFIED LOGIC ---
            // S3 now returns a JSON object instead of a string.
            const finalJsonObject = await _synthesizePrecision(s2_output, researchQuery, this.clients, persona, tone);

            // Return the object directly.
            return { isError: false, finalAnswer: finalJsonObject, agentName: this.name, synthesisId };

        } catch (error) {
            logger.error({ message: `[TranslationMatrix-Think] Pipeline failed: ${error.message}`, synthesisId });
            return { isError: true, error: { synthesisId, message: error.message }, agentName: this.name };
        }
    }

    /**
     * [ADVANCED MODE] Translates an abstract result from a forged mind into a final response.
     */
    async translate({ abstractResult, researchQuery, originalIntent }) {
        const translationId = uuidv4();
        logger.info(`[TranslationMatrix-Translate] Starting translation for query: "${researchQuery}"`);
        
        try {
            const preliminaryReport = await this._translateAbstractResult(abstractResult, researchQuery, originalIntent);
            const s2_output = await _synthesizeBalance(preliminaryReport, researchQuery, this.clients);
            
            // --- MODIFIED LOGIC ---
            // S3 now returns a JSON object instead of a string.
            const finalJsonObject = await _synthesizePrecision(s2_output, researchQuery, this.clients);
            
            return { isError: false, finalAnswer: finalJsonObject, translationId, agentName: this.name };

        } catch (error) {
            logger.error(`[TranslationMatrix-Translate] Translation failed: ${error.message}`, { translationId });
            return { isError: true, error: { translationId, message: error.message }, agentName: this.name };
        }
    }

    /**
     * [S0 - Translator] Converts abstract/JSON object into a detailed, human-readable report.
     */
    async _translateAbstractResult(abstractResult, researchQuery, originalIntent) {
        logger.info('[Synthesizer-S0] Translating abstract result...');
        const systemPrompt = `
You are a specialized AI translator. Your function is to convert the raw, structured JSON output from a complex cognitive process into a comprehensive, human-readable preliminary report.
- Do NOT just copy the JSON values. Interpret and explain the findings in detailed prose.
- Structure the report logically with clear markdown headings.
- Explain the significance of each finding in the context of the original user query.
- Maintain a neutral, scientific, and objective tone.
- This is a preliminary report for internal analysis, so be thorough and detailed.
        `;
        const userPrompt = `
Original User Query: "${researchQuery}"
Original Intent Vector: ${JSON.stringify(originalIntent, null, 2)}

Raw Abstract Result from Cognitive Substrate:
---
${JSON.stringify(abstractResult, null, 2)}
---

Translate this structured data into a detailed, well-organized preliminary report.
        `;
        return await _callSynthesizerLLM(systemPrompt, userPrompt, this.clients);
    }
}