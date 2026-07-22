// // src/services/cognitiveCycleOrchestrator.js

// import logger from '../utils/logger.js';
// import { EmotionEnginePlusPlus } from './emotionEngine++.js';
// import { NeuroPlanner } from './neuroPlanner.js';
// import { MultiCriticPanel } from './multiCriticPanel.js';
// import { MetaReactor } from './metaReactor.js';
// import { FinalSynthesizer } from './reasoning_engine/finalSynthesizer.js';
// import { StrategyMutator } from './strategyMutator.js'; // Import the fixed mutator

// // --- This class encapsulates the entire end-to-end reasoning process ---
// class CognitiveCycleOrchestrator {
//     constructor({ clients }) {
//         // Instantiate all core cognitive components
//         this.emotionEngine = new EmotionEnginePlusPlus({ clients });
//         this.neuroPlanner = new NeuroPlanner({ clients });
//         this.criticPanel = new MultiCriticPanel({ clients });
//         this.finalSynthesizer = new FinalSynthesizer({ clients });
//         this.strategyMutator = new StrategyMutator({ clients });
//         this.metaReactor = new MetaReactor({ clients, strategyMutator: this.strategyMutator });

//         logger.info("CognitiveCycleOrchestrator initialized.");
//     }

//     async run(initialInput) {
//         const MAX_ATTEMPTS = 2;
//         let lastAttemptResult = null;
//         let strategy = {
//             // Initial strategy object can be simple
//             plannerPromptVariant: null, 
//             thinkerModelOverride: null,
//         };

//         for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
//             logger.info(`🚀 Starting Cognitive Cycle (Attempt ${attempt}/${MAX_ATTEMPTS})...`);
            
//             try {
//                 // 1. ANALYSIS: Understand the prompt's intent and type
//                 const emotionalState = await this.emotionEngine.think(initialInput);

//                 // 2. PLANNING: Create a plan based on the task type
//                 // We pass the current strategy so the planner can use variants
//                 const taskGraph = await this.neuroPlanner.think({ 
//                     contextualizedInput: { ...initialInput, emotionalState },
//                     strategy: strategy 
//                 });

//                 // 3. EXECUTION: Run the plan
//                 const executionResults = await this.graphExecutor.execute(taskGraph);
                
//                 // 4. CRITIQUE: Evaluate the results
//                 const critique = await this.criticPanel.critique(executionResults);
                
//                 // 5. META-REACTION: Check for success or failure
//                 const metaReaction = await this.metaReactor.react({ 
//                     results: executionResults, 
//                     critique: critique 
//                 });

//                 if (metaReaction.isSufficient) {
//                     logger.info(`✅ Cognitive Cycle succeeded on attempt ${attempt}.`);
//                     // 6. SYNTHESIS: Generate the final response
//                     const finalResponse = await this.finalSynthesizer.synthesize(executionResults);
//                     return { success: true, data: finalResponse };
//                 } else {
//                     // --- FAILURE PATH: This is where the self-correction loop closes ---
//                     logger.warn(`🤔 Attempt ${attempt} failed. Reason: ${metaReaction.feedback}. Invoking StrategyMutator.`);
//                     lastAttemptResult = metaReaction;

//                     if (attempt < MAX_ATTEMPTS) {
//                         const mutationResult = await this.strategyMutator.think({
//                             failedStrategy: strategy,
//                             confidence: { reason: metaReaction.feedback }
//                         });

//                         if (mutationResult.action === 'mutated_strategy') {
//                             strategy = mutationResult.strategy; // Apply the new strategy for the next loop
//                             logger.info(`🔄 New strategy applied for next attempt: ${JSON.stringify(strategy)}`);
//                         } else {
//                             logger.error(`[Orchestrator] Self-improvement escalated to meta-goal. Halting cycle.`);
//                             return { success: false, error: "Cycle halted for meta-goal escalation." };
//                         }
//                     }
//                 }
//             } catch (error) {
//                 logger.error(`[Orchestrator] Critical error during attempt ${attempt}: ${error.message}`, { stack: error.stack });
//                 lastAttemptResult = { error: error.message };
//                 if (attempt >= MAX_ATTEMPTS) break; // Exit loop on critical error
//             }
//         }

//         logger.error(`❌ Cognitive Cycle failed after ${MAX_ATTEMPTS} attempts.`);
//         return { success: false, error: "Failed to produce a satisfactory result.", details: lastAttemptResult };
//     }
// }

