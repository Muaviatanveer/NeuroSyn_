import * as stateManager from './stateManager.js';
import * as proposalManager from './proposalManager.js';
import logger from '../utils/logger.js';
import { getProposals as fetchPendingProposals, updateProposalStatus } from './proposalManager.js';

export const getProposals = async (req, res) => {
  try {
    const proposals = await fetchPendingProposals();
    res.json(proposals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch proposals' });
  }
};

export const approveProposal = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  try {
    const result = await updateProposalStatus(id, 'approved', reason);
    if (!result) return res.status(404).json({ error: 'Proposal not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve proposal' });
  }
};

export const rejectProposal = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  try {
    const result = await updateProposalStatus(id, 'rejected', reason);
    if (!result) return res.status(404).json({ error: 'Proposal not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reject proposal' });
  }
};

export const getLogs = async (req, res, next) => {
  try {
    res.json(await stateManager.getLogs());
  } catch (err) {
    next(err);
  }
};

export const getState = async (req, res, next) => {
  try {
    res.json(await stateManager.getState());
  } catch (err) {
    next(err);
  }
};

// export const updateState = async (req, res, next) => {
//   try {
//     res.json(await stateManager.updateState(req.body));
//   } catch (err) {
//     next(err);
//   }

export const updateState = async (req, res, next) => {
  try {
    // Separate the goal from other state updates
    const { goal, ...otherStateChanges } = req.body;

    // Handle non-goal related state updates first (e.g., changing safeMode)
    if (Object.keys(otherStateChanges).length > 0) {
      await stateManager.updateState(otherStateChanges);
    }
    
    // If a goal was included in the request, use the dedicated function
    if (goal) {
      // The actor is a 'User' because this comes from an API request
      await stateManager.setNewGoal(goal, 'User');
    }

    // Return the latest state
    const finalState = await stateManager.getState();
    res.json(finalState);
  } catch (err) {
    next(err);
  }
};