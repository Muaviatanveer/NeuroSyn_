// // /services/quantumVerifier.js (FIXED)

// import { BaseAgent } from './baseAgent.js';
// import logger from '../utils/logger.js';
// import Docker from 'dockerode';
// import fs from 'fs-extra';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import { v4 as uuidv4 } from 'uuid';
// import { ESLint } from 'eslint';

// // --- THIS IS THE FIX ---
// import AgentRegistry from './agentRegistry.js'; 
// // --- END OF FIX ---


// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// // Define non-executable languages that should be skipped
// const NON_EXECUTABLE_LANGUAGES = ['pseudocode', 'plaintext', 'markdown', 'md', 'html', 'css', 'latex', 'LaTex', 'json', '.env', 'env'];

// export class QuantumVerifier extends BaseAgent {
//     constructor({ clients }) {
//         super({
//             name: 'QuantumVerifier-v2',
//             capabilities: ['code_verification', 'fuzz_testing', 'static_analysis'],
//             clients: clients,
//             tags: ['verification', 'security'],
//             type: 'VerifierAgent'
//         });
//         this.docker = new Docker({ socketPath: '/var/run/docker.sock' });

//         this.eslint = new ESLint({
//             overrideConfigFile: null,
//             overrideConfig: {
//                 env: { browser: true, es2021: true, node: true },
//                 extends: ['eslint:recommended'],
//                 parserOptions: {
//                     ecmaVersion: 'latest',
//                     sourceType: 'module'
//                 }
//             }
//         });
//     }

//     async think({ code, language, fuzz = false }) {
//         if (!code?.trim()) {
//             return { success: true, reason: 'No code provided.', output: null, errors: null };
//         }

//         const normalizedLang = language.trim().toLowerCase().replace('/', '');

//         if (NON_EXECUTABLE_LANGUAGES.includes(normalizedLang)) {
//             logger.info(`[QuantumVerifier] Skipping verification for non-executable language: ${language}`);
//             return {
//                 success: true,
//                 reason: `Verification skipped for non-executable language: ${language}.`,
//                 output: 'No output (verification skipped).',
//                 errors: null
//             };
//         }

//         logger.info(`[QuantumVerifier] Verifying ${language} code...`);

//         const singleRunResult = await this._runInSandbox({ code, language });
//         let redundantReasoning = null;
//         if (!singleRunResult.success && singleRunResult.errors) {
//             logger.warn('[QuantumVerifier] Sandbox execution failed. Engaging DeepSeek for redundant reasoning.');
//             try {
//                 redundantReasoning = await this._getReasoningForFailure({
//                     code,
//                     language,
//                     errors: singleRunResult.errors,
//                 });
//             } catch (reasoningError) {
//                 logger.error(`[QuantumVerifier] DeepSeek reasoning process failed: ${reasoningError.message}`);
//                 redundantReasoning = "Failure analysis by secondary agent could not be completed.";
//             }
//         } 
//         let fuzzResults = { success: true, failures: [] };
//         if (fuzz) {
//             logger.info(`[QuantumVerifier] Performing fuzz testing...`);
//             fuzzResults = await this._runFuzzTests({ code, language });
//         }

//          const pluginResults = await this._runValidatorPlugins({ code, language });

//         const overallSuccess =
//             singleRunResult.success &&
//             fuzzResults.success &&
//             pluginResults.success;

//         const errorParts = [
//             singleRunResult.errors,
//             fuzzResults.failures.join('\n'),
//             pluginResults.errors
//         ];
//         if (redundantReasoning) {
//             errorParts.push(`--- DeepSeek Failure Analysis ---\n${redundantReasoning}`);
//         }

//         const allErrors = errorParts.filter(Boolean).join('\n---\n');

//         logger.info(`[QuantumVerifier] Final verification status: ${overallSuccess ? 'Success' : 'Failure'}`);

//         return {
//             success: overallSuccess,
//             code,
//             language,
//             output: singleRunResult.output,
//             errors: allErrors || null
//         };
//     }
    
//     async _getReasoningForFailure({ code, language, errors }) {
//         const deepSeekAgent = AgentRegistry.getAgent('DeepSeekThinker-v1');
//         if (!deepSeekAgent) {
//             logger.warn('[QuantumVerifier] DeepSeekThinker-v1 not found or inactive. Skipping failure analysis.');
//             return null;
//         }

