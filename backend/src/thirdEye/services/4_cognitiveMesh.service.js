import logger from '../../utils/logger.js';
import { llmClient } from '../../utils/llmClient.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';
import { narrativeSynthesizerAgent } from './agents/narrativeSynthesizer.agent.js';

class Agent {
    constructor(name) { this.name = name; }
    async execute(jobContext) { throw new Error("Agent subclasses must implement execute method."); }

    async _assimilateInferences(inferences, reportId, baseConfidence) {
        if (!inferences || !Array.isArray(inferences) || inferences.length === 0) return 0;
        
        let assimilatedCount = 0;
        for (const inference of inferences) {
            if (!inference.source || !inference.target || !inference.relationship) continue;
            
            const sourceNode = await knowledgeGraphService.upsertNode({ name: String(inference.source).trim(), type: 'CONCEPT' });
            const targetNode = await knowledgeGraphService.upsertNode({ name: String(inference.target).trim(), type: 'CONCEPT' });

            if (sourceNode && targetNode) {
                await knowledgeGraphService.upsertEdge({
                    source: sourceNode._id, 
                    target: targetNode._id, 
                    label: String(inference.relationship).toUpperCase().replace(/\s+/g, '_'),
                    provenance: [{ sourceType: 'AGENT_INFERENCE', sourceId: this.name, reportId }],
                    confidence: { score: baseConfidence, model: this.name }
                });
                assimilatedCount++;
            }
        }
        return assimilatedCount;
    }
}

class DataDrivenPathfinderAgent extends Agent {
    constructor() { super('DataDrivenPathfinderAgent'); }
    async execute({ missionBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] 📈 Invoked.`);
        try {
            const { nodes } = await knowledgeGraphService.getGraphData(reportId);
            if (nodes.length === 0) return 0;

            const inferences = nodes.slice(0, 8).map(node => ({
                source: "System",
                target: node.name,
                relationship: "HAS_HIGH_INFLUENCE_ON"
            }));
            return await this._assimilateInferences(inferences, reportId, 0.65);
        } catch(e) {
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0;
        }
    }
}

class WorldModelAgent extends Agent {
    constructor() { super('WorldModelAgent'); }
    async execute({ missionBrief, scenarioBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] 🧠 Invoked.`);
        const concepts = [...new Set([missionBrief.entities?.core_subject, ...(missionBrief.entities?.key_players || [])])].filter(Boolean);
        const prompt = `You are a futurist. Based on conflict "${scenarioBrief.core_conflict}" and concepts: ${concepts.join(', ')}, generate 8 causal inferences. Output JSON: { "inferences": [ {"source": "A", "target": "B", "relationship": "LEADS_TO"} ] }`;
        
        try {
            const response = await llmClient.chat.completions.create({ 
                model: 'gpt-4o', 
                temperature: 0.65, 
                messages: [{ role: 'system', content: prompt }], 
                response_format: { type: 'json_object' } 
            });
            const { inferences } = JSON.parse(response.choices[0].message.content);
            return await this._assimilateInferences(inferences, reportId, 0.6);
        } catch (e) { 
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0; 
        }
    }
}

class AdversarialAgent extends Agent {
    constructor() { super('AdversarialAgent'); }
    async execute({ missionBrief, scenarioBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] 🛡️ Invoked.`);
        const concepts = [...(missionBrief.entities?.key_concepts || []), ...(missionBrief.entities?.key_players || [])];
        const prompt = `You are a hostile red-teamer. Analyze the conflict "${scenarioBrief.core_conflict}" using: ${concepts.join(', ')}. Generate 8 worst-case inferences. Output JSON: { "inferences": [ {"source": "A", "target": "B", "relationship": "EXPLOITS"} ] }`;
        
        try {
            const response = await llmClient.chat.completions.create({ 
                model: 'gpt-4o', 
                temperature: 0.92, 
                messages: [{ role: 'system', content: prompt }], 
                response_format: { type: 'json_object' } 
            });
            const { inferences } = JSON.parse(response.choices[0].message.content);
            return await this._assimilateInferences(inferences, reportId, 0.75);
        } catch (e) { 
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0; 
        }
    }
}

class EthicalAgent extends Agent {
    constructor() { super('EthicalAgent'); }
    async execute({ missionBrief, scenarioBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] ⚖️ Invoked.`);
        const concepts = [...(missionBrief.entities?.key_concepts || []), ...(missionBrief.entities?.key_players || [])];
        const prompt = `You are an Ethics agent. Analyze the conflict "${scenarioBrief.core_conflict}". Generate 6 ethical risk inferences. Output JSON: { "inferences": [ {"source": "A", "target": "Ethical Failure B", "relationship": "CAUSES"} ] }`;
        
