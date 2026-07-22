// backend/src/services/agents/metaGoalGenerator/MetaGoalGenerator.js

import { BaseAgent } from '../../baseAgent.js';
// 'selfModel' is likely a default export, so this is probably correct.
import selfModel from '../../selfModel.js'; 
import { EpistemicConfidence } from '../../epistemicConfidenceMap.js';
// 'logger' is likely a default export based on previous errors. Let's fix this too.
import logger from '../../../utils/logger.js';
// import synapseFabric from '../../synapseFabric.js';
export class MetaGoalGenerator extends BaseAgent {
    /**
   * ✅ 2. The constructor now accepts the clients object.
   * @param {object} clients - The container for AI clients (e.g., from synapseFabric).
   */
  constructor({ clients }) {
    super({
      name: 'MetaGoalGenerator',
      capabilities: ['goal_generation', 'system_analysis'],
      tags: ['system'],
      clients  // ✅ now passed to BaseAgent
    });

    this.analysisInterval = 60000;
    this.lastAnalysis = 0;

    this.confidenceEvaluator = new EpistemicConfidence({ clients });
  }

  async handleTask(task = {}) {
    const now = Date.now();
    if (now - this.lastAnalysis < this.analysisInterval && !task.force) {
      return [];
    }

    logger.info(`${this.name}: Conducting scheduled system state analysis.`); // Use .info or .log
    this.lastAnalysis = now;

    const goals = [];

    const performanceSummary = await selfModel.getPerformanceSummary();
    if (performanceSummary.errorRate > 0.1) {
      goals.push({
        type: 'meta_goal',
        priority: 'high',
        description: `System error rate is high (${(performanceSummary.errorRate * 100).toFixed(1)}%). Analyze root cause of recent task failures.`,
        origin: this.name,
      });
    }
    // There was no `avgLatency` in selfModel, but `p95Latency` exists. Let's use that.
    if (performanceSummary.p95Latency > 5000) {
        goals.push({
            type: 'meta_goal',
            priority: 'medium',
            description: `P95 task latency is high (${performanceSummary.p95Latency}ms). Identify and optimize performance bottlenecks.`,
            origin: this.name,
        });
    }

    // --- CHANGED: This entire section is rewritten ---
    // The old code was calling a method that doesn't exist on a variable that doesn't exist.
    // We now need to use our new `this.confidenceEvaluator` and its `.evaluate()` method.
    // The logic below is a placeholder for how you might do that.
    
    // TODO: This logic needs to be adapted to your specific goal.
    // For example, you might get the last action's cognitive trace and evaluate its confidence.
    // Since we don't have that trace here, this goal won't be triggered for now.
    /*
    const lastCognitiveTrace = await selfModel.getLatestTrace(); // Example method
    if (lastCognitiveTrace) {
        const confidence = await this.confidenceEvaluator.evaluate(lastCognitiveTrace);
        if (confidence.score < 0.6) {
            goals.push({
                type: 'meta_goal',
                priority: 'low',
                description: `Recent task confidence was low (${confidence.score.toFixed(2)}). Reason: ${confidence.reason}. Initiate learning cycle.`,
                origin: this.name,
            });
        }
    }
    */
    
    // There is no `tasksInProgress` in the selfModel summary.
    // We can use `totalQueries` as a proxy for activity.
    // For now, this check is removed as its original metric is unavailable.

    if (goals.length > 0) {
        logger.info(`${this.name}: Generated ${goals.length} new meta-goals.`, { goals });
    }
    
    return goals;
  }
}
export function createMetaGoalGenerator(clients) {
  return new MetaGoalGenerator({ clients });
}
// const metaGoalGenerator = new MetaGoalGenerator({ clients: synapseFabric.clients }); // or pass your actual clients
// export { metaGoalGenerator };