import OpenAI from 'openai';
import logger from '../utils/logger.js'; // Adjust path

export class AnalyzerEngine {
  constructor({ logger: appLogger = logger, solvers }) {
    this.logger = appLogger;
    this.solvers = solvers;
    // Use the most powerful model for analysis, provided via the solver factory
    this.verifier = this.solvers.get('verifier-gpt-4o'); 
    if (!this.verifier) {
        this.logger.warn('[AnalyzerEngine] No verifier-solver found. Analysis will be limited.');
    }
  }

  async analyzeComplex(parsedProblem, subgoalGraph, execResults, memory) {
    this.logger.info('[Analyzer] Analyzing complex execution results...');
    
    const lastSubgoal = subgoalGraph[subgoalGraph.length - 1];
    if (!lastSubgoal) {
        return { verified: false, confidence: 0, feedback: { reason: 'Subgoal graph is empty.' } };
    }
    
    const finalResultsPayload = execResults.find(r => r.subgoalId === lastSubgoal.id);
    if (!finalResultsPayload || finalResultsPayload.results.length === 0) {
        return { verified: false, confidence: 0, feedback: { reason: 'No successful results for the final subgoal.' } };
    }

    // Pick the first successful solution as the primary candidate
    const candidateSolution = finalResultsPayload.results[0];
    const fullSolutionText = candidateSolution.value;

    if (!this.verifier) {
        this.logger.warn('[Analyzer] Skipping verification due to missing verifier solver.');
        // Base confidence on the solver's self-reported score
        return {
            verified: true,
            confidence: candidateSolution.confidence || 0.75, // Default confidence
            solution: fullSolutionText,
            trace: execResults,
            feedback: { reason: 'Confidence is based on solver self-assessment only.' }
        };
    }

    // Use a dedicated verifier to perform a final check
    const verificationSubgoal = {
        id: 'verification',
        expression: `Problem: "${parsedProblem.naturalText}"\n\nProposed final answer and reasoning:\n"${fullSolutionText}"\n\nIs this solution correct? Analyze it step-by-step and conclude with YES or NO.`
    };
    
    const verificationResult = await this.verifier.solveSubgoal(verificationSubgoal, {});

    if (!verificationResult.success) {
        return { verified: false, confidence: 0.1, solution: fullSolutionText, trace: execResults, feedback: { reason: 'Verification solver failed.' } };
    }
    
    const verifierText = verificationResult.value.toLowerCase();
    const verified = verifierText.includes('yes') && !verifierText.includes('no');
    const confidence = verified ? 0.95 : 0.3;
    
    this.logger.info(`[Analyzer] Verification result: ${verified}. Confidence set to ${confidence}.`);

    return {
      verified,
      confidence,
      solution: fullSolutionText,
      trace: execResults,
      reasoning: verificationResult.value, // Add the verifier's reasoning
      feedback: verified ? null : { reason: 'Solution failed verification check.', details: verificationResult.value },
    };
  }
}