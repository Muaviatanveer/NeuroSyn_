import express from 'express';
import * as controller from './controller.js';

const router = express.Router();
console.log('✅ nuclearControlRoutes loaded');
// ✅ Fetch all pending proposals
router.get('/proposals', controller.getProposals);           // For frontend compatibility
router.get('/proposals/pending', controller.getProposals);   // For future clarity

// ✅ Approve or reject a proposal
router.post('/proposals/:id/approve', controller.approveProposal);
router.post('/proposals/:id/reject', controller.rejectProposal);

// ✅ Fetch logs
router.get('/logs', controller.getLogs);

// ✅ Get and update AGI state flags
router.get('/state', controller.getState);
router.patch('/state', controller.updateState);

export default router;
