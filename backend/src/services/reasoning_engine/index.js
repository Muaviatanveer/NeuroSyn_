// src/services/reasoning_engine/index.js

/**
 * @file This file serves as the main entry point for the Aura Deep Reasoning Engine (ADRE).
 * It instantiates the primary orchestrator with all necessary dependencies and exports
 * a singleton instance for use across the application. This ensures a consistent state
 * and single point of control for all deep reasoning tasks.
 */

import { AuraDeepReasoningOrchestrator } from './orchestrator.js';
import AgentRegistry from '../agentRegistry.js';
import logger from '../../utils/logger.js';
// --- REAL-WORLD IMPLEMENTATION: Import clients from a central config file ---
import  clients  from '../../config/clients.js'; // We will create this file next.

// Validate that necessary dependencies are available.
if (!clients || Object.keys(clients).length === 0) {
  throw new Error('[ADRE] Critical Error: LLM clients are not initialized. The reasoning engine cannot start.');
}
if (!AgentRegistry) {
  throw new Error('[ADRE] Critical Error: AgentRegistry is not available. The reasoning engine cannot start.');
}


logger.info('[ADRE] Initializing the Aura Deep Reasoning Engine singleton...');

// --- REAL-WORLD IMPLEMENTATION: Dependency Injection ---
// Instantiate the orchestrator with all its core dependencies passed explicitly.
// This is a robust pattern for managing complex systems.
const reasoningEngine = new AuraDeepReasoningOrchestrator({
  clients,
  agentRegistry: AgentRegistry,
  // Pass other system-wide services here if needed in the future
});

logger.info('✅ Aura Deep Reasoning Engine is online and ready.');

// Export the single, ready-to-use instance
export default reasoningEngine;