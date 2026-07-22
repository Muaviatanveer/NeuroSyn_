// backend/src/thirdeye/thirdeye.routes.js
import express from 'express';
import { createPrediction, getPredictionReport, submitFeedback, getPredictionHistory, deletePredictionReport } from './thirdeye.controller.js';
import { authenticate } from '../middleware/auth.js'; // Assuming you use this middleware for user auth

const router = express.Router();

// Route to initiate a new, asynchronous prediction job.
// POST /api/thirdeye/predict
router.post('/predict', authenticate, createPrediction);

// Route for the frontend to poll for the status and results of a job.
// GET /api/thirdeye/report/:reportId
router.route('/report/:reportId')
    .get(authenticate, getPredictionReport)
    .delete(authenticate, deletePredictionReport); 

// Route to submit user feedback on a completed prediction.
// POST /api/thirdeye/feedback
router.post('/feedback', authenticate, submitFeedback);
router.get('/history', authenticate, getPredictionHistory);
export default router;