// backend/src/services/agentLifecycleManager.js (MODIFIED)

import AgentRegistry from './agentRegistry.js';
import SelfModel from './selfModel.js';
import { logger } from '../utils/logger.js'; // V3+ MODIFICATION: Use standardized logger

/**
 * @class AgentLifecycleManager
 * A background service that orchestrates agent runtime state, including performance
 * reviews, strategic fallbacks, and triggering self-improvement loops.
 */
class AgentLifecycleManager {
    constructor() {
        this.reviewInterval = null;
        this.config = {
            review_period_ms: 60 * 60 * 1000, 
            disable_threshold: 0.4, 
            min_queries_for_evaluation: 50,
        };
        logger.info("AgentLifecycleManager initialized."); // Use logger
    }
    start() {
        if (this.reviewInterval) {
            logger.warn("AgentLifecycleManager: Review process is already running.");
            return;
        }
        logger.info(`AgentLifecycleManager: Starting review cycle every ${this.config.review_period_ms / 1000} seconds.`);
        this.reviewInterval = setInterval(
            () => this.reviewAgentPerformance(),
            this.config.review_period_ms
        );
    }

    stop() {
        if (this.reviewInterval) {
            clearInterval(this.reviewInterval);
            this.reviewInterval = null;
            logger.info("AgentLifecycleManager: Stopped review cycle.");
        }
    }

    async reviewAgentPerformance() {
        logger.info("AgentLifecycleManager: Conducting scheduled agent performance review...");
        const allAgents = AgentRegistry.listAllAgents();

        for (const { name, metadata } of allAgents) {
            // --- V3+ MODIFICATION: Protect core system agents from standard evaluation ---
            if (metadata.type === 'system') {
                continue; 
            }
            if (metadata.status !== 'active') continue;
            
            const perf = await SelfModel.getAgentPerformance(name);

            if (!perf || perf.totalQueries < this.config.min_queries_for_evaluation) {
                continue;
            }

            const successRate = perf.successes / perf.totalQueries;

            if (successRate < this.config.disable_threshold) {
                this.disableAgent(name, successRate);
            } else {
                // --- V3+ MODIFICATION: This is a hook for strategic reviews and self-improvement loops. ---
                logger.info(`AgentLifecycleManager: Agent '${name}' is performing well with success rate ${(successRate*100).toFixed(1)}%. Considering for proactive optimization.`);
                // In a future step, this could generate a meta-goal to analyze what makes this agent successful.
                // e.g., MetaGoalGenerator.createGoal({ type: 'analysis', target: name, reason: 'high_performance' });
            }
        }
        logger.info("AgentLifecycleManager: Performance review complete.");
    }
    
    /**
     * V3+ MODIFICATION: A new method to strategically handle task failures at runtime.
     * This orchestrates fallbacks, prioritizing system agents for diagnosis.
     * @param {object} failedTask - The task that failed.
     * @param {string} failedAgentName - The name of the agent that failed.
     * @returns {Promise<object|null>} A potential recovery action or null.
     */
    async handleTaskFallback(failedTask, failedAgentName) {
        logger.warn(`AgentLifecycleManager: Task failed for agent '${failedAgentName}'. Initiating fallback logic.`);

        // Log the failure to the self-model for long-term analysis.
        SelfModel.recordTaskFailure(failedAgentName, failedTask);
        
        // Strategy 1: Attempt to use another agent with the same capability.
        const capability = failedTask.capability; 
        const alternateAgents = AgentRegistry.getAgentsByCapability(capability)
            .filter(a => a.name !== failedAgentName);
            
        if (alternateAgents.length > 0) {
            const nextAgent = alternateAgents[0]; // Simple fallback for now
            logger.info(`AgentLifecycleManager: Falling back to alternate agent '${nextAgent.name}'.`);
            // This would re-dispatch the task to nextAgent.agent
            return { action: 'retry_with_agent', agent: nextAgent.agent };
        }

        // Strategy 2: If no direct alternative, trigger a diagnostic meta-goal.
        // This is a powerful self-healing mechanism.
        logger.error(`AgentLifecycleManager: No direct fallback agent found for capability '${capability}'. Triggering diagnostic meta-goal.`);
        const metaGoalGenerator = AgentRegistry.getAgent('MetaGoalGenerator');
        if (metaGoalGenerator) {
            const metaGoal = await metaGoalGenerator.handleTask({
                force: true, // Force an analysis now
                context: {
                    type: 'critical_failure',
                    failedAgent: failedAgentName,
                    task: failedTask
                }
            });
            return { action: 'generate_meta_goal', goal: metaGoal };
        }

        return null; // No recovery action possible
    }

    disableAgent(agentName, reasonScore) {
        logger.warn(`AgentLifecycleManager: Agent '${agentName}' is underperforming with success rate ${(reasonScore*100).toFixed(1)}%. Requesting disable.`);
        
        // The registry now contains the logic to prevent disabling system agents.
        const isDisabled = AgentRegistry.updateAgentStatus(agentName, 'disabled');

        if (isDisabled) {
            SelfModel.updateSelfBelief('last_agent_disabled', {
                agentName,
                reasonScore,
                timestamp: Date.now()
            });
        }
    }

    flagForMutation(agentName) {
        logger.info(`AgentLifecycleManager: Flagging agent '${agentName}' for mutation/evolution.`);
        // In V3+, this now directly translates into creating a meta-goal for the SelfOptimizerAgent.
    }
}

const instance = new AgentLifecycleManager();
export default instance;