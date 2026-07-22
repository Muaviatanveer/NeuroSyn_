// backend/src/services/memoryIntegrator.js

import CognitiveTrace from '../models/CognitiveTrace.js'; // A Mongoose model for full traces
import EpisodicMemory from '../models/EpisodicMemory.js'; // A Mongoose/Vector model for examples
import WorldModel from './worldModel.js';
import logger from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * @class MemoryIntegrator
 * @description The central service for writing to all forms of system memory (Phase 6).
 */
export class MemoryIntegrator {
    constructor({ clients }) {
        if (!clients?.openai) {
            throw new Error("[MemoryIntegrator] Requires OpenAI client for creating embeddings.");
        }
        this.openai = clients.openai;
        logger.info('MemoryIntegrator v2 initialized.');
    }

    /**
     * Stores the complete, unabridged record of a cognitive cycle for auditing and deep learning.
     * @param {object} traceData - The full cognitive trace object.
     * @returns {Promise<string|null>} The ID of the saved trace document or null on failure.
     */
    async saveCognitiveTrace(traceData) {
        try {
            const trace = new CognitiveTrace({
                ...traceData,
                _id: traceData.id || uuidv4(),
            });
            await trace.save();
            logger.info(`[MemoryIntegrator] Stored new Cognitive Trace with ID: ${trace._id}`);
            return trace._id;
        } catch (error) {
            logger.error(`[MemoryIntegrator] Failed to store cognitive trace.`, { error: error.message });
            return null;
        }
    }

    /**
     * Stores a distilled "example". It now explicitly creates a vector embedding
     * before saving, making it ready for semantic retrieval.
     * @param {object} episodicData
     * @param {string} episodicData.prompt - The initial problem/prompt.
     * @param {string} episodicData.finalAnswer - The high-confidence successful answer.
     * @param {number} episodicData.confidence - The final confidence score.
     * @param {string[]} episodicData.keywords - Keywords extracted from the prompt for filtering.
     * @returns {Promise<string|null>} The ID of the saved episodic memory.
     */
    async saveEpisodicMemory(episodicData) {
        try {
            // --- THIS IS THE NEW, "REAL" IMPLEMENTATION ---
            logger.info(`[MemoryIntegrator] Creating vector embedding for new episodic memory...`);
            
            // 1. Prepare text for embedding. Combining prompt and answer is best for retrieval.
            const textToEmbed = `Question: ${episodicData.prompt}\nAnswer: ${episodicData.finalAnswer}`;
            
            // 2. Call the embedding API.
            const embeddingResponse = await this.openai.embeddings.create({
                model: 'text-embedding-3-large', // A cost-effective and powerful model
                input: textToEmbed,
            });
            const vector = embeddingResponse.data[0].embedding;

            // 3. Create the document with the newly generated vector.
            const episode = new EpisodicMemory({
                ...episodicData,
                vector, // The explicit vector is now part of the document.
            });

            // 4. Save to the database.
            await episode.save();
            logger.info(`[MemoryIntegrator] Stored new Episodic Memory with vector.`);
            return episode._id;

        } catch (error) {
            // This can now catch errors from both the embedding API and the database save.
            logger.error(`[MemoryIntegrator] Failed to store episodic memory.`, { error: error.message });
            return null;
        }
    }
    
    /**
     * Stores a new, validated factual relationship into the permanent WorldModel.
     * @param {object} factData
     * @param {object} factData.sourceNode - e.g., { name: 'Claude 3.5 Sonnet', type: 'Model' }
     * @param {string} factData.relationship - e.g., 'DEVELOPED_BY'
     * @param {object} factData.targetNode - e.g., { name: 'Anthropic', type: 'Company' }
     * @returns {Promise<boolean>} Success status.
     */
    async saveRelationalKnowledge(factData) {
        if (!factData.sourceNode || !factData.relationship || !factData.targetNode) {
            logger.warn(`[MemoryIntegrator] Attempted to save invalid relational knowledge.`);
            return false;
        }
        logger.info(`[MemoryIntegrator] Adding new fact to WorldModel: (${factData.sourceNode.name})-[${factData.relationship}]->(${factData.targetNode.name})`);
        return WorldModel.addFact(factData.sourceNode, factData.relationship, factData.targetNode);
    }
}