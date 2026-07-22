import { TavilyClient } from 'tavily';
import logger from '../utils/logger.js';

// Initialize the client with the API key from environment variables
const tavily = new TavilyClient(process.env.TAVILY_API_KEY);

/**
 * Performs a web search using the Tavily API, optimized for AI agents.
 * @param {string} query - The search query.
 * @param {number} [maxResults=10] - The maximum number of results to return.
 * @returns {Promise<Array<object>|object>} A promise that resolves to an array of search results or an error object.
 */
export async function searchWeb(query, maxResults = 5) {
    logger.info(`[WebSearchTool] Searching Tavily for: "${query}" (max ${maxResults} results)`);
    try {
        // Tavily's search method is powerful and returns concise results.
        const response = await tavily.search(query, {
            maxResults: maxResults,
            searchDepth: "advanced", // "basic" is fast; use "advanced" for more comprehensive but slower results.
        });

        // The results are clean and ready for an LLM.
        return response.results;
    } catch (error) {
        logger.error(`[WebSearchTool] Error during Tavily search: ${error.message}`);
        // Return a structured error that the LLM can understand
        return {
            error: "Failed to perform web search.",
            details: error.message
        };
    }
}