// quantix/proofKernelLean.js

import { leanExecutor } from '../services/leanExecutorService.js';

class ProofKernelLean {
  constructor(logger = console) {
    this.logger = logger;
  }

  async verify(proofObject) {
    this.logger.info(`[ProofKernelLean] Verifying proof from solver: ${proofObject.solver}`);
    
    // --- THIS IS THE FIX ---
    // Read the code directly from the ProofObject's getCode() method.
    const leanCode = proofObject.getCode();

    if (!leanCode || typeof leanCode !== 'string' || leanCode.trim() === '') {
        this.logger.error(`[ProofKernelLean] Verification FAILED for ${proofObject.solver}: ProofObject contains no code.`);
        return { verified: false, message: 'Proof object is empty.' };
    }

    const result = await leanExecutor.verify(leanCode);

    if (result.verified) {
      this.logger.info(`[ProofKernelLean] Verification SUCCESSFUL for ${proofObject.solver}`);
      return { verified: true, message: 'Lean code compiled successfully.' };
    } else {
      this.logger.error(`[ProofKernelLean] Verification FAILED for ${proofObject.solver}: ${result.error}`);
      return { verified: false, message: 'Lean compilation failed.', details: result.error };
    }
  }
}

export function createLeanKernel(logger) {
  return new ProofKernelLean(logger);
}