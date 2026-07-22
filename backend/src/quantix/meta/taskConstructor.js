// /**
//  * @file src/quantix/meta/taskConstructor.js
//  * @description Intelligently converts a high-level plan into a detailed, executable task graph.
//  */
// export class TaskConstructor {
//   constructor({ client, logger }) {
//     if (!client) {
//       throw new Error("TaskConstructor requires an LLM client for task detailing.");
//     }
//     this.client = client;
//     this.logger = logger;

//     // --- FIX: Replaced hardcoded invalid model with a standard, environment-driven model name. ---
//     this.model = process.env.OPENAI_MODEL || "gpt-4o";
//   }

//   /**
//    * Builds a detailed and dependent task graph from a list of plan steps.
//    * @param {string[]} planSteps An array of strings from NeuroPlanner.
//    * @param {object} problemContext The full structured problem from ProblemParser.
//    * @returns {Promise<object[]>} A graph of task objects.
//    */
//   async buildGraph(planSteps, problemContext) {
//     this.logger.info(`[TaskConstructor] Building detailed task graph for ${planSteps.length} steps.`);
    
//     const graph = [];
//     for (let i = 0; i < planSteps.length; i++) {
//       const step = planSteps[i];
//       const previousTask = i > 0 ? graph[i - 1] : null;

//       const detailedTask = await this._detailTask(step, problemContext, previousTask);
//       detailedTask.id = `task_${i + 1}`;
//       detailedTask.dependencies = previousTask ? [previousTask.id] : [];
      
//       graph.push(detailedTask);
//     }

//     this.logger.info(`[TaskConstructor] Built TaskGraph with ${graph.length} detailed nodes.`);
//     return graph;
//   }

//   /**
//    * Uses an LLM to flesh out a single plan step into a detailed task object.
//    * @private
//    * @param {string} step The plan step string.
//    * @param {object} problemContext The overall problem context.
//    * @param {object|null} previousTask The result of the previous task in the chain.
//    * @returns {Promise<object>} A detailed task object.
//    */
//   async _detailTask(step, problemContext, previousTask) {
//     this.logger.info(`[TaskConstructor] Detailing step: "${step}"`);
//     const prompt = this._createDetailingPrompt(step, problemContext, previousTask);

//     try {
//       const response = await this.client.chat.completions.create({
//         model: this.model,
//         messages: [{ role: 'system', content: prompt }],
//         response_format: { type: 'json_object' },
//         // --- FIX: Removed 'temperature' parameter to prevent API errors. ---
//       });

//       // --- FIX: Added validation for the API response. ---
//       const content = response?.choices?.[0]?.message?.content;
//       if (!content) {
//           throw new Error("Received empty or invalid response from LLM.");
//       }
      
//       const taskDetails = JSON.parse(content);
      
//       return {
//         name: step,
//         ...taskDetails,
//       };
//     } catch (error) {
//       this.logger.error({ 
//         msg: `[TaskConstructor] LLM failed to detail task: "${step}". Defaulting to generic task.`,
//         error: error.message,
//         model: this.model
//       });
//       // Fallback in case of API error
//       return {
//         name: step,
//         type: 'generic_reasoning',
//         prompt: `The overall goal is to solve: "${problemContext.naturalText}". Your current high-level task is: "${step}". Provide a detailed analysis and necessary steps to accomplish this.`,
//         required_inputs: previousTask ? [`output from task '${previousTask.name}'`] : [],
//         expected_output: "A detailed text block containing analysis, calculations, or reasoning relevant to the task.",
//       };
//     }
//   }

//   /**
//    * Creates the prompt for the task detailing LLM.
//    * @private
//    */
//   _createDetailingPrompt(step, problemContext, previousTask) {
//     const previousTaskContext = previousTask
//       ? `This task follows a previous step '${previousTask.name}' which produced: '${previousTask.expected_output}'. The output of that step will be available as input.`
//       : 'This is the first task in the plan.';

//     return `
//       You are a task deconstructor for a multi-agent AI system. Your job is to convert a high-level plan step into a specific, actionable task object for an AI agent.

//       **Overall Problem:** ${problemContext.naturalText}
//       **Primary Goal:** ${problemContext.goal}
//       **Current Plan Step:** "${step}"
//       **Context:** ${previousTaskContext}

//       Classify the plan step and create a detailed prompt for an agent. Choose a task type from this list:
//       - 'deductive_reasoning': For logical proofs, step-by-step derivation.
//       - 'calculation': For performing numerical or symbolic math.
//       - 'verification': For checking the correctness of a previous step or proof.
//       - 'synthesis': For combining multiple pieces of information into a coherent whole.
//       - 'information_retrieval': For identifying necessary formulas, theorems, or axioms.
//       - 'generic_reasoning': A general-purpose thinking task.

//       Provide a JSON object with the following schema:
//       {
//         "type": "string", // The chosen task type from the list above.
//         "prompt": "string", // A detailed, specific prompt for an AI agent to execute THIS step. It must incorporate the overall problem and the specific step.
//         "required_inputs": ["string"], // List the information this task needs to start (e.g., 'original problem statement', 'result of task_1').
//         "expected_output": "string" // Describe the ideal output from the agent (e.g., 'A boolean value indicating correctness', 'The simplified algebraic expression').
//       }

