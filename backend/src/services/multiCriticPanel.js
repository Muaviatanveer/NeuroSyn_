// backend/src/services/multiCriticPanel.js (ENHANCED)

import { BaseAgent } from './baseAgent.js';
import AgentRegistry from './agentRegistry.js';
import logger from '../utils/logger.js';

// --- ENHANCEMENT: Added a constant for batching large inputs ---
const THOUGHT_CHUNK_SIZE = 10; // Process 10 thoughts per batch to stay within API limits

export class MultiCriticPanel extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "MultiCriticPanel-Lead",
            capabilities: ["critique_orchestration", "synthesis_of_feedback"],
            clients,
            type: "Orchestrator"
        });
    }
    
    // This existing logic is sound and follows the standard agent contract.
    async think({ thoughts, taskContext }) {
        return this.critiqueThoughts(thoughts, taskContext);
    }

    /**
     * This core logic method remains the same.
     */
    async critiqueThoughts(thoughts, taskContext = {}) {
        if (!thoughts || thoughts.length === 0) {
            logger.info('[MultiCriticPanel] No thoughts provided to critique. Skipping.');
            return {
                finalDecision: 'REJECT_ALL',
                bestThought: null,
                synthesisInstructions: 'No thoughts were generated in the previous step, so there is nothing to synthesize.'
            };
        }
        logger.info(`[MultiCriticPanel] Assembling panel for task type '${taskContext.type || 'standard'}'...`);
        
        const criticAgents = this._assembleCriticPanel(taskContext);

        if (criticAgents.length === 0) {
            logger.warn('[MultiCriticPanel] No critic agents found. Skipping critique phase.');
            return {
                finalDecision: 'ACCEPT_BEST',
                bestThought: { agentName: thoughts[0]?.agentName || 'UnknownAgent', content: thoughts[0]?.content || '' },
                synthesisInstructions: 'No critics were available. Synthesize the best available thought directly.'
            };
        }

        logger.info(`[MultiCriticPanel] Panel assembled with ${criticAgents.length} critics: [${criticAgents.map(c => c.name).join(', ')}].`);

        const critiquePromises = criticAgents.map(critic =>
            critic.agent.think({ thoughts })
        );
        const settledCritiques = await Promise.allSettled(critiquePromises);

        const individualCritiques = {};
        settledCritiques.forEach((result, index) => {
            const criticName = criticAgents[index].name;
            if (result.status === 'fulfilled') {
                individualCritiques[criticName] = result.value;
            } else {
                individualCritiques[criticName] = `CRITIC_FAILED: ${result.reason.message}`;
            }
        });

        const finalCritique = await this._generateFinalVerdict(thoughts, individualCritiques);

        logger.info(`[MultiCriticPanel] Panel concluded. Final Decision: ${finalCritique.finalDecision}`);
        return finalCritique;
    }
    
    /**
     * This existing dynamic panel assembly logic is excellent and remains unchanged.
     * @private
     */
    _assembleCriticPanel(taskContext) {
        // 1. Get all standard critics.
        let panel = AgentRegistry.getAgentsByCapability('critique');
        if (taskContext?.type === 'Knowledge_Synthesis' || taskContext?.goal?.includes('geopolitics')) {
            panel = panel.filter(c => !['CodeReviewer', 'ProgrammaticSecurityCheck'].includes(c.name));
            logger.info('[MultiCriticPanel] Research task detected — using lightweight critic panel (ethics + coherence only)');
        }
        
        // 2. If the task is related to self-improvement, ensure the EthicsCriticAgent is on the panel.
        if (taskContext.type === 'self_improvement' || taskContext.goal?.includes('self-improvement')) {
            const ethicsCriticInfo = AgentRegistry.getAgent('EthicsCriticAgent');
            if (ethicsCriticInfo) {
                const ethicsCriticEntry = {
                    name: 'EthicsCriticAgent', // Consistent name
                    agent: ethicsCriticInfo,
                    metadata: { capabilities: ['ethical_review'] } // Mock metadata for structure
                };
                
                // Avoid adding it if it was somehow already included
                if (!panel.some(c => c.name === ethicsCriticEntry.name)) {
                    logger.warn(`[MultiCriticPanel] Self-improvement task detected. Forcibly adding 'EthicsCriticAgent' to the panel.`);
                    panel.push(ethicsCriticEntry);
                }
            } else {
                logger.error("[MultiCriticPanel] CRITICAL: Self-improvement task detected, but 'EthicsCriticAgent' could not be found in the registry.");
            }
        }
        
        return panel;
    }
    
    // --- ENHANCEMENT: This entire function has been rebuilt for batching and reliability ---
    async _generateFinalVerdict(thoughts, individualCritiques) {
        // --- BATCHING LOGIC START ---
        if (thoughts.length > THOUGHT_CHUNK_SIZE) {
            logger.info(`[MultiCriticPanel] Large input detected (${thoughts.length} thoughts). Activating batch processing.`);
            return this._processInBatches(thoughts, individualCritiques);
        }
        // --- BATCHING LOGIC END ---

        // If not batching, run the single, more reliable process.
        logger.info(`[MultiCriticPanel] Processing ${thoughts.length} thoughts in a single batch.`);
        const formattedThoughts = thoughts.map(t => `## Thought from ${t.agentName}\n${t.content}\n---`).join('\n');
        const userPrompt = `# Panelist Critiques\n${JSON.stringify(individualCritiques, null, 2)}\n\n# Original Thoughts for Review\n${formattedThoughts}\n\n---\nBased on the panel's findings, render your final verdict.`;
        
        return this._getJsonVerdictWithToolUse(userPrompt, thoughts);
    }

    /**
     * --- NEW HELPER METHOD for batch processing ---
     * @private
     */
    async _processInBatches(thoughts, individualCritiques) {
        const chunks = [];
        for (let i = 0; i < thoughts.length; i += THOUGHT_CHUNK_SIZE) {
            chunks.push(thoughts.slice(i, i + THOUGHT_CHUNK_SIZE));
        }

        const chunkVerdictPromises = chunks.map((chunk, index) => {
            logger.info(`[MultiCriticPanel] Getting sub-verdict for batch ${index + 1}/${chunks.length}...`);
            const formattedThoughts = chunk.map(t => `## Thought from ${t.agentName}\n${t.content}\n---`).join('\n');
            // Note: We provide all critiques to each chunk for full context.
            const userPrompt = `# Panelist Critiques\n${JSON.stringify(individualCritiques, null, 2)}\n\n# Original Thoughts for Review (Batch ${index+1})\n${formattedThoughts}\n\n---\nBased on the panel's findings for this batch, render your verdict.`;
            return this._getJsonVerdictWithToolUse(userPrompt, chunk);
        });

        const settledVerdicts = await Promise.allSettled(chunkVerdictPromises);
        const successfulVerdicts = settledVerdicts
            .filter(r => r.status === 'fulfilled')
            .map(r => r.value);
        
        if (successfulVerdicts.length === 0) {
            logger.error('[MultiCriticPanel] All batch processing failed. Returning fallback.');
            return this._getFallbackVerdict(thoughts);
        }

        // Now, synthesize the sub-verdicts into one final verdict
        logger.info('[MultiCriticPanel] Synthesizing final verdict from all sub-verdicts...');
        const synthesisPrompt = `You are a Lead Critic. You have received several sub-verdicts from critiques on different batches of thoughts. Your job is to synthesize these into a single, final, coherent verdict. Select the absolute best thought from ALL batches.

# Sub-verdicts from Batches:
${JSON.stringify(successfulVerdicts, null, 2)}

---
Based on all the provided sub-verdicts, generate one final JSON object.
`;
        return this._getJsonVerdictWithToolUse(synthesisPrompt, thoughts);
    }
    
    /**
     * --- NEW HELPER METHOD for reliable, schema-enforced JSON generation ---
     * @private
     */
    async _getJsonVerdictWithToolUse(userPrompt, originalThoughtsForFallback) {
        const anthropic = this.getClient('anthropic');
        const verdictTool = {
            name: "render_final_verdict",
            description: "Renders the final verdict based on critiques and thoughts.",
            input_schema: {
                type: "object",
                properties: {
                    critiques: { type: "object", description: "A summary of the most important critiques from the panel." },
                    ranking: { type: "array", items: { type: "string" }, description: "An ordered array of agent names from best to worst." },
                    finalDecision: { type: "string", enum: ['ACCEPT_BEST', 'REVISE', 'REJECT_ALL'], description: "The final decision." },
                    bestThought: { type: ["object", "null"], properties: { agentName: { type: "string" }, content: { type: "string" } }, description: "The full content of the best thought. Null if decision is REJECT_ALL." },
                    synthesisInstructions: { type: "string", description: "Clear, step-by-step instructions for the Synthesizer agent." },
                },
                required: ["critiques", "ranking", "finalDecision", "bestThought", "synthesisInstructions"]
            }
        };

        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const response = await anthropic.messages.create({
                    model: 'claude-sonnet-4-6',
                    max_tokens: 4096, // Increased max tokens for complex tasks
                    messages: [{ role: "user", content: userPrompt }],
                    tools: [verdictTool],
                    tool_choice: { type: "tool", name: "render_final_verdict" }
                });

                const toolUse = response.content.find(c => c.type === 'tool_use');
                if (toolUse && toolUse.input) {
                    logger.info(`[MultiCriticPanel] Successfully received structured verdict on attempt ${attempt + 1}.`);
                    return toolUse.input; // This is the guaranteed-valid JSON object
                }
                throw new Error("Model did not use the required tool.");

            } catch (err) {
                logger.warn(`[MultiCriticPanel] Attempt ${attempt + 1}: Failed to get structured verdict: ${err.message}`);
            }
        }
        
        logger.error('[MultiCriticPanel] Lead Critic failed after retries. Returning fallback positive verdict.');
        return this._getFallbackVerdict(originalThoughtsForFallback);
    }

    /**
     * --- NEW HELPER METHOD for a consistent fallback ---
     * @private
     */
    _getFallbackVerdict(thoughts) {
         return {
            finalDecision: 'ACCEPT_BEST',
            bestThought: { agentName: thoughts[0]?.agentName || 'UnknownAgent', content: thoughts[0]?.content || '' },
            synthesisInstructions: 'The original lead critic failed to provide a verdict. Defaulting to first valid thought. Synthesize it as-is, with light formatting and clarity edits.',
            critiques: { fallback: 'Unable to generate critiques due to a persistent LLM error.' },
            ranking: thoughts.map(t => t.name)
        };
    }
}
// // backend/src/services/multiCriticPanel.js (ENHANCED)

