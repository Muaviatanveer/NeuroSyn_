/**
 * @file src/quantix/agents/analyticalThinker.js
 * @description An AI agent responsible for executing a single, detailed reasoning task.
 */
export class AnalyticalThinker {
  // ENHANCEMENT: Added capabilities to the constructor for intelligent routing.
  constructor({ client, modelName, logger, name, capabilities = [] }) {
    if (!client) {
      throw new Error(`Agent "${name}" requires a valid LLM client.`);
    }
    this.client = client;
    this.modelName = modelName;
    this.logger = logger;
    this.name = name;
    this.capabilities = capabilities; // For routing in CognitiveMesh
  }

  /**
   * Performs reasoning on a specific task using provided context.
   * @param {object} task The detailed task object from TaskConstructor.
   * @param {object} context Contains the original problem and outputs from previous tasks.
   * @returns {Promise<object>} An object containing the agent's generated thought.
   */
  async think(task, context) {
    this.logger.info(`[${this.name}] Thinking about task "${task.name}"...`);

    const fullPrompt = this._createPrompt(task, context);

    try {
      const response = await this.client.chat.completions.create({
        model: this.modelName,
        messages: [
          {
            role: 'system',
            content: `You are ${this.name}, an expert AI assistant. Your role is to meticulously execute the given task and provide a detailed, well-structured response. Focus only on the current task.`
          },
          { role: 'user', content: fullPrompt },
        ],
        // --- FIX: Removed hardcoded temperature to prevent API errors and use provider defaults. ---
      });

      // --- FIX: Added robust validation to prevent crashes on malformed or empty API responses. ---
      const content = response?.choices?.[0]?.message?.content;

      if (!content) {
        this.logger.error({
            msg: `[${this.name}] Agent received an empty or invalid response from the API.`,
            response,
        });
        throw new Error(`Agent ${this.name} received an empty or invalid response from the API for task "${task.name}".`);
      }

      return {
        agent: this.name,
        agentCapabilities: this.capabilities,
        taskId: task.id,
        taskName: task.name,
        content: content.trim(),
      };
    } catch (error) {
      this.logger.error(`[${this.name}] Agent failed during task "${task.name}": ${error.message}`);
      // Re-throw the error so the calling function (e.g., in CognitiveMesh) can handle it.
      // Use the original error if it's already specific, otherwise create a new one.
      if (error instanceof Error && error.message.startsWith(`Agent ${this.name}`)) {
          throw error;
      }
      throw new Error(`Agent ${this.name} failed: ${error.message}`);
    }
  }

  /**
   * Assembles the complete prompt for the LLM call.
   * @private
   * @param {object} task The current task.
   * @param {object} context The overall context.
   * @returns {string} The fully assembled prompt.
   */
  _createPrompt(task, context) {
    // ENHANCEMENT: Build a rich, contextual prompt.
    const contextBlock = `
      --- Overall Problem Context ---
      Original Problem: "${context.problem.naturalText}"
      Primary Goal: "${context.problem.goal}"
      
      --- Previous Steps Context ---
      ${Object.entries(context.taskResults || {}).map(([taskId, result]) => 
        `Output from ${taskId}: ${result.content.substring(0, 200)}...`
      ).join('\n') || 'This is the first step.'}
    `;

    return `
      ${contextBlock}
      
      --- Your Current Task ---
      Task Name: "${task.name}"
      Task Instructions: ${task.prompt}
      Expected Output: ${task.expected_output}
      
      Please provide your detailed response below.
    `;
  }
}