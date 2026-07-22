// src/thirdEye/services/1_intentParser.service.js

import logger from '../../utils/logger.js';
import { llmClient } from '../../utils/llmClient.js';

const missionPlannerTool = {
    type: 'function',
    function: {
        name: 'plan_analysis_mission',
        description: 'Decomposes a forecasting or analysis query into a structured mission brief.',
        parameters: {
            type: 'object',
            properties: {
                primary_intent: {
                    type: 'string',
                    enum: ['FORECAST_ANALYSIS', 'CAUSAL_ANALYSIS', 'RISK_ASSESSMENT', 'COMPETITIVE_ANALYSIS'],
                    description: 'Main goal of the query'
                },
                cognitiveVector: {
                    type: 'object',
                    properties: {
                        complexity: { type: 'string', enum: ['low', 'medium', 'high'] },
                        urgency: { type: 'number', description: '0.0 to 1.0' }
                    },
                    required: ['complexity']
                },
                entities: {
                    type: 'object',
                    properties: {
                        core_subject: { type: 'string' },
                        key_players: { type: 'array', items: { type: 'string' } },
                        key_concepts: { type: 'array', items: { type: 'string' } },
                        timeframe: { type: 'string' }
                    },
                    required: ['core_subject']
                },
                questions_to_answer: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Specific questions the analysis must answer'
                }
            },
            required: ['primary_intent', 'cognitiveVector', 'entities', 'questions_to_answer']
        }
    }
};

export const parse = async (report) => {
    const { prompt, _id: reportId } = report;

    const systemPrompt = `You are an expert mission planner for a strategic forecasting AI system called ThirdEye.
Analyze the user's query and break it down into a structured mission brief using the provided tool.

Be precise, concise, and accurate.
Focus especially on extracting the core forecasting question and key entities.`;

    try {
        logger.info(`[IntentParser][${reportId}] Decomposing user intent using tool calling...`);

        const response = await llmClient.chat.completions.create({
            model: 'gpt-4o',
            temperature: 0.1,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ],
            tools: [missionPlannerTool],
            tool_choice: { type: 'function', function: { name: 'plan_analysis_mission' } }
        });

        const toolCall = response.choices[0].message.tool_calls?.[0];

        if (!toolCall || toolCall.function.name !== 'plan_analysis_mission') {
            throw new Error('Model did not return the expected tool call.');
        }

        const missionBrief = JSON.parse(toolCall.function.arguments);

        // Convert to compatible format for orchestrator
        const compatibleBrief = {
            prompt,
            intent: missionBrief.primary_intent || 'FORECAST_ANALYSIS',
            cognitiveVector: missionBrief.cognitiveVector || { complexity: 'medium' },
            entities: missionBrief.entities || { core_subject: prompt.substring(0, 100) },
            questions_to_answer: missionBrief.questions_to_answer || ["What is the most likely trajectory?"],
            output_format_instructions: "A structured, board-level report with executive summary, scenario matrix, risk matrix, and policy recommendations."
        };

        logger.info(`[IntentParser][${reportId}] Mission brief created successfully. Intent: ${compatibleBrief.intent}`);
        return compatibleBrief;

    } catch (error) {
        logger.error(`[IntentParser][${reportId}] Intent parsing failed: ${error.message}`);

        // Safe fallback so the pipeline doesn't die
        return {
            prompt,
            intent: 'FORECAST_ANALYSIS',
            cognitiveVector: { complexity: 'high' },
            entities: { core_subject: "Strait of Hormuz crisis and US-Iran conflict" },
            questions_to_answer: ["What is the most likely trajectory over the next 90 days?"],
            output_format_instructions: "A structured, board-level report."
        };
    }
};