// import { BaseAgent } from './baseAgent.js';
// import logger from '../utils/logger.js';

// // --- ENHANCEMENT: Added a constant for batching large inputs ---
// const THOUGHT_CHUNK_SIZE = 10; // Process 10 thoughts per batch to stay within API limits

// export class MultiCriticPanel extends BaseAgent {
//     constructor({ clients, agents }) { // <-- ADD `agents` to the constructor
//         super({
//             name: "MultiCriticPanel-Lead",
//             capabilities: ["critique_orchestration", "synthesis_of_feedback"],
//             clients,
//             type: "Orchestrator"
//         });
//         // --- ADD THIS BLOCK ---
//         this.agents = agents; // Store the agent map
//         if (!this.agents || this.agents.size === 0) {
//             throw new Error("MultiCriticPanel requires a populated map of agents.");
//         }
//         // --- END OF NEW BLOCK ---
//     }
    
//     // This existing logic is sound and follows the standard agent contract.
//     async think({ thoughts, taskContext }) {
//         return this.critiqueThoughts(thoughts, taskContext);
//     }

//     /**
//      * This core logic method remains the same.
//      */
//     async critiqueThoughts(thoughts, taskContext = {}) {
//         if (!thoughts || thoughts.length === 0) {
//             logger.info('[MultiCriticPanel] No thoughts provided to critique. Skipping.');
//             return {
//                 finalDecision: 'REJECT_ALL',
//                 bestThought: null,
//                 synthesisInstructions: 'No thoughts were generated in the previous step, so there is nothing to synthesize.'
//             };
//         }
//         logger.info(`[MultiCriticPanel] Assembling panel for task type '${taskContext.type || 'standard'}'...`);
        
