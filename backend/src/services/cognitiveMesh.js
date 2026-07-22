// backend/src/services/cognitiveMesh.js

import AgentRegistry from './agentRegistry.js';
import logger from '../utils/logger.js';

/**
 * @class CognitiveMesh
 * @description The orchestrator for Phase 4: Multi-Agent Reasoning.
 * It dynamically discovers reasoning agents from the registry, executes them in parallel,
 * and collects their "Thoughts" for the next phase (Critique).
 */
export class CognitiveMesh {
    constructor() {
        logger.info('CognitiveMesh v2 initialized.');
    }

    /**
     * Discovers and runs all available 'reasoning' agents in parallel.
     * @param {object} input - The input package for the reasoning agents.
     * @param {string} input.prompt - The core prompt for the agents.
     * @param {string} input.context - The contextual data from memory retrieval.
     * @param {object} [input.systemPromptVariants] - A map of system prompts for different agents.
     * @returns {Promise<object[]>} A promise that resolves to an array of "Thought" objects from successful agents.
     */
    async runParallelThinking({ prompt, context, systemPromptVariants = {} }) {
        logger.info('[CognitiveMesh] Activating multi-agent reasoning network...');
        
        // 1. Discover all active agents with the 'reasoning' capability from the registry.
        const reasoningAgents = AgentRegistry.getAgentsByCapability('reasoning');

        // If none are registered, it correctly throws an error. This is a configuration issue.
        if (reasoningAgents.length === 0) {
            logger.error('[CognitiveMesh] No active reasoning agents found in the registry. Cannot proceed.');
            throw new Error('CognitiveMesh requires at least one active reasoning agent.');
        }
        
        logger.info(`[CognitiveMesh] Found ${reasoningAgents.length} reasoning agents: [${reasoningAgents.map(a => a.name).join(', ')}]`);

        // 2. Create a "think" promise for each discovered agent.
        const thinkingPromises = reasoningAgents.map(({ name, agent }) => {
            const agentInput = {
                prompt,
                context,
                systemPromptVariant: systemPromptVariants[name] || systemPromptVariants['default']
            };
            
            // The agent's `think` method is called here.
            return agent.think(agentInput);
        });

        // 3. Execute all agents in parallel and wait for all to complete.
        const results = await Promise.allSettled(thinkingPromises);
        const thoughts = [];

        results.forEach((result, index) => {
            const agentName = reasoningAgents[index].name;
            if (result.status === 'fulfilled' && result.value) {
                logger.info(`[CognitiveMesh] ✅ Received thought from agent: ${agentName}`);
                // Standardize the output into a "Thought" object
                thoughts.push({
                    agentName,
                    ...result.value, // The result of the agent's think() method
                    status: 'fulfilled'
                });
            } else if (result.status === 'rejected') {
                logger.error(`[CognitiveMesh] ❌ Agent ${agentName} failed to generate a thought. Reason: ${result.reason?.message}`);
            }
        });

        if (thoughts.length === 0) {
            throw new Error('All reasoners in the CognitiveMesh failed.');
        }

        // 4. Return the collection of generated thoughts for the Critique Council.
        return thoughts;
    } 
} 