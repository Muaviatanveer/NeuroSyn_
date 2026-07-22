import logger from '../../utils/logger.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';

class MetaEvaluatorService {

    _critiqueConvergence(allEdges, dominantPath) {
        const agentContributions = new Map();
        const dominantPathAgents = new Set();

        if (allEdges && Array.isArray(allEdges)) {
            allEdges.forEach(edge => {
                edge.provenance?.forEach(p => {
                    if (p.sourceType === 'AGENT_INFERENCE') {
                        agentContributions.set(p.sourceId, (agentContributions.get(p.sourceId) || 0) + 1);
                    }
                });
            });
        }

        if (dominantPath?.edges) {
            dominantPath.edges.forEach(edge => {
                edge.provenance?.forEach(p => {
                    if (p.sourceType === 'AGENT_INFERENCE') dominantPathAgents.add(p.sourceId);
                });
            });
        }

        const activeAgents = agentContributions.size || 1;
        const supportingAgents = dominantPathAgents.size;

        const divergenceScore = 1 - (supportingAgents / activeAgents);

        logger.info(`[MetaEvaluator] NuclearX-Style Divergence: ${divergenceScore.toFixed(3)} (${supportingAgents}/${activeAgents} agents agree)`);
        return { divergenceScore };
    }

    _calculateCertainty(dominantPath, divergenceScore, jobContext) {
        if (!dominantPath?.edges?.length) return 0.38;

        let baseCertainty = dominantPath.edges.reduce((sum, e) => sum + (e.confidence?.score || 0.5), 0) / dominantPath.edges.length;

        baseCertainty = baseCertainty * (1 - (divergenceScore * 0.45));

        const isHighUncertainty = jobContext.missionBrief?.prompt?.toLowerCase().includes('war') ||
                                  jobContext.missionBrief?.prompt?.toLowerCase().includes('crisis') ||
                                  jobContext.missionBrief?.prompt?.toLowerCase().includes('90 days');

        if (isHighUncertainty) {
            baseCertainty = Math.min(baseCertainty * 0.72, 0.62);
        }

        return Math.max(0.38, Math.min(0.88, parseFloat(baseCertainty.toFixed(3))));
    }

    async critique(jobContext) {
        const { reportId } = jobContext;

        const [dominantNarrative, keyDrivers, allEdges] = await Promise.all([
            knowledgeGraphService.findDominantPath(reportId),
            knowledgeGraphService.findCentralNodes(reportId),
            knowledgeGraphService.getEdgesForReport(reportId)
        ]);

        if (!dominantNarrative) {
            logger.warn(`[MetaEvaluator][${reportId}] No dominant narrative found.`);
            return {
                metrics: { certainty: 0.40, distribution: 'Diffuse' },
                critiqueSummary: { divergenceScore: 1.0 }
            };
        }

        const { divergenceScore } = this._critiqueConvergence(allEdges, dominantNarrative);
        const certainty = this._calculateCertainty(dominantNarrative, divergenceScore, jobContext);

        logger.info(`[MetaEvaluator][${reportId}] Critique Complete → Certainty: ${certainty} | Divergence: ${divergenceScore.toFixed(3)}`);

        return {
            dominantNarrative,
            keyDrivers: keyDrivers.slice(0, 5),
            metrics: { 
                certainty, 
                distribution: certainty < 0.65 ? 'Diffuse' : 'Concentrated' 
            },
            critiqueSummary: { divergenceScore }
        };
    }
}

export const metaEvaluatorService = new MetaEvaluatorService();