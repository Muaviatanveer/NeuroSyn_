// services/chatLogger.js

import Chat from '../models/Chat.js';
import logger from '../utils/logger.js';

export async function logAndVectorizeChat({ retriever, userId, prompt, response }) {
  try {
    // 1. Create a new chat document with one message pair
    const chat = await Chat.create({
      userId,
      messages: [
        { role: 'user', content: prompt },
        { role: 'assistant', content: response },
      ],
    });

    logger.info(`[ChatLogger] Chat stored in MongoDB (chatId: ${chat._id})`);

    // 2. Store this conversation as a vector document
    if (retriever && typeof retriever.addChatToRetriever === 'function') {
      await retriever.addChatToRetriever(userId.toString(), prompt, response);
    } else {
      logger.warn(`[ChatLogger] Retriever instance not available or missing method.`);
    }

  } catch (err) {
    logger.error(`[ChatLogger] Error logging chat: ${err.message}`);
  }
}
