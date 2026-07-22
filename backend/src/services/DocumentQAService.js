import logger from '../utils/logger.js';
import { DocumentProcessor } from './documentProcessor.js';
import OpenAI from 'openai';

class DocumentQAService {
    constructor() {
        this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        logger.info("✅ DocumentQAService (Pre-processor) is initialized.");
    }

    /**
     * This method takes a document and a query, and returns a single,
     * enhanced prompt ready for a cognitive engine.
     * @returns {Promise<string>} The enhanced prompt.
     */
    async createEnhancedPrompt({ query, document, mimetype }) {
        logger.info(`[DocumentQAService] Creating enhanced prompt for query: "${query}"`);
        const documentProcessor = new DocumentProcessor({ embeddingClient: this.openai });

        // Step 1: Perform RAG to get the context.
        await documentProcessor.processDocument(document, mimetype);
        const relevantChunks = await documentProcessor.retrieveRelevantChunks(query, 7);
        const retrievedDocumentContext = relevantChunks.map(c => c.content).join('\n\n---\n\n');

        if (relevantChunks.length === 0) {
            // If no context is found, we can still pass the query along, but with a note.
            return `The user asked "${query}" about a document, but no relevant context could be found. Please inform the user of this and attempt to answer from general knowledge.`;
        }

        // Step 2: Construct the final, enhanced prompt.
        const masterSystemPrompt = `
        **MASTER DIRECTIVE: YOUR RESPONSE MUST STRICTLY ADHERE TO THE USER'S REQUESTED FORMAT.**
        - If the user asks for "key points," you MUST provide a bulleted list of key points.
        - Do NOT create your own report structure like "Executive Summary".
        - You are a direct, precise, question-answering engine.
        `;

        const enhancedPrompt = `
        ${masterSystemPrompt}

        **USER QUERY:** "${query}"

        **CONTEXT FROM DOCUMENT:**
        ---
        ${retrievedDocumentContext}
        ---

        **TASK:** Based ONLY on the provided CONTEXT, provide a comprehensive and direct answer to the USER QUERY.
        `;

        return enhancedPrompt;
    }
}

export default new DocumentQAService();