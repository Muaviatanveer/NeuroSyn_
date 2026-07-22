// // // src/thirdEye/services/2_dataFusion.service.js

// import logger from '../../utils/logger.js';
// import { TavilyClient } from 'tavily';
// import { knowledgeGraphService } from './3_knowledgeGraph.service.js';
// import { anthropicClient } from '../../utils/llmClient.js';

// const TAVILY_API_KEY = process.env.TAVILY_API_KEY;
// const tavilyClient = TAVILY_API_KEY ? new TavilyClient(TAVILY_API_KEY) : null;

// // Tool definition omitted for brevity (same as before)
// const documentExtractorTool = {
//     name: 'extract_entities_and_relationships_from_document',
//     description: 'Extracts entities and their relationships from a single document text.',
//     input_schema: {
//         type: 'object',
//         properties: {
//             entities: {
//                 type: 'array',
//                 description: 'An array of classified entities.',
//                 items: {
//                     type: 'object',
//                     properties: {
//                         name: { type: 'string', description: 'The original keyword.' },
//                         type: {
//                             type: 'string',
//                             description: 'The semantic type of the entity.',
//                             enum: ['TECHNOLOGY', 'ORGANIZATION', 'METRIC', 'MARKET_DRIVER', 'PRODUCT', 'CONCEPT', 'PERSON', 'LOCATION', 'EVENT']
//                         }
//                     },
//                     required: ['name', 'type']
//                 }
//             },
//             relationships: {
//                 type: 'array',
//                 description: 'An array of identified relationships between entities.',
//                 items: {
//                     type: 'object',
//                     properties: {
//                         source: { type: 'string', description: 'The name of the source entity.' },
//                         target: { type: 'string', description: 'The name of the target entity.' },
//                         label: {
//                             type: 'string',
//                             description: 'The verb describing the relationship (e.g., DRIVES, ANALYZES, PRODUCES, INHIBITS, SUPPORTS).'
//                         }
//                     },
//                     required: ['source', 'target', 'label']
//                 }
//             }
//         },
//         required: ['entities', 'relationships']
//     }
// };

// const shortenQuery = (query) => {
//     if (query.length < 200) return query;
//     return query.substring(0, 200) + '...';
// };

// class DataFusionService {

//     // --- FIX: Source Reliability Calculation ---
//     // Downgrades social media/forums, upgrades official sources
//     _calculateSourceReliability(rawScore, url) {
//         let reliability = rawScore;
//         const lowerUrl = (url || '').toLowerCase();

//         // Penalty for unstructured/opinionated sources
//         if (lowerUrl.includes('reddit.com') || lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
//             reliability *= 0.6; // Heavy penalty for social media
//         } else if (lowerUrl.includes('medium.com') || lowerUrl.includes('substack.com')) {
//             reliability *= 0.8; // Moderate penalty for blogs
//         } 
//         // Boost for authoritative sources
//         else if (lowerUrl.includes('.gov') || lowerUrl.includes('.edu') || lowerUrl.includes('nature.com') || lowerUrl.includes('science.org')) {
//             reliability = Math.min(reliability * 1.2, 0.99);
//         }

//         return parseFloat(reliability.toFixed(2));
//     }

//     _processTavilyResponse(response, reportId) {
//         const answerDataPoint = response.answer ? [{
//             _id: `tavily_answer_${reportId}_${Math.random().toString(36).substring(2, 9)}`,
//             source: 'tavily_ai_answer',
//             type: 'synthesized_text',
//             content: response.answer,
//             reliability: 0.85, // Capped answer reliability (LLMs hallucinate)
//         }] : [];

//         const searchResults = response.results.map(result => ({
//             _id: `tavily_${reportId}_${Math.random().toString(36).substring(2, 9)}`,
//             source: 'tavily_web_search',
//             type: 'unstructured_text',
//             title: result.title,
//             content: result.content,
//             url: result.url,
//             // FIX: Apply the reliability calculation
//             reliability: this._calculateSourceReliability(result.score, result.url),
//             timestamp: new Date().toISOString()
//         }));

