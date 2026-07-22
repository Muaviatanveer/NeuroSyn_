// src/services/reasoning_engine/workspaceManager.js

/**
 * @file Manages the lifecycle and state of all active hypothesis workspaces.
 * A workspace is a dedicated in-memory container that tracks all information
 * related to the exploration of a single hypothesis, including its plan,
 * executed tasks, gathered evidence, and evolving confidence.
 */

import logger from '../../utils/logger.js';

export class WorkspaceManager {
  constructor() {
    /**
     * The main store for all workspaces, using a Map for efficient lookups.
     * @type {Map<string, object>}
     * @private
     */
    this.workspaces = new Map();
  }

  /**
   * Creates initial workspaces for a given set of hypotheses.
   * @param {Array<object>} hypotheses - The array of hypothesis objects from the HypothesisGenerator.
   */
  initializeWorkspaces(hypotheses) {
    this.workspaces.clear(); // Clear any previous session data
    for (const hypothesis of hypotheses) {
      const workspace = {
        id: hypothesis.id,
        hypothesis: hypothesis, // The static, original hypothesis
        status: 'active',       // 'active', 'pruned', 'converged'
        confidence: hypothesis.initial_confidence,
        
        // Evolving state
        tasks: [],              // Log of all decomposed and executed tasks
        evidence: [],           // List of concrete evidence gathered by tools
        reasoningLog: [`[${new Date().toISOString()}] Workspace initialized.`],
        
        // The dynamic version of the plan that gets updated
        currentPlan: JSON.parse(JSON.stringify(hypothesis.plan)) 
      };
      this.workspaces.set(hypothesis.id, workspace);
    }
    logger.info(`[ADRE|WorkspaceManager] Initialized ${this.workspaces.size} workspaces.`);
  }

  /**
   * Retrieves a specific workspace by its ID.
   * @param {string} hypothesisId - The UUID of the hypothesis.
   * @returns {object | undefined} The workspace object or undefined if not found.
   */
  getWorkspace(hypothesisId) {
    return this.workspaces.get(hypothesisId);
  }

  /**
   * Retrieves all currently managed workspaces.
   * @returns {Array<object>} An array of all workspace objects.
   */
  getAllWorkspaces() {
    return Array.from(this.workspaces.values());
  }

  /**
   * Updates the state of a specific workspace.
   * @param {string} hypothesisId - The ID of the workspace to update.
   * @param {object} updates - An object containing the fields to update.
   *   e.g., { status: 'pruned', confidence: 0.1 }
   *   e.g., { tasks: newTasksArray, reasoningLog: newLogArray }
   */
  updateWorkspace(hypothesisId, updates) {
    const workspace = this.workspaces.get(hypothesisId);
    if (!workspace) {
      logger.warn(`[ADRE|WorkspaceManager] Attempted to update non-existent workspace with ID: ${hypothesisId}`);
      return;
    }

    // Merge the updates into the existing workspace object
    const updatedWorkspace = { ...workspace, ...updates };
    this.workspaces.set(hypothesisId, updatedWorkspace);
    logger.debug(`[ADRE|WorkspaceManager] Updated workspace ${hypothesisId}. New status: ${updatedWorkspace.status}, New confidence: ${updatedWorkspace.confidence}`);
  }

  /**
   * Adds a new entry to the reasoning log of a specific workspace.
   * @param {string} hypothesisId
   * @param {string} logMessage
   */
  logToWorkspace(hypothesisId, logMessage) {
      const workspace = this.getWorkspace(hypothesisId);
      if (workspace) {
          workspace.reasoningLog.push(`[${new Date().toISOString()}] ${logMessage}`);
          this.updateWorkspace(hypothesisId, { reasoningLog: workspace.reasoningLog });
      }
  }
}