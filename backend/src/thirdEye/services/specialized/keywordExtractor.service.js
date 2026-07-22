// // src/thirdEye/services/specialized/keywordExtractor.service.js (Upgraded to use jobContext)

// import logger from '../../../utils/logger.js';
// import { llmClient } from '../../../utils/llmClient.js'; // Use the central client

// export const extractKeywords = async (jobContext) => {
//     // --- FIX #1: The function now accepts 'jobContext' ---
//     const { reportId, fusedData, missionBrief } = jobContext;

//     logger.info(`[KeywordExtractor][${reportId}] Starting keyword extraction.`);

//     if (!fusedData || fusedData.length === 0) {
//         logger.warn(`[KeywordExtractor][${reportId}] No fused data to process.`);
//         return [];
//     }

//     const sourceText = fusedData.map(d => `Title: ${d.title}\nContent: ${d.content}`).join('\n\n---\n\n');
    
//     // --- FIX #2: Use the richer 'missionBrief' for better context ---
//     const subject = missionBrief.entities.core_subject || 'the user\'s query';

//     const prompt = `
//         You are an expert research analyst. Your task is to identify the most important, specific, and concrete topics from the following source text, relevant to a query about "${subject}".
//         - IGNORE generic, abstract, or meta-level terms (e.g., "Systems", "Researchers", "Methods", "Theory", "Data", "Analysis").
//         - FOCUS on specific, tangible concepts, technologies, or names (e.g., "NVIDIA", "RISC-V architecture", "US CHIPS Act", "CUDA").
//         - Your final response MUST be a single JSON object with one key: "keywords", which is an array of strings.
//         - Example: {"keywords": ["Quantum Entanglement", "Schrödinger's Cat", "Copenhagen Interpretation"]}

//         Source Text:
//         ---
//         ${sourceText.substring(0, 12000)} 
//         ---
//     `;

//     try {
//         const response = await llmClient.chat.completions.create({
//             model: 'gpt-4o', // Switched to gpt-4o for speed and capability
//             messages: [{ role: 'system', content: prompt }],
//             response_format: { type: 'json_object' },
//             temperature: 0.1,
//         });
        
//         const content = response.choices[0].message.content;
//         const parsedJson = JSON.parse(content);

//         const keywords = parsedJson.keywords || (Array.isArray(parsedJson) ? parsedJson : []);
        
//         if (!Array.isArray(keywords)) {
//             throw new Error("LLM did not return a valid JSON array of keywords.");
//         }

//         logger.info(`[KeywordExtractor][${reportId}] Extracted ${keywords.length} high-quality keywords.`);
//         return keywords;

//     } catch (error) {
//         logger.error(`[KeywordExtractor][${reportId}] Failed to extract keywords: ${error.message}`);
//         // Return an empty array to allow the pipeline to continue gracefully
//         return [];
//     }
// };
// src/thirdEye/services/specialized/keywordExtractor.service.js
//
// =============================================================================
//  DEPRECATION NOTICE
// =============================================================================
// This service is architecturally obsolete as of the stateful refactoring.
// Its functionality (entity extraction) has been absorbed by the
// `dataFusion.service.js` to occur at the point of data ingestion.
//
// This file is maintained to prevent import errors in legacy code paths but
// should be fully removed from the orchestrator's workflow. It performs no
// operations and returns an empty array to ensure downstream compatibility
// during transition.
// =============================================================================

import logger from '../../../utils/logger.js';

export const extractKeywords = async (jobContext) => {
    const { reportId } = jobContext;
    logger.warn(`[KeywordExtractor][${reportId}] DEPRECATED: This service was called but is obsolete. No action was taken. Please remove this step from the orchestrator.`);
    
    // Return an empty array to prevent breaking any legacy logic.
    return [];
};