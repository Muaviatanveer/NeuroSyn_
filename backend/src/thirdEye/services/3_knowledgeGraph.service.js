// // src/thirdEye/services/knowledgeGraph.service.js

import crypto from 'crypto';
import logger from '../../utils/logger.js';
import KnowledgeNode from '../models/KnowledgeNode.model.js';
import KnowledgeEdge from '../models/KnowledgeEdge.model.js';
import mongoose from 'mongoose';

/**
 * =============================================================================
 *  Knowledge Graph State Manager & Query Engine
 * =============================================================================
 * This service is the sole interface for interacting with the persistent
 * knowledge graph, containing methods for writing data, performing complex
 * traversals, and retrieving data for various agents and services.
 */
class KnowledgeGraphService {

    // --- Core Write Operations ---
    _generateUniqueId(label, type) {
        const safeLabel = String(label || '');
        return crypto.createHash('sha256').update(`${safeLabel.toLowerCase()}|${type}`).digest('hex');
    }

    async upsertNode(nodeData) {
        const { name, label: nodeLabel, type, metadata = {} } = nodeData;
        const label = name || nodeLabel; // Handle both 'name' and 'label' for flexibility
        if (!label || !type) {
            logger.warn(`[KG_Service] UpsertNode skipped: Missing label or type.`, { nodeData });
            return null;
        }
        const uniqueId = this._generateUniqueId(label, type);
        return KnowledgeNode.findOneAndUpdate(
            { uniqueId },
            { $set: { label, type }, $setOnInsert: { status: 'UNVERIFIED', metadata } },
            { new: true, upsert: true }
        );
    }

    async upsertEdge(edgeData) {
        const { source, target, label, provenance, confidence } = edgeData;
        return KnowledgeEdge.findOneAndUpdate(
            { source, target, label },
            { $addToSet: { provenance: { $each: provenance } }, $set: { confidence } },
            { new: true, upsert: true }
        );
    }

    // --- Status Update Operations (for Feedback & Governance) ---
    async updateNodeStatus(nodeId, newStatus) {
        if (!mongoose.Types.ObjectId.isValid(nodeId)) {
            logger.error(`[KG_Service] Invalid nodeId for status update: ${nodeId}`);
            return null;
        }
        return KnowledgeNode.findByIdAndUpdate(nodeId, { $set: { status: newStatus } }, { new: true });
    }

    async updateEdgeStatus(edgeId, newStatus) {
        const ids = Array.isArray(edgeId) ? edgeId : [edgeId];
        const validIds = ids.filter(id => mongoose.Types.ObjectId.isValid(id));

        if (validIds.length === 0) {
            logger.error(`[KG_Service] No valid edgeIds provided for status update.`);
            return null;
        }
        const condition = { _id: { $in: validIds } };
        return KnowledgeEdge.updateMany(condition, { $set: { status: newStatus } });
    }

    // --- Complex Read/Analysis Operations (for MetaEvaluator) ---

