// backend/src/services/capabilities/index.js

import logger  from '../../utils/logger.js';
import path from 'path';
import { createMetaGoalGenerator } from '../agents/metaGoalGenerator/MetaGoalGenerator.js';
import synapseFabric from '../synapseFabric.js';   // <— keep this

let metaGoalAgent = null;

export function initCapabilities() {
  if (!metaGoalAgent) {
    metaGoalAgent = createMetaGoalGenerator(synapseFabric.getClients());
  }
  return { metaGoalAgent };
}

/**
 * @class CapabilityLoader
 * @description Manages the dynamic loading and hot-reloading of system modules (like agents)
 * in a Node.js ESM environment. This is the core component that enables zero-downtime
 * updates for the self-improvement loop.
 */
class CapabilityLoader {
  constructor() {
    this.moduleCache = new Map();
    logger.info('CapabilityLoader initialized.');
  }

  /**
   * Dynamically reloads a module from the filesystem.
   *
   * This works by leveraging ESM's dynamic `import()` and appending a unique
   * timestamp as a query parameter. This 'cache-busts' Node.js's internal module
   * cache, forcing it to re-evaluate the file from disk.
   *
   * @param {string} modulePath - The absolute path to the module to be reloaded.
   * @returns {Promise<object>} An object indicating success or failure.
   */
  async reloadModule(modulePath) {
    logger.info(`CapabilityLoader: Attempting to hot-reload module: ${path.basename(modulePath)}`);
    
    // Convert Windows-style backslashes to forward slashes for URL compatibility
    const moduleUrlPath = modulePath.replace(/\\/g, '/');

    // Append a cache-busting query parameter
    const cacheBustedPath = `${moduleUrlPath}?v=${Date.now()}`;
    
    try {
      // The core of the hot-reload mechanism
      const newModule = await import(cacheBustedPath);
      
      // Store the newly loaded module.
      // NOTE: This does not automatically update references in other modules
      // that have already imported the old version. A clean architecture where
      // modules are retrieved from a central registry on-demand will benefit most.
      this.moduleCache.set(modulePath, newModule);
      
      logger.info(`CapabilityLoader: Successfully reloaded module '${path.basename(modulePath)}'.`);
      
      // We might need to find which exported agent needs to be replaced in the agentRegistry.
      // This is an advanced step, for now, logging is sufficient.
      // Example for future enhancement:
      // await agentRegistry.updateAgentFromModule(newModule);

      return { success: true, module: newModule };
      
    } catch (error) {
      // This is a critical failure. The new code is broken.
      // The AutonomousDeployer MUST catch this and trigger a rollback.
      logger.error(`CapabilityLoader: CRITICAL FAILURE - Failed to reload module '${path.basename(modulePath)}'. The new code is invalid.`, { 
        error: error.message,
        stack: error.stack 
      });
      return { 
        success: false, 
        reason: `Syntax or runtime error in the new code: ${error.message}`
      };
    }
  }

  /**
   * Gets a module, preferring the cached version if it exists.
   * @param {string} modulePath - The absolute path to the module.
   * @returns {Promise<any>} The requested module exports.
   */
  async getModule(modulePath) {
    if (this.moduleCache.has(modulePath)) {
      return this.moduleCache.get(modulePath);
    }
    const module = await import(modulePath);
    this.moduleCache.set(modulePath, module);
    return module;
  }
}

export const capabilityLoader = new CapabilityLoader();