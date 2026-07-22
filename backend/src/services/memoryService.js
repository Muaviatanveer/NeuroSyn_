// backend/src/services/memoryService.js

import ResearchOutput from '../models/ResearchOutput.js'; // Assuming this new model exists
import logger from '../utils/logger.js';

/**
 * Service for managing the persistence of complex AI outputs on the backend.
 * This service interacts directly with the database.
 */

/**
 * Stores the complete result of a research session in the database.
 * This is called by SynapseFabric after a session is complete.
 *
 * @param {object} params - The parameters for storing the research result.
 * @param {string} params.userId - The ID of the user who initiated the session.
 * @param {string} params.query - The original research query.
 * @param {string} params.response - The final, polished response text from SynthesizerBoss.
 * @param {object} params.metadata - An object containing details about the session.
 * @returns {Promise<object>} The newly created and saved research document.
 */
export async function storeResearchSessionResult({ userId, query, response, metadata }) {
  if (!userId || !query || !response) {
    const errorMsg = 'UserID, query, and response are required to store a research session.';
    logger.error(`[MemoryService] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  logger.info(`[MemoryService] Storing research result for user ${userId} on query: "${query}"`);

  try {
    const newResearchOutput = new ResearchOutput({
      userId,
      query,
      finalResponse: response,
      sourceType: 'research_session', // To distinguish it from other memory types
      contributingAgents: metadata?.contributingAgents || [],
      researchPlan: metadata?.researchPlan,
      executionMetadata: metadata, // Store the full metadata object for rich context
    });

    const savedDocument = await newResearchOutput.save();
    logger.info(`[MemoryService] Successfully stored research session with ID: ${savedDocument._id}`);

    return savedDocument;
  } catch (error) {
    logger.error(`[MemoryService] Failed to store research session result in database: ${error.message}`, { stack: error.stack });
    // In production, add this failed job to a retry queue.
    // For now, we return null to avoid crashing the user's session over a memory failure.
    return null;
  }
}

/**
 * Retrieves a specific research result by its ID for a specific user.
 * @param {string} researchId - The ID of the research output.
 * @param {string} userId - The ID of the user to ensure ownership.
 * @returns {Promise<object|null>} The found document or null.
 */
export async function getResearchResultById(researchId, userId) {
    if (!researchId || !userId) {
        throw new Error("Research ID and User ID are required for retrieval.");
    }
    try {
        const result = await ResearchOutput.findOne({ _id: researchId, userId: userId });
        return result;
    } catch (error) {
        logger.error(`[MemoryService] Error retrieving research result ${researchId}: ${error.message}`);
        return null;
    }
}