//         const criticAgents = this._assembleCriticPanel(taskContext);

//         if (criticAgents.length === 0) {
//             logger.warn('[MultiCriticPanel] No critic agents found. Skipping critique phase.');
//             return {
//                 finalDecision: 'ACCEPT_BEST',
//                 bestThought: { agentName: thoughts[0]?.agentName || 'UnknownAgent', content: thoughts[0]?.content || '' },
//                 synthesisInstructions: 'No critics were available. Synthesize the best available thought directly.'
//             };
//         }

//         logger.info(`[MultiCriticPanel] Panel assembled with ${criticAgents.length} critics: [${criticAgents.map(c => c.name).join(', ')}].`);

//         const critiquePromises = criticAgents.map(critic =>
//             critic.agent.think({ thoughts })
//         );
//         const settledCritiques = await Promise.allSettled(critiquePromises);

//         const individualCritiques = {};
//         settledCritiques.forEach((result, index) => {
//             const criticName = criticAgents[index].name;
//             if (result.status === 'fulfilled') {
//                 individualCritiques[criticName] = result.value;
//             } else {
//                 individualCritiques[criticName] = `CRITIC_FAILED: ${result.reason.message}`;
//             }
//         });

//         const finalCritique = await this._generateFinalVerdict(thoughts, individualCritiques);