//         const analysisPrompt = `
// You are an expert code debugger. The following code failed to execute in a sandboxed environment. Your task is to provide a concise hypothesis for why it failed, based on the code and the error logs.

// **Language:**
// ${language}

// **Code That Failed:**
// \`\`\`${language}
// ${code}
// \`\`\`

// **Error Log:**
// \`\`\`
// ${errors}
// \`\`\`

// **Instructions:**
// Analyze the code and error log. Provide a single, brief paragraph explaining the most probable root cause of the failure. DO NOT provide a fix or corrected code. Just the analysis.
// `;
        
//         const response = await deepSeekAgent.think({ prompt: analysisPrompt });
        
//         return response?.content || 'Analysis produced no output.';
//     }

//     async _runInSandbox({ code, language, inputFileContent = null }) {
//         const tempDir = path.join(__dirname, 'temp', uuidv4());
//         await fs.ensureDir(tempDir);

//         const { imageName, scriptFile, command } = this._getLanguageConfig(language);
//         const scriptPath = path.join(tempDir, scriptFile);
//         await fs.writeFile(scriptPath, code);
//         if (inputFileContent) {
//             await fs.writeFile(path.join(tempDir, 'input.txt'), inputFileContent);
//         }

//         try {
//             const [container] = await this.docker.run(imageName, command, null, {
//                 HostConfig: { Binds: [`${tempDir}:/app`] },
//                 Tty: false
//             });

//             const logStream = await container.logs({ stdout: true, stderr: true });

//             return new Promise((resolve) => {
//                 let StdOut = '';
//                 let StdErr = '';
//                 container.modem.demuxStream(
//                     logStream,
//                     { write: (data) => StdOut += data.toString() },
//                     { write: (data) => StdErr += data.toString() }
//                 );

//                 logStream.on('end', () => {
//                     if (StdErr) {
//                         resolve({ success: false, output: StdOut, errors: StdErr });
//                     } else {
//                         resolve({ success: true, output: StdOut, errors: null });
//                     }
//                 });
//             });

//         } catch (error) {
//             return {
//                 success: false,
//                 output: null,
//                 errors: `Sandbox execution failed: ${error.message}`
//             };
//         } finally {
//             await fs.remove(tempDir);
//         }
//     }

//     async _runFuzzTests({ code, language }) {
//         const fuzzCases = ["", "1000000", "null", "!@#$%^&*()"];
//         const failures = [];

//         for (const testCase of fuzzCases) {
//             const fuzzCode =
//                 language.toLowerCase() === 'python'
//                     ? `import sys\nsys.stdin = open('input.txt', 'r')\n${code}`
//                     : code;

//             const result = await this._runInSandbox({
//                 code: fuzzCode,
//                 language,
//                 inputFileContent: testCase
//             });

//             if (!result.success) {
//                 failures.push(`Fuzz case failed with input "${testCase}": ${result.errors}`);
//             }
//         }

//         return {
//             success: failures.length === 0,
//             failures
//         };
//     }

//     async _runValidatorPlugins({ code, language }) {
//         logger.info('[QuantumVerifier] Running validator plugins...');

//         if (language.toLowerCase() === 'javascript') {
//             try {
//                 const lintResults = await this.eslint.lintText(code);
//                 const formatter = await this.eslint.loadFormatter('stylish');
//                 const resultText = await formatter.format(lintResults);

//                 const hasErrors = lintResults.some(r => r.errorCount > 0);
//                 if (hasErrors) {
//                     logger.warn('[QuantumVerifier] ESLint found issues.');
//                     return {
//                         success: false,
//                         errors: `ESLint Validation Failed:\n${resultText}`
//                     };
//                 }

//                 logger.info('[QuantumVerifier] ESLint passed.');
//                 return { success: true, errors: null };
//             } catch (error) {
//                 logger.error(`[QuantumVerifier] ESLint plugin error: ${error.message}`);
//                 return {
//                     success: false,
//                     errors: `ESLint validator plugin failed: ${error.message}`
//                 };
//             }
//         }

//         return { success: true, errors: null };
//     }