//         return [...answerDataPoint, ...searchResults];
//     }

//     async _performTavilySearch(query, reportId) {
//         if (!tavilyClient) {
//             logger.warn(`[DataFusion][${reportId}] TAVILY_API_KEY is not set. Skipping web search.`);
//             return [];
//         }

//         const maxAttempts = 2;
//         let attempts = 0;

//         while (attempts < maxAttempts) {
//             attempts++;
//             try {
//                 logger.info(`[DataFusion][${reportId}] Performing Tavily search for: "${shortenQuery(query)}" (Attempt ${attempts})`);
//                 const searchResponse = await tavilyClient.search(query, { search_depth: "advanced", max_results: 5, include_answer: true });
//                 return this._processTavilyResponse(searchResponse, reportId);
//             } catch (error) {
//                 logger.error(`[DataFusion][${reportId}] Tavily search failed for query '${shortenQuery(query)}': ${error.message}`);
//                 if (attempts >= maxAttempts) {
//                     logger.warn(`[DataFusion][${reportId}] All attempts failed. Attempting fallback.`);
//                     try {
//                         const rephrasedQuery = await this._rephraseQuery(query, reportId);
//                         logger.info(`[DataFusion][${reportId}] Performing Tavily search with rephrased query: "${rephrasedQuery}"`);
//                         const searchResponse = await tavilyClient.search(rephrasedQuery, { search_depth: "advanced", max_results: 5, include_answer: true });
//                         return this._processTavilyResponse(searchResponse, reportId);
//                     } catch (rephraseError) {
//                         return []; 
//                     }
//                 }
//                 await new Promise(res => setTimeout(res, 2000));
//             }
//         }
//         return [];
//     }

//     async _rephraseQuery(originalQuery, reportId) {
//         try {
//             const response = await anthropicClient.messages.create({
//                 model: 'claude-haiku-4-5-20251001',
//                 max_tokens: 150,
//                 system: "You are an expert search query reformulator.",
//                 messages: [{
//                     role: 'user',
//                     content: `Rephrase this query for a search engine: "${originalQuery}"`
//                 }],
//             });
//             return response.content[0].text.trim();
//         } catch (error) {
//             return originalQuery;
//         }
//     }

//     _generateTargetedQueries(missionBrief, scenarioBrief, reportId) {
//         const { entities, questions_to_answer } = missionBrief;
//         if (!entities?.core_subject) return [];

//         let queries = (questions_to_answer || []).map(shortenQuery);

//         if (queries.length === 0) {
//             const constraints = entities.constraints || [];
//             const baseQuery = `Latest developments and future predictions for ${entities.core_subject}`;
//             queries.push(constraints.length > 0 ? `${baseQuery} considering ${constraints.join(', ')}` : baseQuery);
//         }

//         if (scenarioBrief?.is_hypothetical) {
//             // FIX: Made the query prefix more specific to finding historical precedents rather than hallucinating the scenario
//             const contextPrefix = `Historical precedents and technical feasibility of: `;
//             queries = queries.map(q => contextPrefix + q);
//             logger.info(`[DataFusion][${reportId}] Hypothetical scenario detected. Adjusting queries for precedent analysis.`);
//         }

//         if (missionBrief.cognitiveVector.complexity === 'high' && scenarioBrief?.is_hypothetical) {
//             const expansionQueries = [
//                 `Unintended consequences of ${entities.core_subject} implementation`,
//                 `Regulatory frameworks for ${entities.core_subject} risks`
//             ];
//             expansionQueries.forEach(q => queries.push(q));
//         }

//         queries.push(`Key market leaders ${entities.core_subject}`);
//         return [...new Set(queries)];
//     }

//     _generateDeepeningQueries(recommendations, reportId) {
//         if (!recommendations || recommendations.length === 0) return [];
//         return recommendations.map(rec => rec.query);
//     }

