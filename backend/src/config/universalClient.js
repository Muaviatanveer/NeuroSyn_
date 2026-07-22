// src/config/universalClient.js

import logger from "../utils/logger.js";

// Helper function to add a delay
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Creates a universal adapter for various LLM SDKs to conform to the
 * OpenAI `chat.completions.create` interface. This is a crucial abstraction
 * that allows the rest of the application to be model-agnostic. It includes
 * built-in retry logic with exponential backoff.
 * @param {string} clientName - The name of the client (e.g., 'openai', 'anthropic', 'gemini').
 * @param {object} clientInstance - The actual initialized SDK instance.
 * @returns {object|null} An object with a `chat.completions.create` method, or null if no instance provided.
 */
export function createUniversalClient(clientName, clientInstance) {
  if (!clientInstance) return null;

  // The universal method that ALL clients will have.
  const createCompletion = async (body) => {
    const maxRetries = 3;
    const initialDelay = 1000;
    let lastError;

    for (let i = 0; i < maxRetries; i++) {
      try {
        // --- ALL LOGIC IS NOW DIRECTLY INSIDE THE TRY BLOCK ---

        switch (clientName) {
          case 'openai':
          case 'deepseek':
          case 'xai':
            return await clientInstance.chat.completions.create(body);

          case 'anthropic': {
            const { model, messages, max_tokens, temperature, response_format } = body;
            let systemPrompt = '';
            // Make a deep copy to avoid mutating the original `messages` array
            const userMessages = JSON.parse(JSON.stringify(messages)).filter(msg => {
              if (msg.role === 'system') {
                systemPrompt = msg.content;
                return false;
              }
              return true;
            });

            // "JSON mode" for Anthropic requires prompt engineering.
            if (response_format?.type === 'json_object') {
              const lastUserMessage = userMessages.filter(m => m.role === 'user').pop();
              if (lastUserMessage) {
                lastUserMessage.content += '\n\nIMPORTANT: Your response MUST be a single, valid JSON object and nothing else. Start your response with `{` and end it with `}`.';
              }
              // Pre-fill the assistant's response to guide it.
              userMessages.push({ role: 'assistant', content: '{' });
            }

            const response = await clientInstance.messages.create({
              model,
              system: systemPrompt,
              messages: userMessages,
              max_tokens: max_tokens || 4096,
              temperature: temperature || 0.7,
            });

            let responseText = response.content[0].text;
            // Clean up the response if we were in JSON mode.
            if (response_format?.type === 'json_object' && !responseText.startsWith('{')) {
              responseText = '{' + responseText;
            }

            return { choices: [{ message: { role: 'assistant', content: responseText } }] };
          }

          case 'gemini': {
            const { model, messages, max_tokens, temperature, response_format } = body;
            const genAI = clientInstance;

            const generationConfig = {
              ...(max_tokens && { maxOutputTokens: max_tokens }),
              ...(temperature && { temperature }),
              ...(response_format?.type === 'json_object' && { responseMimeType: 'application/json' }),
            };

            let systemInstruction = '';
            const contents = messages
              .filter(msg => {
                if (msg.role === 'system') {
                  systemInstruction = msg.content;
                  return false;
                }
                return msg.role === 'user' || msg.role === 'assistant';
              })
              .map(msg => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }],
              }));
            
            if (contents.length === 0) {
              throw new Error("Gemini adapter requires at least one user or assistant message.");
            }

            const geminiModel = genAI.getGenerativeModel({
              model,
              systemInstruction,
              generationConfig,
            });

            const result = await geminiModel.generateContent({ contents });
            const response = result.response;

            let responseContent = '';
            if (response?.candidates?.[0]?.content?.parts?.[0]?.text) {
                responseContent = response.candidates[0].content.parts[0].text;
            } else {
                logger.warn('Gemini adapter: Could not find response text in the expected path.', { geminiResponse: response });
                throw new Error("Gemini response was empty or in an unexpected format.");
            }
            
            return {
              choices: [{
                message: { role: 'assistant', content: responseContent },
              }],
            };
          }

          default:
            throw new Error(`Client '${clientName}' has no implementation in createCompletion.`);
        }
      } catch (error) {
        lastError = error;
        // Don't retry on client-side errors (e.g., bad request)
        if (error.status >= 400 && error.status < 500) {
            logger.error(`[UniversalClient] Non-retryable error (${error.status}) for ${clientName}. Aborting.`, { message: error.message });
            throw error;
        }
        const delay = initialDelay * Math.pow(2, i);
        logger.warn(`[UniversalClient] API call for ${clientName} failed (Attempt ${i + 1}/${maxRetries}). Retrying in ${delay}ms...`, { message: error.message });
        await sleep(delay); // Exponential backoff
      }
    }

    logger.error(`[UniversalClient] API call for ${clientName} failed after all retries.`, { lastError: lastError?.message, stack: lastError?.stack });
    throw lastError;
  };
  
  // Return an object that has the standard OpenAI interface.
  return {
    chat: {
      completions: {
        create: createCompletion
      }
    }
  };
}