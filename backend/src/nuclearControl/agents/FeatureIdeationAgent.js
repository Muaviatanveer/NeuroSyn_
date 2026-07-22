// backend/src/nuclearControl/agents/FeatureIdeationAgent.js

import { createProposal } from '../proposalManager.js';
import logger from '../../utils/logger.js';
import { robustJsonParse } from '../../utils/jsonUtils.js';
import synapseFabric from '../../services/synapseFabric.js';
// import { robustJsonParse } from '../../utils/jsonUtils.js';
/**
 * A robust JSON parser that cleans common LLM errors like unescaped newlines.
 * @param {string} jsonString - The potentially malformed JSON string.
 * @returns {object} The parsed JavaScript object.
 */
// function robustJsonParse(jsonString) {
//   // First, find the JSON block in case the LLM wrapped it in text or markdown
//   const match = jsonString.match(/\{[\s\S]*\}/);
//   if (!match) {
//     throw new Error("Could not find a JSON object (starting with '{' and ending with '}') in the response.");
//   }
//   let s = match[0];

//   try {
//     // Attempt to parse it directly first
//     return JSON.parse(s);
//   } catch (e) {
//     logger.warn(`[robustJsonParse] Initial parse failed: ${e.message}. Attempting to sanitize...`);

//     // Sanitize the string by escaping unescaped control characters within quotes
//     let inString = false;
//     let sanitized = '';
//     for (let i = 0; i < s.length; i++) {
//       const char = s[i];
      
//       // Toggle inString state if we encounter a quote that isn't escaped
//       if (char === '"' && (i === 0 || s[i - 1] !== '\\')) {
//         inString = !inString;
//       }

//       if (inString) {
//         if (char === '\n') {
//           sanitized += '\\n'; // Escape newline
//         } else if (char === '\r') {
//           sanitized += '\\r'; // Escape carriage return
//         } else if (char === '\t') {
//           sanitized += '\\t'; // Escape tab
//         } else {
//           sanitized += char;
//         }
//       } else {
//         sanitized += char;
//       }
//     }

//     // Try parsing the sanitized string
//     try {
//         return JSON.parse(sanitized);
//     } catch (finalError) {
//         logger.error(`[robustJsonParse] Sanitized string still failed to parse.`, { sanitizedString: sanitized });
//         throw new Error(`Failed to parse JSON even after sanitizing. Final error: ${finalError.message}`);
//     }
//   }
// }

class FeatureIdeationAgent {
  constructor() {
    this.name = 'FeatureIdeationAgent';
  }

  async simulate(goal, simulationId) {
    logger.info(`[${this.name}] Running for simulationId: ${simulationId} with goal: "${goal}"`);

    if (!simulationId) {
      throw new Error(`[${this.name}] A simulationId was not provided by the Orchestrator.`);
    }

    const prompt = `
      YOUR MOST IMPORTANT TASK is to respond with only a single, valid JSON object and nothing else. Do not provide any introductory text, explanation, or markdown formatting.

      You are an expert Product Manager for a Hybrid AI Assistant web application named NeuroSyn.
      Your current high-level goal is: "${goal}".

      Based on this goal, generate ONE single, innovative, and actionable new feature idea. The feature should be implementable in a standard MERN stack application.

      The JSON object MUST have the following keys and only these keys: \`title\`, \`summary\`, \`confidence\` (a number between 80 and 100), and \`reasoning\`.

      Example of the required format:
      {
        "title": "Introduce AI-Powered 'Smart Summaries' for Chats",
        "summary": "Create a feature that allows users to click a button to generate a concise, AI-powered summary of their entire chat history.",
        "confidence": 95.5,
        "reasoning": "This aligns with the goal of increasing user engagement by providing tangible value. It leverages our existing AI capabilities and makes long chats easier to review, which is a common user pain point."
      }
      
      ABSOLUTELY NO OTHER TEXT OR EXPLANATION IS ALLOWED OUTSIDE OF THE JSON OBJECT.
    `;

    try {
      const llmResponse = await synapseFabric.processPrompt(prompt, { sendStreamData: () => {} });
      logger.info(`[${this.name}] Raw LLM Response:`, llmResponse.finalResponse);

      const parsedResponse = robustJsonParse(llmResponse.finalResponse);

      if (!parsedResponse || !parsedResponse.title) {
        throw new Error("LLM response was invalid or empty after parsing.");
      }
      
      logger.info(`[${this.name}] Successfully parsed JSON proposal.`);

      const proposalData = {
        simulationId: simulationId, 
        ...parsedResponse,
        fileOperations: [
          {
            operation: 'create',
            filePath: '/frontend/src/components/SmartSummaryButton.jsx',
            diffSummary: 'A new component that, when clicked, calls a new API endpoint `/api/chat/:id/summarize`.',
          },
          {
            operation: 'create',
            filePath: '/backend/src/routes/chat.js',
            diffSummary: 'Adds a new route `router.get(\'/:id/summarize\', ...)` that uses an LLM to summarize the chat content.',
          }
        ]
      };

      await createProposal(proposalData);
      
      return { 
        title: parsedResponse.title, 
        summary: parsedResponse.summary, 
        reasoning: parsedResponse.reasoning 
      };

    } catch (error) {
      logger.error(`[${this.name}] Failed to generate feature idea: ${error.message}`);
      throw error;
    }
  }
}

export default new FeatureIdeationAgent();