        try {
            const response = await llmClient.chat.completions.create({ 
                model: 'gpt-4o', 
                temperature: 0.6, 
                messages: [{ role: 'system', content: prompt }], 
                response_format: { type: 'json_object' } 
            });
            const { inferences } = JSON.parse(response.choices[0].message.content);
            return await this._assimilateInferences(inferences, reportId, 0.7);
        } catch (e) { 
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0; 
        }
    }
}

class EconomicAgent extends Agent {
    constructor() { super('EconomicAgent'); }
    async execute({ missionBrief, scenarioBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] 💰 Invoked.`);
        const concepts = [...(missionBrief.entities?.key_concepts || []), ...(missionBrief.entities?.key_players || [])];
        const prompt = `You are an economic strategist. Analyze the conflict "${scenarioBrief.core_conflict}" using: ${concepts.join(', ')}. 
Generate 8 inferences focused on economic drivers, second-order market effects, supply chain risks, and price dynamics. 
Output JSON: { "inferences": [ {"source": "A", "target": "B", "relationship": "DRIVES_PRICE_IMPACT"} ] }`;

        try {
            const response = await llmClient.chat.completions.create({
                model: 'gpt-4o',
                temperature: 0.7,
                messages: [{ role: 'system', content: prompt }],
                response_format: { type: 'json_object' }
            });
            const { inferences } = JSON.parse(response.choices[0].message.content);
            return await this._assimilateInferences(inferences, reportId, 0.68);
        } catch (e) {
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0;
        }
    }
}

class GeopoliticalAgent extends Agent {
    constructor() { super('GeopoliticalAgent'); }
    async execute({ missionBrief, scenarioBrief, reportId }) {
        logger.info(`[${this.name}][${reportId}] 🌍 Invoked.`);
        const concepts = [...(missionBrief.entities?.key_concepts || []), ...(missionBrief.entities?.key_players || [])];
        const prompt = `You are a geopolitical analyst. Analyze the conflict "${scenarioBrief.core_conflict}" using: ${concepts.join(', ')}. 
Generate 8 inferences focused on alliances, proxy dynamics, great-power involvement, and escalation pathways. 
Output JSON: { "inferences": [ {"source": "A", "target": "B", "relationship": "ESCALATES_VIA_PROXY"} ] }`;

        try {
            const response = await llmClient.chat.completions.create({
                model: 'gpt-4o',
                temperature: 0.8,
                messages: [{ role: 'system', content: prompt }],
                response_format: { type: 'json_object' }
            });
            const { inferences } = JSON.parse(response.choices[0].message.content);
            return await this._assimilateInferences(inferences, reportId, 0.72);
        } catch (e) {
            logger.warn(`[${this.name}] Failed: ${e.message}`);
            return 0;
        }
    }
}

class CognitiveMeshService {
    constructor() {
        this.analysisAgents = [
            new DataDrivenPathfinderAgent(),
            new WorldModelAgent(),
            new AdversarialAgent(),
            new EthicalAgent(),
            new EconomicAgent(),       
            new GeopoliticalAgent()
        ];
        this.synthesisAgent = narrativeSynthesizerAgent; 
    }

    async generateThoughts(jobContext) {
        const { reportId } = jobContext;
        logger.info(`[CognitiveMesh][${reportId}] NuclearX-Style Parallel Analysis Started...`);

        const analysisPromises = this.analysisAgents.map(agent => 
            agent.execute(jobContext).then(count => {
                logger.debug(`[CognitiveMesh-DIAGNOSTIC][${reportId}] ${agent.name} → ${count} inferences`);
                return count;
            })
        );

        const analysisResults = await Promise.all(analysisPromises);
        const analysisInferences = analysisResults.reduce((sum, count) => sum + count, 0);

        if (analysisInferences < 10) {
        logger.warn(`[CognitiveMesh][${reportId}] Low inference count (${analysisInferences}). Consider deepening.`);
        }
        
        logger.info(`[CognitiveMesh][${reportId}] Beginning Stage 2: Sequential Synthesis...`);
        const synthesisInferences = await this.synthesisAgent.execute(jobContext);
        
        const totalInferences = analysisInferences + synthesisInferences;
        logger.info(`[CognitiveMesh][${reportId}] Full cycle complete. Total inferences: ${totalInferences}`);

        return { newInferences: totalInferences };
    }
}

export const cognitiveMeshService = new CognitiveMeshService();