//     _getLanguageConfig(language) {
//         switch (language.toLowerCase()) {
//             case 'python':
//                 return {
//                     imageName: 'python:3.9-slim',
//                     scriptFile: 'script.py',
//                     command: ['python', '/app/script.py']
//                 };
//             case 'javascript':
//                 return {
//                     imageName: 'node:18-alpine',
//                     scriptFile: 'script.js',
//                     command: ['node', '/app/script.js']
//                 };
//             case 'jsx':
//                 return {
//                     imageName: 'node:18-babel',
//                     scriptFile: 'script.jsx',
//                     command: ['babel-node', '/app/script.jsx']
//                 };
//             default:
//                 throw new Error(`Unsupported language for verifier: ${language}`);
//         }
//     }
// }

// export default QuantumVerifier;
// /services/quantumVerifier.js (ENHANCED)
// /services/quantumVerifier.js (BUG FIXED & RECONFIGURED)

import { BaseAgent } from './baseAgent.js';
import logger from '../utils/logger.js';
import Docker from 'dockerode';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { ESLint } from 'eslint';
import stream from 'stream';
import AgentRegistry from './agentRegistry.js'; 

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NON_EXECUTABLE_LANGUAGES = ['pseudocode', 'plaintext', 'markdown', 'md', 'html', 'css', 'latex', 'LaTex', 'json', '.env', 'env'];

export class QuantumVerifier extends BaseAgent {
    constructor({ clients }) {
        super({
            name: 'QuantumVerifier-v2',
            capabilities: ['code_verification', 'fuzz_testing', 'static_analysis'],
            clients: clients,
            tags: ['verification', 'security'],
            type: 'VerifierAgent'
        });
        try {
            this.docker = new Docker(); 
            logger.info('[QuantumVerifier] Docker client initialized successfully.');
        } catch (error) {
            this.docker = null;
            logger.error(`[QuantumVerifier] CRITICAL: Failed to initialize Docker client. Sandboxing will be disabled. Error: ${error.message}`);
        }
        
        this.eslint = new ESLint({
            overrideConfigFile: null,
            overrideConfig: {
                env: { browser: true, es2021: true, node: true },
                extends: ['eslint:recommended'],
                parserOptions: {
                    ecmaVersion: 'latest',
                    sourceType: 'module'
                }
            }
        });
    }

    // The method signature is updated to accept a single 'input' object
    async think(input) {
        // --- BUG FIX: Input validation and normalization ---
        // This defensive block prevents crashes from malformed input objects.
        let code, language, fuzz;
        if (typeof input === 'object' && input !== null) {
            code = input.code ?? '';
            language = input.language ?? 'plaintext'; // Default to a safe, non-executable language
            fuzz = input.fuzz ?? false;
        } else {
            // If input is not a valid object, we cannot proceed.
            logger.error(`[QuantumVerifier] Received invalid input type: ${typeof input}. Cannot verify.`);
            return {
                success: false,
                reason: 'Invalid input format. Verifier expects an object like { code, language }.',
                errors: 'A fatal error occurred: The input provided to the verifier was malformed.'
            };
        }
        // --- END BUG FIX ---
        
        if (!code.trim()) {
            return { success: true, reason: 'No code provided.', output: null, errors: null };
        }
        
        if (!this.docker) {
             logger.error('[QuantumVerifier] Docker is not available. Skipping sandbox execution.');
             return {
                 success: false,
                 reason: 'Docker client is not available, cannot run verification.',
                 output: null,
                 errors: 'A fatal error occurred: The Docker client could not be initialized. Code execution in a sandbox is impossible.'
             };
        }
        
        const normalizedLang = language.trim().toLowerCase().replace('/', '');
        if (NON_EXECUTABLE_LANGUAGES.includes(normalizedLang)) {
            logger.info(`[QuantumVerifier] Skipping verification for non-executable language: ${language}`);
            return {
                success: true,
                reason: `Verification skipped for non-executable language: ${language}.`,
                output: 'No output (verification skipped).',
                errors: null
            };
        }

        logger.info(`[QuantumVerifier] Verifying ${language} code...`);

        const singleRunResult = await this._runInSandbox({ code, language });
        let redundantReasoning = null;
        if (!singleRunResult.success && singleRunResult.errors) {
            logger.warn('[QuantumVerifier] Sandbox execution failed. Engaging DeepSeek for redundant reasoning.');
            try {
                redundantReasoning = await this._getReasoningForFailure({
                    code,
                    language,
                    errors: singleRunResult.errors,
                });
            } catch (reasoningError) {
                logger.error(`[QuantumVerifier] DeepSeek reasoning process failed: ${reasoningError.message}`);
                redundantReasoning = "Failure analysis by secondary agent could not be completed.";
            }
        } 
        let fuzzResults = { success: true, failures: [] };
        if (fuzz) {
            logger.info(`[QuantumVerifier] Performing fuzz testing...`);
            fuzzResults = await this._runFuzzTests({ code, language });
        }

         const pluginResults = await this._runValidatorPlugins({ code, language });

        const overallSuccess =
            singleRunResult.success &&
            fuzzResults.success &&
            pluginResults.success;

        const errorParts = [
            singleRunResult.errors,
            fuzzResults.failures.join('\n'),
            pluginResults.errors
        ];
        if (redundantReasoning) {
            errorParts.push(`--- DeepSeek Failure Analysis ---\n${redundantReasoning}`);
        }

        const allErrors = errorParts.filter(Boolean).join('\n---\n');
        logger.info(`[QuantumVerifier] Final verification status: ${overallSuccess ? 'Success' : 'Failure'}`);

        return {
            success: overallSuccess,
            code,
            language,
            output: singleRunResult.output,
            errors: allErrors || null
        };
    }
    
