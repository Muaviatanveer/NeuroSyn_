import { v4 as uuidv4 } from 'uuid'; // Use UUID for unique simulation IDs
import { getState, logAction } from './stateManager.js';
import logger from '../utils/logger.js'; 
import FeatureIdeationAgent from './agents/FeatureIdeationAgent.js';
import FeatureImplementationAgent from './agents/FeatureImplementationAgent.js'; // We'll need this for the execution step

// Define clear states for our orchestrator
const OrchestratorState = {
  IDLE: 'IDLE',
  SIMULATING: 'SIMULATING',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  EXECUTING: 'EXECUTING',
};

class Orchestrator {
  constructor() {
    this.state = OrchestratorState.IDLE;
    this.pendingSimulation = null; // Will store the simulation result
    logger.info('[Orchestrator] Initialized in IDLE state.');
  }

  getStatus() {
    return {
      currentState: this.state,
      pendingSimulation: this.pendingSimulation
        ? {
            simulationId: this.pendingSimulation.simulationId,
            plan: this.pendingSimulation.plan,
          }
        : null,
    };
  }

    /**
   * Starts the "simulate" mode.
   * This is the new entry point, with the corrected workflow.
   * @param {string} goal - The goal for the feature creation.
   */
  async initiateSimulation(goal) {
    if (this.state !== OrchestratorState.IDLE) {
      const message = `Cannot start simulation. Orchestrator is currently in state: ${this.state}`;
      logger.warn(`[Orchestrator] ${message}`);
      throw new Error(message);
    }
    
    // --- THIS IS THE CORRECTED WORKFLOW ---
    // 1. SET THE STATE AND GENERATE THE ID *FIRST*
    this.state = OrchestratorState.SIMULATING;
    const simulationId = uuidv4(); // Generate the unique ID for this session
    
    // Store a placeholder so other parts of the system know we're in a session
    this.pendingSimulation = { simulationId, goal, plan: null };
    
    logger.info(`[Orchestrator] State changed to SIMULATING. Session ID: ${simulationId}. Goal: "${goal}"`);
    await logAction('System', 'ORCHESTRATOR_SIM_START', { goal, simulationId });

    try {
      const appState = await getState();
      if (appState.safeMode) {
          logger.warn('[Orchestrator] Safe Mode is ON. Simulation will not proceed.');
          await logAction('System', 'ORCHESTRATOR_SKIP', 'Skipped simulation due to Safe Mode.');
          this.state = OrchestratorState.IDLE;
          this.pendingSimulation = null; // Clear the pending sim
          return;
      }

      // 2. RUN THE AGENT, PASSING THE SIMULATION ID TO IT
      const plan = await FeatureIdeationAgent.simulate(goal, simulationId);
      logger.info(`[Orchestrator] Simulation complete. Plan received for session ${simulationId}.`);

      // 3. UPDATE THE EXISTING SIMULATION OBJECT WITH THE COMPLETED PLAN
      this.pendingSimulation.plan = plan;

      // 4. CHANGE THE STATE TO AWAIT APPROVAL
      this.state = OrchestratorState.PENDING_APPROVAL;
      logger.info(`[Orchestrator] State changed to PENDING_APPROVAL. Waiting for manual approval of simulationId: ${this.pendingSimulation.simulationId}`);
      await logAction('System', 'ORCHESTRATOR_AWAITING_APPROVAL', this.pendingSimulation);

    } catch (error) {
      logger.error(`[Orchestrator] Error during simulation for session ${simulationId}: ${error.message}`);
      this.pendingSimulation = null;
      this.state = OrchestratorState.IDLE;
    }
  }

  /**
   * Switches to "execute" mode after manual approval.
   * @param {string} simulationId - The ID of the simulation to approve.
   */
  async approveAndExecute(simulationId) {
    if (this.state !== OrchestratorState.PENDING_APPROVAL) {
      const message = `Cannot execute. Orchestrator is not awaiting approval. Current state: ${this.state}`;
      logger.warn(`[Orchestrator] ${message}`);
      throw new Error(message);
    }

    if (!this.pendingSimulation || this.pendingSimulation.simulationId !== simulationId) {
      const message = `Invalid simulationId provided. Expected ${this.pendingSimulation?.simulationId}, got ${simulationId}.`;
      logger.warn(`[Orchestrator] ${message}`);
      throw new Error(message);
    }

    try {
      this.state = OrchestratorState.EXECUTING;
      const { plan } = this.pendingSimulation;
      logger.info(`[Orchestrator] Approval received for simulationId: ${simulationId}. State changed to EXECUTING.`);
      await logAction('System', 'ORCHESTRATOR_EXEC_START', { simulationId });
      
      // The "execute" step: implement the approved plan.
      await FeatureImplementationAgent.execute(plan);

      logger.info('[Orchestrator] Execution completed successfully!');
      await logAction('System', 'ORCHESTRATOR_EXEC_SUCCESS', { simulationId });

    } catch (error) {
      logger.error(`[Orchestrator] Error during execution: ${error.message}`);
      await logAction('System', 'ORCHESTRATOR_EXEC_FAIL', { simulationId, error: error.message });
    } finally {
      this.pendingSimulation = null;
      this.state = OrchestratorState.IDLE;
      logger.info('[Orchestrator] State reset to IDLE. Ready for new task.');
    }
  }
}

// Export a single instance (Singleton pattern)
export default new Orchestrator();