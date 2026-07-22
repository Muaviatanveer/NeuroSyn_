/**
 * @file Upgraded FinalSynthesizer for ADRE.
 * Adds explicit support for Blueprint structures, mitigations, and metrics.
 */

import logger from '../../utils/logger.js';
import { ReasoningReport } from './models/reasoningReport.js'; 
import { MODEL_CONFIG } from '../../config/modelConfig.js';

export class FinalSynthesizer {
  constructor({ clients }) {
    this.clients = clients;
  }

  async composeReport({ workspace, originalQuery, problemDefinition }) {
    logger.info(`[ADRE|FinalSynthesizer] Synthesizing final report for winning hypothesis: "${workspace.hypothesis.title}"`);
    
    // Construct evidence with indices to make selection bulletproof
    const gathered_evidence = workspace.evidence.map((e, index) => {
        let snippet = typeof e.data === 'string' ? e.data : JSON.stringify(e.data);
        if (snippet && snippet.length > 2000) snippet = snippet.substring(0, 2000) + "...";
        
        return { 
            index: index, // We give the LLM an index to refer to
            source: e.source, 
            summary: e.summary, 
            details: snippet || "No detailed data returned." 
        };
    });

    const context = {
        original_user_prompt: originalQuery,
        strict_constraints: problemDefinition?.key_constraints_and_boundaries || [],
        winning_hypothesis: workspace.hypothesis.title,
        final_confidence: workspace.confidence,
        gathered_evidence: gathered_evidence,
        reasoning_trace: workspace.reasoningLog.slice(-5) 
    };

    const prompt = `
      You are an elite Senior Research Architect. Your task is to synthesize a high-density, production-grade Technical Blueprint.

      **CRITICAL ARCHITECTURAL CONSTRAINTS:**
      1. **Numbered Sequence:** You MUST provide a concrete sequence of 8–10 implementation steps.
      2. **Causal Logic:** For EVERY step, you MUST explain the causal dependency (e.g., why Step X must precede Step Y).
      3. **Mitigations:** You must explicitly address the top 3 failure modes requested in the prompt.
      4. **Metrics:** You must include quantifiable success metrics.

      **Evidence Foundation:**
      You must base your answer on the "gathered_evidence" provided below. Use the tool results (CodeExecutor, Arxiv, WebSearch) to provide specific, technical details.
      
      **Project Context:**
      ${JSON.stringify(context, null, 2)}

      **Output Instructions:**
      Generate a single valid JSON object with this exact structure:
      {
        "summary": "A 2-3 sentence executive overview.",
        "final_answer_markdown": "The complete, detailed report in Markdown format. Include the 8-10 steps, causal dependencies, mitigations, and metrics here.",
        "mitigations": { "mode_1": "...", "mode_2": "...", "mode_3": "..." },
        "metrics": ["metric 1", "metric 2", "metric 3"],
        "supporting_evidence_indices": [0, 1] 
      }
      Note: 'supporting_evidence_indices' should be the numeric indices from the 'gathered_evidence' list that were most useful.
    `;
    
    const modelChoice = MODEL_CONFIG.REASONING.SYNTHESIZER;
    const llmClient = this.clients[modelChoice.client];

    let rawLLMResponse = ''; 
    try {
        const response = await llmClient.chat.completions.create({
            model: modelChoice.model,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' }
        });

        rawLLMResponse = response.choices[0].message.content;
        const jsonMatch = rawLLMResponse.match(/\{[\s\S]*\}/);
        const synthesizedContent = JSON.parse(jsonMatch ? jsonMatch[0] : rawLLMResponse);
        
        // FIX: Improved Evidence Selection logic using indices
        let supportingEvidence = [];
        if (Array.isArray(synthesizedContent.supporting_evidence_indices)) {
            supportingEvidence = synthesizedContent.supporting_evidence_indices
                .map(idx => workspace.evidence[idx])
                .filter(Boolean); // Remove undefineds
        }

        // Fallback: if indices fail, match by summary keywords
        if (supportingEvidence.length === 0) {
            supportingEvidence = workspace.evidence.slice(-2); // Take last 2 by default
        }

        const reportData = {
          summary: synthesizedContent.summary,
          finalAnswer: synthesizedContent.final_answer_markdown, // This is the full Markdown report
          confidenceScore: workspace.confidence,
          winningHypothesis: workspace.hypothesis.title,
          supportingEvidence: supportingEvidence,
          // Extra structured metadata for the DB/UI
          metadata: {
            mitigations: synthesizedContent.mitigations,
            metrics: synthesizedContent.metrics
          },
          fullReasoningTrace: workspace.reasoningLog
        };

        logger.info(`[ADRE|FinalSynthesizer] Final report successfully synthesized with ${supportingEvidence.length} evidence attachments.`);
        return reportData;

    } catch (error) {
        logger.error(`[ADRE|FinalSynthesizer] Synthesis Error: ${error.message}`, { rawLLMResponse });
        throw new Error(`Final report synthesis failed: ${error.message}`);
    }
  }
}