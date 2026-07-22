/**
 * @file src/quantix/agents/cognitiveMesh.js
 * @description A network of diverse AI agents that can be dynamically assigned to tasks based on their capabilities.
 */
import { AnalyticalThinker } from './analyticalThinker.js';

export class CognitiveMesh {
  constructor({ clients, logger }) {
    this.logger = logger;
    this.agents = [];

    // ENHANCEMENT: Dynamically and safely initialize agents only if their client is configured.
    if (clients.openai) {
      this.agents.push(new AnalyticalThinker({
        client: clients.openai,
        modelName: 'gpt-4o',
        logger,
        name: 'AnalyticalThinker-GPT4o',
        capabilities: ['deductive_reasoning', 'synthesis', 'verification', 'generic_reasoning']
      }));
    }
    if (clients.deepseek) {
      this.agents.push(new AnalyticalThinker({
        client: clients.deepseek,
        modelName: 'deepseek-chat',
        logger,
        name: 'AnalyticalThinker-DeepSeek',
        capabilities: ['calculation', 'deductive_reasoning', 'generic_reasoning']
      }));
    }
    if (clients.xai) {
      this.agents.push(new AnalyticalThinker({
        client: clients.xai,
        modelName: 'grok-4',
        logger,
        name: 'CreativeThinker-Grok',
        capabilities: ['synthesis', 'information_retrieval', 'generic_reasoning']
      }));
    }

    if (this.agents.length === 0) {
      throw new Error("CognitiveMesh cannot operate without at least one configured agent.");
    }
    this.logger.info(`[CognitiveMesh] Initialized with ${this.agents.length} reasoning agents.`);
  }

  /**
   * Executes a specific task by routing it to the most appropriate agents.
   * @param {object} task The detailed task object from TaskConstructor.
   * @param {object} context An object containing results from previous tasks and the original problem.
   * @returns {Promise<object[]>} A promise that resolves to an array of thoughts from the agents.
   */
  async execute(task, context, options = {}) {
  this.logger.info(`[CognitiveMesh] Executing task "${task.name}" of type "${task.type}"...`);

  let selectedAgents;

  if (options.agents && Array.isArray(options.agents) && options.agents.length > 0) {
    // Select only the agents specified in options.agents
    selectedAgents = this.agents.filter(a => options.agents.includes(a.name));
  } else {
    // Intelligent selection based on capabilities (fallback)
    const eligibleAgents = this.agents.filter(agent => agent.capabilities.includes(task.type));
    selectedAgents = eligibleAgents.length > 0 ? eligibleAgents : this.agents.filter(a => a.capabilities.includes('generic_reasoning'));
  }

  if (selectedAgents.length === 0) {
      this.logger.error(`[CognitiveMesh] No suitable agent found for task type "${task.type}". Skipping.`);
      return [];
  }

  this.logger.info(`[CognitiveMesh] Dispatched task to ${selectedAgents.length} agents: [${selectedAgents.map(a => a.name).join(', ')}]`);

  const thoughtPromises = selectedAgents.map(agent => 
    agent.think(task, context)
      .then(thought => {
        this.logger.info(`[CognitiveMesh] ✅ Received thought from agent: ${agent.name}`);
        return thought;
      })
      .catch(err => {
        this.logger.error(`[CognitiveMesh] ❌ Agent ${agent.name} failed: ${err.message}`);
        return null;
      })
  );
  
  const thoughts = await Promise.all(thoughtPromises);
  return thoughts.filter(t => t !== null);
}

}