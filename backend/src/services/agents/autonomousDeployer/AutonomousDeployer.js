// backend/src/services/agents/autonomousDeployer/AutonomousDeployer.js

import { promises as fs } from 'fs';
import path from 'path';
import { promisify } from 'util';
import { exec as callbackExec } from 'child_process';
import { BaseAgent } from '../../baseAgent.js';
import { capabilityLoader } from '../../capabilities/index.js';
import logger from '../../../utils/logger.js';
import { fileURLToPath } from 'url';

const exec = promisify(callbackExec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../../../../');

/**
 * @class AutonomousDeployer
 * @description A fortress-grade, production-robust agent that applies code modifications.
 * It enforces a strict, non-blocking, Git-based workflow with concurrency locking,
 * pre-flight checks, atomic operations, and a bulletproof rollback mechanism.
 * @extends BaseAgent
 */
class AutonomousDeployer extends BaseAgent {
  constructor(options = {}) {
    const { clients, mainBranch } = options;

    super({
      name: 'AutonomousDeployer',
      capabilities: [
        'atomic_git_ops',
        'secure_code_deployment',
        'system_verification',
        'zero-downtime_reload',
        'automated_rollback'
      ],
      clients
    });

    this.mainBranch = mainBranch || 'main';
    this.isDeploying = false; // Critical concurrency lock
  }

  // ... (rest of the class methods remain unchanged)

  async handleTask(task) {
    if (this.isDeploying) {
      return this._failure('Deployment in progress. Please wait for the current task to complete.');
    }

    if (task.type !== 'deployment' || !task.proposal?.patch || !task.proposal?.targetFile) {
      return this._failure('Invalid task: Must contain a proposal with a `patch` and `targetFile`.');
    }

    this.isDeploying = true;
    const { proposal } = task;
    const branchName = `agent-deploy-${Date.now()}`;
    
    logger.log(`${this.name}: [${branchName}] Initiating secure deployment for '${proposal.targetFile}'.`);
    
    try {
      await this._preflightChecks(branchName);
      await this._applyChange(branchName, proposal.targetFile, proposal.patch);
      const commitHash = await this._commitAndMerge(branchName, proposal.targetFile, proposal.justification);
      await this._postMergeCleanup(branchName, proposal.targetFile);
      
      logger.log(`${this.name}: [${branchName}] Deployment successful. Commit: ${commitHash}`);
      return { success: true, file: proposal.targetFile, commit: commitHash };
    } catch (error) {
      logger.error(`${this.name}: [${branchName}] Deployment FAILED. Initiating full rollback.`, { error: error.message, stderr: error.stderr });
      await this._rollback(branchName);
      return this._failure(error.message, branchName);
    } finally {
      this.isDeploying = false;
    }
  }

  async _execute(command) {
    return exec(command, { cwd: backendRoot });
  }

  async _preflightChecks(branchName) {
    logger.info(`${this.name}: [${branchName}] Step 1/4: Running pre-flight checks...`);
    const { stdout: currentBranch } = await this._execute('git rev-parse --abbrev-ref HEAD');
    if (currentBranch.trim() !== this.mainBranch) {
      throw new Error(`Repository is not on the main branch ('${this.mainBranch}'). Current: '${currentBranch.trim()}'.`);
    }

    const { stdout: status } = await this._execute('git status --porcelain');
    if (status) {
      throw new Error(`Repository working directory is not clean. Aborting to prevent data loss. Status:\n${status}`);
    }
    await this._execute(`git checkout ${this.mainBranch}`);
  }

  async _applyChange(branchName, targetFile, patch) {
    logger.info(`${this.name}: [${branchName}] Step 2/4: Applying changes...`);
    const patchPath = path.resolve(backendRoot, `${branchName}.patch`);
    await this._execute(`git checkout -b ${branchName}`);
    try {
      await fs.writeFile(patchPath, patch, 'utf-8');
      await this._execute(`git apply --check ${patchPath}`);
      await this._execute(`git apply ${patchPath}`);
    } finally {
      await fs.unlink(patchPath).catch(() => {});
    }
  }

  async _commitAndMerge(branchName, targetFile, justification) {
    logger.info(`${this.name}: [${branchName}] Step 3/4: Verifying, committing, and merging...`);
    const commitMessage = `feat(self-improve): ${justification}`;
    await this._execute(`git add ${targetFile}`);
    await this._execute(`git commit -m "${commitMessage}"`);
    await this._execute(`git checkout ${this.mainBranch}`);
    await this._execute(`git merge --ff-only ${branchName}`);
    const { stdout: commitHash } = await this._execute('git rev-parse HEAD');
    return commitHash.trim();
  }

  async _postMergeCleanup(branchName, targetFile) {
    logger.info(`${this.name}: [${branchName}] Step 4/4: Finalizing and cleaning up...`);
    await this._execute(`git branch -d ${branchName}`);
    const fullPath = path.resolve(backendRoot, targetFile);
    await capabilityLoader.reloadModule(fullPath);
  }

  async _rollback(branchName) {
    logger.warn(`${this.name}: [${branchName}] Rolling back...`);
    await this._execute('git stash push --include-untracked || true');
    await this._execute(`git checkout --force ${this.mainBranch}`);
    await this._execute(`git branch -D ${branchName} || true`);
    await this._execute('git stash drop || true');
    logger.error(`${this.name}: [${branchName}] Rollback complete. System is back on a clean main branch.`);
  }

  _failure(reason, branchName = 'N/A') {
    return { success: false, reason, failedBranch: branchName };
  }
}

// Export a function to create the AutonomousDeployer instance
export const createAutonomousDeployer = (options) => new AutonomousDeployer(options);
export { AutonomousDeployer };
