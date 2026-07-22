/**
 * @file src/container.js
 * @description The Dependency Injection Container (Composition Root).
 * This file is responsible for instantiating all major singleton services
 * and orchestrators in the correct order to prevent circular dependencies.
 * The rest of the application will import the fully-built instances from here.
 */

import logger from './utils/logger.js';

// --- Import ALL classes and factories ---
import { SynapseFabric } from './services/synapseFabric.js';
import { AgentRegistry } from './services/agentRegistry.js';
import { QuantixOrchestrator } from './quantix/orchestrator.js';
import { createMetaGoalGenerator } from './services/agents/metaGoalGenerator/MetaGoalGenerator.js';
// ... import any other agent factories or classes needed for initialization ...

// --- 1. Initialize SDK Clients ---
// (Assuming you create these elsewhere and pass them in, or create them here)
// For now, let's assume they are created in app.js

function initializeContainer(clients) {
  logger.info('Initializing dependency container...');

  // --- 2. Instantiate Services in Correct Order ---
  // Create instances of services that have NO dependencies on other services first.
  const agentRegistry = new AgentRegistry();
  
  // Create the MetaGoalGenerator, passing it the clients
  const metaGoalGenerator = createMetaGoalGenerator(clients);
  
  // Now, create the main SynapseFabric instance
  const synapseFabric = new SynapseFabric({ 
      clients, 
      // Pass the already-created instances to its constructor
      agentRegistryInstance: agentRegistry, 
      metaGoalGeneratorInstance: metaGoalGenerator 
    });

  // Create the QuantixOrchestrator instance
  const quantixOrchestrator = new QuantixOrchestrator({ clients, logger });
  
  logger.info('✅ Dependency container initialized successfully.');

  // --- 3. Export the fully-built singletons ---
  return {
    synapseFabric,
    agentRegistry,
    quantixOrchestrator,
    metaGoalGenerator,
  };
}

export default initializeContainer;