// export default CognitiveCycleOrchestrator;
// src/services/cognitiveCycleOrchestrator.js (UPGRADED VERSION - APEIRON SUBSTRATE MANAGER)

// src/services/cognitiveCycleOrchestrator.js (UPGRADED & CORRECTED VERSION - APEIRON SUBSTRATE MANAGER)
// src/services/cognitiveCycleOrchestrator.js (DEFINITIVELY CORRECTED - APEIRON SUBSTRATE MANAGER)

import logger from '../utils/logger.js';
import AgentRegistry from './agentRegistry.js';
import { CognitiveMesh } from './cognitiveMesh.js';
import { SmartRetriever } from './smartRetriever.js';
import { QuantumVerifier } from './quantumVerifier.js';
import { ComputationalAgent } from './agents/computational/ComputationalAgent.js';

/**
 * ApeironSubstrateManager: The universal execution layer of the Eidolon Framework.
 * It forges and executes bespoke cognitive processes based on architectural blueprints.
 * It also provides legacy support for simpler, graph-based task execution.
 */
class ApeironSubstrateManager {
    constructor({ clients }) {
        this.clients = clients;
        
        // --- Low-Level Execution Capabilities ---
        this.cognitiveMesh = new CognitiveMesh();
        this.retriever = new SmartRetriever({ clients });
        this.verifier = new QuantumVerifier({ clients });

        // --- CORRECTED AGENT RETRIEVAL ---
        // We now use the definitive AgentRegistry.getAgent() method which is guaranteed to exist.
        this.computationalAgent = AgentRegistry.getAgent('ComputationalAgent');
        if (!this.computationalAgent) {
            logger.warn('[Apeiron] ComputationalAgent not found in registry during init. Simulation substrate will fail.');
        }

        // --- Node Executors for Legacy Graph Execution ---
        this._initializeNodeExecutors();

        logger.info("Apeiron Substrate Manager initialized.");
    }

    // --- PRIMARY METHOD for METACOGNITIVE_FORGING ---
    /**
     * Forges and executes a sequence of ephemeral minds (Cognitive Substrates)
     * based on a dynamic blueprint from the AlphaPlanner.
     */
    async executeBlueprint(cognitiveBlueprint, trace, sendStreamData) {
        logger.info(`[Apeiron] Forging mind from blueprint with ${cognitiveBlueprint.blueprint.length} substrates.`);
        const substrateOutputs = {
            initial_prompt: trace.prompt,
            intent_vector: trace.intentVector
        };

        for (const substrate of cognitiveBlueprint.blueprint) {
            this._sendStatus(sendStreamData, `FORGING: ${substrate.substrateType} (${substrate.substrateId}) to achieve '${substrate.goal}'`);
            
            const resolvedInputs = {};
            for (const inputId of substrate.inputs) {
                if (substrateOutputs[inputId]) {
                    resolvedInputs[inputId] = substrateOutputs[inputId];
                } else {
                    logger.warn(`[Apeiron] Could not resolve input '${inputId}' for substrate '${substrate.substrateId}'. Skipping.`);
                }
            }

            const result = await this._forgeAndRunSubstrate(substrate, resolvedInputs, trace, sendStreamData);
            substrateOutputs[substrate.substrateId] = result;
            
            if (!trace.forgedSteps) trace.forgedSteps = [];
            trace.forgedSteps.push({ substrate, output: result });
        }

        const finalSubstrateId = cognitiveBlueprint.blueprint[cognitiveBlueprint.blueprint.length - 1].substrateId;
        logger.info(`[Apeiron] Blueprint execution complete. Final output from '${finalSubstrateId}'.`);
        return substrateOutputs[finalSubstrateId];
    }
    