//     async _extractFromContent(content, reportId) {
//         const prompt = `Analyze document. Identify entities and relationships. Extract precisely.\nDOCUMENT:\n---\n${content.substring(0, 8000)}\n---`;
//         try {
//             const response = await anthropicClient.messages.create({
//                 model: 'claude-haiku-4-5-20251001',
//                 max_tokens: 4096,
//                 messages: [{ role: 'user', content: prompt }],
//                 tools: [documentExtractorTool],
//                 tool_choice: { type: 'tool', name: 'extract_entities_and_relationships_from_document' },
//             });

//             const toolCallBlock = response.content.find(block => block.type === 'tool_use');
//             if (toolCallBlock) return toolCallBlock.input || { entities: [], relationships: [] };
//             throw new Error('No tool call returned.');

//         } catch (error) {
//             return { entities: [], relationships: [] };
//         }
//     }

//     async _fetchGeopoliticalData(missionBrief, reportId) {
//         const { key_players } = missionBrief.entities;
//         if (!key_players || key_players.length === 0) return [];
//         // Simulation logic remains here for now as a placeholder
//         return []; 
//     }

//     async executeFusionCycle(jobContext) {
//         const { reportId, missionBrief, scenarioBrief, recommendations } = jobContext;
//         logger.info(`[DataFusion][${reportId}] Starting cross-domain data fusion cycle.`);

//         let queries;
//         if (recommendations && recommendations.length > 0) {
//             queries = this._generateDeepeningQueries(recommendations, reportId);
//         } else {
//             queries = this._generateTargetedQueries(missionBrief, scenarioBrief, reportId);
//         }

//         if (queries.length === 0) return { assimilatedDocuments: 0, newNodes: 0, newEdges: 0 };

//         const searchTasks = queries.map(query => this._performTavilySearch(query, reportId));
//         const [searchResults] = await Promise.all([Promise.all(searchTasks)]);

//         let allDocuments = [...searchResults.flat()].filter(Boolean);

//         // Fallback Logic
//         if (allDocuments.length === 0 && recommendations && recommendations.length > 0) {
//             const keyDrivers = await knowledgeGraphService.findCentralNodes(reportId, 2);
//             if (keyDrivers.length >= 2) {
//                 const synthesizedDoc = await this._synthesizeInternalBridge(keyDrivers[0], keyDrivers[1], reportId);
//                 if (synthesizedDoc) allDocuments.push(synthesizedDoc);
//             }
//         }

//         const uniqueDocuments = Array.from(new Map(allDocuments.map(doc => [doc.url || doc.content.slice(0, 100), doc])).values());
        
//         let assimilationStats = { assimilatedDocuments: 0, newNodes: 0, newEdges: 0 };
//         const BATCH_SIZE = 10;

//         for (let i = 0; i < uniqueDocuments.length; i += BATCH_SIZE) {
//             const batch = uniqueDocuments.slice(i, i + BATCH_SIZE);
//             const assimilationPromises = batch.map(async (doc) => {
//                 if (!doc.content) return;
//                 try {
//                     const documentNode = await knowledgeGraphService.upsertNode({
//                         name: doc.title || `Document from ${doc.url}`,
//                         type: 'DOCUMENT',
//                         metadata: { url: doc.url, source: doc.source || 'unknown' }
//                     });
                    
//                     const extractedData = await this._extractFromContent(doc.content, reportId);
//                     if (!extractedData || !extractedData.entities) return;

//                     const nodeCache = new Map();
//                     await Promise.all(extractedData.entities.map(async (entity) => {
//                         const node = await knowledgeGraphService.upsertNode(entity);
//                         if (node) nodeCache.set(entity.name, node);
//                     }));

//                     await Promise.all(extractedData.relationships.map(async (rel) => {
//                         const sourceNode = nodeCache.get(rel.source);
//                         const targetNode = nodeCache.get(rel.target);

