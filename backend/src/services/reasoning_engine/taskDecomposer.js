// // src/services/reasoning_engine/taskDecomposer.js

// /**
//  * @file Decomposes a single high-level plan step into a sequence of
//  * fine-grained, executable tasks. It intelligently decides whether a step
//  * requires information gathering (a `tool_use_task`) or internal reasoning
//  * and analysis (a `thinking_task`).
//  */

// import logger from '../../utils/logger.js';
// import { MODEL_CONFIG } from '../../config/modelConfig.js';

// export class TaskDecomposer {
//   /**
//    * @param {object} dependencies - The core dependencies.
//    * @param {object} dependencies.clients - The initialized LLM clients.
//    */
//   constructor({ clients }) {
//     this.clients = clients;
//   }

//   /**
//    * Decomposes a single plan step into an array of tasks.
//    * @param {object} params
//    * @param {object} params.planStep - The high-level plan step to decompose.
//    * @param {object} params.problemContext - The overall problem definition for context.
//    * @param {Array<object>} params.pastEvidence - Evidence gathered so far in the workspace.
//    * @param {Array<string>} params.availableToolNames - A list of the real, available tools.
//    * @returns {Promise<Array<object>>} A promise resolving to an array of task objects.
//    */
//   async decompose({ planStep, problemContext, pastEvidence, availableToolNames }) {
//     logger.info(`[ADRE|TaskDecomposer] Decomposing step: "${planStep.step_title}"`);

//     const evidenceSummary = pastEvidence.length > 0
//       ? "Evidence gathered so far: " + pastEvidence.map(e => e.summary).join('; ')
//       : "No evidence gathered yet.";

//         const prompt = `
//       You are a meticulous and literal project manager agent. Your job is to break down a high-level project step into a sequence of small, executable tasks.

//       **Your Constraints:**
//       You have a STRICT and LIMITED set of tools. You CANNOT use any tool not listed below.

//       **Available Tools:**
//       ["${availableToolNames.join('", "')}"]
      
//       **TOOL PARAMETERS AND USAGE:**
//       - **WebSearch**: Use for general internet searching, finding business information, etc.
//         - \`query\` (string): The search query. REQUIRED.
//         - \`include_domains\` (array of strings, optional): To search specific sites like ["patents.google.com"].
//       - **ArxivSearch**: ONLY for academic, pre-print scientific papers from ArXiv.
//         - \`query\` (string): The search query. REQUIRED.
//       - **CodeExecutor**: To run Python code.
//         - \`code\` (string): The Python code to run. REQUIRED.
//         - \`installPkgs\` (array of strings, optional): Python packages to pip install.

//       **Overall Problem Context:**
//       ${JSON.stringify(problemContext, null, 2)}

//       **High-Level Step to Decompose:**
//       - Title: "${planStep.step_title}"
      
//       **Relevant Information:**
//       - ${evidenceSummary}

//       **CRITICAL INSTRUCTIONS ON JSON STRUCTURE:**
//       1.  Return a single valid JSON object with one key: "tasks".
//       2.  "tasks" must be an array of task objects.
//       3.  Every task object in the array MUST have a "task_type" ('tool_use_task' or 'thinking_task') and a "task_name".
//       4.  IF "task_type" is 'tool_use_task', it MUST contain a "toolName" key (matching the "Available Tools" list) and a "params" object.
//       5.  IF "task_type" is 'thinking_task', it MUST contain a "prompt" key with a string value detailing the reasoning task. THIS IS NOT OPTIONAL.
//       6.  DO NOT HALLUCINATE TOOL NAMES. Use the available tools creatively.

//       **Example of a PERFECT response:**
//       {
//         "tasks": [
//           {
//             "task_type": "tool_use_task",
//             "task_name": "Search for patents on protein folding",
//             "toolName": "WebSearch",
//             "params": { 
//               "query": "protein folding algorithms patent",
//               "include_domains": ["patents.google.com"]
//             }
//           },
//           {
//             "task_type": "thinking_task",
//             "task_name": "Summarize patent findings",
//             "prompt": "Based on the patent search results, summarize the key assignees and novel methods claimed."
//           }
//         ]
//       }
//     `;

//     const modelChoice = MODEL_CONFIG.DELEGATION.FAST_ANALYSIS;
    
//     // Diagnostic Logging (Corrected for Winston)
//     const clientName = modelChoice.client;
//     const llmClient = this.clients[clientName];

//     if (!llmClient) {
//       const errorMsg = `FATAL PRE-FLIGHT CHECK: Client '${clientName}' is null or undefined! Check your .env keys and modelConfig.js.`;
//       logger.error(errorMsg);
//       throw new Error(errorMsg);
//     }
    
//     let rawLLMResponse = ''; // Declare here to be accessible in the catch block.
//     try {
//         const response = await llmClient.chat.completions.create({
//             model: modelChoice.model,
//             messages: [{ role: 'user', content: prompt }],
//             response_format: { type: 'json_object' },
//         });

//         rawLLMResponse = response.choices[0].message.content;

//         // --- FINAL FIX: LLM Output Sanitization ---
//         // Some models wrap JSON output in markdown ```json ... ``` even in JSON mode. Strip it.
//         const jsonMatch = rawLLMResponse.match(/\{[\s\S]*\}/);
//         let sanitizedContent = jsonMatch ? jsonMatch[0] : rawLLMResponse;
        
//         // --- END OF FIX ---
        
//         const result = JSON.parse(sanitizedContent); 
//         if (!result.tasks || !Array.isArray(result.tasks)) {
//             throw new Error("LLM returned a valid JSON but it had the wrong structure (missing 'tasks' array).");
//         }

