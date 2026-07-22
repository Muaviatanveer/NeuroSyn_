// src/thirdEye/thirdeye.controller.js (THE FINAL, CORRECTED VERSION)

import logger from '../utils/logger.js';
import PredictionReport from './models/PredictionReport.model.js';
import { thirdEyeQueue } from './services/queue.service.js';
// --- FIX IS HERE: Import the feedback service directly ---
import { processUserFeedback } from './services/7_feedback.service.js';

/**
 * @desc    Create a new prediction job
 * @route   POST /api/thirdeye
 * @access  Private
 */
export const createPrediction = async (req, res, next) => {
    try {
        const { prompt, domain = 'general' } = req.body;
        const userId = req.user._id; // Assuming you have user auth middleware

        if (!prompt) {
            return res.status(400).json({ message: 'Prompt is required.' });
        }

        // 1. Create the report document in the database with 'queued' status.
        const report = new PredictionReport({ prompt, domain, userId, status: 'queued' });
        await report.save();
        
        // 2. Add the job to the queue. This is an extremely fast operation.
        await thirdEyeQueue.add('process-prediction', { reportId: report._id });
        
        logger.info(`[Controller] Prediction job created with reportId: ${report._id}`);
        
        // 3. IMMEDIATELY send a '202 Accepted' response.
        // This tells the front-end "I have received your request and I am working on it."
        // It does NOT wait for the job to finish.
        res.status(202).json({ message: 'Analysis initiated.', reportId: report._id });

    } catch (error) {
        logger.error(`[Controller] Failed to create prediction job: ${error.message}`, { stack: error.stack });
        next(error);
    }
};

/**
 * @desc    Retrieve the status and result of a prediction report
 * @route   GET /api/thirdeye/report/:reportId
 * @access  Private
 */
export const getPredictionReport = async (req, res, next) => {
    try {
        const { reportId } = req.params;
        
        // Use .lean() for faster, read-only operations. It returns a plain JS object.
        const report = await PredictionReport.findById(reportId).lean();

        if (!report) {
            return res.status(404).json({ message: 'Report not found.' });
        }
        
        // Ensure user is authorized to view the report
        if (report.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        // THE FIX: Send the entire, unmodified report object from the database.
        // It contains the correct top-level keys 'finalReport' and 'evaluatedAnalysis'
        // that your frontend is expecting.
        return res.status(200).json(report);

    } catch (error) {
        logger.error(`[Controller] Failed to fetch report: ${error.message}`, { stack: error.stack });
        next(error);
    }
};

/**
 * @desc    Get the user's prediction history
 * @route   GET /api/thirdeye/history
 * @access  Private
 */
export const getPredictionHistory = async (req, res, next) => {
    try {
        const reports = await PredictionReport.find({ userId: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50)
            .select('prompt status createdAt'); // Only select necessary fields for a list view
        res.status(200).json(reports);
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Submit feedback for a completed report
 * @route   POST /api/thirdeye/feedback
 * @access  Private
 */
export const submitFeedback = async (req, res, next) => {
    // This now calls the feedback service directly, which is the correct pattern.
    const { reportId, userRating, wasHelpful, incorrectNodes, alternativeDrivers } = req.body;

    if (!reportId || typeof wasHelpful === 'undefined') {
        return res.status(400).json({ error: 'The "reportId" and "wasHelpful" fields are required.' });
    }

    try {
        logger.info(`[Controller] Received feedback for reportId: ${reportId}.`);
        
        // --- FIX IS HERE: Call the service directly ---
        const feedbackResult = await processUserFeedback({
            reportId,
            userRating,
            wasHelpful,
            incorrectNodes,
            alternativeDrivers,
            userId: req.user._id
        });

        res.status(200).json({ message: 'Feedback processed successfully.', ...feedbackResult });

    } catch (error) {
        logger.error(`[Controller] Error processing feedback: ${error.message}`, { stack: error.stack });
        next(error);
    }
};

/**
 * @desc    Delete a prediction report
 * @route   DELETE /api/thirdeye/report/:reportId
 * @access  Private
 */
export const deletePredictionReport = async (req, res, next) => {
    try {
        const report = await PredictionReport.findById(req.params.reportId);

        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }

        if (report.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'User not authorized to delete this report' });
        }

        await report.deleteOne();
        res.status(200).json({ message: 'Report removed successfully' });

    } catch (error) {
        logger.error(`[Controller] Failed to delete report: ${error.message}`, { stack: error.stack });
        next(error);
    }
};