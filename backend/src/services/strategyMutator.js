// backend/src/services/strategyMutator.js

import logger from '../utils/logger.js';
import { createMetaGoalGenerator } from './agents/metaGoalGenerator/MetaGoalGenerator.js';
import { BaseAgent } from './baseAgent.js'; // --- FIX: Import BaseAgent ---

let metaGoalGenerator = null;

/**
 * @class StrategyMutator
 * @description Adapts strategies post-failure. In V3+, it can either propose a simple
 * parameter mutation or trigger a full self-improvement loop for fundamental flaws.
 * @extends BaseAgent
 */
// --- FIX: Extend BaseAgent ---
export class StrategyMutator extends BaseAgent {
  // ✅ MODIFIED: Accept a 'clients' object and align with BaseAgent constructor
  constructor({ clients }) {
    // --- FIX: Call super() with the agent's name and other properties ---
    super({
      name: 'StrategyMutator', // This is the critical missing piece
      capabilities: ['strategy_modification', 'parameter_tuning', 'failure_analysis'],
      clients: clients || {},
    });

    logger.info('StrategyMutator agent initialized.');
    
    // The metaGoalGenerator is a dependency that this agent uses.
    if (!metaGoalGenerator) {
      metaGoalGenerator = createMetaGoalGenerator(clients);
    }
  }

  /**
   * Main entry point for the agent, consistent with other agents.
   * The MetaReactor will call this method.
   * @param {object} options
   * @param {object} options.failedStrategy - The strategy object that failed.
   * @param {object} options.confidence - The low confidence score and reason.
   * @returns {Promise<object>} The new, mutated strategy or a meta-goal trigger object.
   */
  async think({ failedStrategy, confidence }) {
      // The original `mutate` method is now the `think` method.
    const newStrategy = JSON.parse(JSON.stringify(failedStrategy));
    const reason = confidence.reason?.toLowerCase?.() || 'unknown';

    logger.info(`[${this.name}] Analyzing failure reason: "${reason}"`);

    if (
      reason.includes('repeated_failure') ||
      reason.includes('model_lacks_capability') ||
      reason.includes('core_logic_error')
    ) {
      logger.warn(`[${this.name}] Fundamental flaw detected. Escalating to self-improvement loop.`);
      const metaGoal = {
        type: 'meta_goal',
        priority: 'critical',
        description: `A persistent failure occurred due to '${reason}'. A code-level fix is required. Analyze the failure context and propose a solution.`,
        origin: this.name,
      };

      // This should ideally be handled by SynapseFabric, but for now, we'll keep it.
      await metaGoalGenerator.handleTask({ metaGoal }); 
      return { action: 'triggered_meta_goal', goal: metaGoal };
    }

    // --- STRATEGY MUTATION LOGIC ---
    if (
      reason.includes('retrieval') ||
      reason.includes('insufficient data') ||
      reason.includes('unsupported')
    ) {
      newStrategy.retrieverK = (newStrategy.retrieverK || 3) + 2;
      logger.warn(`[${this.name}] Mutation: Increasing retrieverK to ${newStrategy.retrieverK}.`);

    } else if (
      reason.includes('conflict') ||
      reason.includes('contradicting thoughts')
    ) {
      newStrategy.thinkerModelOverride = 'gpt-5.5';
      logger.warn(`[${this.name}] Mutation: Overriding thinkerModel to 'gpt-5.5' to resolve conflict.`);

    } else if (
      reason.includes('logic flaws') ||
      reason.includes('incorrect')
    ) {
      newStrategy.plannerPromptVariant = `Your plan must include extra steps for verification and double-checking of all logical assertions. Be meticulous.`;
      logger.warn(`[${this.name}] Mutation: Applying a 'meticulous' planner prompt variant.`);

    } else if (
      reason.includes('style') ||
      reason.includes('tone') ||
      reason.includes('formatting')
    ) {
      newStrategy.synthesisStyle = 'technical';
      logger.warn(`[${this.name}] Mutation: Adjusting synthesisStyle to '${newStrategy.synthesisStyle}'.`);

    } else {
      // Default fallback mutation
      newStrategy.thinkerModelOverride =
        failedStrategy.thinkerModelOverride === 'gpt-5.5'
          ? 'claude-sonnet-4-6'
          : 'gpt-5.5';
      logger.warn(`[${this.name}] Mutation: Applying a fallback model override to '${newStrategy.thinkerModelOverride}'.`);
    }

    return { action: 'mutated_strategy', strategy: newStrategy };
  }
}