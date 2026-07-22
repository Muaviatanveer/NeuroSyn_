// backend/src/worker.js

import 'dotenv/config';
import mongoose from 'mongoose';
import { Worker } from 'bullmq';
import logger from './utils/logger.js';

// --- SERVICE & DEPENDENCY IMPORTS ---
import { processPredictionPipeline, initializeThirdEye } from './thirdEye/thirdeye.orchestrator.js'; 
import clients from './config/clients.js';
import { SynthesizerBoss } from './services/synthesizer/SynthesizerBoss.js'; // <<< NEW IMPORT

// --- CONFIGURATION ---
const MONGO_URI = process.env.MONGO_URI;
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

/**
 * Main function to initialize and start the worker process.
 */
async function main() {
    try {
        await mongoose.connect(MONGO_URI);
        logger.info('[Worker] MongoDB connection established.');

        logger.info('[Worker] Initializing core cognitive services for worker...');
        
        // 1. Create the worker's own, master instance of SynthesizerBoss.
        const synthesizer = new SynthesizerBoss({ clients });
        
        // 2. Inject the dependencies into the ThirdEye orchestrator.
        initializeThirdEye({ clients, synthesizer });

        // 3. Now that all services are initialized, create and start the worker.
        logger.info(`[Worker] Creating worker for 'thirdEyeQueue', connecting to Redis...`);
        const worker = new Worker('thirdEyeQueue', async job => {
            if (job.name === 'process-prediction') {
                await processPredictionPipeline(job.data.reportId);
            }
        }, { 
            connection: REDIS_URL,
        });

        // 4. Set up event listeners for robust monitoring.
        worker.on('ready', () => logger.info('[Worker] Worker is ready and successfully connected to Redis.'));
        worker.on('completed', job => logger.info(`[Worker] Job ${job.id} has completed successfully.`));
        worker.on('failed', (job, err) => logger.error(`[Worker] Job ${job.id} has failed: ${err.message}`, { stack: err.stack }));
        worker.on('error', err => logger.error('[Worker] A critical worker error occurred:', err));
        
        console.log("--> ThirdEye Worker is running and waiting for jobs. <--");

    } catch (error) {
        logger.error('[Worker] A critical error occurred during worker startup:', error);
        process.exit(1);
    }
}

main();