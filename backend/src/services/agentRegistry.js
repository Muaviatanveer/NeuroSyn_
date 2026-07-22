import logger from '../utils/logger.js';
// We don't need to import agents here anymore, SynapseFabric will do it.

/**
 * @class AgentRegistry
 * A passive container that manages the lifecycle and access of all cognitive agents.
 */
class AgentRegistry {
  constructor() {
    if (AgentRegistry.instance) return AgentRegistry.instance;

    this.agents = new Map();
    logger.info("AgentRegistry (passive container) initialized.");

    AgentRegistry.instance = this;
  }

  register(name, agentInstance) {
    if (this.agents.has(name)) {
      logger.warn(`AgentRegistry: Re-registering agent "${name}".`);
    }

    const capabilitiesMap = {};
    if (Array.isArray(agentInstance.capabilities)) {
      agentInstance.capabilities.forEach(cap => {
        capabilitiesMap[cap] = { task: cap, schema: {} }; // Default schema
      });
    } else {
      Object.assign(capabilitiesMap, agentInstance.capabilities);
    }

    const metadata = {
      status: 'active',
      type: agentInstance.tags?.includes('system') ? 'system' : 'standard',
      capabilities: capabilitiesMap,
      provider: 'System',
    };

    this.agents.set(name, { agent: agentInstance, metadata });
    logger.info(`AgentRegistry: Agent "${name}" registered with capabilities: ${Object.keys(metadata.capabilities).join(', ')}.`);
  }

  getAgent(name) {
    const entry = this.agents.get(name);
    if (entry?.metadata.status === 'active') return entry.agent;
    if (entry) logger.warn(`AgentRegistry: Attempted to get disabled agent "${name}".`);
    return null;
  }

  /**
   * Finds the first active agent whose name includes the search string.
   * @param {string} searchString - The string to search for (e.g., 'AnalyticalThinker').
   * @returns {object|null} The agent instance, or null if no match is found.
   */
  findAgentByNameSimilarity(searchString) {
    if (!searchString) return null;
    const lowerCaseSearchString = searchString.toLowerCase();
    for (const [name, entry] of this.agents.entries()) {
      if (entry.metadata.status === 'active' && name.toLowerCase().includes(lowerCaseSearchString)) {
        return entry.agent; 
      }
    }
    return null; 
  }

  getAgentsByCapability(capability) {
    return Array.from(this.agents.entries())
      .filter(([_, entry]) => entry.metadata.status === 'active' &&
        entry.metadata.capabilities &&
        Object.keys(entry.metadata.capabilities).includes(capability))
      .map(([name, entry]) => ({ name, ...entry }));
  }

  findAgentForTask(taskName) {
    for (const [name, entry] of this.agents.entries()) {
      if (entry.metadata.status === 'active' && entry.metadata.capabilities[taskName]) {
        return {
          agentName: name,
          agent: entry.agent,
          capability: entry.metadata.capabilities[taskName],
        };
      }
    }
    return null;
  }

  findAgentByCapability(capability) {
    for (const entry of this.agents.values()) {
      if (
        entry.metadata.status === 'active' &&
        entry.metadata.capabilities &&
        Object.keys(entry.metadata.capabilities).includes(capability)
      ) {
        return entry.agent;
      }
    }
    return null;
  }

  listAllAgents() {
    return Array.from(this.agents.entries()).map(([name, { metadata }]) => ({ 
      name, 
      metadata: {
        ...metadata,
        capabilities: Object.keys(metadata.capabilities)
      } 
    }));
  }

  updateAgentStatus(name, status) {
    const entry = this.agents.get(name);
    if (entry) {
      if (entry.metadata.type === 'system') {
        logger.error(`AgentRegistry: Cannot disable core system agent "${name}".`);
        return false;
      }
      entry.metadata.status = status;
      logger.info(`AgentRegistry: Agent "${name}" status updated to "${status}".`);
      return true;
    }
    logger.error(`AgentRegistry: Failed to update status for agent "${name}".`);
    return false;
  }

  unregister(name) {
    if (this.agents.delete(name)) {
      logger.info(`AgentRegistry: Agent "${name}" has been unregistered.`);
    }
  }
}

const instance = new AgentRegistry();
export default instance;