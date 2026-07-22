import Anthropic from '@anthropic-ai/sdk';
import logger from '../utils/logger.js';
import OpenAI from 'openai';

class NotebookAIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    logger.info('📓 NotebookAIService initialized with GPT-4 and Claude fallback.');
  }

  async getGPTResponse(prompt, context = '', model = 'gpt-5.5') {
    try {
      const response = await this.openai.chat.completions.create({
        model: model,
        messages: [
          { role: "system", content: "You are a technical AI expert. Explain clearly and concisely." },
          { role: "user", content: context ? `Context: ${context}\n\nQuestion: ${prompt}` : prompt }
        ],
        max_tokens: 1500,
        temperature: 0.7,
      });
      return response.choices[0].message.content;
    } catch (error) {
      logger.error(`Notebook GPT Error: ${error.message}`);
      throw error;
    }
  }

  async getClaudeResponse(prompt, context = '') {
    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-6', // Updated to latest Claude model
        max_tokens: 4096,
        messages: [{ role: "user", content: context ? `Context: ${context}\n\nQuestion: ${prompt}` : prompt }],
        system: "You are a technical AI assistant."
      });
      return response.content.map(block => block.text).join('');
    } catch (error) {
      logger.error(`Notebook Claude Error: ${error.message}`);
      logger.info(`Fallback to GPT-4...`);
      return this.getGPTResponse(prompt, context); // Fallback to GPT-4
    }
  }

  async getGeminiReplacementResponse(prompt, context = '') {
    // Replacing Gemini call with GPT-5.5
    return this.getGPTResponse(prompt, context, 'gpt-5.5');
  }

  async explainCodeHybridStream({ code, output }, sendStreamData) {
    logger.info('🧠 Starting hybrid explanation stream for notebook...');

    const basePrompt = `
      As a senior software engineer and AI expert, explain the following code and its output in Markdown.

      **Code:**
      \`\`\`
      ${code}
      \`\`\`

      **Output:**
      \`\`\`
      ${output}
      \`\`\`

      Your explanation must cover the following sections:
      1.  **### Code Description**: What is the purpose of the code? Explain its logic step-by-step.
      2.  **### Output Analysis**: Why did the code produce this specific output? If the output is an error, explain the error clearly, what caused it, and how to fix it.
      3.  **### Suggestions & Improvements**: Offer actionable suggestions for improving the code's clarity, efficiency, or adherence to best practices.
    `;

    const sendStatus = (msg) => sendStreamData?.('status', msg);

    try {
      sendStatus("Connecting to AI services...");

      const gpt = this.getGPTResponse(basePrompt).finally(() => sendStatus("Received GPT response..."));
      const claude = this.getClaudeResponse(basePrompt).finally(() => sendStatus("Received Claude response..."));
      const geminiReplacement = this.getGeminiReplacementResponse(basePrompt).finally(() => sendStatus("Received GPT-4.1 response..."));

      const results = await Promise.allSettled([gpt, claude, geminiReplacement]);

      const successful = [];
      const modelNames = [];

      results.forEach((r, i) => {
        const name = ['GPT-5.5', 'Claude-Sonnet-4-6 (fallback to GPT-5.5)', 'GPT-5.5'][i];
        if (r.status === 'fulfilled' && r.value) {
          successful.push(r.value);
          modelNames.push(name);
          logger.info(`✅ ${name} succeeded`);
        } else {
          logger.error(`❌ ${name} failed: ${r.reason?.message || 'Unknown error'}`);
        }
      });

      if (successful.length === 0) throw new Error("All AI models failed to generate a response.");

      const synthPrompt = `
        You are NeuroSyn, a hybrid AI that explains code. Use the following responses to synthesize the single best, most comprehensive, and clearest explanation.

        ---
        ${successful.map((res, i) => `Response from ${modelNames[i]}:\n${res}`).join('\n\n---\n')}
        ---

        Now, synthesize the final, definitive explanation into one expert answer. Adhere to the original requested markdown structure (Code Description, Output Analysis, Suggestions).
      `;

      sendStatus(`Synthesizing ${successful.length} results...`);

      const stream = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        system: "You are a master synthesizer of technical code explanations. Your job is to combine multiple AI analyses into a single, coherent, and superior answer.",
        messages: [{ role: "user", content: synthPrompt }],
        max_tokens: 4096,
        stream: true,
      });

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            sendStreamData('content', chunk.delta.text);
        }
      }

    } catch (err) {
      logger.error(`Notebook Stream Error: ${err.message}`);
      sendStreamData('error', err.message);
    } finally {
      sendStreamData('done', '[✓] Explanation complete.');
    }
  }
}

export default new NotebookAIService();
