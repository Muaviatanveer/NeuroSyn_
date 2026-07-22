// backend/src/services/outputController.js

import SelfModel from './selfModel.js';
import { metaReactor } from '../core/metaReactor.js';
import { logger } from '../utils/logger.js';

/**
 * @class OutputController
 * Decides the final action based on synthesized output. It can respond to a user,
 * request clarification, OR trigger internal system actions like self-improvement.
 */
class OutputController {
    constructor(options = {}) {
        this.config = {
            highConfidenceThreshold: 0.85,
            mediumConfidenceThreshold: 0.60,
            lowConfidenceThreshold: 0.40,
        };
        Object.assign(this.config, options);
        logger.info("OutputController initialized.");
    }

    /**
     * Processes the final output and determines the appropriate action.
     * @param {object} synthesizedOutput - The output package from the Synthesizer.
     * @param {object} confidenceMetrics - The confidence metrics.
     * @returns {Promise<{action: string, payload: any}>} The decision and necessary data.
     */
    async processOutput(synthesizedOutput, confidenceMetrics) {
        // Handle internal system actions first
        if (synthesizedOutput.type === 'system_action') {
            logger.warn(`OutputController: Received system action '${synthesizedOutput.action}'. Dispatching to metaReactor.`);
            SelfModel.logSystemAction(synthesizedOutput.action, synthesizedOutput.payload);
            
            if (synthesizedOutput.action === 'APPLY_SELF_IMPROVEMENT') {
                // This triggers the full ethics-check-and-deploy pipeline.
                const deploymentResult = await metaReactor.handleProposal(synthesizedOutput.payload);
                return {
                    action: 'INTERNAL_ACTION_COMPLETE',
                    payload: { message: "Self-improvement cycle initiated.", result: deploymentResult }
                };
            }
            // Add other system actions here in the future
            return { action: 'UNKNOWN_SYSTEM_ACTION', payload: synthesizedOutput };
        }

        // Existing logic for user-facing responses
        const { score, reason } = confidenceMetrics;
        const { answer } = synthesizedOutput;
        
        if (score >= this.config.highConfidenceThreshold) {
            return this.returnFullOutput({ answer }, score);
        } else if (score >= this.config.mediumConfidenceThreshold) {
            return this.returnHedgedOutput({ answer }, score, reason);
        } else if (score >= this.config.lowConfidenceThreshold) {
            return this.requestClarification({ answer }, reason);
        } else {
            return this.logAndReflect({ answer }, score, reason);
        }
    }

    /**
     * Action: Return the full, confident response.
     * @private
     */
    returnFullOutput(output, score) {
        logger.info(`OutputController: High confidence (${(score*100).toFixed(1)}%). Returning full output.`);
        return {
            action: 'RESPOND_DIRECTLY',
            payload: {
                ...output,
                confidence: score,
                delivery_mode: 'assertive'
            }
        };
    }

    /**
     * Action: Return a response with cautious language.
     * @private
     */
    returnHedgedOutput(output, score, reason) {
        logger.info(`OutputController: Medium confidence (${(score*100).toFixed(1)}%). Returning hedged output.`);
        const hedgedAnswer = `Based on the available information, it's likely that: ${output.answer}. However, my confidence is moderate because ${reason.toLowerCase()}.`;
        return {
            action: 'RESPOND_DIRECTLY',
            payload: {
                ...output,
                answer: hedgedAnswer,
                confidence: score,
                delivery_mode: 'hedged'
            }
        };
    }
    
    /**
     * Action: Ask the user for more information.
     * @private
     */
    requestClarification(output, reason) {
        logger.warn(`OutputController: Low confidence. Requesting clarification.`);
        const clarificationPrompt = `I'm having trouble providing a confident answer because ${reason.toLowerCase()}. Could you please provide more details or clarify your request?`;
        return {
            action: 'REQUEST_CLARIFICATION',
            payload: {
                prompt: clarificationPrompt,
                original_attempt: output.answer,
            }
        };
    }

    /**
     * Action: Do not respond to the user. Log the failure internally for learning.
     * @private
     */
    async logAndReflect(output, score, reason) {
        logger.error(`OutputController: Very low confidence (${(score*100).toFixed(1)}%). Logging for internal reflection. Reason: ${reason}`);
        // Log this failure in the SelfModel to track systemic issues.
        try {
            await SelfModel.updateSelfBelief('last_critical_failure', {
                reason,
                output,
                score,
                timestamp: Date.now()
            });
        } catch (err) {
            logger.error("Failed to log critical failure to SelfModel:", err);
        }
        
        return {
            action: 'INTERNAL_LOG_AND_REFLECT',
            payload: {
                message: "Internal reflection triggered due to very low confidence.",
                failure_reason: reason,
            }
        };
    }
}

const instance = new OutputController();
export default instance;