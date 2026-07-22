import logger from '../../utils/logger.js';

let subgoalIdCounter = 0;

export class Decomposer {
  constructor({ logger: appLogger = logger }) {
    this.logger = appLogger;
  }

  async decompose(parsedProblem, strategy) {
    if (strategy.name !== 'DecompositionStrategy') {
      // For direct solve, the "subgoal" is the original problem
      return [{
        id: `sg_${++subgoalIdCounter}`,
        parent: null,
        expression: parsedProblem.naturalText,
        type: 'root',
        solved: false,
        solverTrace: [],
        score: 0
      }];
    }

    // Very simple rule-based decomposition
    this.logger.info(`[Decomposer] Decomposing word problem/proof.`);
    const subgoals = [];
    if (parsedProblem.type === 'word-problem') {
        subgoals.push({
            id: `sg_${++subgoalIdCounter}`,
            expression: `Identify the key variables and quantities in the problem: "${parsedProblem.naturalText}"`,
            type: 'extraction',
        });
        subgoals.push({
            id: `sg_${++subgoalIdCounter}`,
            expression: `Formulate the mathematical equations based on the identified variables.`,
            type: 'formulation',
            dependencies: [subgoals[0].id]
        });
        subgoals.push({
            id: `sg_${++subgoalIdCounter}`,
            expression: `Solve the equations to find the final answer.`,
            type: 'calculation',
            dependencies: [subgoals[1].id]
        });
    } else { // Generic fallback
        subgoals.push({ id: `sg_${++subgoalIdCounter}`, expression: `Outline the steps needed to solve: "${parsedProblem.naturalText}"`});
        subgoals.push({ id: `sg_${++subgoalIdCounter}`, expression: `Execute the steps and provide a final answer.`, dependencies: [subgoals[0].id]});
    }

    return subgoals;
  }
  
  async recompose(parsed, strategy, oldGraph, analysis) {
      this.logger.info(`[Decomposer] Re-composing based on feedback.`);
      // For now, just re-run the original decomposition.
      // Later, this could use `analysis.feedback` to create better subgoals.
      return this.decompose(parsed, strategy);
  }
}