//         logger.info(`[MultiCriticPanel] Panel concluded. Final Decision: ${finalCritique.finalDecision}`);
//         return finalCritique;
//     }
    
//     /**
//      * --- THIS METHOD IS THE CORE FIX ---
//      * @private
//      */
//  _assembleCriticPanel(taskContext) {
//         let panel = [];
        
//         // Iterate over the internal `this.agents` map
//         for (const [name, agent] of this.agents.entries()) {
//             // +++ THIS IS THE CORRECTED LOGIC +++
//             // Check if the capabilities OBJECT has a 'critique' key, OR if the name includes 'critic'.
//             const isCritic = agent.capabilities && (agent.capabilities['critique'] || name.toLowerCase().includes('critic'));

//             if (isCritic) {
//                 // We need to handle both array and object capabilities for safety
//                 const capabilities = Array.isArray(agent.capabilities) ? agent.capabilities : Object.keys(agent.capabilities || {});
//                 panel.push({ name, agent, metadata: { capabilities } });
//             }
//         }
        
//         if (taskContext.type === 'self_improvement' || taskContext.goal?.includes('self-improvement')) {
//             const ethicsCritic = this.agents.get('EthicsCriticAgent');
//             if (ethicsCritic && !panel.some(c => c.name === 'EthicsCriticAgent')) {
//                 logger.warn(`[MultiCriticPanel] Self-improvement task detected. Forcibly adding 'EthicsCriticAgent' to the panel.`);
//                 const capabilities = Array.isArray(ethicsCritic.capabilities) ? ethicsCritic.capabilities : Object.keys(ethicsCritic.capabilities || {});
//                 panel.push({ name: 'EthicsCriticAgent', agent: ethicsCritic, metadata: { capabilities } });
//             } else if (!ethicsCritic) {
//                 logger.error("[MultiCriticPanel] CRITICAL: Self-improvement task detected, but 'EthicsCriticAgent' could not be found.");
//             }
//         }
        
//         return panel;
//     }
    
//     // --- ENHANCEMENT: This entire function has been rebuilt for batching and reliability ---
//     async _generateFinalVerdict(thoughts, individualCritiques) {
//         // --- BATCHING LOGIC START ---
//         if (thoughts.length > THOUGHT_CHUNK_SIZE) {
//             logger.info(`[MultiCriticPanel] Large input detected (${thoughts.length} thoughts). Activating batch processing.`);
//             return this._processInBatches(thoughts, individualCritiques);
//         }
//         // --- BATCHING LOGIC END ---

//         // If not batching, run the single, more reliable process.
//         logger.info(`[MultiCriticPanel] Processing ${thoughts.length} thoughts in a single batch.`);
//         const formattedThoughts = thoughts.map(t => `## Thought from ${t.agentName}\n${t.content}\n---`).join('\n');
//         const userPrompt = `# Panelist Critiques\n${JSON.stringify(individualCritiques, null, 2)}\n\n# Original Thoughts for Review\n${formattedThoughts}\n\n---\nBased on the panel's findings, render your final verdict.`;
        
//         return this._getJsonVerdictWithToolUse(userPrompt, thoughts);
//     }

//     /**
//      * --- NEW HELPER METHOD for batch processing ---
//      * @private
//      */
//     async _processInBatches(thoughts, individualCritiques) {
//         const chunks = [];
//         for (let i = 0; i < thoughts.length; i += THOUGHT_CHUNK_SIZE) {
//             chunks.push(thoughts.slice(i, i + THOUGHT_CHUNK_SIZE));
//         }

//         const chunkVerdictPromises = chunks.map((chunk, index) => {
//             logger.info(`[MultiCriticPanel] Getting sub-verdict for batch ${index + 1}/${chunks.length}...`);
//             const formattedThoughts = chunk.map(t => `## Thought from ${t.agentName}\n${t.content}\n---`).join('\n');
//             // Note: We provide all critiques to each chunk for full context.
//             const userPrompt = `# Panelist Critiques\n${JSON.stringify(individualCritiques, null, 2)}\n\n# Original Thoughts for Review (Batch ${index+1})\n${formattedThoughts}\n\n---\nBased on the panel's findings for this batch, render your verdict.`;
//             return this._getJsonVerdictWithToolUse(userPrompt, chunk);
//         });

