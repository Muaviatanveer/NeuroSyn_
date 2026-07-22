// src/services/reasoning_engine/tools/codeExecutor.js

/**
 * @file ADRE Tool Adapter for the sandboxed CodeExecutorService.
 * This file acts as the bridge between the ADRE's tool-use mechanism and the
 * underlying secure code execution service.
 */

import logger from '../../../utils/logger.js';
// Import the actual execution logic from your service file.
import { CodeExecutor as CodeExecutionService } from '../../codeExecutorService.js';

export class CodeExecutor {
  constructor() {
    // The underlying service's run method is static, so no instantiation needed.
    logger.info('[CodeExecutorTool] ADRE tool adapter initialized and ready to use the secure CodeExecutionService.');
  }

  /**
   * Receives a task from the ADRE ToolExecutor and passes it to the
   * secure, sandboxed CodeExecutionService.
   * @param {object} params - Parameters from the TaskDecomposer.
   * @param {string} params.code - The code snippet to be executed.
   * @param {string} [params.language='python'] - The language of the code.
   * @param {string[]} [params.installPkgs=[]] - An array of python packages to install.
   * @returns {Promise<object>} An ADRE-compatible result object { success, data } or { success, error }.
   */
  async execute({ code, language = 'python', installPkgs = [] }) {
    if (!code) {
      return { success: false, error: "The 'code' parameter is required for the CodeExecutor tool." };
    }
    
    logger.info(`[CodeExecutorTool] Executing ${language} code in sandboxed environment.`);
    
    try {
      // --- THE CRITICAL WIRING ---
      // Call the static 'run' method from your dedicated service.
      const result = await CodeExecutionService.run(language, code, installPkgs);

      // --- Format the raw service output into an ADRE-compatible result ---
      const combinedOutput = `--- EXIT CODE: ${result.exitCode} ---\n\n--- STDOUT ---\n${result.output}\n\n--- STDERR ---\n${result.error}`;
      
      const success = result.exitCode === 0;

      logger.info(`[CodeExecutorTool] Execution finished with exit code ${result.exitCode}. Success: ${success}`);

      if (success) {
        return { success: true, data: result.output }; // Return just stdout on success
      } else {
        // For agent analysis, the combined output is more useful as an "error".
        return { success: false, error: combinedOutput };
      }

    } catch (err) {
      const errorMessage = `A system error occurred in the CodeExecutionService: ${err.message}`;
      logger.error(`[CodeExecutorTool] ${errorMessage}`, { stack: err.stack });
      return { success: false, error: errorMessage };
    }
  }
}