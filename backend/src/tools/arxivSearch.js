// backend/src/tools/arxivSearch.js (NEW FILE)

import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import logger from '../utils/logger.js';

/**
 * Searches the Arxiv API for academic papers.
 *
 * @param {string} searchQuery - The keywords to search for (e.g., "quantum computing" or "large language models").
 * @param {number} [maxResults=5] - The maximum number of papers to return.
 * @returns {Promise<object[]>} A promise that resolves to an array of paper objects.
 */
export async function searchArxiv(searchQuery, maxResults = 5) {
    const baseUrl = 'http://export.arxiv.org/api/query';
    const query = `search_query=all:${encodeURIComponent(searchQuery)}&sortBy=relevance&start=0&max_results=${maxResults}`;

    logger.info(`[ArxivTool] Querying Arxiv for: "${searchQuery}"`);

    try {
        const response = await axios.get(`${baseUrl}?${query}`);
        const parsedData = await parseStringPromise(response.data);

        const entries = parsedData.feed.entry;

        if (!entries || entries.length === 0) {
            logger.info(`[ArxivTool] No results found for "${searchQuery}"`);
            return [];
        }

        // Clean and format the results into a structure that's easy for an LLM to use.
        const papers = entries.map(entry => {
            const authors = Array.isArray(entry.author) 
                ? entry.author.map(a => a.name[0]) 
                : [{ name: entry.author?.name[0] || 'Unknown' }];

            return {
                title: entry.title[0].replace(/\s+/g, ' ').trim(),
                summary: entry.summary[0].replace(/\s+/g, ' ').trim(),
                authors: authors.map(a => a.name || a),
                published: entry.published[0],
                updated: entry.updated[0],
                id: entry.id[0],
                pdf_link: entry.link.find(l => l.$.rel === 'alternate' && l.$.type === 'text/html')?.$.href // Link to the abstract page
            };
        });
        
        logger.info(`[ArxivTool] Found ${papers.length} relevant papers.`);
        return papers;

    } catch (error) {
        logger.error(`[ArxivTool] Failed to fetch or parse Arxiv data: ${error.message}`);
        // Return an empty array or throw an error so the agent knows the tool failed.
        return []; 
    }
}