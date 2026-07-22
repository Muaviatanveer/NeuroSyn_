// src/thirdEye/services/0_scenarioPrimer.service.js (NEW FILE)

import logger from '../../utils/logger.js';
import { llmClient } from '../../utils/llmClient.js';

const scenarioPrimerTool = {
    type: 'function',
    function: {
        name: 'define_scenario_constraints',
        description: 'Analyzes a prompt to identify if it is a hypothetical scenario and extracts its core constraints.',
        parameters: {
            type: 'object',
            properties: {
                is_hypothetical: {
                    type: 'boolean',
                    description: 'True if the prompt describes a future, fictional, or counter-factual world state.'
                },
                timeframe: {
                    type: 'string',
                    description: 'The specific future timeframe, if mentioned (e.g., "2035-2040").'
                },
                governing_constraints: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'A list of the core rules, events, or conditions of the hypothetical world (e.g., "A treaty named Helsinki Accords is in effect").'
                },
                core_conflict: {
                    type: 'string',
                    description: 'A brief summary of the central tension or problem in the scenario.'
                }
            },
            required: ['is_hypothetical', 'governing_constraints', 'core_conflict']
        }
    }
};

/**
 * Analyzes the prompt to establish a "World State" for the analysis.
 * @param {object} report - The initial report object containing the prompt.
 * @param {string} reportId - The unique ID for logging.
 * @returns {Promise<object>} The scenario brief object.
 */
export const prime = async (report, reportId) => {
    logger.info(`[ScenarioPrimer][${reportId}] Analyzing prompt for hypothetical constraints...`);

    try {
        const response = await llmClient.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: report.prompt }],
            tools: [scenarioPrimerTool],
            tool_choice: { type: 'function', function: { name: 'define_scenario_constraints' } },
        });

        const toolCall = response.choices[0].message.tool_calls[0];
        if (toolCall.function.name === 'define_scenario_constraints') {
            const scenarioBrief = JSON.parse(toolCall.function.arguments);
            if (scenarioBrief.is_hypothetical) {
                logger.info(`[ScenarioPrimer][${reportId}] Hypothetical scenario identified. Core conflict: "${scenarioBrief.core_conflict}"`);
            } else {
                logger.info(`[ScenarioPrimer][${reportId}] Prompt identified as a real-world analysis.`);
            }
            return scenarioBrief;
        }
        throw new Error('LLM did not use the requested tool.');

    } catch (error) {
        logger.error(`[ScenarioPrimer][${reportId}] Failed to prime scenario: ${error.message}. Proceeding with default state.`);
        // Fallback to a non-hypothetical state to ensure the pipeline doesn't crash.
        return { is_hypothetical: false, governing_constraints: [], core_conflict: "N/A" };
    }
};