    async _getReasoningForFailure({ code, language, errors }) {
        // This function's logic is sound and remains unchanged.
        const deepSeekAgent = AgentRegistry.getAgent('DeepSeekThinker-v1');
        if (!deepSeekAgent) {
            logger.warn('[QuantumVerifier] DeepSeekThinker-v1 not found or inactive. Skipping failure analysis.');
            return null;
        }
        const analysisPrompt = `You are an expert code debugger. The following code failed to execute in a sandboxed environment. Your task is to provide a concise hypothesis for why it failed, based on the code and the error logs.

**Language:**
${language}

**Code That Failed:**
\`\`\`${language}
${code}
\`\`\`

**Error Log:**
\`\`\`
${errors}
\`\`\`

**Instructions:**
Analyze the code and error log. Provide a single, brief paragraph explaining the most probable root cause of the failure. DO NOT provide a fix or corrected code. Just the analysis.`;
        
        const response = await deepSeekAgent.think({ prompt: analysisPrompt });
        return response?.content || 'Analysis produced no output.';
    }

    async _runInSandbox({ code, language, inputFileContent = null }) {
        const tempDir = path.join(__dirname, 'temp', uuidv4());
        let container = null;

        try {
            // 1. Setup the temporary directory and files
            await fs.ensureDir(tempDir);
            const { imageName, command } = this._getLanguageConfig(language, code);
            const scriptFile = command.find(c => c.endsWith('.py') || c.endsWith('.js')).split('/').pop();
            const scriptPath = path.join(tempDir, scriptFile);
            await fs.writeFile(scriptPath, code);

            if (inputFileContent) {
                await fs.writeFile(path.join(tempDir, 'input.txt'), inputFileContent);
            }
            
            // 2. Pull the Docker image if it's not present
            logger.info(`[QuantumVerifier] Ensuring Docker image: ${imageName}`);
            await new Promise((resolve, reject) => {
                this.docker.pull(imageName, (err, pullStream) => {
                    if (err) return reject(err);
                    this.docker.modem.followProgress(pullStream, (err, res) => err ? reject(err) : resolve(res));
                });
            });

            // 3. Create and Start the container
            container = await this.docker.createContainer({
                Image: imageName,
                Cmd: command,
                HostConfig: {
                    Binds: [`${tempDir}:/app`], // Mount the temp directory
                    Memory: 256 * 1024 * 1024,   // Limit memory to 256MB
                    CpuShares: 512,            // Limit CPU usage
                },
                Tty: false,
                WorkingDir: '/app',
                AttachStdout: true,
                AttachStderr: true,
            });

            await container.start();

            // 4. Wait for the container to finish, with a timeout
            const executionPromise = container.wait({ 'condition': 'not-running' });
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Container execution timed out after 15 seconds.')), 15000));
            const waitResult = await Promise.race([executionPromise, timeoutPromise]);
            const statusCode = waitResult.StatusCode;

            // 5. AFTER it's finished, get the logs
            const logBuffer = await container.logs({ stdout: true, stderr: true });

            // 6. Decode and separate the logs
            let stdoutData = '';
            let stderrData = '';

            // Docker multiplexes streams. We need a simple parser to separate them.
            // Header format: [STREAM_TYPE, 0, 0, 0, SIZE, SIZE, SIZE, SIZE]
            let offset = 0;
            while (offset < logBuffer.length) {
                const streamType = logBuffer[offset];
                const length = logBuffer.readUInt32BE(offset + 4);
                offset += 8;
                const chunk = logBuffer.slice(offset, offset + length);
                offset += length;

                if (streamType === 1) { // stdout
                    stdoutData += chunk.toString('utf8');
                } else if (streamType === 2) { // stderr
                    stderrData += chunk.toString('utf8');
                }
            }
            
            const hasError = statusCode !== 0 || stderrData.length > 0;

            return {
                success: !hasError,
                output: stdoutData,
                errors: hasError ? `Execution Error (Exit Code ${statusCode}):\n${stderrData || stdoutData}` : null,
            };

        } catch (error) {
            let detailedError = `Sandbox execution failed: ${error.message}`;
            if (error.statusCode === 404) {
                 detailedError = `Docker Image Not Found: The image specified in the config could not be pulled.`;
            } else if (error.message.includes('timed out')) {
                detailedError = 'Execution Timeout: The code took too long to run or was unresponsive.';
            }
            logger.error(`[QuantumVerifier] ${detailedError}`);
            return { success: false, output: null, errors: detailedError };
        } finally {
            if (container) {
                try { await container.remove({ force: true }); } 
                catch (rmErr) { /* Ignore cleanup errors */ }
            }
            await fs.remove(tempDir);
        }
    }
    async _runFuzzTests({ code, language }) {
        // This function's logic is sound and remains unchanged.
        const fuzzCases = ["", "1000000", "null", "!@#$%^&*()"];
        const failures = [];
        for (const testCase of fuzzCases) {
            const fuzzCode = language.toLowerCase() === 'python' ? `import sys\nsys.stdin = open('input.txt', 'r')\n${code}` : code;
            const result = await this._runInSandbox({ code: fuzzCode, language, inputFileContent: testCase });
            if (!result.success) failures.push(`Fuzz case failed with input "${testCase}": ${result.errors}`);
        }
        return { success: failures.length === 0, failures };
    }

