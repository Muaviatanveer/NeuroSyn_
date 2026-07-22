/**
 * @file Defines the standardized data structure for a complex computational solution.
 * All solvers must return their results in this format.
 */

class ProofObject {
  /**
   * @param {object} params
   * @param {string} params.problem - The original problem statement.
   * @param {string} params.solver - The name of the solver engine.
   * @param {string | number} params.finalAnswer - The final, concise answer to the problem.
   * @param {string} params.solutionCode - The code (e.g., Python) used to find the answer.
   * @param {string} params.reasoningSummary - A natural language explanation of the method.
   * @param {number} params.attempt - The attempt number for this solution (1, 2, ...).
   */
  constructor({ problem, solver, finalAnswer, solutionCode, reasoningSummary, attempt = 1 }) {
    if (!problem || !solver || finalAnswer === undefined || !solutionCode || !reasoningSummary) {
      throw new Error('A ProofObject must be initialized with all required fields.');
    }
    this.problem = problem;
    this.solver = solver;
    this.finalAnswer = finalAnswer;
    this.solutionCode = solutionCode;
    this.reasoningSummary = reasoningSummary;
    this.attempt = attempt;
  }
}

export default ProofObject;