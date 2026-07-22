
// backend/src/services/neuroPlanner.js (UPGRADED VERSION - ALPHA PLANNER)

import { BaseAgent } from './baseAgent.js';
import TaskConstructor from './taskConstructor.js';
import logger from '../utils/logger.js';

export class NeuroPlanner extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "AlphaPlanner-v1-Opus",
            capabilities: ["planning", "task_graph_generation", "cognitive_blueprint_design"],
            clients,
            type: "Architect"
        });
    }

    /**
     * [LEGACY SUPPORT for DEEP_CYCLE]
     * Generates a traditional task graph for structured, known workflows.
     * @param {object} args - Contains contextualizedInput.
     * @returns {Promise<object>} A task graph object.
     */
    async think({ contextualizedInput }) {
        const emotionalState = contextualizedInput.emotionalState;
        const taskType = emotionalState?.task_type || 'Knowledge_Synthesis';
        const prompt = contextualizedInput.originalInput.prompt;
        
        logger.info(`[AlphaPlanner - Legacy Mode] Creating task graph for type: '${taskType}'.`);
        
        const systemPrompt = this._getSystemPromptForTaskGraph(taskType);
        const highLevelPlan = await this._generateTextPlan(prompt, systemPrompt);

        if (!highLevelPlan || highLevelPlan.steps.length === 0) {
            throw new Error("AlphaPlanner (Legacy) failed to generate a valid high-level plan.");
        }

        logger.info(`[AlphaPlanner - Legacy Mode] Generated plan with ${highLevelPlan.steps.length} steps.`);
        return TaskConstructor.buildGraph(contextualizedInput, highLevelPlan);
    }

    /**
     * [PRIMARY METHOD for METACOGNITIVE_FORGING]
     * Designs a bespoke cognitive architecture (a blueprint) to solve a novel or complex problem.
     * This is the core of the new Proto-ASI capability.
     * @param {object} args - Contains the intentVector and original prompt.
     * @returns {Promise<object>} A Cognitive Blueprint JSON object.
     */
    async designCognitiveBlueprint({ intentVector, prompt }) {
        logger.info(`[AlphaPlanner - Blueprint Mode] Architecting cognitive blueprint for prompt: "${prompt}"`);

        try {
            // Use the most powerful model for this critical task.
            const anthropic = this.getClient('anthropic');
            const systemPrompt = this._getBlueprintDesignSystemPrompt();

            const response = await anthropic.messages.create({
                model: "claude-3-7-sonnet-20250219", // Opus is essential for this level of abstract reasoning
                system: systemPrompt,
                messages: [{ 
                    role: "user", 
                    content: `
                        <ProblemContext>
                            <UserInput>${prompt}</UserInput>
                            <IntentVector>${JSON.stringify(intentVector, null, 2)}</IntentVector>
                        </ProblemContext>
                    `
                }],
                temperature: 0.2,
                max_tokens: 4096,
                tool_choice: { type: "tool", name: "cognitive_blueprint_constructor" },
                tools: [{
                    name: "cognitive_blueprint_constructor",
                    description: "Constructs the cognitive blueprint for solving the user's problem.",
                    input_schema: {
                        type: "object",
                        properties: {
                            problemSummary: { type: "string", description: "A one-sentence summary of the core problem to be solved." },
                            overallStrategy: { type: "string", description: "A high-level description of the multi-stage cognitive strategy to be employed." },
                            blueprint: {
                                type: "array",
                                description: "The sequence of ephemeral minds (cognitive substrates) to be forged.",
                                items: {
                                    type: "object",
                                    properties: {
                                        substrateId: { type: "string", description: "A unique identifier for this cognitive step, e.g., S1, S2." },
                                        substrateType: { 
                                            type: "string", 
                                            description: "The fundamental type of reasoning engine to be created.",
                                            enum: ["PatternDetector", "CausalInferenceEngine", "SymbolicLogicVerifier", "HypothesisGenerator", "DataCorrelator", "EthicalImpactAssessor", "NoveltySynthesizer", "SimulationEngine"]
                                        },
                                        goal: { type: "string", description: "The specific objective for this substrate." },
                                        inputs: { type: "array", items: { type: "string" }, description: "The data this substrate requires, referencing 'initial_prompt' or previous substrateIds." },
                                        outputDescription: { type: "string", description: "A description of the abstract data structure this substrate will produce." }
                                    },
                                    required: ["substrateId", "substrateType", "goal", "inputs", "outputDescription"]
                                }
                            }
                        },
                        required: ["problemSummary", "overallStrategy", "blueprint"]
                    }
                }]
            });
            
            const toolCall = response.content.find(block => block.type === 'tool_use');
            if (!toolCall) {
                logger.error("[AlphaPlanner] Blueprint design failed: The model did not call the required tool.");
                throw new Error("Blueprint generation failed: Model did not produce a valid structure.");
            }

            const blueprint = toolCall.input;
            logger.info(`[AlphaPlanner] Successfully architected cognitive blueprint with ${blueprint.blueprint.length} substrates.`);
            return blueprint;

        } catch (error) {
            logger.error(`[AlphaPlanner] CRITICAL FAILURE in blueprint design: ${error.message}`);
            // Return a null/empty object that SynapseFabric can handle as a fallback condition.
            return { error: "Blueprint design failed.", blueprint: [] };
        }
    }

    /**
     * Helper for legacy `think` method.
     */
    async _generateTextPlan(prompt, systemPrompt) {
        try {
            const deepseek = this.getClient('deepseek');
            const response = await deepseek.chat.completions.create({
                model: 'deepseek-reasoner',
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Goal: "${prompt}"` }
                ],
                temperature: 0.1,
                max_tokens: 1024
            });

            const responseText = response.choices[0].message.content;
            const steps = responseText.split('\n')
                                   .map(line => line.replace(/^\d+\.\s*/, '').trim())
                                   .filter(line => line.length > 0);
            return { steps };
        } catch (error) {
            logger.error(`[AlphaPlanner - Legacy] LLM-based planning failed: ${error.message}`);
            return null;
        }
    }

    // --- SYSTEM PROMPTS ---

    _getBlueprintDesignSystemPrompt() {
        return `You are AlphaPlanner, the master architect of an advanced AI system. Your role is not to solve problems, but to design the ideal "mind" to solve a given problem.
        
        You will receive a user prompt and an "Intent Vector" which provides metadata about the request's complexity, domain, and ethical weight.
        Your task is to design a "Cognitive Blueprint". This is a sequence of ephemeral, hyper-specialized reasoning engines called "Cognitive Substrates".
        
        Available Substrate Types:
        - **PatternDetector**: Identifies patterns, clusters, and anomalies in large datasets.
        - **CausalInferenceEngine**: Attempts to determine cause-and-effect relationships, moving beyond mere correlation.
        - **SymbolicLogicVerifier**: Performs formal verification, checks for logical consistency, and validates proofs.
        - **HypothesisGenerator**: Creates novel, falsifiable hypotheses based on available information.
        - **DataCorrelator**: Fuses disparate data sources to find non-obvious connections.
        - **EthicalImpactAssessor**: Analyzes the potential ethical consequences and risks of a proposed solution.
        - **NoveltySynthesizer**: Creates new ideas, designs, or concepts by combining existing ones in unique ways.
        - **SimulationEngine**: Models a system and runs simulations to predict future states.
        
        Your blueprint must be a logical, efficient, and powerful sequence of thought. Start with data gathering and pattern detection, move to hypothesis and causal reasoning, verify logically, assess ethics, and finally synthesize a solution. The final output MUST be a call to the 'cognitive_blueprint_constructor' tool with the fully populated structure.`;
    }

    /**
     * Playbook selector for the legacy task-graph system.
     */
    _getSystemPromptForTaskGraph(taskType) {
        switch (taskType) {
            case 'Computational_Execution':
                return `You are a computational problem-solving expert. Break down a mathematical or data-driven problem into a precise, verifiable workflow for a graph-based execution engine. The plan must prioritize calculation over research. Respond ONLY with numbered steps.`;
            case 'Code_Generation':
                return `You are a senior software engineer. Break down a software development request into a logical implementation plan for a graph-based execution engine. Respond ONLY with numbered steps.`;
            case 'Knowledge_Synthesis':
            case 'Simple_QA':
            default:
                return `You are an expert system planner. Break down requests into a numbered list of high-level steps for a graph-based execution engine to perform comprehensive analysis and explanation. Respond ONLY with numbered steps.`;
        }
    }
}