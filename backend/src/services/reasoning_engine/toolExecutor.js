// src/services/reasoning_engine/toolExecutor.js

/**
 * @file Acts as the central executor for all external tools. It dynamically loads
 * tool adapters, executes them with given parameters, and handles errors robustly.
 * This makes the reasoning engine easily extensible with new capabilities.
 */

import logger from '../../utils/logger.js';

// Dynamically import all available tool adapters from the `tools` directory.
// This is a powerful pattern that allows us to add tools without changing this file.
import * as tools from './tools/index.js';

export class ToolExecutor {
  constructor({ clients }) {
    this.clients = clients; // Some tools might need LLM clients for summarization etc.
    this.availableTools = {};

    // Initialize all imported tool modules
    for (const toolName in tools) {
      // The tool adapter class is typically the default export.
      this.availableTools[toolName] = new tools[toolName]({ clients });
      logger.info(`[ADRE|ToolExecutor] Registered tool: ${toolName}`);
    }
  }

  /**
   * Executes a specified tool with the given parameters.
   * @param {object} toolRequest
   * @param {string} toolRequest.toolName - The name of the tool to execute (e.g., 'ArxivSearch').
   * @param {object} toolRequest.params - The parameters to pass to the tool's `execute` method.
   * @returns {Promise<object>} A promise that resolves to a result object.
   *   { success: true, data: '...' } or { success: false, error: '...' }
   */
  async execute(toolRequest) {
    const { toolName, params } = toolRequest;
    const tool = this.availableTools[toolName];

    if (!tool) {
      const errorMessage = `Tool "${toolName}" is not registered or available.`;
      logger.error(`[ADRE|ToolExecutor] ${errorMessage}`);
      return { success: false, error: errorMessage };
    }

    logger.info(`[ADRE|ToolExecutor] Executing tool: ${toolName}`, { params });

    try {
      // Each tool adapter MUST have an `execute` method.
      const resultData = await tool.execute(params);

      logger.info(`[ADRE|ToolExecutor] Successfully executed tool: ${toolName}`);
      return { success: true, data: resultData };

    } catch (error) {
      const errorMessage = `Execution of tool "${toolName}" failed: ${error.message}`;
      logger.error(`[ADRE|ToolExecutor] ${errorMessage}`, { stack: error.stack, params });
      return { success: false, error: errorMessage };
    }
  }
}