//         logger.info(`[ADRE|TaskDecomposer] Decomposed step into ${result.tasks.length} tasks.`);
//         return result.tasks;

//     } catch(error) {
//         // Log rich error information for easier debugging in the future.
//         logger.error(`[ADRE|TaskDecomposer] Failed to decompose task. Error: ${error.message}`, { 
//           stack: error.stack, 
//           planStep,
//           rawLLMResponse: rawLLMResponse // Log the raw output that failed to parse
//         });
//         throw new Error(`Task decomposition failed: ${error.message}`);
//     }
//   }
// }
// src/services/reasoning_engine/taskDecomposer.js
// FIX APPLIED: Injected constraints about Code Execution file access.

import logger from '../../utils/logger.js';
import { MODEL_CONFIG } from '../../config/modelConfig.js';

export class TaskDecomposer {
  constructor({ clients }) {
    this.clients = clients;
  }

  async decompose({ planStep, problemContext, pastEvidence, availableToolNames }) {
    logger.info(`[ADRE|TaskDecomposer] Decomposing step: "${planStep.step_title}"`);

    const evidenceSummary = pastEvidence.length > 0
      ? "Evidence gathered so far: " + pastEvidence.map(e => e.summary).join('; ')
      : "No evidence gathered yet.";

    const prompt = `
      You are a meticulous and literal project manager agent. Your job is to break down a high-level project step into a sequence of small, executable tasks.

      **Your Constraints:**
      You have a STRICT and LIMITED set of tools. You CANNOT use any tool not listed below.

      **Available Tools:**
      ["${availableToolNames.join('", "')}"]
      
      **TOOL PARAMETERS AND USAGE:**
      - **WebSearch**: Use for general internet searching, finding business information, etc.
        - \`query\` (string): The search query. REQUIRED.
        - \`include_domains\` (array of strings, optional): To search specific sites like ["patents.google.com"].
      - **ArxivSearch**: ONLY for academic, pre-print scientific papers from ArXiv.
        - \`query\` (string): The search query. REQUIRED.
      - **CodeExecutor**: To run Python code.
        - \`code\` (string): The Python code to run. REQUIRED.
        - \`installPkgs\` (array of strings, optional): Python packages to pip install.
        - **CRITICAL WARNING:** The Code Execution environment is SANDBOXED and STATELESS. It DOES NOT have access to the internet or the file system.
          - **DO NOT** try to read files like 'data.csv' unless you created them in the SAME script.
          - **DO NOT** use pandas.read_csv() on local files.
          - **DO NOT** assume data from previous tasks persists as files. You must pass data as string literals in variables.

      **Overall Problem Context:**
      ${JSON.stringify(problemContext, null, 2)}

      **High-Level Step to Decompose:**
      - Title: "${planStep.step_title}"
      
      **Relevant Information:**
      - ${evidenceSummary}

      **CRITICAL INSTRUCTIONS ON JSON STRUCTURE:**
      1.  Return a single valid JSON object with one key: "tasks".
      2.  "tasks" must be an array of task objects.
      3.  Every task object in the array MUST have a "task_type" ('tool_use_task' or 'thinking_task') and a "task_name".
      4.  IF "task_type" is 'tool_use_task', it MUST contain a "toolName" key (matching the "Available Tools" list) and a "params" object.
      5.  IF "task_type" is 'thinking_task', it MUST contain a "prompt" key with a string value detailing the reasoning task. THIS IS NOT OPTIONAL.
      6.  DO NOT HALLUCINATE TOOL NAMES. Use the available tools creatively.

      **Example of a PERFECT response:**
      {
        "tasks": [
          {
            "task_type": "tool_use_task",
            "task_name": "Search for patents on protein folding",
            "toolName": "WebSearch",
            "params": { 
              "query": "protein folding algorithms patent",
              "include_domains": ["patents.google.com"]
            }
          },
          {
            "task_type": "thinking_task",
            "task_name": "Summarize patent findings",
            "prompt": "Based on the patent search results, summarize the key assignees and novel methods claimed."
          }
        ]
      }
    `;

    const modelChoice = MODEL_CONFIG.DELEGATION.FAST_ANALYSIS;
    const clientName = modelChoice.client;
    const llmClient = this.clients[clientName];

    if (!llmClient) {
      const errorMsg = `FATAL PRE-FLIGHT CHECK: Client '${clientName}' is null or undefined! Check your .env keys and modelConfig.js.`;
      logger.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    let rawLLMResponse = '';
    try {
        const response = await llmClient.chat.completions.create({
            model: modelChoice.model,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
        });

        rawLLMResponse = response.choices[0].message.content;

        const jsonMatch = rawLLMResponse.match(/\{[\s\S]*\}/);
        let sanitizedContent = jsonMatch ? jsonMatch[0] : rawLLMResponse;
        
        const result = JSON.parse(sanitizedContent); 
        if (!result.tasks || !Array.isArray(result.tasks)) {
            throw new Error("LLM returned a valid JSON but it had the wrong structure (missing 'tasks' array).");
        }

        logger.info(`[ADRE|TaskDecomposer] Decomposed step into ${result.tasks.length} tasks.`);
        return result.tasks;

    } catch(error) {
        logger.error(`[ADRE|TaskDecomposer] Failed to decompose task. Error: ${error.message}`, { 
          stack: error.stack, 
          planStep,
          rawLLMResponse: rawLLMResponse 
        });
        throw new Error(`Task decomposition failed: ${error.message}`);
    }
  }
}