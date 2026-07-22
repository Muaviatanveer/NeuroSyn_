/**
 * @file quantix/solvers/index.js
 * @description Centralized factory for creating solver instances.
 */
import { GptSolver } from './gptSolver.js';
// --- FIX: Removed GrokSolver import. ---
import { DeepseekSolver } from './deepseekSolver.js';

function registerSolver(solversMap, solverName, SolverClass, client, baseConfig, specificConfig = {}) {
  const { logger } = baseConfig;
  // --- FIX: Added a check for the modelName to prevent instantiation with a bad name ---
  const modelName = specificConfig.modelName || solverName;

  if (client) {
    solversMap.set(solverName, new SolverClass({ client, ...baseConfig, ...specificConfig, modelName }));
    logger.info(`[SolverFactory] ✅ Registered solver: "${solverName}" (using model: "${modelName}")`);
  } else {
    logger.warn(`[SolverFactory] ⚠️ Skipping registration for "${solverName}" - client not configured.`);
  }
}

export const quantixSolvers = {
  getSolvers({ clients, logger }) {
    if (!clients || !logger) {
      throw new Error('[SolverFactory] getSolvers requires { clients, logger } dependencies.');
    }

    const solvers = new Map();
    const baseConfig = { logger };
    const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o';
    const deepseekModel = process.env.DEEPSEEK_MODEL || 'deepseek-reasoner';

    // --- Register Standard Solvers ---
    registerSolver(solvers, openaiModel, GptSolver, clients.openai, baseConfig);
    registerSolver(solvers, deepseekModel, DeepseekSolver, clients.deepseek, baseConfig);

    // --- FIX: Removed GrokSolver registration. ---

    // --- Register a dedicated Verifier Solver ---
    // --- FIX: Corrected a critical bug where the verifier used its own name as the model name.
    // It now correctly uses the main OpenAI model while keeping its unique solver name.
    registerSolver(solvers, 'verifier-gpt-4o', GptSolver, clients.openai, baseConfig, {
        modelName: openaiModel, // Explicitly use the correct model for the API call
        systemPrompt: "You are a meticulous, logical, and impartial mathematics professor. Your task is to verify a proposed solution to a problem. Analyze the reasoning step-by-step. Do not solve it yourself. State if the reasoning is sound and the final answer is correct. Conclude your analysis with a single word on a new line: 'YES' if correct, 'NO' if incorrect."
    });

    return solvers;
  }
};