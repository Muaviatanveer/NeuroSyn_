
// backend/src/services/worldModel.js (UPGRADED VERSION - DYNAMIC REALITY MODEL)

import neo4j from 'neo4j-driver';
import logger from '../utils/logger.js';
import OpenAI from 'openai';
import { BaseAgent } from './baseAgent.js'; // Import BaseAgent for LLM capabilities

/**
 * @class WorldModel
 * @description A production-grade service that manages the AGI's structured knowledge
 * graph (Neo4j) and provides high-level reasoning capabilities like causal inference
 * on top of its knowledge base.
 */
class WorldModel extends BaseAgent {
    constructor() {
        // Singleton pattern
        if (WorldModel.instance) {
            // Re-initialize BaseAgent part if needed, but clients should already be set
            super({ name: "WorldModel-v2-CausalReasoner", clients: WorldModel.instance.clients });
            return WorldModel.instance;
        }

        const clients = {};
        if (process.env.OPENAI_API_KEY) {
            clients.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        } else {
            logger.error("WorldModel: OPENAI_API_KEY not set. Semantic search & causal reasoning will not be available.");
        }
        // Add other clients like Anthropic if needed for advanced reasoning
        if (process.env.ANTHROPIC_API_KEY) {
            clients.anthropic = new OpenAI({ apiKey: process.env.ANTHROPIC_API_KEY });
        }

        super({
            name: "WorldModel-v2-CausalReasoner",
            capabilities: ["knowledge_storage", "semantic_search", "causal_inference"],
            clients,
            type: "Infrastructure"
        });

        if (!process.env.NEO4J_URI || !process.env.NEO4J_USER || !process.env.NEO4J_PASS) {
            logger.error("WorldModel: NEO4J environment variables not set. Cannot initialize.");
            this.driver = null;
            return;
        }

        try {
            this.driver = neo4j.driver(
                process.env.NEO4J_URI,
                neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASS)
            );
            this.connect();
        } catch (error) {
            logger.error('WorldModel: Failed to create Neo4j driver instance.', { error });
            this.driver = null;
        }

