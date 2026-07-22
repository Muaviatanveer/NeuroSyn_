import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import logger from '../utils/logger.js'; // Make sure logger.js is ESM too

class InsightService {
  constructor() {
    this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    this.genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    this.anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    this.geminiSummarizer = this.genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    logger.info('🤖 InsightService initialized with all three AI clients.');
  }

  // --- STAGE 1: MAP (Summarize each document) ---

  /**
   * Summarizes a single document using the most suitable AI (Gemini 1.5 Pro for its large context).
   * Includes a fallback to GPT-4-turbo for resilience.
   * @private
   */
  async _summarizeSingleDocument(document) {
    const prompt = `You are a research assistant. Your task is to accurately summarize the provided text from a document titled "${document.title}". Extract the key findings, methodology, and main conclusions. Be concise and clear.\n\nDOCUMENT TEXT:\n${document.text.substring(0, 120000)}`; // Increased substring for Gemini's strength

    try {
      const result = await this.openai.chat.completions.create({
          model: "gpt-5.5",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
      });
      logger.info(`[InsightService] Successfully summarized document with GPT-5.5: ${document.title}`);
      return `--- Summary of "${document.title}" ---\n${result.choices[0].message.content}\n\n`;
    } catch (error) {
      logger.error(`[InsightService] GPT-5.5 summarization failed for "${document.title}". Reason: ${error.message}. Attempting fallback with Claude-Sonnet-4-6.`);
      try {
        const fallbackResponse = await this.anthropic.messages.create({
            model: "claude-sonnet-4-6",
            max_tokens: 4096,
            messages: [{ role: "user", content: prompt }]
        });
        logger.info(`[InsightService] Successfully summarized document with Claude (fallback): ${document.title}`);
        return `--- Summary of "${document.title}" ---\n${fallbackResponse.content[0].text}\n\n`;
      } catch (fallbackError) {
        logger.error(`[InsightService] Fallback summarization also failed for "${document.title}". Reason: ${fallbackError.message}`);
        return `--- Summary of "${document.title}" ---\n[Error: This document could not be summarized by any available AI.]\n\n`;
      }
    }
  }


  // --- STAGE 2: REDUCE (Synthesize all summaries into a final report) ---

  /**
   * Generates a unified JSON report by fetching analyses from multiple AIs in parallel and then merging them.
   * This is the core of the new, more robust synthesis logic.
   * @private
   */
  async _synthesizeSummaries(summaries) {
    const synthesisPrompt = `
      You are a senior analyst. Analyze the following document summaries and generate a unified insight report.
      Your response MUST be a valid JSON object with the keys "commonConclusions", "contradictions", and "underexploredIdeas". Do not add any text before or after the JSON object.
      
      Identify:
      1.  commonConclusions: Key points, findings, or themes that are shared across two or more documents.
      2.  contradictions: Points where documents directly or indirectly conflict with each other.
      3.  underexploredIdeas: Novel concepts, research gaps mentioned, or interesting ideas that appear in only one document.

      Here are the summaries to analyze:
      ${summaries.join('')}
    `;

    logger.info('[InsightService] Starting parallel synthesis from multiple AIs...');
    
    // Step 2a: Get candidate reports from all available AIs
    const promises = [
      this.openai.chat.completions.create({
        model: "gpt-5.5",
        messages: [{ role: "user", content: synthesisPrompt }],
        response_format: { type: "json_object" },
      }).then(res => ({ source: 'GPT-5.5', data: JSON.parse(res.choices[0].message.content) })),

      this.anthropic.messages.create({
        model: 'claude-sonnet-4-6', // Using Sonnet for speed and cost-effectiveness here
        max_tokens: 4096,
        messages: [{ role: "user", content: synthesisPrompt }],
        system: "You are a world-class analyst. Your response must be a perfectly structured JSON object and nothing else."
      }).then(res => ({ source: 'Claude-Sonnet-4-6', data: JSON.parse(res.content[0].text) })),

      this.openai.chat.completions.create({
        model: "gpt-5-mini",
        messages: [{ role: "user", content: synthesisPrompt }],
        response_format: { type: "json_object" },
      }).then(res => ({ source: 'GPT-5-Mini', data: JSON.parse(res.choices[0].message.content) })),
    ];

    const results = await Promise.allSettled(promises);

    const successfulReports = [];
    results.forEach(result => {
        if (result.status === 'fulfilled' && result.value) {
            logger.info(`[InsightService] Successfully received synthesis from ${result.value.source}`);
            successfulReports.push(result.value);
        } else {
            logger.error(`[InsightService] A synthesizer AI failed. Reason: ${result.reason?.message || 'Unknown error'}`);
        }
    });

    if (successfulReports.length === 0) {
      throw new Error("All AI services for synthesis failed. Please try again later.");
    }
    
    if (successfulReports.length === 1) {
        logger.info(`[InsightService] Only one AI responded, returning its synthesis directly.`);
        return successfulReports[0].data;
    }

    // Step 2b: Use a final, master AI to merge the reports into a superior one
    logger.info(`[InsightService] Merging ${successfulReports.length} reports into a final, definitive analysis.`);
    return this._mergeAnalyses(successfulReports.map(r => r.data));
  }

