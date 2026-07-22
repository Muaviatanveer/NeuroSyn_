// backend/src/services/agents/continuousLearner/ContinuousLearner.js

import { BaseAgent } from '../../baseAgent.js';
import worldModel from '../../worldModel.js';
// The circular dependency here can be tricky. It's better to pass synapseFabric
// during initialization rather than importing it directly.
// import synapseFabric from '../../synapseFabric.js'; 
import logger from '../../../utils/logger.js';
import axios from 'axios';
import * as cheerio from 'cheerio';

const CHUNK_SIZE = 512; // Characters per chunk
const CHUNK_OVERLAP = 64; // Characters to overlap between chunks

/**
 * @class ContinuousLearner
 * @description An autonomous agent that ingests and processes data from external sources
 * to continuously update and expand the system's world model. It operates as a
 * resilient, non-blocking background task.
 * @extends BaseAgent
 */
class ContinuousLearner extends BaseAgent {
  // --- CORRECTED CONSTRUCTOR ---
  // It should accept clients like other agents for consistency.
  constructor({ clients }) {
    super({
      name: 'ContinuousLearner',
      capabilities: ['data_ingestion', 'text_processing', 'embedding_generation', 'knowledge_update'],
      clients: clients || {} // Use passed clients
    });
    // This will be set after instantiation by SynapseFabric
    this.embeddingProvider = null;
  }
  
  // --- NEW think() METHOD FOR CONSISTENCY ---
  // All agents should have a standard `think` method as their entry point.
  async think({ cognitiveTrace, parameters }) {
    if (!parameters || !parameters.source) {
      logger.warn(`${this.name}: Task received without a 'source' in parameters. Skipping.`);
      return { success: false, reason: "Invalid task: 'source' is a required parameter." };
    }
    
    // Call the original task handler logic.
    return this.handleTask({
        type: 'learning',
        source: parameters.source,
        dataType: parameters.dataType || 'html',
    });
  }

  /**
   * Main entry point for a learning task.
   * @param {object} task - e.g., { type: 'learning', source: 'https://.../docs', dataType: 'html' }
   * @returns {Promise<object>} A result object with metrics of the learning cycle.
   */
  async handleTask(task) {
    if (task.type !== 'learning' || !task.source) {
      return { success: false, reason: 'Invalid task: Must be of type "learning" and include a "source".' };
    }
    
    // --- FIX: Check for embedding provider ---
    if (!this.embeddingProvider) {
      // This is a setup error. Try to get it from SynapseFabric on the fly.
      // Note: This requires synapseFabric to be fully initialized. A better pattern
      // would be to pass it in the constructor or via a setter.
      const synapseFabric = (await import('../../synapseFabric.js')).default;
      this.embeddingProvider = synapseFabric.clients.openai; // Assuming OpenAI for embeddings
      logger.warn(`${this.name}: Embedding provider was not set. Initialized on-the-fly.`);
    }

    const { source, dataType = 'html' } = task;
    logger.info(`${this.name}: Starting learning cycle for source: ${source}`);

    // Check if we've recently processed this source to avoid redundant work.
    if (await worldModel.hasRecentlyProcessed(source)) {
      logger.info(`${this.name}: Source has been recently processed. Skipping.`);
      return { success: true, reason: 'Source recently processed, skipped.', chunksAdded: 0 };
    }

    try {
      const rawData = await this._fetchData(source);
      const textContent = this._parseContent(rawData, dataType);
      if (!textContent) {
          return { success: true, reason: 'No text content found after parsing.', chunksAdded: 0 };
      }
      const chunks = this._chunkText(textContent);
      if (chunks.length === 0) {
          return { success: true, reason: 'Text content resulted in zero chunks.', chunksAdded: 0 };
      }

      // Generate embeddings for each chunk using the assigned provider
      const embeddingResponse = await this.embeddingProvider.embeddings.create({
          model: 'text-embedding-3-large', // A common embedding model
          input: chunks,
      });

      const embeddings = embeddingResponse.data.map(item => item.embedding);

      const knowledgeUnits = chunks.map((chunk, index) => ({
        source: source,
        content: chunk,
        embedding: embeddings[index],
        timestamp: new Date().toISOString(),
      }));

      await worldModel.addKnowledge(knowledgeUnits);

      logger.info(`${this.name}: Successfully ingested ${knowledgeUnits.length} knowledge units from ${source}.`);
      return { success: true, chunksAdded: knowledgeUnits.length };

    } catch (error) {
      logger.error(`${this.name}: Failed learning cycle for source ${source}.`, { error: error.message, stack: error.stack });
      return { success: false, reason: error.message };
    }
  }

  /**
   * Fetches raw data from the given URL.
   * @private
   */
  async _fetchData(url) {
    try {
      const response = await axios.get(url, {
        headers: { 'User-Agent': 'SynapseFabric-ContinuousLearner/1.0' },
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch data from ${url}: ${error.message}`);
    }
  }

  /**
   * Parses raw data (e.g., HTML) into clean, usable text.
   * @private
   */
  _parseContent(data, type) {
    if (type === 'html') {
      const $ = cheerio.load(data);
      $('script, style, nav, footer, header, .sidebar, a[aria-hidden="true"]').remove();
      return $('body').text().replace(/\s\s+/g, ' ').trim();
    }
    return data.toString().replace(/\s\s+/g, ' ').trim();
  }

  /**
   * Implements a sliding window algorithm to chunk text.
   * @private
   */
  _chunkText(text) {
    if (!text) return [];
    const chunks = [];
    let i = 0;
    while (i < text.length) {
      const end = i + CHUNK_SIZE;
      chunks.push(text.slice(i, end));
      if (end >= text.length) break;
      i += CHUNK_SIZE - CHUNK_OVERLAP;
    }
    return chunks;
  }
}

// --- CORRECTED EXPORT ---
// We now export the class itself, not an instance of it.
export { ContinuousLearner };