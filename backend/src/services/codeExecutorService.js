// services/codeExecutorService.js

// --- CHANGE 1: Convert all 'require' statements to 'import' ---
import Docker from 'dockerode';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import stream from 'stream';

const docker = new Docker(); // Connects to Docker daemon via local socket

const EXECUTION_TIMEOUT_S = 15;

/**
 * Configuration for each supported language's execution environment.
 */
const EXECUTION_CONFIG = {
    python: {
        image: 'python-ml',
        filename: 'main.py',
        command: (filename, installPkgs) => {
            const installCmd = installPkgs.length > 0
                ? `pip install --no-cache-dir --upgrade pip && pip install --no-cache-dir ${installPkgs.join(' ')} &&`
                : '';
            return ['sh', '-c', `${installCmd} python3 /app/${filename}`];
        }
    },
    javascript: {
        image: 'node:20-slim',
        filename: 'index.js',
        command: (filename) => ['node', `/app/${filename}`],
    },
    java: {
        image: 'openjdk:17-slim',
        filename: 'Main.java',
        command: (filename) => ['sh', '-c', `javac /app/${filename} && java -cp /app Main`],
    }
};

/**
 * Executes user-provided code in a secure, isolated Docker container.
 * @param {string} language - The programming language ('python', 'javascript', 'java').
 * @param {string} code - The code to execute.
 * @param {string[]} [installPkgs=[]] - An array of packages to install (for Python).
 * @returns {Promise<{output: string, error: string, exitCode: number}>} - The execution result.
 */
// --- CHANGE 2: Add the 'export' keyword to make this a named export. ---
export class CodeExecutor {
  static async run(language, code, installPkgs = []) {
    return executeCodeInContainer(language, code, installPkgs);
  }
}

export async function executeCodeInContainer(language, code, installPkgs = []) {
    if (!EXECUTION_CONFIG[language]) {
        throw new Error(`Language '${language}' is not supported for execution.`);
    }

    const config = EXECUTION_CONFIG[language];
    
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'neurosyn-exec-'));
    const codeFilePath = path.join(tempDir, config.filename);

    if (language === 'java') {
        code = code.replace(/public\s+class\s+\w+/, 'public class Main');
    }

    await fs.writeFile(codeFilePath, code);

    let output = '';
    let error = '';
    let container = null;
    let exitCode = -1;

    try {
        await pullImage(config.image);

        container = await docker.createContainer({
            Image: config.image,
            Cmd: config.command(config.filename, installPkgs),
            Tty: false,
            AttachStdout: true,
            AttachStderr: true,
            HostConfig: {
                Binds: [`${tempDir}:/app`],
                AutoRemove: true,
                Memory: 256 * 1024 * 1024,
                CpuQuota: 50000,
                CpuPeriod: 100000,
            },
            NetworkingConfig: {
                EndpointsConfig: {
                    neurosyn_network: {}
                }
            }
        });

        const dockerStream  = await container.attach({ stream: true, stdout: true, stderr: true });
        
        const outputStream = new stream.PassThrough();
        outputStream.on('data', chunk => output += chunk.toString('utf-8'));

        const errorStream = new stream.PassThrough();
        errorStream.on('data', chunk => error += chunk.toString('utf-8'));
        
        container.modem.demuxStream(dockerStream, outputStream, errorStream);

        await container.start();

        const timeout = setTimeout(async () => {
            try {
                if (container) await container.stop();
                error += `\n--- Execution timed out after ${EXECUTION_TIMEOUT_S} seconds ---`;
            } catch (err) { /* Ignore errors if container already stopped */ }
        }, EXECUTION_TIMEOUT_S * 1000);

        const result = await container.wait();
        clearTimeout(timeout);
        exitCode = result.StatusCode;

    } catch (err) {
        console.error('Docker execution error:', err);
        error += `\n--- System Error: Failed to execute code. ${err.message} ---`;
        exitCode = -1;
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }

    return { output, error, exitCode };
}

// This is a helper function only used within this file, so it does not need to be exported.
async function pullImage(imageName) {
    const images = await docker.listImages({ filters: { reference: [imageName] } });
    if (images.length === 0) {
        console.log(`Pulling Docker image: ${imageName}...`);
        return new Promise((resolve, reject) => {
            docker.pull(imageName, (err, stream) => {
                if (err) return reject(err);
                docker.modem.followProgress(stream, (err, res) => err ? reject(err) : resolve(res));
            });
        });
    }
}

// --- CHANGE 3: Remove the old CommonJS export ---
// module.exports = { executeCodeInContainer };