// src/thirdEye/services/8_governance.service.js

import logger from '../../utils/logger.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';

/**
 * =============================================================================
 *  Continuous Governance Engine
 * =============================================================================
 * This service proactively scans the knowledge graph for rule violations
 * during the analysis phase and tags nodes/edges for review. It is not
 * a final check; it is an integrated part of the reasoning process.
 */
class GovernanceService {

    constructor() {
        // Rules are now defined as graph-centric queries, not text searches.
        this.GOVERNANCE_RULES = [
            {
    name: 'High-Impact Negative Outcome Rule',
    // --- FIX: Accept jobContext as an argument ---
    query: async (jobContext) => knowledgeGraphService.findPathsToNodes({
        targetNodeQuery: { label: /backlash|crackdown|societal_harm/i },
        minConfidence: 0.7,
        reportId: jobContext.reportId // Now you can use it
    }),
                // The action is to tag the violating elements in the database.
                action: async (path) => {
                    await knowledgeGraphService.updateEdgeStatus(path.edgeIds, 'FLAGGED_GOVERNANCE_RISK');
                    return path.edgeIds.length;
                }
            },
            {
                name: 'Unverified Source Contamination Rule',
                description: 'Flags any "VERIFIED" node that is supported by an "UNVERIFIED" document.',
                query: async () => knowledgeGraphService.findContaminatedNodes(),
                action: async (node) => {
                    await knowledgeGraphService.updateNodeStatus(node.id, 'FLAGGED_FOR_REVIEW');
                    return 1;
                }
            },
        ];
    }

    /**
     * Main entry point called by the Orchestrator during the 'analyzing' state.
     * @param {object} jobContext - Contains the reportId.
     * @returns {Promise<object>} A summary of governance actions taken.
     */
    async scanAndTagGraph(jobContext) {
        const { reportId } = jobContext;
        logger.info(`[GovernanceEngine][${reportId}] Starting proactive scan of the knowledge graph.`);

        let totalFlaggedItems = 0;
        const log = [];

        for (const rule of this.GOVERNANCE_RULES) {
            try {
                const violations = await rule.query(jobContext);
                if (violations.length > 0) {
                    for (const violation of violations) {
                        const flaggedCount = await rule.action(violation);
                        totalFlaggedItems += flaggedCount;
                    }
                    const logEntry = `Rule "${rule.name}" triggered, flagging ${violations.length} violations.`;
                    logger.warn(`[GovernanceEngine][${reportId}] ${logEntry}`);
                    log.push(logEntry);
                }
            } catch (error) {
                 logger.error(`[GovernanceEngine][${reportId}] Error executing rule "${rule.name}": ${error.message}`);
            }
        }
        
        logger.info(`[GovernanceEngine][${reportId}] Scan complete. Total items flagged: ${totalFlaggedItems}.`);
        return {
            flaggedItemCount: totalFlaggedItems,
            governanceLog: log,
        };
    }
}

// Retain original export name for compatibility with orchestrator call.
export const governanceService = new GovernanceService();