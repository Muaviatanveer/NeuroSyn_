// src/services/documentProcessor.js

import pdfParse from 'pdf-parse';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';
import mammoth from 'mammoth'; // You may need to `npm install mammoth`

// A simple recursive chunker.
const chunkText = (text, chunkSize = 1500, chunkOverlap = 200) => {
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    const end = Math.min(i + chunkSize, text.length);
    chunks.push(text.slice(i, end));
    i += chunkSize - chunkOverlap;
    if (end === text.length) break;
  }
  return chunks;
};

// Helper function for vector similarity search
const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
};

export class DocumentProcessor {
  constructor({ embeddingClient }) {
    if (!embeddingClient) {
      throw new Error("DocumentProcessor requires an embeddingClient (e.g., OpenAI client).");
    }
    this.embeddingClient = embeddingClient;
    this.vectorStore = new Map(); // In-memory vector store for a single session
    logger.info('[DocumentProcessor] Initialized.');
  }

  async embed(text) {
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return Array(3072).fill(0); // Standard dimension for text-embedding-3-large
    }
    try {
      const response = await this.embeddingClient.embeddings.create({
        model: 'text-embedding-3-large',
        input: text.replace(/\n/g, ' '),
      });
      return response.data[0].embedding;
    } catch (error) {
      logger.error(`[DocumentProcessor] Failed to create embedding: ${error.message}`);
      throw error;
    }
  }

  async processDocument(docBuffer, mimetype) {
    let text = '';
    logger.info(`[DocumentProcessor] Processing document of type ${mimetype}...`);

    if (mimetype === 'application/pdf') {
        const data = await pdfParse(docBuffer);
        text = data.text;
    } else if (mimetype === 'text/plain') {
        text = docBuffer.toString('utf8');
    } else if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const { value } = await mammoth.extractRawText({ buffer: docBuffer });
        text = value;
    } else {
        throw new Error(`Unsupported document type for processing: ${mimetype}`);
    }
    
    logger.info(`[DocumentProcessor] Extracted ${text.length} chars. Chunking...`);
    const chunks = chunkText(text);
    logger.info(`[DocumentProcessor] Created ${chunks.length} chunks. Embedding...`);

    const embeddingPromises = chunks.map(chunk => this.embed(chunk));
    const embeddings = await Promise.all(embeddingPromises);

    chunks.forEach((chunk, index) => {
      const id = uuidv4();
      this.vectorStore.set(id, { id, content: chunk, embedding: embeddings[index] });
    });

    logger.info(`[DocumentProcessor] Indexed ${this.vectorStore.size} chunks.`);
    return this;
  }

  async retrieveRelevantChunks(query, topK = 5) {
    if (this.vectorStore.size === 0) return [];
    
    const queryEmbedding = await this.embed(query);
    const allChunks = Array.from(this.vectorStore.values());

    allChunks.forEach(chunk => {
      chunk.similarity = cosineSimilarity(queryEmbedding, chunk.embedding);
    });

    return allChunks.sort((a, b) => b.similarity - a.similarity).slice(0, topK);
  }
}