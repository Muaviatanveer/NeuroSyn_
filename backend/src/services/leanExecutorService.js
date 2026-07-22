import { exec } from 'child_process';
import { writeFile, mkdtemp, rm } from 'fs/promises';
import path from 'path';
import os from 'os';

class LeanExecutorService {
  async verify(leanCode) {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'lean-proof-'));
    const filePath = path.join(tempDir, 'proof.lean');
    await writeFile(filePath, leanCode);

    // Command to run the Lean verifier inside the Docker container
    const command = `docker run --rm -v ${tempDir}:/proof_sandbox lean-verifier:latest lean /proof_sandbox/proof.lean`;

    return new Promise((resolve) => {
      exec(command, (error, stdout, stderr) => {
        rm(tempDir, { recursive: true, force: true }); // Cleanup
        if (error) {
          // Lean found an error, the proof is INVALID
          resolve({ verified: false, error: stderr || stdout });
        } else {
          // Exit code 0 means success, the proof is VALID
          resolve({ verified: true, output: stdout });
        }
      });
    });
  }
}
export const leanExecutor = new LeanExecutorService();