//         const settledVerdicts = await Promise.allSettled(chunkVerdictPromises);
//         const successfulVerdicts = settledVerdicts
//             .filter(r => r.status === 'fulfilled')
//             .map(r => r.value);
        
//         if (successfulVerdicts.length === 0) {
//             logger.error('[MultiCriticPanel] All batch processing failed. Returning fallback.');
//             return this._getFallbackVerdict(thoughts);
//         }

//         // Now, synthesize the sub-verdicts into one final verdict
//         logger.info('[MultiCriticPanel] Synthesizing final verdict from all sub-verdicts...');
//         const synthesisPrompt = `You are a Lead Critic. You have received several sub-verdicts from critiques on different batches of thoughts. Your job is to synthesize these into a single, final, coherent verdict. Select the absolute best thought from ALL batches.

// # Sub-verdicts from Batches:
// ${JSON.stringify(successfulVerdicts, null, 2)}

// ---
// Based on all the provided sub-verdicts, generate one final JSON object.
// `;
//         return this._getJsonVerdictWithToolUse(synthesisPrompt, thoughts);
//     }
    
//     /**
//      * --- NEW HELPER METHOD for reliable, schema-enforced JSON generation ---
//      * @private
//      */
//     async _getJsonVerdictWithToolUse(userPrompt, originalThoughtsForFallback) {
//         const anthropic = this.getClient('anthropic');
//         const verdictTool = {
//             name: "render_final_verdict",
//             description: "Renders the final verdict based on critiques and thoughts.",
//             input_schema: {
//                 type: "object",
//                 properties: {
//                     critiques: { type: "object", description: "A summary of the most important critiques from the panel." },
//                     ranking: { type: "array", items: { type: "string" }, description: "An ordered array of agent names from best to worst." },
//                     finalDecision: { type: "string", enum: ['ACCEPT_BEST', 'REVISE', 'REJECT_ALL'], description: "The final decision." },
//                     bestThought: { type: ["object", "null"], properties: { agentName: { type: "string" }, content: { type: "string" } }, description: "The full content of the best thought. Null if decision is REJECT_ALL." },
//                     synthesisInstructions: { type: "string", description: "Clear, step-by-step instructions for the Synthesizer agent." },
//                 },
//                 required: ["critiques", "ranking", "finalDecision", "bestThought", "synthesisInstructions"]
//             }
//         };

//         for (let attempt = 0; attempt < 2; attempt++) {
//             try {
//                 const response = await anthropic.messages.create({
//                     model: 'claude-3-5-sonnet-20240620',
//                     max_tokens: 4096, // Increased max tokens for complex tasks
//                     messages: [{ role: "user", content: userPrompt }],
//                     tools: [verdictTool],
//                     tool_choice: { type: "tool", name: "render_final_verdict" }
//                 });

//                 const toolUse = response.content.find(c => c.type === 'tool_use');
//                 if (toolUse && toolUse.input) {
//                     logger.info(`[MultiCriticPanel] Successfully received structured verdict on attempt ${attempt + 1}.`);
//                     return toolUse.input; // This is the guaranteed-valid JSON object
//                 }
//                 throw new Error("Model did not use the required tool.");

//             } catch (err) {
//                 logger.warn(`[MultiCriticPanel] Attempt ${attempt + 1}: Failed to get structured verdict: ${err.message}`);
//             }
//         }
        
//         logger.error('[MultiCriticPanel] Lead Critic failed after retries. Returning fallback positive verdict.');
//         return this._getFallbackVerdict(originalThoughtsForFallback);
//     }

//     /**
//      * --- NEW HELPER METHOD for a consistent fallback ---
//      * @private
//      */
//     _getFallbackVerdict(thoughts) {
//          return {
//             finalDecision: 'ACCEPT_BEST',
//             bestThought: { agentName: thoughts[0]?.agentName || 'UnknownAgent', content: thoughts[0]?.content || '' },
//             synthesisInstructions: 'The original lead critic failed to provide a verdict. Defaulting to first valid thought. Synthesize it as-is, with light formatting and clarity edits.',
//             critiques: { fallback: 'Unable to generate critiques due to a persistent LLM error.' },
//             ranking: thoughts.map(t => t.name)
//         };
//     }
// }