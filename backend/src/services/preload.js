/**
 * @file src/services/preload.js
 * @description PRE-LOADER MODULE.
 * This file's sole purpose is to be imported at the very top of the main
 * application entry point. It forces Node.js to load and cache all critical,
 * shared services *before* any complex orchestrators try to use them.
 * This resolves circular dependency and module initialization race conditions.
 */

import { NeuroPlanner } from './neuroPlanner.js';
import { SmartRetriever } from './smartRetriever.js';
import { MultiCriticPanel } from './multiCriticPanel.js';
import { EpistemicConfidence } from './epistemicConfidenceMap.js';
import { MetaReactor } from './metaReactor.js';
import { CognitiveMirror } from './cognitiveMirror.js';
import { MemoryIntegrator } from './memoryIntegrator.js';
import { SynthesizerBoss } from './synthesizer/SynthesizerBoss.js';
import AgentRegistry from './agentRegistry.js';
import { StrategyMutator } from './strategyMutator.js';
import { ComputationalAgent } from './agents/computational/ComputationalAgent.js';
import { EthicsCriticAgent } from './agents/ethicsCritic/EthicsCriticAgent.js';
import { SelfOptimizerAgent } from './agents/selfOptimizer/SelfOptimizerAgent.js';

// By simply importing these modules, we ensure they are processed and cached.
// This file doesn't need to export anything.

console.log('✅ Core services pre-loaded and cached.');