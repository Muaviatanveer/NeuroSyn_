// backend/src/utils/jsonUtils.js

import logger from './logger.js'; // Adjust this path if your logger is located elsewhere

/**
 * The single, authoritative, robust JSON parser for the entire application.
 * It finds a JSON object within a string, sanitizes common LLM errors, and provides a clear error if it fails.
 * @param {string} jsonString - The potentially malformed JSON string from an LLM.
 * @returns {object} The parsed JavaScript object.
 * @throws {Error} If no JSON object can be found or parsed.
 */
export function robustJsonParse(jsonString) {
  if (typeof jsonString !== 'string') {
    throw new Error('Input to robustJsonParse must be a string.');
  }

  // Find a JSON object within the string to handle LLM conversational wrappers.
  const match = jsonString.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Could not find a JSON-like string (starting with '{' and ending with '}') in the response.");
  }
  let s = match[0];

  try {
    // Attempt a direct parse first, which is most efficient.
    return JSON.parse(s);
  } catch (e) {
    logger.warn(`[robustJsonParse] Initial parse failed: ${e.message}. Attempting to sanitize...`);

    // Sanitize the string by escaping unescaped control characters within quotes.
    let inString = false;
    let sanitized = '';
    for (let i = 0; i < s.length; i++) {
      const char = s[i];
      if (char === '"' && (i === 0 || s[i - 1] !== '\\')) {
        inString = !inString;
      }
      if (inString && (char === '\n' || char === '\r' || char === '\t')) {
        sanitized += `\\${char === '\n' ? 'n' : char === '\r' ? 'r' : 't'}`;
      } else {
        sanitized += char;
      }
    }

    // Try parsing the sanitized string one last time.
    try {
        return JSON.parse(sanitized);
    } catch (finalError) {
        logger.error(`[robustJsonParse] Sanitized string still failed to parse.`, { sanitizedString: sanitized });
        throw new Error(`Failed to parse JSON even after sanitizing. Final error: ${finalError.message}`);
    }
  }
}