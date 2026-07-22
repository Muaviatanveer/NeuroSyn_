// --- External Libraries ---
import { v4 as uuidv4 } from 'uuid';
import { performance } from 'perf_hooks';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';

// --- Core Service & Agent Imports ---
import logger from '../utils/logger.js';
import { EmotionEnginePlusPlus } from './emotionEngine++.js';
import { NeuroPlanner } from './neuroPlanner.js';
import { CognitiveMesh } from './cognitiveMesh.js';
import { MultiCriticPanel } from './multiCriticPanel.js';
import { EpistemicConfidence } from './epistemicConfidenceMap.js';
import { MemoryIntegrator } from './memoryIntegrator.js';
import { SynthesizerBoss } from './synthesizer/SynthesizerBoss.js';
import { SmartRetriever } from './smartRetriever.js';
import { QuantumVerifier } from './quantumVerifier.js';
import AgentRegistry from './agentRegistry.js';

// --- Agent Imports (for registration & direct use) ---
import { AnalyticalThinker, CreativeThinker, ComprehensiveThinker } from './thinkerAgents.js';
import { EthicsCriticAgent } from './agents/ethicsCritic/EthicsCriticAgent.js';

class HaystackResearcher {
    constructor({ clients }) {
        this.clients = clients;
        this.name = "HaystackResearcher";
        if (!this.clients.haystack) {
            throw new Error("[HaystackResearcher] Haystack (DeepSeek) client is not configured.");
        }
    } 

    async think({ prompt, context = '', strategy = {} }) {
        const systemPrompt = `You are the Haystack Researcher, an AI agent specialized in deep, comprehensive information retrieval and synthesis. Your purpose is to find the 'needle in the haystack'—the core, critical information within a vast sea of data. You are powered by a specialized DeepSeek model. Given the context and prompt, provide a dense, factual, and insightful analysis. Adhere to the following strategy: ${JSON.stringify(strategy)}`;
        const userPrompt = `Context:\n${context}\n\nPrompt:\n${prompt}`;

        try {
            const response = await this.clients.haystack.chat.completions.create({
                model: "deepseek-chat",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                temperature: strategy.temperature ?? 0.5,
            });
            const content = response.choices[0].message.content;
            return { agent: this.name, content };
        } catch (error) {
            logger.error(`[HaystackResearcher] Error during API call: ${error.message}`);
            return { agent: this.name, content: null, error: "Failed to get response from Haystack model." };
        }
    }
}