//                         if (sourceNode && targetNode) {
//                             await knowledgeGraphService.upsertEdge({
//                                 source: sourceNode._id,
//                                 target: targetNode._id,
//                                 label: rel.label.toUpperCase(),
//                                  provenance: [{ 
//                                     sourceType: 'DOCUMENT', 
//                                     sourceId: documentNode._id.toString(),
//                                     reportId 
//                                 }],
//                                 // FIX: Use the calculated source reliability here
//                                 confidence: { score: doc.reliability || 0.7, model: 'data-fusion-extractor-v1' }
//                             });
//                             assimilationStats.newEdges++;
//                         }
//                     }));

//                     assimilationStats.assimilatedDocuments++;
//                     assimilationStats.newNodes += (nodeCache.size + 1);
//                 } catch (error) {
//                     logger.error(`[DataFusion][${reportId}] Failed to assimilate doc: ${error.message}`);
//                 }
//             });
//             await Promise.all(assimilationPromises);
//         }

//         logger.info(`[DataFusion][${reportId}] Fusion complete. Stats: ${JSON.stringify(assimilationStats)}`);
//         return assimilationStats;
//     }

//     async _synthesizeInternalBridge(nodeA, nodeB, reportId) {
//         const prompt = `Synthesize analytical relationship between "${nodeA.name}" and "${nodeB.name}".`;
//         try {
//             const response = await anthropicClient.messages.create({
//                 model: 'claude-haiku-4-5-20251001',
//                 max_tokens: 500,
//                 messages: [{ role: 'user', content: prompt }],
//             });

//             return {
//                 _id: `internal_synthesis_${reportId}`,
//                 source: 'internal_synthesis_engine',
//                 type: 'synthesized_text',
//                 title: `Synthesized Link`,
//                 content: response.content[0].text,
//                 url: null,
//                 reliability: 0.50, // Moderate reliability for synthesis
//                 timestamp: new Date().toISOString()
//             };
//         } catch (error) {
//             return null;
//         }
//     }
// }

// export const dataFusionService = new DataFusionService();
// src/thirdEye/services/2_dataFusion.service.js

import logger from '../../utils/logger.js';
import { TavilyClient } from 'tavily';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';
import { anthropicClient } from '../../utils/llmClient.js';

const TAVILY_API_KEY = process.env.TAVILY_API_KEY;
const tavilyClient = TAVILY_API_KEY ? new TavilyClient(TAVILY_API_KEY) : null;

const documentExtractorTool = {
    name: 'extract_entities_and_relationships_from_document',
    description: 'Extracts entities and their relationships from a single document text.',
    input_schema: {
        type: 'object',
        properties: {
            entities: {
                type: 'array',
                description: 'An array of classified entities.',
                items: {
                    type: 'object',
                    properties: {
                        name: { type: 'string', description: 'The original keyword.' },
                        type: {
                            type: 'string',
                            description: 'The semantic type of the entity.',
                            enum: ['TECHNOLOGY', 'ORGANIZATION', 'METRIC', 'MARKET_DRIVER', 'PRODUCT', 'CONCEPT', 'PERSON', 'LOCATION', 'EVENT']
                        }
                    },
                    required: ['name', 'type']
                }
            },
            relationships: {
                type: 'array',
                description: 'An array of identified relationships between entities.',
                items: {
                    type: 'object',
                    properties: {
                        source: { type: 'string', description: 'The name of the source entity.' },
                        target: { type: 'string', description: 'The name of the target entity.' },
                        label: { type: 'string', description: 'The verb describing the relationship (e.g., DRIVES, ANALYZES).' }
                    },
                    required: ['source', 'target', 'label']
                }
            }
        },
        required: ['entities', 'relationships']
    }
};

const shortenQuery = (query) => query.length < 200 ? query : query.substring(0, 200) + '...';

class DataFusionService {

    _calculateSourceReliability(rawScore, url) {
        let reliability = rawScore;
        const lowerUrl = (url || '').toLowerCase();
        if (lowerUrl.includes('reddit.com') || lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) reliability *= 0.6; 
        else if (lowerUrl.includes('medium.com') || lowerUrl.includes('substack.com')) reliability *= 0.8; 
        else if (lowerUrl.includes('.gov') || lowerUrl.includes('.edu') || lowerUrl.includes('nature.com') || lowerUrl.includes('science.org')) reliability = Math.min(reliability * 1.2, 0.99);
        return parseFloat(reliability.toFixed(2));
    }

