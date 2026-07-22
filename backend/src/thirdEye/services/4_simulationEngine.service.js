// // src/thirdEye/services/4_simulationEngine.service.js (NEW FILE)

// import logger from '../../utils/logger.js';
// import { knowledgeGraphService } from './3_knowledgeGraph.service.js';

// /**
//  * =============================================================================
//  *  Simulation Engine Service
//  * =============================================================================
//  * This service runs hypothetical, low-probability, high-impact scenarios
//  * ("Black Swans") to stress-test the knowledge graph and uncover hidden risks.
//  */

// class SimulationEngineService {
//     constructor() {
//         // The engine maintains a library of simulation scenarios.
//         this.scenarios = [
//             this.runGlobalInternetOutageSimulation,
//             // Future scenarios would be added here:
//             // this.runQuantumShockEventSimulation,
//             // this.runAICartelSimulation,
//         ];
//     }

//     /**
//      * --- Simulation Scenario 1: Global Internet Outage ---
//      * Simulates the second-order effects of a catastrophic, multi-day internet outage
//      * on the existing nodes in the knowledge graph.
//      */
//     async runGlobalInternetOutageSimulation(jobContext) {
//         const { reportId } = jobContext;
//         const simulationName = 'BlackSwan_GlobalInternetOutage';
//         logger.info(`[SimulationEngine][${reportId}] 🌪️ Running simulation: ${simulationName}`);
        
//         // 1. Identify key financial and technological nodes in the graph to impact.
//         const targetNodes = await knowledgeGraphService.findNodesByQuery({
//             type: { $in: ['TECHNOLOGY', 'ORGANIZATION', 'METRIC'] },
//             label: /AI|Financial|Market|Trading/i
//         });
        
//         if (targetNodes.length === 0) {
//             logger.warn(`[${simulationName}][${reportId}] No relevant nodes found to stress-test. Skipping.`);
//             return 0;
//         }

//         // 2. Create the "Black Swan" event node.
//         const outageNode = await knowledgeGraphService.upsertNode({
//             label: 'Catastrophic Global Internet Outage',
//             type: 'EVENT',
//             metadata: { simulation: simulationName }
//         });

//         // 3. For each target node, create a new edge representing the impact of the outage.
//         let newInferences = 0;
//         for (const targetNode of targetNodes) {
//             await knowledgeGraphService.upsertEdge({
//                 source: outageNode._id,
//                 target: targetNode._id,
//                 label: 'SEVERELY_DISRUPTS',
//                 provenance: [{ 
//                     sourceType: 'SIMULATION_INFERENCE', // <-- CRITICAL CHANGE
//                     sourceId: simulationName, 
//                     reportId 
//                 }],
//                 confidence: { score: 0.95, model: simulationName } // The impact is highly certain *within the simulation*.
//             });
//             newInferences++;
//         }
        
//         logger.info(`[${simulationName}][${reportId}] Simulation complete. Generated ${newInferences} new disruption inferences.`);
//         return newInferences;
//     }

//     /**
//      * The main execution method. Runs all registered simulation scenarios.
//      */
//     async runAllSimulations(jobContext) {
//         const { reportId } = jobContext;
//         logger.info(`[SimulationEngine][${reportId}] Starting all ${this.scenarios.length} stress-test simulations...`);

//         // Run all simulation scenarios in parallel.
//         const simulationPromises = this.scenarios.map(scenario => scenario.call(this, jobContext));
//         const results = await Promise.all(simulationPromises);

//         const totalInferences = results.reduce((sum, count) => sum + count, 0);
//         logger.info(`[SimulationEngine][${reportId}] All simulations complete. Assimilated ${totalInferences} new inferences.`);

//         return { newInferences: totalInferences };
//     }
// }

// export const simulationEngineService = new SimulationEngineService();
import logger from '../../utils/logger.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js';

/**
 * =============================================================================
 *  Simulation Engine Service
 * =============================================================================
 * FIX APPLIED: Adjusted confidence scores for Black Swan events. 
 * Marked edges as "hypothetical" so the MetaEvaluator applies conditional probability.
 */

class SimulationEngineService {
    constructor() {
        this.scenarios = [
            this.runGlobalInternetOutageSimulation,
        ];
    }

    async runGlobalInternetOutageSimulation(jobContext) {
        const { reportId } = jobContext;
        const simulationName = 'BlackSwan_GlobalInternetOutage';
        logger.info(`[SimulationEngine][${reportId}] 🌪️ Running simulation: ${simulationName}`);
        
        // 1. Identify key nodes
        const targetNodes = await knowledgeGraphService.findNodesByQuery({
            type: { $in: ['TECHNOLOGY', 'ORGANIZATION', 'METRIC'] },
            label: /AI|Financial|Market|Trading/i
        });
        
        if (targetNodes.length === 0) {
            logger.warn(`[${simulationName}][${reportId}] No relevant nodes found to stress-test. Skipping.`);
            return 0;
        }

        // 2. Create the "Black Swan" event node
        const outageNode = await knowledgeGraphService.upsertNode({
            label: 'Catastrophic Global Internet Outage',
            type: 'EVENT',
            metadata: { 
                simulation: simulationName,
                isHypothetical: true // <-- NEW FLAG
            }
        });

        // 3. Create impact edges
        let newInferences = 0;
        for (const targetNode of targetNodes) {
            await knowledgeGraphService.upsertEdge({
                source: outageNode._id,
                target: targetNode._id,
                label: 'SEVERELY_DISRUPTS',
                provenance: [{ 
                    sourceType: 'SIMULATION_INFERENCE', 
                    sourceId: simulationName, 
                    reportId 
                }],
                // FIX: Confidence represents the strength of the connection *IF* the event happens.
                // Added metadata: { hypothetical: true }
                confidence: { score: 0.90, model: simulationName }, 
                metadata: { hypothetical: true } 
            });
            newInferences++;
        }
        
        logger.info(`[${simulationName}][${reportId}] Simulation complete. Generated ${newInferences} new disruption inferences.`);
        return newInferences;
    }

    async runAllSimulations(jobContext) {
        const { reportId } = jobContext;
        logger.info(`[SimulationEngine][${reportId}] Starting all ${this.scenarios.length} stress-test simulations...`);

        const simulationPromises = this.scenarios.map(scenario => scenario.call(this, jobContext));
        const results = await Promise.all(simulationPromises);

        const totalInferences = results.reduce((sum, count) => sum + count, 0);
        logger.info(`[SimulationEngine][${reportId}] All simulations complete. Assimilated ${totalInferences} new inferences.`);

        return { newInferences: totalInferences };
    }
}

export const simulationEngineService = new SimulationEngineService();