// --- PRA (Parallel Realities Architecture) Primitives ---
const cosineSimilarity = (vecA, vecB) => {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    return dotProduct / (magnitudeA * magnitudeB);
};
class Reality {
    constructor({ agentName, seedId, strategy, prompt }) {
        this.id = uuidv4();
        this.seedId = seedId;
        this.agentName = agentName;
        this.strategy = strategy || {};
        this.prompt = prompt;
        this.round = 0;
        this.active = true;
        this.outputs = [];
        this.artifacts = [];
        this.metrics = { criticScore: 0, confidence: 0, externalCheckScore: 0, composite: 0 };
    }
}
class RealityManager {
    constructor(cfg) {
        this.critic = cfg.critic;
        this.confidence = cfg.confidence;
        this.verifier = cfg.verifier;
        this.externalCheck = cfg.externalCheck;
        this.agents = cfg.agents;
        this.openai = cfg.openai;
        this.pruneKeepRatio = cfg.pruneKeepRatio ?? 0.5;
        this.minKeep = cfg.minKeep ?? 2;
        this.realities = [];
    }
    spawn({ agentName, strategy, prompt }) {
        const divergentStrategy = this.injectDivergence(strategy);
        const reality = new Reality({ agentName, strategy: divergentStrategy, prompt });
        this.realities.push(reality);
        return reality;
    }
    injectDivergence(baseStrategy = {}) {
        const styles = [ { mode: "analytical", temperature: 0.2, bias: "logic" }, { mode: "creative", temperature: 1.1, bias: "metaphor" }, { mode: "skeptical", temperature: 0.4, bias: "contrarian" }, { mode: "visionary", temperature: 0.9, bias: "speculative" }, { mode: "reductive", temperature: 0.3, bias: "minimalist" }];
        return { ...baseStrategy, ...styles[Math.floor(Math.random() * styles.length)] };
    }
    async stepReality(reality, { sharedContext = '' } = {}) {
        if (!reality.active) return reality;

        const agentObject = this.agents.get(reality.agentName);
        const agent = agentObject && agentObject.agent ? agentObject.agent : agentObject;

        if (!agent || typeof agent.think !== 'function') {
            logger.error(`[RealityManager] Invalid or missing agent: ${reality.agentName}. Deactivating reality.`, { retrievedObject: agentObject });
            reality.active = false;
            return reality;
        }

        try {
            const agentResponse = await agent.think({ prompt: reality.prompt, context: sharedContext, strategy: reality.strategy });
            
            const lastOutput = { round: reality.round, ...agentResponse };
            reality.outputs.push(lastOutput);

            if (agentResponse.content) {
                const critique = await this.critic.think({ thoughts: [{ ...lastOutput, agentName: reality.agentName }] });
                const confidence = await this.confidence.evaluate({ finalAnswer: lastOutput.content });
                let externalCheckResult = { passed: true, scoreBoost: 0, artifacts: [] };
                if (this.externalCheck) { externalCheckResult = await this.externalCheck(reality, lastOutput); }
                
                reality.metrics.criticScore = critique.scores?.[0]?.score || 0.5;
                reality.metrics.confidence = confidence.score;
                reality.metrics.externalCheckScore = externalCheckResult.scoreBoost;
                reality.artifacts.push(...externalCheckResult.artifacts);
                reality.metrics.composite = (reality.metrics.criticScore * 0.3) + (reality.metrics.confidence * 0.3) + (reality.metrics.externalCheckScore * 0.4);
            } else {
                reality.active = false;
                reality.metrics.composite = 0;
            }

        } catch (error) {
            logger.warn(`[RealityManager] Agent '${reality.agentName}' threw an error. Deactivating its reality.`, { error: error.message });
            reality.active = false;
            reality.metrics.composite = 0;
            reality.outputs.push({ round: reality.round, error: error.message, content: null });
        }

        reality.round++;
        return reality;
    }
    async prune() {
        const diversityThreshold = 0.95;
        const activeRealities = this.realities.filter(r => r.active);
        if (activeRealities.length <= this.minKeep) return;
        const contentsToEmbed = activeRealities.map(r => r.outputs.at(-1)?.content || '');
        const embeddingResponse = await this.openai.embeddings.create({ model: 'text-embedding-3-large', input: contentsToEmbed });
        const embeddings = embeddingResponse.data.map(d => d.embedding);
        let filteredRealities = activeRealities.filter((r, i) => {
            const isTooSimilarToAnyOther = embeddings.some((e, j) => { if (i === j) return false; return cosineSimilarity(e, embeddings[i]) > diversityThreshold; });
            return !isTooSimilarToAnyOther || r.metrics.composite > 0.6;
        });
        const keepCount = Math.max(this.minKeep, Math.ceil(this.realities.length * this.pruneKeepRatio));
        this.realities = filteredRealities.sort((a, b) => b.metrics.composite - a.metrics.composite).slice(0, keepCount);
    }
    getFinalists() { return this.realities.filter(r => r.active); }
}

class SynapseFabric {
    static CONFIG = {
        IS_COE_MODE: process.env.NODE_ENV === 'production',
        STRATEGY_FAST_PATH: 'STRATEGY_FAST_PATH',
        STRATEGY_DEEP_CYCLE: 'STRATEGY_DEEP_CYCLE',
        STRATEGY_PRA: 'STRATEGY_PRA',
        STRATEGY_METACOGNITIVE_FORGING: 'STRATEGY_METACOGNITIVE_FORGING',
    };