        WorldModel.instance = this;
    }

    async connect() {
        if (!this.driver) return;
        try {
            await this.driver.verifyConnectivity();
            logger.info('WorldModel: Connection to Neo4j Database established.');
            await this._initializeSchema();
        } catch (error) {
            logger.error('WorldModel: Could not connect to the Neo4j Database. All queries will fail.', { error });
        }
    }

    async _initializeSchema() {
        logger.info('WorldModel: Verifying and initializing database schema...');
        const session = this.driver.session();
        try {
            await session.run('CREATE CONSTRAINT unique_source_url IF NOT EXISTS FOR (s:Source) REQUIRE s.url IS UNIQUE');
            await session.run(`
                CREATE VECTOR INDEX \`knowledge-embeddings\` IF NOT EXISTS
                FOR (c:KnowledgeChunk) ON (c.embedding)
                OPTIONS { indexConfig: {
                    \`vector.dimensions\`: 3072,
                    \`vector.similarity_function\`: 'cosine'
                }}`
            );
            logger.info('WorldModel: Database schema and vector index verified successfully.');
        } finally {
            await session.close();
        }
    }

    async addKnowledge(knowledgeUnits) {
        if (!this.driver || knowledgeUnits.length === 0) return 0;
        const session = this.driver.session();
        try {
            const result = await session.executeWrite(tx =>
                tx.run(`
                    UNWIND $units AS unit
                    MERGE (s:Source {url: unit.source})
                    CREATE (c:KnowledgeChunk {
                        content: unit.content,
                        embedding: unit.embedding,
                        ingestedAt: datetime(),
                        sourceUrl: unit.source
                    })
                    CREATE (c)-[:HAS_SOURCE]->(s)
                    RETURN count(c) as addedCount
                `, { units: knowledgeUnits })
            );
            const count = result.records[0].get('addedCount').toNumber();
            logger.info(`WorldModel: Transaction successful. Added ${count} new knowledge chunks.`);
            return count;
        } catch (error) {
            logger.error('WorldModel: Failed to execute knowledge addition transaction.', { error });
            return 0;
        } finally {
            await session.close();
        }
    }

    async semanticSearch(queryVector, topK = 5) {
        if (!this.driver) return [];
        const session = this.driver.session();
        try {
            const result = await session.run(
                `
                CALL db.index.vector.queryNodes('knowledge-embeddings', $topK, $vector)
                YIELD node, score
                RETURN node.content AS content, node.sourceUrl AS source, score
                `, { topK, vector: queryVector }
            );
            return result.records.map(record => ({
                content: record.get('content'),
                source: record.get('source'),
                score: record.get('score')
            }));
        } catch (error) {
            logger.error('WorldModel: Vector search failed.', { error });
            return [];
        } finally {
            await session.close();
        }
    }

    /**
     * [NEW PRIMARY CAPABILITY] Reasons about causality based on its knowledge.
     * This allows the AlphaPlanner to ask "why" and design more intelligent blueprints.
     * @param {string} topic The central topic or event to analyze for causes and effects.
     * @returns {Promise<object>} A structured object detailing potential causes and effects.
     */
    async queryCausalRelationships(topic) {
        logger.info(`[WorldModel] Performing causal relationship query for: "${topic}"`);
        const openai = this.getClient('openai');
        if (!openai) return { error: "Causal inference requires an OpenAI client." };

        try {
            // 1. First, retrieve semantically relevant context from our own knowledge graph.
            const searchResults = await this.query(topic); // Use existing semantic search
            const context = searchResults.summary || "No internal context found.";

            // 2. Use a powerful LLM to reason about causality based on the retrieved context.
            const systemPrompt = `You are an expert causal inference analyst. Your task is to analyze a topic and the provided context to identify potential causal relationships.
            - Distinguish clearly between direct causes, contributing factors, direct effects, and potential consequences.
            - Ground your analysis in the provided context as much as possible.
            - If the context is insufficient, you may use your general knowledge but you MUST state that you are doing so.
            - Structure your output as a clean JSON object with the keys "potential_causes" and "potential_effects", each containing a list of objects with "description" and "confidence" (Low, Medium, High).`;
            
            const userPrompt = `
                Topic of Analysis: "${topic}"

                Retrieved Context from Knowledge Graph:
                ---
                ${context}
                ---

                Based on this information, generate the causal relationship analysis in the required JSON format.
            `;

            const response = await openai.chat.completions.create({
                model: 'gpt-5.5',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.2,
            });

            return JSON.parse(response.choices[0].message.content);
        } catch (error) {
            logger.error(`[WorldModel] Causal relationship query failed for topic "${topic}".`, { error: error.message });
            return { error: `Failed to analyze causal relationships: ${error.message}` };
        }
    }
    
    async query(queryString, params = {}) {
        if (!this.driver) {
             return { summary: "World model driver is not available." };
        }

        const isSemanticSearch = !queryString.toUpperCase().match(/^(MATCH|MERGE|CREATE)\b/);
        
        if (isSemanticSearch) {
            const openai = this.getClient('openai');
            if (!openai) {
                return { summary: "Semantic search is unavailable; OpenAI client is missing." };
            }
            logger.info(`WorldModel: Performing semantic search for: "${queryString}"`);
            
            try {
                const embeddingResponse = await openai.embeddings.create({
                    model: 'text-embedding-3-large',
                    input: queryString,
                });
                const queryVector = embeddingResponse.data[0].embedding;
                const searchResults = await this.semanticSearch(queryVector, 3);

                if (searchResults.length === 0) {
                    return { summary: "No relevant information found in the world model for the query." };
                }
                const combinedContent = searchResults
                    .map(r => `- Content: ${r.content}\n  (Source: ${r.source}, Similarity: ${r.score.toFixed(3)})`)
                    .join('\n');
                return { summary: `Found the following relevant information:\n${combinedContent}` };
                
            } catch (error) {
                 logger.error(`WorldModel: Semantic search query failed.`, { error: error.message, stack: error.stack });
                 return { summary: `An error occurred during semantic search: ${error.message}` };
            }
            
        } else {
            logger.info(`WorldModel: Executing raw Cypher query: ${queryString}`);
            const session = this.driver.session();
            try {
                const result = await session.run(queryString, params);
                return result.records.map(record => record.toObject());
            } catch (error) {
                logger.error(`WorldModel: Error executing raw Cypher query`, { query: queryString, error: error.message });
                return [];
            } finally {
                await session.close();
            }
        }
    }

    async close() {
        if (this.driver) {
            await this.driver.close();
            logger.info('WorldModel: Connection to Neo4j Database closed.');
        }
    }
}

const instance = new WorldModel();
export default instance;