    /**
     * Internal "Forge" that simulates the creation and execution of a single Cognitive Substrate.
     */
    async _forgeAndRunSubstrate(substrate, inputs, trace, sendStreamData) {
        const fullContext = `
            System Trace ID: ${trace.id}
            Original Prompt: ${trace.prompt}
            Substrate Goal: ${substrate.goal}
            Available Inputs: ${JSON.stringify(inputs, null, 2)}
        `;

        switch (substrate.substrateType) {
            case "PatternDetector":
                return this.cognitiveMesh.runParallelThinking({
                    prompt: `Analyze the provided inputs to identify and summarize key patterns, clusters, and anomalies. Focus on fulfilling the substrate goal.`,
                    context: fullContext
                });

            case "CausalInferenceEngine":
                return this.cognitiveMesh.runParallelThinking({
                    prompt: `Based on the inputs, infer potential causal relationships. Distinguish between correlation and causation. Fulfill the substrate goal.`,
                    context: fullContext
                });
            
            case "SymbolicLogicVerifier":
                return this.verifier.think({ code: JSON.stringify(inputs), language: 'json_logic', fuzz: false });
            
            case "HypothesisGenerator":
                 return this.cognitiveMesh.runParallelThinking({
                    prompt: `Generate novel, falsifiable hypotheses based on the provided patterns and causal inferences. Be creative but grounded. Fulfill the substrate goal.`,
                    context: fullContext
                });

            case "EthicalImpactAssessor":
                // --- CORRECTED AGENT RETRIEVAL ---
                const ethicsAgent = AgentRegistry.getAgent('EthicsCriticAgent');
                return ethicsAgent ? ethicsAgent.think({ prompt: substrate.goal, context: fullContext }) : { assessment: "Ethics agent not available." };

            case "SimulationEngine":
                if (!this.computationalAgent) return { error: "ComputationalAgent not available for simulation." };
                return this.computationalAgent.think({ language: 'python', code: inputs.simulation_code || `print("No simulation code provided.")`});

            case "NoveltySynthesizer":
            case "DataCorrelator":
            default:
                return this.cognitiveMesh.runParallelThinking({
                    prompt: `Synthesize the provided inputs to create a novel solution or find non-obvious correlations. Fulfill the substrate goal: "${substrate.goal}"`,
                    context: fullContext,
                });
        }
    }

    // --- LEGACY METHOD for DEEP_CYCLE ---
    /**
     * Executes a predefined, static task graph.
     */
    async executeGraph(plan, trace, sendStreamData) {
        logger.info(`[Apeiron - Legacy Mode] Executing task graph with ${plan.nodes.length} nodes.`);
        const nodeOutputs = {};
        const completedNodes = new Set();
        const allNodes = new Map(plan.nodes.map(node => [node.id, node]));
        let executableNodes = plan.nodes.filter(node => !plan.edges.some(edge => edge.to === node.id));

        while (executableNodes.length > 0) {
            const node = executableNodes.shift();
            const inputs = {};
            plan.edges.filter(edge => edge.to === node.id).forEach(edge => {
                inputs[edge.from] = nodeOutputs[edge.from];
            });

            const executor = this.nodeExecutors.get(node.task);
            if (!executor) {
                logger.warn(`[GraphExecutor] Unknown task '${node.task}'. Skipping.`);
                nodeOutputs[node.id] = { error: `Unknown task: ${node.task}` };
            } else {
                this._sendStatus(sendStreamData, `EXECUTING: ${node.task}...`);
                nodeOutputs[node.id] = await executor(node.parameters, trace, inputs, sendStreamData);
            }
            
            completedNodes.add(node.id);

            const nextNodeIds = plan.edges
                .filter(edge => edge.from === node.id)
                .map(edge => edge.to)
                .filter(nodeId => plan.edges.filter(e => e.to === nodeId).every(d => completedNodes.has(d.from)));
            
            executableNodes.push(...nextNodeIds.map(id => allNodes.get(id)));
        }

        if (completedNodes.size !== plan.nodes.length) {
            logger.error("[GraphExecutor] Plan execution failed: cycle detected or disjoint graph.");
        }
        
        return { thoughts: trace.thoughts, outputs: nodeOutputs };
    }

    _initializeNodeExecutors() {
        this.nodeExecutors = new Map();
        this.nodeExecutors.set('retrieve_context', this._executeRetrieveContext.bind(this));
        this.nodeExecutors.set('generate_thoughts', this._executeGenerateThoughts.bind(this));
    }

    async _executeRetrieveContext(params, trace, inputs, sendStreamData) {
        const query = params.query || trace.prompt;
        const results = await this.retriever.think({ query });
        if (!trace.retrievedContext) trace.retrievedContext = "";
        trace.retrievedContext += results.context;
        return results.context;
    }

    async _executeGenerateThoughts(params, trace, inputs, sendStreamData) {
        const thoughts = await this.cognitiveMesh.runParallelThinking({
            prompt: params.prompt || trace.prompt,
            context: trace.retrievedContext || '',
        });
        if (!trace.thoughts) trace.thoughts = [];
        trace.thoughts.push(...thoughts);
        return thoughts;
    }
    
    _sendStatus(sendStreamData, message) {
        logger.info(`[Status] ${message}`);
        if (sendStreamData) sendStreamData('status', { message });
    }
}

export default new ApeironSubstrateManager({ clients: {} });