import fs from 'fs/promises';
import path from 'path';
import AgiProposal from './models/AgiProposal.model.js';
import { logAction } from './stateManager.js';
import logger from '../utils/logger.js';
import { fileURLToPath } from 'url';
import { io } from '../app.js'; // ✅ import socket instance
import orchestrator from './Orchestrator.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directories for temp/backup (used later if needed)
const TEMP_DIR = path.resolve(__dirname, '../../../temp_agi_code');
const BACKUP_DIR = path.resolve(__dirname, '../../../backups_agi');

/**
 * Creates a new proposal in the database. Called by AGI agents.
 * Emits a real-time update to the frontend via Socket.IO.
 */
export const createProposal = async (proposalData) => {
  try {
    const newProposal = await AgiProposal.create(proposalData);
    await logAction('Nuclear X', 'PROPOSAL_CREATED', `Proposed: ${newProposal.title}`);
    logger.info(`[ProposalManager] New proposal created: "${newProposal.title}"`);

    // ✅ Emit event to frontend
    io.emit('new_proposal', newProposal);

    return newProposal;
  } catch (error) {
    if (error.code === 11000) {
      logger.info(`[ProposalManager] Proposal "${proposalData.title}" already exists. Skipping.`);
    } else {
      logger.error(`[ProposalManager] Failed to create proposal: ${error.message}`);
    }
    return null;
  }
};

/**
 * Retrieves all proposals with 'pending' status.
 */
export const getProposals = async () => {
  return await AgiProposal.find({ status: 'pending' }).sort({ createdAt: -1 });
};

/**
 * Simulates applying the proposal’s code changes.
 * Replace this logic with real file I/O if needed.
 */
const applyProposal = async (proposal) => {
  logger.info(`SIMULATION: Applying changes for proposal ${proposal._id}.`);
  // Example real logic: copy files from temp to destination
  // for (const op of proposal.fileOperations) {
  //   await fs.copyFile(op.tempFilePath, op.filePath);
  // }

  proposal.status = 'applied';
  await proposal.save();

  await logAction('System', 'PROPOSAL_APPLIED', `Applied proposal ${proposal._id}.`);
};

/**
 * Updates the status of a proposal (approve or reject).
 * Emits a real-time update to the frontend via Socket.IO.
 */
export const updateProposalStatus = async (id, status, reason) => {
  const proposal = await AgiProposal.findById(id);
  if (!proposal) return null;

  proposal.status = status;
  proposal.humanReason = reason || '';
  await proposal.save(); // Save the status update first

  if (status === 'approved') {
    // --- STEP 2: Trigger the Orchestrator instead of simulating ---
    await logAction('Muavia', 'PROPOSAL_APPROVED', `Approved proposal ${id}. Reason: ${reason || 'None'}`);
    
    // Check if the proposal has a simulationId.
    if (!proposal.simulationId) {
      const errorMsg = `Proposal ${id} approved, but it has no simulationId. Cannot trigger execution.`;
      logger.error(`[ProposalManager] ${errorMsg}`);
      await logAction('System', 'EXECUTION_HALTED', { proposalId: id, error: errorMsg });
      return proposal; // Stop here if no ID
    }

    logger.info(`[ProposalManager] Proposal approved. Triggering orchestrator to execute simulation: ${proposal.simulationId}`);
    
    // Asynchronously call the orchestrator's execution method. We don't wait for it to finish here.
    orchestrator.approveAndExecute(proposal.simulationId)
      .catch(err => {
        logger.error(`[ProposalManager] Orchestrator failed to execute after approval: ${err.message}`);
        // Optionally update the proposal to a 'failed' state here.
      });

  } else if (status === 'rejected') {
    await logAction('Muavia', 'PROPOSAL_REJECTED', `Rejected proposal ${id}. Reason: ${reason || 'None'}`);
    logger.info(`SIMULATION: Cleanup for rejected proposal ${id}.`);
    // Here you can add logic to inform the orchestrator of rejection if needed, or just let it time out.
  }

  // ✅ Emit status update to frontend
  io.emit('proposal_status_updated', {
    proposalId: proposal._id,
    status: proposal.status,
    reason: proposal.humanReason,
  });

  return proposal;
};
