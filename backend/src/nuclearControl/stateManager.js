import AgiState from './models/AgiState.model.js';
import AgiLog from './models/AgiLog.model.js';
import logger from '../utils/logger.js';
// We do NOT import the orchestrator here at the top.

/**
 * Creates a log entry in the database.
 * @param {string} actor - Who performed the action ('System', 'Nuclear X', 'Muavia').
 * @param {string} action - The type of action (e.g., 'STATE_UPDATE').
 * @param {string} details - A description of the action.
 */
export const logAction = async (actor, action, details) => {
  try {
    const detailsString = typeof details === 'string' ? details : JSON.stringify(details);
    await AgiLog.create({ actor, action, details: detailsString });
    logger.info(`[NuclearLog] ${actor} - ${action}: ${detailsString}`);
  } catch (error) {
    logger.error(`[NuclearLog] Failed to log action: ${error.message}`);
  }
};

/**
 * Retrieves the singleton AGI state document from the database.
 * Creates it if it doesn't exist.
 * @returns {Promise<object>} The AGI state document.
 */
export const getState = async () => {
  return await AgiState.getSingleton();
};

/**
 * Updates the singleton AGI state document in the database.
 * @param {object} newState - An object with the fields to update (e.g., { safeMode: false }).
 * @returns {Promise<object>} The updated AGI state document.
 */
export const updateState = async (newState) => {
  const state = await AgiState.getSingleton();
  Object.assign(state, newState);
  await state.save();
  await logAction('Muavia', 'STATE_UPDATE', `Updated directives: ${JSON.stringify(newState)}`);
  return state;
};

/**
 * Centralized function to set a new goal and trigger the simulation.
 * ALL parts of the application should use this function to start a new task.
 * @param {string} goal - The new goal for the AGI.
 * @param {string} actor - Who is setting this goal (e.g., 'User', 'System').
 */
export const setNewGoal = async (goal, actor = 'System') => {
  if (!goal) {
    logger.warn('[StateManager] setNewGoal called with an empty goal. Aborting.');
    return;
  }

  const currentState = await getState();

  // Only trigger if the goal is actually new
  if (goal !== currentState.goal) {
    logger.info(`[StateManager] New goal received from ${actor}: "${goal}"`);
    
    // 1. Update the state in the database with the new goal
    await updateState({ goal });
    
    // 2. Initiate the simulation using a dynamic import to prevent circular dependencies.
    try {
      const { default: orchestrator } = await import('./Orchestrator.js');
      
      orchestrator.initiateSimulation(goal)
        .catch(err => {
          logger.error(`[StateManager] Orchestrator failed to initiate simulation: ${err.message}`);
        });

    } catch (importError) {
        logger.error(`[StateManager] CRITICAL: Failed to dynamically import Orchestrator.js. ${importError.message}`);
    }

  } else {
    logger.warn(`[StateManager] Received a request to set a goal, but it is the same as the current goal. No action taken.`);
  }
};

/**
 * Fetches the last 50 log entries from the database.
 * @returns {Promise<Array<object>>} An array of log documents.
 */
export const getLogs = async () => {
  // Return the last 50 logs, newest first
  return await AgiLog.find().sort({ createdAt: -1 }).limit(50);
};