    // --- UPGRADED: findDominantPath ---
    // This now looks for a true, multi-step path connecting the most central nodes.
async findDominantPath(reportId) {
        logger.info(`[KG_Service][${reportId}] Executing final robust query to find dominant path...`);
const synthesizerEdge = await KnowledgeEdge.aggregate([
            { $match: { 
                'provenance.reportId': reportId,
                'provenance.sourceId': 'NarrativeSynthesizerAgent' 
            }},
            { $sort: { 'confidence.score': -1 } },
            { $limit: 1 },
            { $lookup: { from: 'knowledgenodes', localField: 'source', foreignField: '_id', as: 'sourceNode' } },
            { $lookup: { from: 'knowledgenodes', localField: 'target', foreignField: '_id', as: 'targetNode' } },
            { $unwind: '$sourceNode' },
            { $unwind: '$targetNode' },
        ]);

        if (synthesizerEdge && synthesizerEdge.length > 0) {
            const result = synthesizerEdge[0];
            const finalPath = {
                nodes: [result.sourceNode.label, result.targetNode.label],
                edges: [result],
                totalConfidence: result.confidence.score,
            };
            logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Found dominant path directly from NarrativeSynthesizerAgent: [${finalPath.nodes.join(' -> ')}]`);
            return finalPath;
        }

        logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] No synthesizer edge found. Falling back to multi-step path search.`);
        const centralNodes = await this.findCentralNodes(reportId);
        if (centralNodes.length < 2) {
            logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Could not find at least two central nodes to form a path.`);
            return null;
        }

        const topNodeIds = centralNodes.map(n => n._id);

        const path = await KnowledgeEdge.aggregate([
            // --- THE FINAL FIX IS HERE (PART 1) ---
            { $match: { 
                'provenance.reportId': reportId, 
                source: { $in: topNodeIds },
                'provenance.sourceType': { $ne: 'SIMULATION_INFERENCE' } // <-- EXCLUDE SIMULATIONS
            }},
            // --- END FIX ---
            { $sort: { 'confidence.score': -1 } },
            {
                $lookup: {
                    from: 'knowledgeedges',
                    let: { source_target: '$target', report_id: reportId },
                    pipeline: [
                        { $match: {
                            $expr: { $and: [
                                { $eq: ['$source', '$$source_target'] },
                                { $eq: ['$provenance.reportId', '$$report_id'] },
                                { $in: ['$target', topNodeIds] },
                                // --- THE FINAL FIX IS HERE (PART 2) ---
                                { $ne: ['$provenance.sourceType', 'SIMULATION_INFERENCE'] } // <-- EXCLUDE SIMULATIONS
                                // --- END FIX ---
                            ]}
                        }},
                        { $sort: { 'confidence.score': -1 } }
                    ],
                    as: 'secondEdge'
                }
            },
            { $unwind: '$secondEdge' },
            { $limit: 1 },
            { $lookup: { from: 'knowledgenodes', localField: 'source', foreignField: '_id', as: 'sourceNode' } },
            { $lookup: { from: 'knowledgenodes', localField: 'target', foreignField: '_id', as: 'midNode' } },
            { $lookup: { from: 'knowledgenodes', localField: 'secondEdge.target', foreignField: '_id', as: 'targetNode' } },
            { $unwind: '$sourceNode' },
            { $unwind: '$midNode' },
            { $unwind: '$targetNode' },
        ]);

        if (!path || path.length === 0) {
            logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Found central nodes but could not find a connecting path of length 2 between them.`);
            return null;
        }

        const result = path[0];
        const totalConfidence = (result.confidence.score + result.secondEdge.confidence.score) / 2;
        
        const finalPath = {
            nodes: [result.sourceNode.label, result.midNode.label, result.targetNode.label],
            edges: [result, result.secondEdge],
            totalConfidence,
        };

        logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Found dominant path candidate: [${finalPath.nodes.join(' -> ')}] with avg confidence ${totalConfidence.toFixed(2)}.`);
        return finalPath;
    }


    // --- UPGRADED: findCentralNodes ---
    // The centrality score now rewards both confidence AND connectivity.
    async findCentralNodes(reportId) {
        logger.info(`[KG_Service][${reportId}] Executing final robust query to find central nodes...`);
        
        const centralNodes = await KnowledgeEdge.aggregate([
            { $match: { 
                'provenance.reportId': reportId,
                'provenance.sourceType': { $ne: 'SIMULATION_INFERENCE' } // <-- EXCLUDE SIMULATIONS
            }},
            { $project: { nodes: ['$source', '$target'], confidence: '$confidence.score' } },
            { $unwind: '$nodes' },
            {
                $group: {
                    _id: '$nodes',
                    totalConfidence: { $sum: '$confidence' },
                    connectionCount: { $sum: 1 }
                }
            },
            // The new centrality formula: a blend of confidence and connectivity.
            { $project: {
                centrality: { $multiply: ['$totalConfidence', { $log10: { $add: ['$connectionCount', 1] } }] } 
            }},
            { $sort: { centrality: -1 } },
            { $limit: 5 },
            { $lookup: { from: 'knowledgenodes', localField: '_id', foreignField: '_id', as: 'nodeDetails' } },
            { $unwind: '$nodeDetails' },
            { $project: {
                _id: '$nodeDetails._id', // Pass the ID along for the pathfinder
                label: '$nodeDetails.label',
                centrality: '$centrality'
            }}
        ]);

        if (centralNodes && centralNodes.length > 0) {
            const topDrivers = centralNodes.slice(0, 3).map(n => `${n.label} (Centrality: ${n.centrality.toFixed(2)})`).join('; ');
            logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Identified top central nodes: ${topDrivers}`);
        } else {
            logger.debug(`[KG_Service-DIAGNOSTIC][${reportId}] Failed to identify any central nodes for this report.`);
        }
        
        return centralNodes;
    }


    // --- Rich Data Retrieval for Synthesis ---
    async getNodeDetails(nodeLabels) {
        if (!nodeLabels || nodeLabels.length === 0) return [];
        return KnowledgeNode.find({ label: { $in: nodeLabels } }).lean();
    }

    async getPathDetails(causalChainLabels) {
        if (!causalChainLabels || causalChainLabels.length < 2) return { nodes: [], edges: [] };

        const nodesInPath = await this.getNodeDetails(causalChainLabels);
        const nodeMap = new Map(nodesInPath.map(n => [n.label, n]));
        const orderedNodes = causalChainLabels.map(label => nodeMap.get(label)).filter(Boolean);

        if (orderedNodes.length !== causalChainLabels.length) {
            logger.warn(`[KG_Service] Could not reconstruct full path. One or more nodes were not found.`);
            return { nodes: orderedNodes, edges: [] };
        }

        const edgePromises = [];
        for (let i = 0; i < orderedNodes.length - 1; i++) {
            edgePromises.push(KnowledgeEdge.findOne({ source: orderedNodes[i]._id, target: orderedNodes[i + 1]._id }).lean());
        }
        const edges = (await Promise.all(edgePromises)).filter(Boolean);
        return { nodes: orderedNodes, edges };
    }

    // --- Rich Data Retrieval for Governance & Ethics ---
    async getEdgesForReport(reportId) {
        return KnowledgeEdge.find({ 'provenance.reportId': reportId }).lean();
    }

    async findPathsToNodes({ targetNodeQuery, minConfidence }) {
        logger.info(`[KG_Service] Querying for paths to nodes matching: ${JSON.stringify(targetNodeQuery)}`);
        const targetNodes = await KnowledgeNode.find(targetNodeQuery).select('_id');
        if (targetNodes.length === 0) return [];
        const targetNodeIds = targetNodes.map(n => n._id);
        const paths = await KnowledgeEdge.aggregate([
                { $match: { 
        'provenance.reportId': reportId, 
        source: { $in: topNodeIds },
        'provenance.sourceType': { $ne: 'SIMULATION_INFERENCE' } // <-- EXCLUDE SIMULATIONS
    }},
            // A full implementation would use multi-stage $graphLookup here.
        ]);
        return paths.map(p => ({ edgeIds: [p._id], labels: ['Mocked Path to Target'] }));
    }

    async findPathsBetweenNodeTypes({ sourceType, targetType }) {
        logger.info(`[KG_Service] Querying for paths between types: ${sourceType} -> ${targetType}`);
        // This is a placeholder for a very complex aggregation query.
        if (Math.random() > 0.8) {
            return [];
        }
        return [];
    }

    async findContaminatedNodes() {
        return KnowledgeEdge.aggregate([
            { $match: { label: 'MENTIONS' } },
            { $lookup: { from: 'knowledgenodes', localField: 'source', foreignField: '_id', as: 'sourceDoc' } },
            { $lookup: { from: 'knowledgenodes', localField: 'target', foreignField: '_id', as: 'targetEntity' } },
            { $unwind: '$sourceDoc' },
            { $unwind: '$targetEntity' },
            { $match: { 'sourceDoc.status': 'UNVERIFIED', 'targetEntity.status': 'VERIFIED' } },
            { $project: { _id: 0, id: '$targetEntity._id' } }
        ]);
    }

    // =============================================================================
    //  NEW & IMPLEMENTED: Functions for Advanced Agents
    // =============================================================================

    /**
     * Finds nodes matching a specific Mongoose query.
     * Used by the SimulationEngine to find targets for stress-testing.
     * @param {object} query - A valid MongoDB/Mongoose query object.
     * @returns {Promise<Array<object>>} An array of node documents.
     */
    async findNodesByQuery(query) {
        logger.info(`[KG_Service] Finding nodes with custom query: ${JSON.stringify(query)}`);
        return KnowledgeNode.find(query).lean();
    }

    /**
     * (Placeholder) Fetches graph data for the DataDriven agent.
     * NOTE: Building a full graphology object from MongoDB for complex pathfinding
     * is a heavy operation. This placeholder prevents crashes while allowing the agent
     * to run. A full implementation would use graph-native databases or advanced aggregation.
     * @param {string} reportId The ID of the report.
     * @returns {Promise<object>} A mock graphology-compatible object.
     */
    async getGraphData(reportId) {
        logger.warn(`[KG_Service][${reportId}] (Placeholder) Fetching graph data for DataDriven agent. This is not a full graph traversal.`);
        // To prevent crashes, we return a valid but empty structure.
        // This allows the agent to run without error, even if it finds no paths.
        return { nodes: [], edges: [] };
    }
}

export const knowledgeGraphService = new KnowledgeGraphService();