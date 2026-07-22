// backend/src/utils/fileUtils.js
import fs from 'fs/promises';
import path from 'path';
import logger from './logger.js';

const PROJECT_ROOT = path.resolve(process.cwd());

export async function applyFileOperations(steps) {
    if (!Array.isArray(steps)) {
        throw new Error('Invalid input: steps must be an array.');
    }

    for (const step of steps) {
        // Basic validation for each step
        if (!step.operation || !step.filePath) {
            logger.warn('Skipping invalid step:', step);
            continue;
        }

        // IMPORTANT: Prevent path traversal attacks (../)
        if (step.filePath.includes('..')) {
            logger.error(`[fileUtils] DANGEROUS PATH DETECTED. SKIPPING: ${step.filePath}`);
            continue;
        }
        
        // Construct the full, safe path
        const absoluteFilePath = path.join(PROJECT_ROOT, step.filePath);
        const directory = path.dirname(absoluteFilePath);

        try {
            logger.info(`[fileUtils] Executing: ${step.operation.toUpperCase()} on ${step.filePath}`);

            // Ensure the directory exists before writing/creating
            await fs.mkdir(directory, { recursive: true });

            switch (step.operation) {
                case 'create':
                case 'modify':
                    await fs.writeFile(absoluteFilePath, step.content, 'utf8');
                    break;
                case 'delete':
                    await fs.unlink(absoluteFilePath);
                    break;
                default:
                    logger.warn(`[fileUtils] Unknown operation "${step.operation}". Skipping.`);
            }
        } catch (err) {
            logger.error(`[fileUtils] FAILED to execute operation "${step.operation}" on "${absoluteFilePath}": ${err.message}`);
            // Depending on desired behavior, you might want to stop or continue.
            // For now, we'll log the error and continue with the next step.
        }
    }
    logger.info('[fileUtils] All file operations processed.');
}