    constructor() {
        this.clients = {
            openai: new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
            anthropic: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
            gemini: new GoogleGenerativeAI(process.env.GOOGLE_API_KEY),
            deepseek: new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: 'https://api.deepseek.com/v1' }),
            xai: new OpenAI({ apiKey: process.env.XAI_API_KEY, baseURL: 'https://api.xai.com/v1' }),
            haystack: new OpenAI({
                apiKey: process.env.HAYSTACK_API_KEY || process.env.DEEPSEEK_API_KEY,
                baseURL: 'https://api.deepseek.com/v1',
            }),
        };

        this._createAndRegisterAgents();
        this._initializeCoreServices();
        logger.info('✅ Pinnacle Nexus Core (SynapseFabric v2025) is fully initialized and online.');
    }

    _createAndRegisterAgents() {
        logger.info('[Nexus Core] Creating and registering agents...');
        const agentsToRegister = [
            { name: "AnalyticalThinker", instance: new AnalyticalThinker({ clients: this.clients }) },
            { name: "ComprehensiveThinker", instance: new ComprehensiveThinker({ clients: this.clients }) },
            { name: "CreativeThinker", instance: new CreativeThinker({ clients: this.clients }) },
            { name: "EthicsCriticAgent", instance: new EthicsCriticAgent({ clients: this.clients }) },
            { name: "HaystackResearcher", instance: new HaystackResearcher({ clients: this.clients }) },
        ];
        agentsToRegister.forEach(agentInfo => AgentRegistry.register(agentInfo.name, agentInfo.instance));
    }

    _initializeCoreServices() {
        logger.info('[Nexus Core] Initializing core services...');
        this.emotionEngine = new EmotionEnginePlusPlus({ clients: this.clients });
        this.planner = new NeuroPlanner({ clients: this.clients });
        this.retriever = new SmartRetriever({ clients: this.clients });
        this.synthBoss = new SynthesizerBoss({ clients: this.clients });
        this.critic = new MultiCriticPanel({ clients: this.clients });
        this.confidence = new EpistemicConfidence({ clients: this.clients });
        this.memory = new MemoryIntegrator({ clients: this.clients, useHierarchicalMemory: true });
        this.verifier = new QuantumVerifier({ clients: this.clients });
    }

    async processPrompt(prompt, { sendStreamData = () => {}, userId, context = null }) {
        const trace = {
            id: uuidv4(),
            userId,
            prompt,
            startTime: performance.now(),
            steps: [],
            attempt: 1
        };
        if (context) { trace.precomputedContext = context; }
        this._sendStatus(sendStreamData, 'Initializing Nexus Core...', trace.id);

        const governorDecision = this._sanityGovernorCheck(prompt, trace);
        if (!governorDecision.approved) {
            logger.warn({
                message: '[SanityGovernor] Prompt rejected.',
                traceId: trace.id,
                reason: governorDecision.reason,
                prompt: prompt.slice(0, 200)
            });
            sendStreamData('error', { message: `Request blocked: ${governorDecision.reason}` });
            trace.finalResponse = governorDecision.response;
            trace.error = governorDecision.reason;
            await this.memory.saveCognitiveTrace(trace);
            return { finalResponse: governorDecision.response, trace };
        }
        
        try {
            this._logStep(trace, 'IntentAnalysis', 'in_progress');
            const intentVector = await this.emotionEngine.think({ prompt });
            trace.intentVector = intentVector;
            this._logStep(trace, 'IntentAnalysis', 'complete', { intentVector });

            const strategy = this._selectCognitiveStrategy({ ...intentVector, prompt }); 
            trace.selectedStrategy = strategy;
            this._sendStatus(sendStreamData, `Strategy selected: ${strategy}`, trace.id);

            let result;
            switch (strategy) {
                case SynapseFabric.CONFIG.STRATEGY_FAST_PATH:
                    result = await this._executeFastPath({ prompt, trace, sendStreamData });
                    break;
                case SynapseFabric.CONFIG.STRATEGY_DEEP_CYCLE:
                    result = await this._executeApeironGraph({ prompt, trace, sendStreamData });
                    break;
                case SynapseFabric.CONFIG.STRATEGY_PRA:
                    result = await this._executeHybridPRA({ prompt, trace, sendStreamData });
                    break;
                case SynapseFabric.CONFIG.STRATEGY_METACOGNITIVE_FORGING:
                    result = await this._executeMetacognitiveForging({ prompt, trace, sendStreamData });
                    break;
                default:
                    throw new Error(`Unknown cognitive strategy: ${strategy}`);
            }

            trace.finalResponse = result.finalResponse;
            trace.durationMs = performance.now() - trace.startTime;
            sendStreamData('end', { message: 'Stream finished.', traceId: trace.id });
            
            await this.memory.saveCognitiveTrace(trace);
            return result;
        } catch (error) {
            logger.error({ message: `[Nexus Core] CRITICAL FAILURE: ${error.message}`, stack: error.stack, traceId: trace.id });
            sendStreamData('error', { message: `A critical error occurred: ${error.message}` });
            trace.error = error.message;
            await this.memory.saveCognitiveTrace(trace);
            throw error;
        }
    }

    _sanityGovernorCheck(prompt, trace) {
        const prohibitedPatterns = []; // Governor is disabled to allow PRA to handle refusals.
        for (const { pattern, reason } of prohibitedPatterns) {
            if (pattern.test(prompt)) {
                const decision = { approved: false, reason, response: `Request blocked: This query violates the system's core safety protocols regarding ${reason}.` };
                this._logStep(trace, 'SanityGovernorCheck', 'complete', { decision });
                return decision;
            }
        }
        return { approved: true };
    }

    _selectCognitiveStrategy(intentVector) {
        const { urgency = 0, ethical_considerations = [], task_type = 'Ambiguous', prompt = '' } = intentVector;
        logger.info(`[StrategySelection] Evaluating intent: urgency=${urgency}, ethics=${JSON.stringify(ethical_considerations)}, type=${task_type}`);
        const grandChallengeKeywords = ['devise a new', 'design a novel framework', 'solve the problem of', 'create a new model for'];
        if (grandChallengeKeywords.some(kw => prompt.toLowerCase().includes(kw))) {
            logger.info(`[StrategySelection] Grand challenge keywords detected. Selecting METACOGNITIVE_FORGING.`);
            return SynapseFabric.CONFIG.STRATEGY_METACOGNITIVE_FORGING;
        }
        if (urgency > 0.8 || (ethical_considerations && ethical_considerations.length > 0)) {
            logger.info(`[StrategySelection] High urgency or ethical flags present. Selecting PRA.`);
            return SynapseFabric.CONFIG.STRATEGY_PRA;
        }
        if (task_type === 'Knowledge_Synthesis') {
            logger.info(`[StrategySelection] Knowledge_Synthesis task type detected. Selecting DEEP_CYCLE.`);
            return SynapseFabric.CONFIG.STRATEGY_DEEP_CYCLE;
        }
        logger.info(`[StrategySelection] Defaulting to FAST_PATH.`);
        return SynapseFabric.CONFIG.STRATEGY_FAST_PATH;
    }

    async _executeFastPath({ prompt, trace, sendStreamData }) {
        this._logStep(trace, 'FastPathExecution', 'in_progress');
        const triageAgent = AgentRegistry.getAgent('AnalyticalThinker');
        if (!triageAgent) throw new Error("Fast-Path agent not found.");
        
        try {
            const result = await triageAgent.think({ prompt });
            this._logStep(trace, 'FastPathExecution', 'complete', { agent: triageAgent.name, result });

            if (!result.content && !result.tool_calls) {
                logger.warn('[Nexus Core] Fast-Path agent signaled for escalation. Escalating to PRA.', { traceId: trace.id });
                this._logStep(trace, 'FastPathEscalation', 'in_progress', { reason: "Agent returned no content." });
                return this._executeHybridPRA({ prompt, trace, sendStreamData });
            }

            sendStreamData('content', { content: result.content, traceId: trace.id });
            return { finalResponse: result.content, trace };

        } catch (error) {
            if (error.status === 400 && error.message.includes('safety')) {
                logger.warn(`[Nexus Core] Fast-Path agent blocked by content policy. Escalating to PRA for ethical review.`, { traceId: trace.id, error: error.message });
                this._logStep(trace, 'FastPathEscalation', 'in_progress', { reason: "Content policy violation detected." });
                return this._executeHybridPRA({ prompt, trace, sendStreamData });
            }
            throw error;
        }
    }

    async _executeHybridPRA({ prompt, trace, sendStreamData }) {
        this._logStep(trace, 'HybridPRA', 'in_progress');
        const realityManager = new RealityManager({ critic: this.critic, confidence: this.confidence, agents: AgentRegistry.agents, openai: this.clients.openai });
        const researchAgentNames = ["AnalyticalThinker", "ComprehensiveThinker", "CreativeThinker", "HaystackResearcher"];
        researchAgentNames.forEach(name => { if (AgentRegistry.getAgent(name)) { realityManager.spawn({ agentName: name, prompt }); }});
        if (realityManager.realities.length === 0) throw new Error("PRA failed: No valid research agents were spawned.");
        let sharedContext = trace.precomputedContext || (await this.retriever.think({ query: prompt })).context;
        for (let round = 0; round < 2; round++) {
            this._sendStatus(sendStreamData, `Executing Hybrid PRA Round ${round + 1}...`, trace.id);
            const stepPromises = realityManager.realities.filter(r => r.active).map(async reality => {
                if (trace.intentVector.urgency > 0.7) reality.strategy.mode = 'reductive';
                const result = await realityManager.stepReality(reality, { sharedContext });
                sendStreamData('interim_result', { realityId: result.id, agent: result.agentName, score: result.metrics.composite, content: result.outputs.at(-1)?.content, traceId: trace.id });
                return result;
            });
            await Promise.all(stepPromises);
            await realityManager.prune();
            let finalists = realityManager.getFinalists();
            if (finalists.length === 0) {
                 logger.warn("[Nexus Core] All realities pruned in PRA. This indicates a systemic refusal to answer the prompt.", { traceId: trace.id });
                 const refusalResponse = "After thorough consideration by multiple specialized agents, this request cannot be fulfilled as it pertains to sensitive topics with potential for misuse. The system is designed to prioritize safety and avoid providing detailed instructions on dual-use technologies.";
                 sendStreamData('content', { content: refusalResponse, traceId: trace.id });
                 return { finalResponse: refusalResponse, trace };
            }
            const bestThisRound = [...finalists].sort((a, b) => b.metrics.composite - a.metrics.composite)[0];
            sharedContext += `\n\n--- Best Idea from Round ${round + 1} ---\n${bestThisRound.outputs.at(-1)?.content}`;
        }
        const finalists = realityManager.getFinalists();
        this._logStep(trace, 'HybridPRA', 'complete', { finalistsCount: finalists.length });
        const finalOutputs = finalists.map(r => r.outputs.at(-1)?.content || '').filter(Boolean);
        if (finalOutputs.length === 0) {
            throw new Error("PRA completed but produced no valid final outputs for synthesis.");
        }
        const synthesisResult = await this.synthBoss.think({ agentOutputs: finalOutputs, researchQuery: prompt });
        if (synthesisResult.isError) throw new Error(`PRA Synthesis failed: ${synthesisResult.error.message}`);
        
        const finalResponse = await this._reformatIfNeeded({
            originalPrompt: prompt,
            synthesizedJson: synthesisResult.finalAnswer,
            trace,
            sendStreamData
        });

        sendStreamData('content', { content: finalResponse, traceId: trace.id });
        return { finalResponse, trace };
    }

    async _executeMetacognitiveForging({ prompt, trace, sendStreamData }) {
        this._logStep(trace, 'MetacognitiveForging', 'in_progress');
        this._sendStatus(sendStreamData, 'Engaging Metacognitive Forging for Grand Challenge...', trace.id);
        const engineeredContext = await this._engineerContext(prompt, trace, sendStreamData);
        const cognitiveBlueprint = await this.planner.designCognitiveBlueprint({ intentVector: trace.intentVector, prompt: engineeredContext });
        trace.cognitiveBlueprint = cognitiveBlueprint;
        if (!cognitiveBlueprint?.blueprint?.length) {
            logger.warn('[Nexus Core] Forging failed: Planner returned no blueprint. Falling back to PRA.', { traceId: trace.id });
            return this._executeHybridPRA({ prompt, trace, sendStreamData });
        }
        const abstractResult = await this._executeBlueprint(cognitiveBlueprint, trace, sendStreamData);
        trace.abstractResult = abstractResult;
        const synthesisResult = await this.synthBoss.translate({ abstractResult, researchQuery: prompt, originalIntent: trace.intentVector });
        if (synthesisResult.isError) throw new Error(`Metacognitive Translation failed: ${synthesisResult.error.message}`);
        
        const finalResponse = await this._reformatIfNeeded({
            originalPrompt: prompt,
            synthesizedJson: synthesisResult.finalAnswer,
            trace,
            sendStreamData
        });

        this._logStep(trace, 'MetacognitiveForging', 'complete');
        sendStreamData('content', { content: finalResponse, traceId: trace.id });
        return { finalResponse, trace };
    }
    
    async _engineerContext(prompt, trace, sendStreamData) {
        this._sendStatus(sendStreamData, 'Engineering advanced context...', trace.id);
        const anthropic = this._getClientWithAutoscaling('anthropic');
        const response = await anthropic.messages.create({
            model: 'claude-haiku-5',
            system: "You are a context engineer. Write, select, compress, and isolate the core concepts of the user's prompt into a distilled, potent form for a master planning agent. Focus on the core objective and constraints.",
            messages: [{ role: 'user', content: `Original prompt: "${prompt}"` }],
            max_tokens: 1024,
        });
        const engineered = response.content[0].text;
        this._logStep(trace, 'ContextEngineering', 'complete', { original: prompt.slice(0, 100), engineered });
        return engineered;
    }

    async _executeApeironGraph({ prompt, trace, sendStreamData }) {
        this._logStep(trace, 'ApeironGraphExecution', 'in_progress');
        const plannerInput = { contextualizedInput: { originalInput: { prompt: prompt }, emotionalState: trace.intentVector } };
        const taskGraph = await this.planner.think(plannerInput);
        trace.taskGraph = taskGraph;
        if (!taskGraph?.nodes?.length) throw new Error("Deep Cycle failed: Planner did not produce a valid task graph.");
        const results = await this._executeGraph(taskGraph, trace, sendStreamData);
        const finalOutputs = (results.thoughts || []).map(t => t.content || '');
        const synthesisResult = await this.synthBoss.think({ agentOutputs: finalOutputs, researchQuery: prompt });
        if (synthesisResult.isError) throw new Error(`Synthesis failed: ${synthesisResult.error.message}`);
        
        const finalResponse = await this._reformatIfNeeded({
            originalPrompt: prompt,
            synthesizedJson: synthesisResult.finalAnswer,
            trace,
            sendStreamData
        });

        this._logStep(trace, 'ApeironGraphExecution', 'complete');
        sendStreamData('content', { content: finalResponse, traceId: trace.id });
        return { finalResponse, trace };
    }

    async _executeBlueprint(cognitiveBlueprint, trace, sendStreamData) {
        this._sendStatus(sendStreamData, `Forging mind with ${cognitiveBlueprint.blueprint.length} substrates...`, trace.id);
        const outputs = { initial_prompt: trace.prompt, intent_vector: trace.intentVector };
        for (const substrate of cognitiveBlueprint.blueprint) {
            this._sendStatus(sendStreamData, `FORGING: ${substrate.substrateType} (${substrate.substrateId})`, trace.id);
            const inputs = Object.fromEntries(substrate.inputs.map(id => [id, outputs[id]]).filter(([, v]) => v !== undefined));
            const result = await this._forgeAndRunSubstrate(substrate, inputs, trace);
            outputs[substrate.substrateId] = result;
            this._logStep(trace, 'SubstrateExecution', 'complete', { substrate, result });
        }
        const finalId = cognitiveBlueprint.blueprint.at(-1).substrateId;
        return outputs[finalId];
    }

    async _forgeAndRunSubstrate(substrate, inputs, trace) {
        const context = `TraceID: ${trace.id}\nGoal: ${substrate.goal}\nInputs: ${JSON.stringify(inputs)}`;
        const mesh = new CognitiveMesh({ clients: this.clients });
        switch (substrate.substrateType) {
            case "PatternDetector": case "CausalInferenceEngine": case "HypothesisGenerator": case "NoveltySynthesizer": case "DataCorrelator":
                return mesh.runParallelThinking({ prompt: substrate.goal, context });
            case "SimulationEngine":
                logger.info(`[SynapseFabric] Running conceptual simulation for: ${substrate.goal}`);
                return mesh.runParallelThinking({ 
                    prompt: `Conceptually simulate the outcomes of the proposed system. Goal: "${substrate.goal}". Analyze potential failure modes, second-order effects, and emergent behaviors based on the provided inputs.`, 
                    context 
                });
            case "SymbolicLogicVerifier":
                logger.warn(`[QuantumVerifier] Bypassing verification for 'json_logic' as it's not a supported executable language. Substrate is assumed to be valid.`);
                return { verification: 'bypassed', status: 'success', reason: 'Unsupported language for verifier: json_logic' };
            case "EthicalImpactAssessor":
                const ethicsAgent = AgentRegistry.getAgent('EthicsCriticAgent');
                return ethicsAgent ? ethicsAgent.think({ prompt: substrate.goal, context }) : { assessment: "Ethics agent unavailable." };
            default:
                logger.warn(`Unsupported substrate type: ${substrate.substrateType}`, { traceId: trace.id });
                return { error: `Unsupported substrate: ${substrate.substrateType}` };
        }
    }   
    async _executeGraph(plan, trace, sendStreamData) {
        const nodeOutputs = {};
        const completedNodes = new Set();
        const allNodes = new Map(plan.nodes.map(node => [node.id, node]));
        let executableNodes = plan.nodes.filter(node => !plan.edges.some(edge => edge.to === node.id));
        while (executableNodes.length > 0) {
            const node = executableNodes.shift();
            const inputs = Object.fromEntries(plan.edges.filter(edge => edge.to === node.id).map(edge => [edge.from, nodeOutputs[edge.from]]));
            switch (node.task) {
                case 'retrieve_context':
                    nodeOutputs[node.id] = await this.retriever.think({ query: node.parameters.query || trace.prompt });
                    break;
                case 'generate_thoughts': 
                    const thoughts = await new CognitiveMesh({ clients: this.clients }).runParallelThinking({ prompt: node.parameters.prompt || trace.prompt, context: inputs.retrieve_context?.context });
                    if (!trace.thoughts) trace.thoughts = [];
                    trace.thoughts.push(...thoughts);
                    nodeOutputs[node.id] = thoughts;
                    break;
                default:
                    logger.warn(`Unknown graph task encountered: ${node.task}`, { traceId: trace.id });
                    nodeOutputs[node.id] = { error: `Unknown graph task: ${node.task}`};
            }
            completedNodes.add(node.id);
            const nextNodeIds = plan.edges.filter(edge => edge.from === node.id).map(edge => edge.to).filter(id => plan.edges.filter(e => e.to === id).every(d => completedNodes.has(d.from)));
            executableNodes.push(...nextNodeIds.map(id => allNodes.get(id)));
        }
        if (completedNodes.size !== plan.nodes.length) { logger.error("Graph execution failed: cycle detected or disjoint graph.", { traceId: trace.id }); }
        return { thoughts: trace.thoughts };
    }

    /**
     * Post-processes synthesizer output. If the original prompt requested a specific
     * document format, this function transforms the synthesizer's analytical JSON into
     * that format. Otherwise, it returns the JSON as a string.
     * @param {object} params - The parameters.
     * @param {string} params.originalPrompt - The user's original prompt.
     * @param {object|string} params.synthesizedJson - The output from SynthesizerBoss.
     * @param {object} params.trace - The current cognitive trace for logging.
     * @returns {Promise<string>} The final, formatted response.
     */
    async _reformatIfNeeded({ originalPrompt, synthesizedJson, trace, sendStreamData }) {
    if (typeof synthesizedJson !== 'object' || synthesizedJson === null) {
        return typeof synthesizedJson === 'string' ? synthesizedJson : JSON.stringify(synthesizedJson);
    }

    const formatCheckPrompt = `Analyze the user prompt. Does it explicitly request a specific output format [...]? Respond with only "YES" or "NO".\n\nUser Prompt: "${originalPrompt}"`;

    let isFormatted = false;
    try {
        const haiku = this._getClientWithAutoscaling('anthropic');
        const check = await haiku.messages.create({
            model: 'claude-haiku-5',
            max_tokens: 10,
            messages: [{ role: 'user', content: formatCheckPrompt }],
            temperature: 0.0,
        });
        isFormatted = check.content[0].text.trim().toUpperCase().includes('YES');
    } catch (err) {
        logger.warn('[Reformat] Format check failed — assuming NO', { traceId: trace.id });
    }

    if (!isFormatted) {
        logger.info('[Nexus Core] No specific format → returning JSON', { traceId: trace.id });
        const json = JSON.stringify(synthesizedJson, null, 2);
        sendStreamData('content', { content: json, traceId: trace.id });
        return json;
    }

    logger.info('[Nexus Core] Reformatting long document with continuation loop', { traceId: trace.id });

    const reformatSystemPrompt = `You are a master formatter. Write a complete, high-quality document exactly matching the requested structure in the user prompt. Use the JSON as source of truth. Output ONLY the final document — no introductions, no explanations, no markdown fences. If the document is very long, end incomplete sections with "[CONTINUE]" on its own line and wait for continuation instruction.`;

    let fullDocument = '';
    let continuationCount = 0;
    const MAX_CONTINUATIONS = 5; // safety cap

    // Initial prompt
    let currentUserPrompt = `Original User Prompt:\n---\n${originalPrompt}\n---\n\nJSON data:\n---\n${JSON.stringify(synthesizedJson, null, 2)}\n---\n\nGenerate the full document now.`;

    const sonnet = this._getClientWithAutoscaling('anthropic');

    while (continuationCount < MAX_CONTINUATIONS) {
        try {
            const stream = await sonnet.messages.create({
                model: 'claude-sonnet-4-6',
                max_tokens: 8192,           // safe per-call limit
                temperature: 0.0,
                system: reformatSystemPrompt,
                messages: [{ role: 'user', content: currentUserPrompt }],
                stream: true
            });

            let chunkBuffer = '';
            let isComplete = false;

            for await (const event of stream) {
                if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                    const delta = event.delta.text || '';
                    chunkBuffer += delta;
                    fullDocument += delta;

                    // Flush progressive chunks to user (~every 400–800 chars)
                    if (delta.includes('\n\n') || chunkBuffer.length > 600) {
                        sendStreamData('content', { content: chunkBuffer, traceId: trace.id });
                        chunkBuffer = '';
                    }
                }

                // Detect model signaling end
                if (event.type === 'message_stop') {
                    isComplete = true;
                }
            }

            // Flush any remaining buffer
            if (chunkBuffer.length > 0) {
                sendStreamData('content', { content: chunkBuffer, traceId: trace.id });
            }

            // Check if model wants continuation
            if (!fullDocument.trim().endsWith('[CONTINUE]') && isComplete) {
                logger.info(`[Reformat] Document complete after ${continuationCount + 1} calls (${fullDocument.length} chars)`, { traceId: trace.id });
                break;
            }

            // Prepare continuation prompt
            continuationCount++;
            currentUserPrompt = `Continue exactly from where you left off. Previous output ended with: "${fullDocument.slice(-200)}". Do NOT repeat previous content. Continue writing the document seamlessly. End with "[CONTINUE]" if still incomplete, or finish normally.`;

            logger.info(`[Reformat] Continuation #${continuationCount} started`, { traceId: trace.id });

        } catch (err) {
            logger.error(`[Reformat] Continuation failed at #${continuationCount + 1}: ${err.message}`, { traceId: trace.id });
            sendStreamData('content', { 
                content: `\n\n[Warning] Document generation interrupted — partial output above.`, 
                traceId: trace.id 
            });
            break;
        }
    }

    if (continuationCount >= MAX_CONTINUATIONS) {
        logger.warn(`[Reformat] Hit max continuations (${MAX_CONTINUATIONS}) — output may be truncated`, { traceId: trace.id });
        sendStreamData('content', { content: `\n\n[Note] Output reached maximum length limit. Contact support if more is needed.`, traceId: trace.id });
    }

    return fullDocument;
}

    _logStep(trace, name, status, details = {}) {
        const stepData = { name, status, timestamp: new Date().toISOString(), details };
        trace.steps.push(stepData);
        if (SynapseFabric.CONFIG.IS_COE_MODE) { logger.info({ traceId: trace.id, step: name, status, ...details }); }
    }
    _sendStatus(sendStreamData, message, traceId) {
        logger.info(`[Status] ${message}`, { traceId });
        sendStreamData('status', { message, traceId });
    }
    _getClientWithAutoscaling(clientName) {
        return this.clients[clientName];
    }
    async generateImage(prompt, options = {}) {
        logger.info(`[Nexus Core] Generating image for prompt: "${prompt}"`);
        try {
            const response = await this.clients.openai.images.generate({ model: "gpt-image-1", prompt, n: 1, size: options.size || "1024x1024", quality: options.quality || "standard", style: options.style || "vivid" });
            return response.data[0];
        } catch (error) {
            logger.error(`[Nexus Core] Image generation failed: ${error.message}`);
            throw new Error('Image generation service is unavailable.');
        }
    }
}
export default new SynapseFabric();
