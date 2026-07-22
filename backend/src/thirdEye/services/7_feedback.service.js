// src/thirdEye/services/7_feedback.service.js

import { spawn } from 'child_process';
import path from 'path';
import logger from '../../utils/logger.js';
import { knowledgeGraphService } from './3_knowledgeGraph.service.js'; // The SOLE interface to KG
import PredictionReport from '../models/PredictionReport.model.js';

const SCRIPT_PATH = path.join(process.cwd(), 'scripts', 'learning_cycle.py');

/**
 * =============================================================================
 *  Human-in-the-Loop (HITL) Feedback Service
 * =============================================================================
 * This service is the API for human analysts to directly validate, dispute,
 * and enrich the persistent Knowledge Graph.
 */
class FeedbackService {
    
    /**
     * Processes precise, structured feedback from a human analyst.
     * This is the primary mechanism for correcting and validating the graph.
     * @param {object} feedbackData - The feedback payload.
     * @example
     * {
     *   reportId: "...",
     *   corrections: [
     *     { type: "edge", id: "65e8c...", newStatus: "DISPUTED", comment: "This causal link is speculative." },
     *     { type: "node", id: "65e8d...", newStatus: "VERIFIED", comment: "Confirmed this entity's involvement." }
     *   ]
     * }
     */
    async processUserFeedback(feedbackData) {
        const { reportId, corrections = [] } = feedbackData;
        logger.info(`[FeedbackService][${reportId}] Processing ${corrections.length} feedback corrections.`);

        const report = await PredictionReport.findById(reportId);
        if (!report) throw new Error('Prediction report not found for feedback.');

        const updatePromises = [];

        for (const correction of corrections) {
            // Basic validation
            if (!correction.id || !correction.newStatus || !correction.type) {
                logger.warn(`[FeedbackService][${reportId}] Skipping malformed correction: ${JSON.stringify(correction)}`);
                continue;
            }

            if (correction.type === 'edge') {
                updatePromises.push(
                    knowledgeGraphService.updateEdgeStatus(correction.id, correction.newStatus)
                );
            } else if (correction.type === 'node') {
                updatePromises.push(
                    knowledgeGraphService.updateNodeStatus(correction.id, correction.newStatus)
                );
            }
        }
        
        await Promise.all(updatePromises);

        // Log the feedback to the report for audit purposes.
        report.feedback = { corrections, submittedAt: new Date() };
        await report.save();

        logger.info(`[FeedbackService][${reportId}] Knowledge Graph updated with human validation.`);
        return { message: 'Feedback processed and integrated successfully.' };
    }

    /**
     * A scheduled job that triggers the Python learning cycle script.
     * This function's logic remains sound for offloading heavy ML tasks.
     */
    runOutcomeVerificationCycle() {
        return new Promise((resolve, reject) => {
            logger.info(`[FeedbackCycle] Triggering Python script for automatic outcome verification...`);
            
            const pythonProcess = spawn('python3', [SCRIPT_PATH]);
    
            pythonProcess.stdout.on('data', (data) => {
                // Log output from the Python script to the main Node.js logger
                data.toString().trim().split('\n').forEach(line => logger.info(`[Python] ${line}`));
            });
    
            pythonProcess.stderr.on('data', (data) => {
                data.toString().trim().split('\n').forEach(line => logger.error(`[Python] ${line}`));
            });
    
            pythonProcess.on('close', (code) => {
                if (code === 0) {
                    logger.info('[FeedbackCycle] Python script finished successfully.');
                    resolve();
                } else {
                    const errorMsg = `[FeedbackCycle] Python script exited with error code ${code}`;
                    logger.error(errorMsg);
                    reject(new Error(errorMsg));
                }
            });

            pythonProcess.on('error', (err) => {
                const errorMsg = `[FeedbackCycle] Failed to start Python script: ${err.message}`;
                logger.error(errorMsg);
                reject(new Error(errorMsg));
            });
        });
    }
}

const feedbackService = new FeedbackService();
export const processUserFeedback = feedbackService.processUserFeedback.bind(feedbackService);
export const runOutcomeVerificationCycle = feedbackService.runOutcomeVerificationCycle.bind(feedbackService);