    _processTavilyResponse(response, reportId) {
        const answerDataPoint = response.answer ? [{
            _id: `tavily_answer_${reportId}_${Math.random().toString(36).substring(2, 9)}`,
            source: 'tavily_ai_answer', type: 'synthesized_text', content: response.answer, reliability: 0.85,
        }] : [];

        const searchResults = response.results.map(result => ({
            _id: `tavily_${reportId}_${Math.random().toString(36).substring(2, 9)}`,
            source: 'tavily_web_search', type: 'unstructured_text', title: result.title,
            content: result.content, url: result.url,
            reliability: this._calculateSourceReliability(result.score, result.url),
            timestamp: new Date().toISOString()
        }));

        return [...answerDataPoint, ...searchResults];
    }

    async _performTavilySearch(query, reportId) {
        if (!tavilyClient) return [];
        let attempts = 0;
        while (attempts < 2) {
            attempts++;
            try {
                logger.info(`[DataFusion][${reportId}] Performing Tavily search for: "${shortenQuery(query)}" (Attempt ${attempts})`);
                const searchResponse = await tavilyClient.search(query, { search_depth: "advanced", max_results: 5, include_answer: true });
                return this._processTavilyResponse(searchResponse, reportId);
            } catch (error) {
                if (attempts >= 2) return [];
                await new Promise(res => setTimeout(res, 2000));
            }
        }
        return [];
    }

    _generateTargetedQueries(missionBrief, scenarioBrief, reportId) {
        const { entities, questions_to_answer } = missionBrief;
        if (!entities?.core_subject) return [];
        let queries = (questions_to_answer || []).map(shortenQuery);
        if (queries.length === 0) queries.push(`Latest developments and future predictions for ${entities.core_subject}`);
        if (scenarioBrief?.is_hypothetical) queries = queries.map(q => `Historical precedents and technical feasibility of: ` + q);
        queries.push(`Key market leaders ${entities.core_subject}`);
        return [...new Set(queries)];
    }

    async _extractFromContent(content, reportId) {
        const prompt = `Analyze document. Identify entities and relationships. Extract precisely.\nDOCUMENT:\n---\n${content.substring(0, 8000)}\n---`;
        try {
            const response = await anthropicClient.messages.create({
                model: 'claude-haiku-4-5-20251001', max_tokens: 4096,
                messages: [{ role: 'user', content: prompt }],
                tools: [documentExtractorTool],
                tool_choice: { type: 'tool', name: 'extract_entities_and_relationships_from_document' },
            });
            const toolCallBlock = response.content.find(block => block.type === 'tool_use');
            return toolCallBlock ? toolCallBlock.input : { entities: [], relationships: [] };
        } catch (error) {
            return { entities: [], relationships: [] };
        }
    }

    // --- 🚨 SUPREME FIX: SCHEMA HEALING ---
    _sanitizeExtractedData(extractedData, reportId) {
        if (!extractedData) return { entities: [], relationships: [] };

        let rawEntities = extractedData.entities;
        if (typeof rawEntities === 'string') {
            try { rawEntities = JSON.parse(rawEntities); } catch (e) { rawEntities = []; }
        }
        if (!Array.isArray(rawEntities)) {
            rawEntities = (rawEntities && typeof rawEntities === 'object') ? Object.values(rawEntities) : [];
        }

        const validTypes = ['TECHNOLOGY', 'ORGANIZATION', 'METRIC', 'MARKET_DRIVER', 'PRODUCT', 'CONCEPT', 'PERSON', 'LOCATION', 'EVENT'];

        const sanitizedEntities = rawEntities
            .filter(e => e && typeof e === 'object' && e.name)
            .map(e => ({
                name: String(e.name).trim(),
                type: (e.type && validTypes.includes(String(e.type).toUpperCase())) ? String(e.type).toUpperCase() : 'UNKNOWN',
                metadata: e.metadata || {}
            }));

        let rawEdges = extractedData.relationships || extractedData.edges;
        if (typeof rawEdges === 'string') {
            try { rawEdges = JSON.parse(rawEdges); } catch (e) { rawEdges = []; }
        }
        if (!Array.isArray(rawEdges)) {
            rawEdges = (rawEdges && typeof rawEdges === 'object') ? Object.values(rawEdges) : [];
        }

        const sanitizedEdges = rawEdges
            .filter(edge => edge && typeof edge === 'object' && edge.source && edge.target)
            .map(edge => ({
                source: String(edge.source).trim(),
                target: String(edge.target).trim(),
                label: edge.label || edge.relation || 'RELATES_TO'
            }));

        return { entities: sanitizedEntities, relationships: sanitizedEdges };
    }

