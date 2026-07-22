// src/services/agents/computational/ComputationalAgent.js

import { BaseAgent } from '../../baseAgent.js';
import { executeCodeInContainer } from '../../codeExecutorService.js'; // Import the function directly
import logger from '../../../utils/logger.js';

export class ComputationalAgent extends BaseAgent {
    constructor({ clients }) {
        super({
            name: 'ComputationalAgent',
            // --- This is the formal contract ---
            capabilities: {
                'computational_execution': {
                    task: 'computational_execution',
                    schema: {
                        language: { type: 'string', required: true },
                        code: { type: 'string', required: true },
                    }
                }
            },
            clients,
            type: "Tool" // This is a tool-based agent, not a thinker
        });
    }

    async think({ language, code }) {
        if (!language || !code) {
            throw new Error("ComputationalAgent requires both 'language' and 'code' parameters.");
        }
        logger.info(`[${this.name}] Executing ${language} code...`);

        const result = await executeCodeInContainer(language, code);

        // --- Standardize the output ---
        // The cognitive loop expects a 'content' field.
        let content;
        if (result.exitCode === 0 && result.output) {
            content = result.output;
        } else {
            // If there's an error, make it the primary content for debugging.
            content = `Execution failed with exit code ${result.exitCode}.\nERROR:\n${result.error}\nOUTPUT:\n${result.output}`;
        }
        
        return {
            content: content.trim(),
            exitCode: result.exitCode,
            stderr: result.error.trim(),
            stdout: result.output.trim()
        };
    }
}