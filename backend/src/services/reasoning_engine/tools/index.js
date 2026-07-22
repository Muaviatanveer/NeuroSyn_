// src/services/reasoning_engine/tools/index.js

/**
 * @file This file acts as a central manifest for all available tool adapters.
 * It imports each tool class and re-exports it, allowing the ToolExecutor
 * to dynamically register all tools from a single entry point.
 *
 * To add a new tool:
 * 1. Create the new tool adapter file (e.g., `newTool.js`).
 * 2. Add an import/export line for it below.
 */

// We will create these files next. This file will grow as we add tools.
export { ArxivSearch } from './arxivSearch.js';
export { WebSearch } from './webSearch.js';
export { CodeExecutor } from './codeExecutor.js'; 

// --- Example of how to add more tools in the future ---
// export { WolframAlpha } from './wolframAlpha.js';
// export { GitHubSearch } from './githubSearch.js';