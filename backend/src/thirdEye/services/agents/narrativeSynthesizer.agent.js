// src/thirdEye/services/agents/narrativeSynthesizer.agent.js

import logger from '../../../utils/logger.js';
import { llmClient } from '../../../utils/llmClient.js';
import { knowledgeGraphService } from '../3_knowledgeGraph.service.js';

// --- THIS IS THE CORRECTED TOOL DEFINITION FOR OPENAI ---
const synthesisTool = {
    type: 'function',
    function: {
        name: 'create_synthesis_relationship',
        description: 'Creates a single, high-level causal or influential relationship between two key concepts.',
        parameters: {
            type: 'object',
            properties: {
                source_concept: { type: 'string', description: 'The name of the concept that is the source of the influence.' },
                target_concept: { type: 'string', description: 'The name of the concept that is the target of the influence.' },
                relationship_label: {
                    type: 'string',
                    description: 'A concise verb phrase describing the relationship.',
                    enum: ['DIRECTLY_INFLUENCES', 'CREATES_RISK_FOR', 'IS_A_RESPONSE_TO', 'ESCALATES_TENSIONS_WITH', 'ENABLES_CAPABILITIES_OF']
                }
            },
            required: ['source_concept', 'target_concept', 'relationship_label']
        }
    }
};

class NarrativeSynthesizerAgent {
    constructor() { this.name = 'NarrativeSynthesizerAgent'; }

    async execute(jobContext) {
        const { reportId } = jobContext;
        logger.info(`[${this.name}][${reportId}] 🧠 Invoked. Attempting to build high-level narrative.`);

        const keyDrivers = await knowledgeGraphService.findCentralNodes(reportId);
        if (keyDrivers.length < 2) {
            logger.warn(`[${this.name}][${reportId}] Not enough key drivers (<2) to synthesize a narrative. Skipping.`);
            return 0;
        }

        const concepts = keyDrivers.slice(0, 3).map(node => `'${node.label}' (Centrality: ${node.centrality.toFixed(2)})`).join(', ');
        const systemPrompt = `You are a master intelligence analyst...`; // Your prompt is fine
        const userPrompt = `Key concepts identified in the knowledge graph: ${concepts}. What is the primary narrative connecting them?`;

        try {
            const response = await llmClient.chat.completions.create({
                model: 'gpt-4-turbo',
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                // --- THIS IS THE CORRECTED API CALL STRUCTURE ---
                tools: [synthesisTool],
                tool_choice: { type: 'function', function: { name: 'create_synthesis_relationship' } },
                // --- END CORRECTION ---
            });

            const toolCall = response.choices[0].message.tool_calls?.[0];
            if (!toolCall) throw new Error('LLM failed to generate a synthesis tool call.');
            
            const { source_concept, target_concept, relationship_label } = JSON.parse(toolCall.function.arguments);

            // The rest of your agent logic is perfect.
            const sourceNode = await knowledgeGraphService.upsertNode({ name: source_concept, type: 'CONCEPT' });
            const targetNode = await knowledgeGraphService.upsertNode({ name: target_concept, type: 'CONCEPT' });

            if (sourceNode && targetNode) {
                await knowledgeGraphService.upsertEdge({
                    source: sourceNode._id,
                    target: targetNode._id,
                    label: relationship_label,
                    provenance: [{ sourceType: 'AGENT_INFERENCE', sourceId: this.name, reportId }],
                    confidence: { score: 0.90, model: 'gpt-4-turbo-synthesis-v1' }
                });
                logger.info(`[${this.name}][${reportId}] Successfully created synthesis edge: [${source_concept}] -> ${relationship_label} -> [${target_concept}]`);
                return 1;
            } else {
                logger.error(`[${this.name}][${reportId}] Could not find or create nodes for synthesis edge.`);
                return 0;
            }
        } catch (error) {
            logger.error(`[${this.name}][${reportId}] Failed during narrative synthesis: ${error.message}`);
            return 0;
        }
    }
}

export const narrativeSynthesizerAgent = new NarrativeSynthesizerAgent();