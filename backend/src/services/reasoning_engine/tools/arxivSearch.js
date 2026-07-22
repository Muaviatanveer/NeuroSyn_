// src/services/reasoning_engine/tools/arxivSearch.js

/**
 * @file Tool adapter for searching academic papers on arXiv.
 * It uses the 'axios' and 'xml2js' libraries to query the arXiv API
 * and parse the resulting XML feed.
 *
 * NOTE: This requires installing two new dependencies:
 * npm install axios xml2js
 */

import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import logger from '../../../utils/logger.js';

export class ArxivSearch {
  constructor() {
    this.baseUrl = 'http://export.arxiv.org/api/query?';
  }

  /**
   * Executes a search query on the arXiv API.
   * @param {object} params
   * @param {string} params.query - The search query string.
   * @param {number} [params.max_results=5] - The maximum number of results to return.
   * @returns {Promise<Array<object>>} A promise resolving to an array of paper objects.
   */
  async execute({ query, max_results = 5 }) {
    if (!query) {
      throw new Error("ArxivSearch tool requires a 'query' parameter.");
    }
    const searchParams = `search_query=all:${encodeURIComponent(query)}&start=0&max_results=${max_results}&sortBy=relevance`;
    const requestUrl = this.baseUrl + searchParams;

    logger.info(`[ArxivSearchTool] Querying URL: ${requestUrl}`);

    try {
      const response = await axios.get(requestUrl);
      const parsedData = await parseStringPromise(response.data);

      const entries = parsedData.feed.entry;

      if (!entries || entries.length === 0) {
        logger.warn(`[ArxivSearchTool] No results found for query: "${query}"`);
        return [];
      }
      
      // Transform the complex XML structure into a clean, simple object.
      const papers = entries.map(entry => ({
        id: entry.id[0],
        title: entry.title[0].trim(),
        summary: entry.summary[0].trim().replace(/\n/g, ' '),
        authors: entry.author.map(author => author.name[0]),
        published: entry.published[0],
        url: entry.link.find(link => link.$.rel === 'alternate')?.$.href || entry.id[0],
        pdf_url: entry.link.find(link => link.$.title === 'pdf')?.$.href
      }));
      
      logger.info(`[ArxivSearchTool] Successfully retrieved and parsed ${papers.length} papers.`);
      return papers;

    } catch (error) {
      logger.error(`[ArxivSearchTool] Failed to fetch or parse arXiv data: ${error.message}`, { query });
      // Rethrow the error so the ToolExecutor can catch it and report a failure.
      throw new Error(`arXiv API request failed: ${error.response?.statusText || error.message}`);
    }
  }
}