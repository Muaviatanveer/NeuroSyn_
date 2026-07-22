/**
 * @file Implements a production-grade, proof-producing solver using the Grok API.
 * This module is designed for resilience, testability, and configurability.
 *
 * Path: quantix/solvers/grokSolver.js
 */

// ESM Imports
import ProofObject from '../proofFormats/proofObject.js';

// --- Custom Error for better error handling ---
class SolverError extends Error {
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = 'SolverError';
    this.details = options.details;
  }
}

const SLEEP = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class GrokSolver {
  /**
   * @param {object} config
   * @param {object} config.client - The initialized API client instance.
   * @param {string} config.modelName - The name of the model to use.
   * @param {number} [config.temperature=0.1] - The sampling temperature for the model.
   * @param {number} [config.maxRetries=2] - Maximum number of retries on transient errors.
   * @param {number} [config.timeoutMs=60000] - Request timeout in milliseconds.
   * @param {object} [config.logger=console] - A logger instance for structured logging.
   */
  constructor({ client, modelName, temperature = 0.1, maxRetries = 2, timeoutMs = 60000, logger = console }) {
    if (!client || !modelName) {
      throw new Error('GrokSolver requires an initialized "client" and a "modelName".');
    }
    this.client = client;
    this.modelName = modelName;
    this.temperature = temperature;
    this.maxRetries = maxRetries;
    this.timeoutMs = timeoutMs;
    this.logger = logger;
  }

  /**
   * Builds a powerful prompt for complex, multi-part problems.
   * @private
   */
  _buildComplexPrompt(problem, attempt, feedback) {
    const schema = `{
  "finalAnswer": "The final numerical or string answer",
  "solutionCode": "A complete, runnable code script (e.g., in Python) that calculates the final answer.",
  "reasoningSummary": "A step-by-step explanation of the mathematical and algorithmic approach used."
}`;

    let prompt = `You are an elite computational mathematician and problem-solving agent.
Solve the following high-difficulty problem. Your output must be a single, valid JSON object matching this exact schema:
${schema}

Problem: "${problem}"`;

    if (attempt > 1 && feedback) {
      prompt += `\n\nThis is attempt number ${attempt}. On the previous attempt, your team's solutions were analyzed and the following issues were found. You MUST address this feedback in your new solution:
Feedback: "${feedback}"`;
    }

    return prompt;
  }

  /**
   * Parses the raw string response from the API into a JSON object.
   * @private
   */
  _parseResponse(raw) {
    if (!raw || typeof raw !== 'string') {
        throw new Error('Invalid raw response from API: not a string.');
    }
    try {
      // Grok may prepend/append text; extract the first JSON object defensively.
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      if (start === -1 || end === -1 || end < start) {
        throw new Error('No valid JSON object found in the response string.');
      }
      const json = raw.slice(start, end + 1);
      return JSON.parse(json);
    } catch (err) {
      this.logger.error({ msg: '[GrokSolver] JSON parse error', error: err.message, raw });
      throw new Error(`Failed to parse JSON from response: ${err.message}`);
    }
  }

  /**
   * Validates the parsed JSON object against the required schema.
   * @private
   */
  _validateSchema(obj) {
    const fail = (msg) => { throw new Error(`Invalid proof JSON: ${msg}`); };
    if (!obj || typeof obj !== 'object') fail('Root is not an object.');
    for (const key of ['finalAnswer', 'solutionCode', 'reasoningSummary']) {
      if (obj[key] === undefined) fail(`JSON must have the key "${key}".`);
    }
  }

  /**
   * Calls the Grok API with configured resilience and validation.
   * @param {string} problem - The problem statement to solve.
   * @param {string} solverName - The identifier for this solver instance.
   * @param {number} attempt - The attempt number from the managing orchestrator.
   * @param {string} [feedback] - Feedback from a previous failed attempt.
   * @returns {Promise<ProofObject>}
   * @throws {SolverError} If the process fails permanently.
   */
  async solve(problem, solverName, attempt, feedback) {
    const prompt = this._buildComplexPrompt(problem, attempt, feedback);
    let retryAttempt = 0;

    while (retryAttempt <= this.maxRetries) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort('timeout'), this.timeoutMs);

      try {
        this.logger.info(
          `[GrokSolver] API Call Attempt ${retryAttempt + 1}/${this.maxRetries + 1} for model "${this.modelName}"`
        );

        const response = await this.client.chat.completions.create(
          {
            model: this.modelName,
            messages: [{ role: 'user', content: prompt }],
            temperature: this.temperature,
            // NOTE: Do NOT set response_format for Grok; it may not be supported.
          },
          {
            timeout: this.timeoutMs,
            signal: controller.signal,
          }
        );

        clearTimeout(timeout);

        const rawOutput = response?.choices?.[0]?.message?.content;
        if (!rawOutput) {
          throw new Error('Empty response from model.');
        }

        const parsed = this._parseResponse(rawOutput);
        this._validateSchema(parsed);

        return new ProofObject({
          problem,
          solver: solverName,
          attempt,
          ...parsed,
        });
      } catch (err) {
        clearTimeout(timeout);

        const isTimeout = err?.message === 'timeout';
        const status = err?.status || err?.response?.status;
        const isRetryable =
          isTimeout || status === 429 || (typeof status === 'number' && status >= 500 && status <= 599);

        if (isRetryable && retryAttempt < this.maxRetries) {
          const backoffMs = Math.min(1000 * 2 ** retryAttempt, 8000);
          this.logger.warn(
            `[GrokSolver] Retryable error encountered (status: ${status ?? 'n/a'}, timeout: ${isTimeout}). Retrying in ${backoffMs}ms...`
          );
          retryAttempt++;
          await SLEEP(backoffMs);
          continue;
        }

        this.logger.error({ msg: '[GrokSolver] Permanent failure', error: err?.message, status });
        throw new SolverError(`Solver failed permanently after ${retryAttempt + 1} API attempt(s).`, { cause: err });
      }
    }

    throw new SolverError('Solver failed after exhausting all retries.');
  }
}