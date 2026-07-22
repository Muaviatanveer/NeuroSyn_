// src/thirdEye/services/9_action.service.js (Real-World via Python)

import { spawn } from 'child_process';
import path from 'path';
import logger from '../../utils/logger.js';

const SCRIPT_PATH = path.join(process.cwd(), 'scripts', 'action_logger.py');

/**
 * Calls the Python action logger script.
 * @param {string} reportId
 * @param {string} action
 * @param {string} details
 * @returns {Promise<void>}
 */
const triggerPythonActionLogger = (reportId, action, details) => {
    return new Promise((resolve, reject) => {
        const pythonProcess = spawn('python3', [
            SCRIPT_PATH,
            '--report-id', reportId,
            '--action', action,
            '--details', details,
        ]);

        pythonProcess.stdout.on('data', (data) => {
            logger.info(`[ActionLogger-PY][${reportId}] ${data.toString().trim()}`);
        });

        pythonProcess.stderr.on('data', (data) => {
            logger.error(`[ActionLogger-PY-Error][${reportId}] ${data.toString().trim()}`);
        });

        pythonProcess.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`Python script exited with code ${code}`));
            }
        });
    });
};

/**
 * Executes triggered actions by calling a Python script to log them.
 */
export const executeActions = async (jobContext) => {
    const { reportId, governanceResult, prompt } = jobContext;
    const actions = governanceResult?.triggeredActions; // Safely access triggeredActions

    if (!actions || actions.length === 0) {
        logger.info(`[ActionEngine][${reportId}] No governance actions were triggered.`);
        return { executed: [], failed: [] };
    }

    logger.info(`[ActionEngine][${reportId}] Executing triggered actions via Python logger: [${actions.join(', ')}]`);
    const executed = [], failed = [];

    for (const action of actions) {
        try {
            let details;
            switch (action) {
                case 'ALERT_ETHICS_AUTHORITY':
                    details = `High-risk prediction requires immediate review by the Ethics Authority. Prompt: "${prompt}"`;
                    await triggerPythonActionLogger(reportId, action, details);
                    break;
                case 'RECOMMEND_ROLLOUT_PAUSE':
                    details = `A product rollout pause has been automatically recommended due to high predicted risk.`;
                    await triggerPythonActionLogger(reportId, action, details);
                    break;
                case 'INITIATE_SUBSIDY_MODEL':
                    details = `Analysis of a subsidy model has been recommended to ensure equitable access.`;
                    await triggerPythonActionLogger(reportId, action, details);
                    break;
                case 'FUND_PUBLIC_BENEFIT_PROGRAM':
                    details = `Allocation of funds to the Public Benefit Program has been recommended.`;
                    await triggerPythonActionLogger(reportId, action, details);
                    break;
                case 'FLAG_FOR_HUMAN_REVIEW':
                    details = `Certainty score is below threshold. Report requires mandatory expert override/approval before dissemination.`;
                    await triggerPythonActionLogger(reportId, action, details);
                    logger.warn(`[ActionEngine][${reportId}] Logged a mandatory Human-in-the-Loop review flag.`);
                    break;
                default:
                    details = `An unknown action was triggered: ${action}`;
                    logger.warn(`[ActionEngine][${reportId}] An unknown action was triggered: ${action}`);
                    await triggerPythonActionLogger(reportId, 'UNKNOWN_ACTION', details);
            }
            executed.push(action);
        } catch (error) {
            logger.error(`[ActionEngine][${reportId}] Failed to execute action '${action}': ${error.message}`);
            failed.push(action);
        }
    }
    return { executed, failed };
};