  /**
   * Takes multiple JSON analysis reports and uses a premier AI to merge them into a single, best-of-all report.
   * @private
   */
  async _mergeAnalyses(reports) {
    const mergePrompt = `
      You are NeuroSyn, a state-of-the-art meta-analyst. You have received several analytical reports created by different AI analysts based on the same source material.
      Your task is to critically review, merge, and refine these reports into a single, definitive, and more accurate JSON report.

      Your process:
      1.  Combine all "commonConclusions", de-duplicating and rephrasing for clarity.
      2.  Combine all "contradictions", ensuring the conflict is clearly stated.
      3.  Combine all "underexploredIdeas", grouping similar ideas and removing duplicates.
      4.  Critically evaluate the input. If one report identified a "contradiction" that another missed, include it. If an idea is truly novel, ensure it's in "underexploredIdeas".
      5.  The final output must be a single, valid JSON object with the same keys: "commonConclusions", "contradictions", and "underexploredIdeas". Do not add any explanatory text outside of the JSON.

      Here are the JSON reports to merge:
      ${reports.map((report, i) => `--- Report ${i+1} ---\n${JSON.stringify(report, null, 2)}`).join('\n\n')}
    `;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-6', // Using the best model for the final, crucial merge step
        max_tokens: 4096,
        messages: [{ role: "user", content: mergePrompt }],
        system: "Your response MUST be a single, perfectly structured JSON object and nothing else."
      });

      const jsonString = response.content[0].text;
      logger.info(`[InsightService] Final merge complete.`);
      return JSON.parse(jsonString); // Parse the final, definitive JSON
      
    } catch (error) {
      logger.error(`[InsightService] Final meta-analysis merge failed. Error: ${error.message}`);
      // Fallback: return the first successful report if the final merge fails
      logger.warn(`[InsightService] Falling back to the first available report due to merge failure.`);
      return reports[0];
    }
  }


  // --- PUBLIC-FACING MAIN FUNCTION ---
  
  /**
   * Main function called by the route. Implements the robust Map-Reduce strategy.
   */
  async generateInsightReport(documents) {
    logger.info(`[InsightService] Starting hybrid insight generation for ${documents.length} documents.`);

    if (!documents || documents.length === 0) {
      throw new Error("No documents provided for analysis.");
    }

    // --- STEP 1: Summarize ---
    logger.info(`[InsightService] Stage 1: Summarizing documents...`);
    const summaryPromises = documents.map(doc => this._summarizeSingleDocument(doc));
    const summaries = await Promise.all(summaryPromises);
    const validSummaries = summaries.filter(s => !s.includes('[Error:'));

    if (validSummaries.length === 0) {
      throw new Error("Could not summarize any of the provided documents.");
    }

    // --- STEP 2: Synthesize ---
    logger.info(`[InsightService] Stage 2: Synthesizing unified report...`);
    const unifiedReport = await this._synthesizeSummaries(validSummaries);
    console.log("Unified Report:", unifiedReport);
    // --- STEP 3: Final Explanation Prompt ---
    const finalPrompt = `
  You are a professional analyst. Based on the following unified insight report, write a detailed explanation in simple, clear language for a general audience. 
  Don't include any markdown formatting or bullet points from the original report. Just explain what the report means and what conclusions can be drawn from it.

  Here is the unified insight report as JSON:
  ${JSON.stringify(unifiedReport, null, 2)}
    `;

    const finalResponse = await this.openai.chat.completions.create({
      model: "gpt-5.5",
      messages: [{ role: "user", content: finalPrompt }],
      temperature: 0.3,
    });

    const finalExplanation = finalResponse.choices[0].message.content;
    logger.info(`[InsightService] Final explanation generated.`);

    return { explanation: finalExplanation };
  }
}

// Export a single instance of the service (Singleton pattern)
export default new InsightService();
