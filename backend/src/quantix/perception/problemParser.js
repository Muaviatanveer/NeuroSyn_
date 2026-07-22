/**
 * @file src/quantix/perception/problemParser.js
 * @description Uses a large language model to parse a raw problem into a structured, machine-readable format.
 */
import logger from '../../utils/logger.js';

export class ProblemParser {
  // ENHANCEMENT: The parser now requires an LLM client to perform its analysis.
  constructor({ client, logger: appLogger = logger }) {
    if (!client) {
      throw new Error("ProblemParser requires an LLM client for intelligent analysis.");
    }
    this.client = client;
    this.logger = appLogger;
    this.model = 'gpt-4o'; // A powerful model is needed for this task.
  }

  /**
   * Parses a raw problem string into a structured object using an LLM.
   * @param {string} rawProblem The user's raw input string.
   * @returns {Promise<object>} A structured representation of the problem.
   */
  async parse(rawProblem) {
    this.logger.info(`[Parser] Performing LLM-based analysis on: "${rawProblem}"`);

    const prompt = this.createPrompt(rawProblem);

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.1, // Low temperature for deterministic parsing
      });

      const structuredProblem = JSON.parse(response.choices[0].message.content);

      // Add the original text for reference
      structuredProblem.naturalText = rawProblem;
      
      this.logger.info(`[Parser] Successfully classified problem as: ${structuredProblem.type}`);
      return structuredProblem;

    } catch (error) {
      this.logger.error(`[Parser] Failed to parse problem with LLM: ${error.message}`);
      // Fallback to a simple structure if the LLM fails
      return {
        naturalText: rawProblem,
        type: 'unknown',
        formalRepresentation: rawProblem,
        variables: [],
        constraints: ['Parsing failed, proceeding with raw text.'],
        goal: 'Solve the problem as stated.',
        error: 'LLM parsing failed.',
      };
    }
  }

  /**
   * Creates the system prompt for the LLM to analyze the problem.
   * @param {string} rawProblem
   * @returns {string} The system prompt.
   */
  createPrompt(rawProblem) {
    return `
      You are an expert mathematician and computer scientist. Your task is to analyze a user's problem statement and convert it into a structured JSON object.

      Analyze the following problem: "${rawProblem}"

      Provide a JSON object with the following schema:
      {
        "type": "string", // Classify the problem (e.g., 'algebra-equation', 'calculus-differentiation', 'geometry-proof', 'logic-proposition', 'word-problem'). Be specific.
        "formalRepresentation": "string", // Express the core mathematical problem in LaTeX format.
        "variables": [ // List all significant variables.
          {
            "name": "string", // The variable symbol (e.g., 'x').
            "description": "string" // What the variable represents.
          }
        ],
        "constraints": ["string"], // List any given constraints, conditions, or axioms.
        "goal": "string" // State the primary objective in a clear, actionable sentence.
      }

      Example for "Solve x^2 - 4 = 0 for x":
      {
        "type": "algebra-equation",
        "formalRepresentation": "x^2 - 4 = 0",
        "variables": [{"name": "x", "description": "The unknown value to solve for."}],
        "constraints": ["x is a real number unless otherwise specified."],
        "goal": "Find the numerical value(s) of x that satisfy the equation."
      }

      Now, provide the JSON for the given problem.
    `;
  }
}