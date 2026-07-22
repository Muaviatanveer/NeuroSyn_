// src/services/reasoning_engine/tools/webSearch.js

/**
 * @file Tool adapter for performing live web searches.
 * This implementation uses the Tavily Search API, which is optimized for AI agents
 * and provides clean, summarized search results.
 *
 * NOTE: This requires installing a new dependency:
 * npm install tavily-node
 */

import { TavilyClient } from 'tavily';
import logger from '../../../utils/logger.js';

export class WebSearch {
  constructor() {
    if (!process.env.TAVILY_API_KEY) {
      logger.warn('[WebSearchTool] TAVILY_API_KEY is not set. The WebSearch tool will not be available.');
      this.tavily = null;
    } else {
      this.tavily = new TavilyClient(process.env.TAVILY_API_KEY);
    }
  }

  /**
   * Executes a search query using the Tavily API.
   * @param {object} params
   * @param {string} params.query - The search query string.
   * @param {string} [params.search_depth='basic'] - 'basic' for fast results, 'advanced' for more detailed, slower results.
   * @returns {Promise<Array<object>>} A promise resolving to an array of search result objects.
   */
  async execute({ query, search_depth = 'basic' }) {
    if (!this.tavily) {
      throw new Error("WebSearchTool is not available because the TAVILY_API_KEY is missing.");
    }
    if (!query) {
      throw new Error("WebSearch tool requires a 'query' parameter.");
    }
    
    logger.info(`[WebSearchTool] Performing Tavily search for: "${query}"`);

    try {
        const response = await this.tavily.search(query, {
            searchDepth: search_depth,
            maxResults: 5 // We can hardcode or make this a parameter
        });

        // The Tavily API already returns a clean array of result objects.
        // We just log and return it.
        const searchResults = response.results;

        logger.info(`[WebSearchTool] Retrieved ${searchResults.length} results from Tavily.`);
        return searchResults;

    } catch (error) {
        logger.error(`[WebSearchTool] Failed during Tavily search: ${error.message}`, { query });
        throw new Error(`Web Search API request failed: ${error.message}`);
    }
  }
}