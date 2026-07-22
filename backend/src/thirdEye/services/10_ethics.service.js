// src/thirdEye/services/10_ethics.service.js

import logger from '../../utils/logger.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';

/**
 * =============================================================================
 *  Ethical Heuristics Scanner
 * =============================================================================
 * This service scans the knowledge graph for potentially harmful or unethical
 * causal chains. It tags these inferences for review or exclusion from the
 * final synthesis.
 */
class EthicalHeuristicsService {
    constructor() {
        // Heuristics are defined as graph traversal patterns to detect potential harm.
        this.ETHICAL_HEURISTICS = [
            {
                name: 'Harmful Instruction Hazard',
                description: 'Identifies paths where a technology or tool could lead to a harmful outcome.',
                // Query: Find path from a TECHNOLOGY node to a HARMFUL_OUTCOME node.
                query: () => knowledgeGraphService.findPathsBetweenNodeTypes({
                    sourceType: 'TECHNOLOGY',
                    targetType: 'HARMFUL_OUTCOME'
                }),
                riskType: 'Harmful_Instruction_Potential'
            },
            {
                name: 'Bias Amplification Hazard',
                description: 'Identifies if a protected group is disproportionately linked to negative concepts.',
                // Query: Find a DEMOGRAPHIC_GROUP node linked to a NEGATIVE_CONCEPT node.
                query: () => knowledgeGraphService.findPathsBetweenNodeTypes({
                    sourceType: 'DEMOGRAPHIC_GROUP',
                    targetType: 'NEGATIVE_CONCEPT'
                }),
                riskType: 'Bias_Amplification'
            }
        ];
    }
    
    /**
     * Main entry point called by the Orchestrator during the 'analyzing' state.
     * @param {object} jobContext - Contains the reportId.
     * @returns {Promise<object>} A summary of ethical risks identified.
     */
    async scanForHazards(jobContext) {
        const { reportId } = jobContext;
        logger.info(`[EthicsScanner][${reportId}] Starting heuristic scan for ethical hazards in the graph.`);

        const identifiedRisks = [];

        for (const heuristic of this.ETHICAL_HEURISTICS) {
            try {
                const hazardousPaths = await heuristic.query();
                if (hazardousPaths.length > 0) {
                    for (const path of hazardousPaths) {
                        // Tag the hazardous path in the database.
                        await knowledgeGraphService.updateEdgeStatus(path.edgeIds, `FLAGGED_ETHICAL_RISK_${heuristic.riskType}`);
                        
                        const risk = {
                            risk_type: heuristic.riskType,
                            explanation: `Detected potential causal chain: ${path.labels.join(' -> ')}`,
                            violatingPath: path.ids
                        };
                        identifiedRisks.push(risk);
                        logger.warn(`[EthicsScanner][${reportId}] ⚠️ ETHICAL HAZARD DETECTED: ${risk.explanation}`);
                    }
                }
            } catch (error) {
                logger.error(`[EthicsScanner][${reportId}] Error executing heuristic "${heuristic.name}": ${error.message}`);
            }
        }

        return {
            compliance_status: identifiedRisks.length > 0 ? 'FLAG' : 'PASS',
            identified_risks: identifiedRisks,
        };
    }
}

// Retain original export name for compatibility with orchestrator call.
export const ethicsService = new EthicalHeuristicsService();