    async _runValidatorPlugins({ code, language }) {
        // This function's logic is sound and remains unchanged.
        logger.info('[QuantumVerifier] Running validator plugins...');
        if (language.toLowerCase() === 'javascript') {
            try {
                const lintResults = await this.eslint.lintText(code);
                const formatter = await this.eslint.loadFormatter('stylish');
                const resultText = await formatter.format(lintResults);
                const hasErrors = lintResults.some(r => r.errorCount > 0);
                if (hasErrors) {
                    logger.warn('[QuantumVerifier] ESLint found issues.');
                    return { success: false, errors: `ESLint Validation Failed:\n${resultText}` };
                }
                logger.info('[QuantumVerifier] ESLint passed.');
                return { success: true, errors: null };
            } catch (error) {
                logger.error(`[QuantumVerifier] ESLint plugin error: ${error.message}`);
                return { success: false, errors: `ESLint validator plugin failed: ${error.message}` };
            }
        }
        return { success: true, errors: null };
    }
    
    /**
     * --- CONFIGURATION FIX: Use standard, public Docker images ---
     * This now uses well-known public images to avoid the 404 error.
     * It also dynamically adds commands to install common libraries if they are detected in the code.
     * @private
     */
    _getLanguageConfig(language, code) {
        const lowerLang = language.toLowerCase();
        let installCmds = '';

        if (lowerLang === 'python') {
            const libraries = {
                'pandas': /import pandas/g,
                'numpy': /import numpy/g,
                'matplotlib': /import matplotlib/g,
                'scipy': /import scipy/g,
                'vaderSentiment': /from nltk\.sentiment\.vader/g // For VADER
            };
            const needed = Object.keys(libraries).filter(lib => libraries[lib].test(code));
            if (needed.length > 0) {
                installCmds = `pip install --no-cache-dir ${needed.join(' ')} &&`;
            }
            return {
                imageName: 'python:3.9-slim',
                command: ['/bin/sh', '-c', `${installCmds} python /app/script.py`]
            };
        }

        if (lowerLang === 'javascript' || lowerLang === 'jsx') {
            // Can be extended with npm install commands if needed
            return {
                imageName: 'node:18-alpine',
                command: ['node', '/app/script.js']
            };
        }
        
        throw new Error(`Unsupported language for verifier: ${language}`);
    }
}

export default QuantumVerifier; 