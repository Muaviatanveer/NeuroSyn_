// backend/src/services/smartRetriever.js (MODIFIED)

import { BaseAgent } from './baseAgent.js';
import logger from '../utils/logger.js';
import hnswlib from 'hnswlib-node';
const { HierarchicalNSW } = hnswlib;

export class SmartRetriever extends BaseAgent {
  constructor({ clients }) {
    super({
      name: 'SmartRetriever',
      capabilities: ['retrieve', 'semantic-search', 'hybrid-ranking'],
      clients: clients,
      tags: ['retrieval', 'hybrid'],
      type: 'RetrieverAgent'
    });
    this.isInitialized = false;
    this.index = null;
    this.documents = [];
    this.docMap = new Map();
    this.dimension = 3072;
    this.embeddingModel = 'text-embedding-3-large';
    this.openai = clients?.openai;
    if (!this.openai) {
        logger.warn('[SmartRetriever] OpenAI client not found in clients object.');
    }
  }    

  async addDocuments(docs = []) {
    if (!Array.isArray(docs) || docs.length === 0) {
        logger.warn('[SmartRetriever] No documents provided to addDocuments.');
        return;
    }

    logger.info(`[SmartRetriever] addDocuments received ${docs.length} documents. Reinitializing index...`);
    await this.init([...this.documents, ...docs]);
  }

  async init(initialDocs = []) {
    logger.info(`[SmartRetriever] Initializing with ${initialDocs.length} documents...`);
    this.documents = initialDocs;
    this.docMap.clear();
    initialDocs.forEach((doc, i) => this.docMap.set(doc.id, i));

    this.index = new HierarchicalNSW('cosine', this.dimension);
    this.index.initIndex(this.documents.length);

    for (let i = 0; i < this.documents.length; i++) {
        const doc = this.documents[i];
        const embedding = await this._getEmbedding(doc.text);
        if (embedding) this.index.addPoint(embedding, i);
    }
    this.isInitialized = true; 
    logger.info(`[SmartRetriever] Vector index is ready.`);
  }
  
  async _getEmbedding(text) {
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
        logger.error('[SmartRetriever] Attempted to get embedding for invalid or empty input.');
        return null;
    }
    try {
        const response = await this.openai.embeddings.create({
            model: this.embeddingModel,
            input: text
        });
        return response.data[0].embedding;
    } catch (error) {
        logger.error(`[SmartRetriever] Failed to create embedding: ${error.message}`);
        return null;
    }
  }

  async addFeedbackDocument(doc) {
    if (!this.isInitialized) return;
    logger.info(`[SmartRetriever] Adding real-time feedback document to index...`);
    const newIndex = this.documents.length;
    this.documents.push(doc);
    this.docMap.set(doc.id, newIndex);
    this.index.resizeIndex(this.documents.length);
    const embedding = await this._getEmbedding(doc.text);
    if (embedding) this.index.addPoint(embedding, newIndex);
  }
  
  // +++ MODIFIED think METHOD +++
  async think({ query, strategy = {}, documentProcessor = null }) {
    if (!query || typeof query !== 'string') {
        logger.warn(`[SmartRetriever] Invalid query received: ${JSON.stringify(query)}. Aborting retrieval.`);
        return { context: "No relevant context found (invalid query provided).", voidSignal: true };
    }
    
    // +++ NEW BLOCK: Prioritize document context if available +++
    if (documentProcessor && documentProcessor.vectorStore.size > 0) {
        logger.info('[SmartRetriever] Document context found. Performing RAG retrieval...');
        const topK = strategy.retrieverKValue || 5;
        const relevantChunks = await documentProcessor.retrieveRelevantChunks(query, topK);

        if (relevantChunks.length > 0) {
            const context = relevantChunks
                .map(chunk => `--- Relevant Document Snippet ---\n${chunk.content}`)
                .join('\n\n');
            
            logger.info(`[SmartRetriever] Retrieved ${relevantChunks.length} chunks from uploaded document.`);
            return { context, voidSignal: false };
        } else {
            logger.warn('[SmartRetriever] RAG retrieval yielded no relevant chunks from the document.');
        }
    }
    // +++ END NEW BLOCK +++

    // Fallback to existing knowledge base
    if (!this.isInitialized) {
        logger.warn('[SmartRetriever] Retriever called before initialization and no document was provided.');
        return { context: "Retriever is not initialized.", voidSignal: true };
    }
    
    const k = strategy.retrieverKValue || 5;
    logger.info(`[SmartRetriever] Executing hybrid retrieval on knowledge base for: "${query}"`);

    // 1. Neural Retrieval (Vector Search)
    const queryEmbedding = await this._getEmbedding(query);
    if (!queryEmbedding) {
        return { context: "Could not process query for retrieval.", voidSignal: true };
    }
    const { neighbors, distances } = this.index.searchKnn(queryEmbedding, k);
    let results = neighbors.map((idx, i) => ({
        doc: this.documents[idx],
        neuralScore: 1 - distances[i]
    }));
    
    // 2. Symbolic Re-ranking
    const queryTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 2);
    results.forEach(result => {
        let symbolicScore = 0;
        const docText = result.doc.text.toLowerCase();
        for (const term of queryTerms) {
            if (docText.includes(term)) symbolicScore += 0.1;
        }
        result.symbolicScore = Math.min(1.0, symbolicScore);
        result.finalScore = (result.neuralScore * 0.7) + (result.symbolicScore * 0.3);
    });
    
    results.sort((a, b) => b.finalScore - a.finalScore);

    let topResults = results.slice(0, strategy.retrieverKValue || 3);

    // 3. Document Chaining
    if (topResults.length > 0) {
        const topDocText = topResults[0].doc.text;
        const chainRegex = /\(see Doc:\s*#([a-zA-Z0-9_-]+)\)/g;
        const matches = [...topDocText.matchAll(chainRegex)];

        if (matches.length > 0) {
            logger.info(`[SmartRetriever] Found ${matches.length} document chain reference(s).`);
            for (const match of matches) {
                const docIdToChain = match[1];
                if (this.docMap.has(docIdToChain)) {
                    const chainedDocIndex = this.docMap.get(docIdToChain);
                    const chainedDoc = this.documents[chainedDocIndex];
                    topResults.unshift({ doc: chainedDoc, finalScore: 0.99, source: 'chained' });
                    logger.info(`[SmartRetriever] Chaining and adding document #${docIdToChain}.`);
                }
            }
        }
    }
    
    const finalResults = Array.from(new Map(topResults.map(item => [item.doc.id, item])).values())
                            .slice(0, strategy.retrieverKValue || 3);

    if (finalResults.length === 0) {
        return { context: "No relevant context found in knowledge base.", voidSignal: true };
    }

    const contextString = finalResults.map(res => 
        `Source: ${res.doc.source || 'KnowledgeBase'} (ID: ${res.doc.id})\nContent: ${res.doc.text}\n(Relevance: ${res.finalScore.toFixed(3)})`
    ).join('\n\n---\n\n');
    
    logger.info(`[SmartRetriever] Found ${finalResults.length} relevant context snippets from knowledge base.`);
    return { context: contextString, voidSignal: finalResults.length === 0 };
  }
}

export default SmartRetriever;