//       Generate the JSON for the current plan step.
//     `;
//   }
// }
/**
 * @file src/quantix/meta/taskConstructor.js
 * @description Intelligently converts a high-level plan into a detailed, executable task graph.
 * FIXES: 
 * 1. Safe JSON logging (prevents [object Object] errors).
 * 2. Injects Python recursion safety into prompts.
 */
export class TaskConstructor {
  constructor({ client, logger }) {
    if (!client) {
      throw new Error("TaskConstructor requires an LLM client for task detailing.");
    }
    this.client = client;
    this.logger = logger;
    this.model = process.env.OPENAI_MODEL || "gpt-4.1-2025-04-14";
  }

  /**
   * Builds a detailed and dependent task graph from a list of plan steps.
   */
  async buildGraph(planSteps, problemContext) {
    this.logger.info(`[TaskConstructor] Building detailed task graph for ${planSteps.length} steps.`);
    
    const graph = [];
    for (let i = 0; i < planSteps.length; i++) {
      const step = planSteps[i];
      const previousTask = i > 0 ? graph[i - 1] : null;

      try {
        const detailedTask = await this._detailTask(step, problemContext, previousTask);
        detailedTask.id = `task_${i + 1}`;
        detailedTask.dependencies = previousTask ? [previousTask.id] : [];
        graph.push(detailedTask);
      } catch (err) {
        // --- FIX: Safe error logging ---
        this.logger.error(`[TaskConstructor] Failed to detail step ${i}: ${err.message}`);
        // Push a safe fallback task so the graph doesn't break entirely
        graph.push({
            id: `task_${i + 1}`,
            name: step,
            type: 'generic_reasoning',
            prompt: `Execute step: ${step}`,
            dependencies: previousTask ? [previousTask.id] : []
        });
      }
    }

    this.logger.info(`[TaskConstructor] Built TaskGraph with ${graph.length} detailed nodes.`);
    return graph;
  }

  /**
   * Uses an LLM to flesh out a single plan step into a detailed task object.
   */
  async _detailTask(step, problemContext, previousTask) {
    this.logger.info(`[TaskConstructor] Detailing step: "${step}"`);
    const prompt = this._createDetailingPrompt(step, problemContext, previousTask);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const content = response?.choices?.[0]?.message?.content;
      if (!content) throw new Error("Received empty or invalid response from LLM.");
      
      const taskDetails = JSON.parse(content);
      
      // --- FIX: Log the details safely as a string ---
      this.logger.debug(`[TaskConstructor] Task Details: ${JSON.stringify(taskDetails)}`);
      
      return {
        name: step,
        ...taskDetails,
      };
    } catch (error) {
      this.logger.error({ 
        msg: `[TaskConstructor] LLM failed to detail task: "${step}". Defaulting to generic task.`,
        error: error.message,
        model: this.model
      });
      
      return {
        name: step,
        type: 'generic_reasoning',
        prompt: `The overall goal is to solve: "${problemContext.naturalText}". Your current high-level task is: "${step}". Provide a detailed analysis and necessary steps to accomplish this.`,
        required_inputs: previousTask ? [`output from task '${previousTask.name}'`] : [],
        expected_output: "A detailed text block containing analysis, calculations, or reasoning relevant to the task.",
      };
    }
  }

  /**
   * Creates the prompt for the task detailing LLM.
   * FIX: Added instructions for recursion limits.
   */
  _createDetailingPrompt(step, problemContext, previousTask) {
    const previousTaskContext = previousTask
      ? `This task follows a previous step '${previousTask.name}' which produced: '${previousTask.expected_output}'.`
      : 'This is the first task in the plan.';

    return `
      You are a task deconstructor for a multi-agent AI system. Convert a plan step into an actionable task object.

      **Overall Problem:** ${problemContext.naturalText}
      **Primary Goal:** ${problemContext.goal}
      **Current Plan Step:** "${step}"
      **Context:** ${previousTaskContext}

      **CRITICAL INSTRUCTION FOR CODE GENERATION:**
      If this task involves writing Python code (especially for recursion, fractals, or simulations), YOU MUST include a directive in the 'prompt' field to:
      1. Increase the recursion limit using 'sys.setrecursionlimit(3000)'.
      2. Implement memoization to prevent timeouts.
      3. Include print statements for error debugging.

      Classify the plan step and choose a task type:
      - 'deductive_reasoning': Logical proofs.
      - 'calculation': Numerical/symbolic math.
      - 'code_generation': Writing and executing Python scripts.
      - 'verification': Checking correctness.
      - 'generic_reasoning': General thinking.

      Provide a JSON object:
      {
        "type": "string", 
        "prompt": "string", // Detailed prompt for the agent. REMEMBER THE RECURSION SAFETY RULES if code is required.
        "required_inputs": ["string"], 
        "expected_output": "string"
      }
    `;
  }
}