    async executeFusionCycle(jobContext) {
        const { reportId, missionBrief, scenarioBrief } = jobContext;
        logger.info(`[DataFusion][${reportId}] Starting cross-domain data fusion cycle.`);

        const queries = this._generateTargetedQueries(missionBrief, scenarioBrief, reportId);
        if (queries.length === 0) return { assimilatedDocuments: 0, newNodes: 0, newEdges: 0 };

        const searchTasks = queries.map(query => this._performTavilySearch(query, reportId));
        const [searchResults] = await Promise.all([Promise.all(searchTasks)]);
        
        const allDocuments = [...searchResults.flat()].filter(Boolean);
        const uniqueDocuments = Array.from(new Map(allDocuments.map(doc => [doc.url || doc.content.slice(0, 100), doc])).values());
        
        let assimilationStats = { assimilatedDocuments: 0, newNodes: 0, newEdges: 0 };
        const BATCH_SIZE = 10;

        for (let i = 0; i < uniqueDocuments.length; i += BATCH_SIZE) {
            const batch = uniqueDocuments.slice(i, i + BATCH_SIZE);
            const assimilationPromises = batch.map(async (doc) => {
                if (!doc.content) return;
                try {
                    const documentNode = await knowledgeGraphService.upsertNode({
                        name: doc.title || `Document from ${doc.url}`, type: 'DOCUMENT',
                        metadata: { url: doc.url, source: doc.source || 'unknown' }
                    });
                    
                    let rawData = await this._extractFromContent(doc.content, reportId);
                    
                    // --- 🚨 APPLYING HEALING HERE ---
                    const extractedData = this._sanitizeExtractedData(rawData, reportId);

                    if (extractedData.entities.length === 0) return;

                    const nodeCache = new Map();
                    await Promise.all(extractedData.entities.map(async (entity) => {
                        const node = await knowledgeGraphService.upsertNode(entity);
                        if (node) nodeCache.set(entity.name, node);
                    }));

                    await Promise.all(extractedData.relationships.map(async (rel) => {
                        const sourceNode = nodeCache.get(rel.source);
                        const targetNode = nodeCache.get(rel.target);

                        if (sourceNode && targetNode) {
                            await knowledgeGraphService.upsertEdge({
                                source: sourceNode._id, target: targetNode._id, label: String(rel.label).toUpperCase(),
                                provenance: [{ sourceType: 'DOCUMENT', sourceId: documentNode._id.toString(), reportId }],
                                confidence: { score: doc.reliability || 0.7, model: 'data-fusion-extractor-v1' }
                            });
                            assimilationStats.newEdges++;
                        }
                    }));

                    assimilationStats.assimilatedDocuments++;
                    assimilationStats.newNodes += (nodeCache.size + 1);
                } catch (error) {
                    logger.error(`[DataFusion][${reportId}] Failed to assimilate doc: ${error.message}`);
                }
            });
            await Promise.all(assimilationPromises);
        }

        logger.info(`[DataFusion][${reportId}] Fusion complete. Stats: ${JSON.stringify(assimilationStats)}`);
        return assimilationStats;
    }
}

export const dataFusionService = new DataFusionService();