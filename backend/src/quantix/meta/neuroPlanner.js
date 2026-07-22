/**
 * @file src/quantix/meta/neuroPlanner.js
 * @description Creates an adaptive, high-level strategic plan to solve a problem, incorporating feedback from previous attempts.
 */
export class NeuroPlanner {
  constructor({ client, logger }) {
    if (!client) {
      throw new Error("NeuroPlanner requires an LLM client.");
    }
    this.client = client;
    this.logger = logger;
    this.model = 'gpt-4o';
  }

  /**
   * Creates a strategic plan based on the structured problem and optional feedback.
   * @param {object} problemObject The structured problem object from ProblemParser.
   * @param {string|null} feedback Feedback from the MultiCriticPanel on a failed attempt.
   * @returns {Promise<string[]>} A list of high-level steps.
   */
  async createPlan(problemObject, feedback = null) {
    const context = `problem type: ${problemObject.type}, goal: ${problemObject.goal}`;
    this.logger.info(`[NeuroPlanner] Creating plan for ${context}`);

    if (feedback) {
      this.logger.info(`[NeuroPlanner] Applying feedback to new plan: "${feedback}"`);
    }

    const prompt = this.createPrompt(problemObject, feedback);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.4,
      });

      const parsedJson = JSON.parse(response.choices[0].message.content);
      const planSteps = parsedJson.plan || [];

      if (planSteps.length === 0) {
        this.logger.warn('[NeuroPlanner] LLM returned an empty plan, using fallback.');
        return this.createFallbackPlan(problemObject);
      }
      
      this.logger.info(`[NeuroPlanner] Generated plan with ${planSteps.length} steps.`);
      return planSteps;

    } catch (error) {
      this.logger.error(`[NeuroPlanner] LLM failed to generate a plan: ${error.message}. Using fallback plan.`);
      return this.createFallbackPlan(problemObject);
    }
  }

  /**
   * Dynamically constructs the prompt for the planning LLM.
   * @param {object} problemObject
   * @param {string|null} feedback
   * @returns {string} The system prompt.
   */
  createPrompt(problemObject, feedback) {
    const feedbackSection = feedback 
      ? `
        IMPORTANT: A previous attempt to solve this failed. The critique was: "${feedback}".
        Your new plan MUST address this critique. Do not repeat the same mistakes. For example, if the critique mentioned a logical flaw, add a verification step. If it was too simple, add a step to consider edge cases.
      `
      : '';

    return `
      You are a Metacognitive Strategist for an advanced AI system. Your role is to create a high-level, step-by-step plan to solve a given problem. The plan will be executed by other AI agents. The steps should be logical, distinct, and actionable.

      **Problem Context:**
      - Natural Language: "${problemObject.naturalText}"
      - Type: ${problemObject.type}
      - Formal Representation: ${problemObject.formalRepresentation}
      - Goal: ${problemObject.goal}

      ${feedbackSection}

      Generate a JSON object containing a single key "plan", which is an array of strings representing the steps. The plan should be concise but comprehensive.

      Example for a calculus problem:
      {
        "plan": [
          "Identify the function to be integrated and the limits of integration.",
          "Select the appropriate integration technique (e.g., substitution, by parts).",
          "Perform the symbolic integration step-by-step.",
          "Apply the limits of integration to evaluate the definite integral.",
          "Simplify the final result and verify its correctness."
        ]
      }

      Now, generate the plan for the provided problem context.
    `;
  }

  /**
   * Creates a default plan if the LLM fails.
   * @param {object} problemObject
   * @returns {string[]} A generic plan.
   */
  createFallbackPlan(problemObject) {
    return [
      `Deconstruct the problem: ${problemObject.goal}`,
      "Generate initial hypotheses or solution paths.",
      "Critically evaluate the generated paths.",
      "Synthesize the best path into a final solution.",
    ];
  }
}