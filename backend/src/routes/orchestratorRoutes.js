import express from 'express';
import orchestrator from '../nuclearControl/Orchestrator.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Endpoint to start the simulation process
router.post('/initiate-simulation', async (req, res) => {
  const { goal } = req.body;
  if (!goal) {
    return res.status(400).json({ error: 'Goal is required.' });
  }

  logger.info(`[API] Received request to initiate simulation with goal: "${goal}"`);
  
  try {
    // We don't wait for the full simulation, just trigger it.
    // The client can poll the /status endpoint to see the result.
    orchestrator.initiateSimulation(goal);
    res.status(202).json({ message: 'Simulation initiated. Check status endpoint for progress.' });
  } catch (error) {
    res.status(409).json({ error: error.message }); // 409 Conflict if already busy
  }
});

// Endpoint to approve the simulation and trigger execution
router.post('/approve-simulation', async (req, res) => {
  const { simulationId } = req.body;
  if (!simulationId) {
    return res.status(400).json({ error: 'simulationId is required.' });
  }
  
  logger.info(`[API] Received request to approve simulationId: ${simulationId}`);

  try {
    // We don't wait for the full execution, just trigger it.
    orchestrator.approveAndExecute(simulationId);
    res.status(202).json({ message: 'Execution started.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Endpoint to get the current status of the orchestrator
router.get('/status', (req, res) => {
  logger.info('[API] Received request for orchestrator status.');
  const status = orchestrator.getStatus();
  res.status(200).json(status);
});

export default router;