// import { BaseAgent } from './baseAgent.js';
// import { searchArxiv } from '../tools/arxivSearch.js';
// import logger from '../utils/logger.js';
// import { searchWeb } from '../tools/webSearch.js';
// // 🔹 Utility: Normalize responses across OpenAI, Anthropic, Grok, DeepSeek
// function extractContent(response) {
//     if (!response) return "[Error: No response object]";

//     if (!response.choices || response.choices.length === 0) {
//         // Some APIs (Anthropic) use a different shape
//         if (response.content?.[0]?.text) return response.content[0].text;
//         if (response.error?.message) return `[Error: ${response.error.message}]`;
//         return "[Error: No choices in response]";
//     }

//     const choice = response.choices[0];
//     return (
//         choice?.message?.content || // OpenAI / Grok (chat format)
//         choice?.text ||             // Grok (text format)
//         JSON.stringify(choice)      // Fallback dump
//     );
// }
// /**
//  * An agent that can perform academic research on Arxiv and analyze results.
//  * It uses OpenAI's tool-calling feature to decide when to search.
//  * @class AnalyticalThinker
//  */
// export class AnalyticalThinker extends BaseAgent {
//     constructor({ clients }) {
//         super({ 
//             name: "AnalyticalThinker-v2-Researcher", 
//             // NEW capabilities reflecting its research ability
//             capabilities: ["reasoning", "structured_thought", "tool_use", "arxiv_search"], 
//             clients 
//         });
//         this.openai = this.getClient('openai'); // We specifically need the OpenAI client for its tool API.
//         if (!this.openai) {
//             throw new Error("AnalyticalThinker requires an 'openai' client for tool-calling.");
//         }
//     }

//     async think({ prompt, context }) {
//         logger.info(`[${this.name}] Received prompt: "${prompt}"`);

//         // 1. Define the tool(s) the model can use.
//         const tools = [{
//             type: "function",
//             function: {
//                 name: "search_arxiv",
//                 description: "Searches Arxiv for academic papers on a specific topic. Use this for scientific, technical, or state-of-the-art research queries.",
//                 parameters: {
//                     type: "object",
//                     properties: {
//                         searchQuery: {
//                             type: "string",
//                             description: "The keywords or topic to search for, e.g., 'large language models' or 'quantum field theory'.",
//                         },
//                         maxResults: {
//                             type: "integer",
//                             description: "Maximum number of papers to retrieve.",
//                             default: 3
//                         }
//                     },
//                     required: ["searchQuery"],
//                 },
//             },
//         }];

//         const messages = [{
//             role: "system",
//             content: "You are a meticulous AI research assistant. Your primary goal is to answer the user's prompt. If the prompt requires information from recent scientific or technical papers, you must use the `search_arxiv` tool to find relevant documents before formulating your answer. Otherwise, answer from your existing knowledge.",
//         }, {
//             role: "user",
//             content: `User Prompt: "${prompt}"\n\nExisting Context (if any):\n${context || 'None'}`
//         }];

//         // 2. First call to the model to see if it decides to use the tool.
//         logger.info(`[${this.name}] First call to OpenAI to determine tool use...`);
//         const response = await this.openai.chat.completions.create({
//             model: 'gpt-5.5', // OpenAI's best model for tool use
//             messages: messages,
//             tools: tools,
//             tool_choice: "auto",
//         });

//         const responseMessage = response.choices[0].message;
//         const toolCalls = responseMessage.tool_calls;

//         // 3. Check if the model wants to call a tool.
//         if (toolCalls) {
//             logger.info(`[${this.name}] Model decided to use a tool. Executing ${toolCalls[0].function.name}...`);
//             messages.push(responseMessage); // Add assistant's decision to messages

//             for (const toolCall of toolCalls) {
//                 const functionName = toolCall.function.name;
//                 const functionArgs = JSON.parse(toolCall.function.arguments);
                
//                 let functionResponse;
//                 if (functionName === "search_arxiv") {
//                     const searchResults = await searchArxiv(functionArgs.searchQuery, functionArgs.maxResults);
//                     // Format the results into a string for the LLM.
//                     functionResponse = searchResults.length > 0
//                         ? JSON.stringify(searchResults, null, 2)
//                         : "No relevant papers found on Arxiv for that query.";
//                 }

//                 // Add the tool's output to the message history
//                 messages.push({
//                     tool_call_id: toolCall.id,
//                     role: "tool",
//                     name: functionName,
//                     content: functionResponse,
//                 });
//             }

//             // 4. Second call to the model with the tool's results included.
//             logger.info(`[${this.name}] Second call to OpenAI with tool results for final synthesis...`);
//             const finalResponse = await this.openai.chat.completions.create({
//                 model: 'gpt-5.5',
//                 messages: messages,
//             });
//             return { content: extractContent(finalResponse) };
//         } else {
//             // The model answered directly without needing the tool.
//             logger.info(`[${this.name}] Model answered directly without tool use.`);
//             return { content: extractContent(response) };
//         }
//     }
// }
// // ✨ NEW AGENT: Forces the use of both search tools for every query.
// /**
//  * An agent that exhaustively searches both Arxiv and the Web for every query.
//  * This is slower but more comprehensive than the AnalyticalThinker.
//  * @class ComprehensiveThinker
//  */
// export class ComprehensiveThinker extends BaseAgent {
//     constructor({ clients }) {
//         super({
//             name: "ComprehensiveThinker-v1-ForcedDualSearch",
//             capabilities: ["reasoning", "exhaustive_search", "tool_use", "arxiv_search", "web_search"],
//             clients
//         });
//         this.openai = this.getClient('openai');
//         if (!this.openai) {
//             throw new Error("ComprehensiveThinker requires an 'openai' client for tool-calling.");
//         }
//     }

//     async think({ prompt, context }) {
//         logger.info(`[${this.name}] Received prompt: "${prompt}"`);

//         const tools = [{
//             type: "function",
//             function: {
//                 name: "search_arxiv",
//                 description: "Searches the Arxiv repository for academic, scientific, or technical papers.",
//                 parameters: { /* ... parameters ... */ },
//             },
//         }, {
//             type: "function",
//             function: {
//                 name: "search_web",
//                 description: "Searches the general internet using the Tavily search engine for up-to-date information.",
//                 parameters: { /* ... parameters ... */ },
//             },
//         }];

//         // 🔄 UPDATED: The system prompt is now a direct command.
//         const messages = [{
//             role: "system",
//             content: "You are an exhaustive AI research assistant. For every user prompt, you MUST use both the `search_arxiv` tool and the `search_web` tool to gather the maximum possible information. Use the user's prompt as the search query for both tools. After you have the results from both sources, synthesize them into a single, comprehensive answer.",
//         }, {
//             role: "user",
//             content: `User Prompt: "${prompt}"\n\nExisting Context (if any):\n${context || 'None'}`
//         }];

//         logger.info(`[${this.name}] First call to OpenAI, forcing both tools...`);
//         const response = await this.openai.chat.completions.create({
//             model: 'gpt-5.5',
//             messages: messages,
//             tools: tools,
//             // 🔄 UPDATED: This forces the model to call these two specific functions.
//             tool_choice: "auto", // In practice, a strong system prompt is the most reliable way to force multiple tools. The API doesn't have a `["tool1", "tool2"]` syntax. The prompt is the forcing function.
//         });

//         const responseMessage = response.choices[0].message;
//         const toolCalls = responseMessage.tool_calls;

//         if (toolCalls) {
//             logger.info(`[${this.name}] Model is executing forced tool calls...`);
//             messages.push(responseMessage);

//             // The existing logic already handles multiple tool calls gracefully.
//             const toolPromises = toolCalls.map(async (toolCall) => {
//                 const functionName = toolCall.function.name;
//                 const functionArgs = JSON.parse(toolCall.function.arguments);
//                 let functionResponse;

//                 logger.info(`[${this.name}] Executing tool: ${functionName} with args: ${JSON.stringify(functionArgs)}`);

//                 if (functionName === "search_arxiv") {
//                     const searchResults = await searchArxiv(functionArgs.searchQuery, functionArgs.maxResults);
//                     functionResponse = searchResults.length > 0 ? JSON.stringify(searchResults, null, 2) : "No relevant papers found on Arxiv.";
//                 } else if (functionName === "search_web") {
//                     const searchResults = await searchWeb(functionArgs.searchQuery, functionArgs.maxResults);
//                     functionResponse = searchResults ? JSON.stringify(searchResults, null, 2) : "No relevant results found on the web.";
//                 }

//                 return {
//                     tool_call_id: toolCall.id,
//                     role: "tool",
//                     name: functionName,
//                     content: functionResponse,
//                 };
//             });
            
//             const toolOutputs = await Promise.all(toolPromises);
//             messages.push(...toolOutputs);

//             logger.info(`[${this.name}] Second call to OpenAI with combined tool results for final synthesis...`);
//             const finalResponse = await this.openai.chat.completions.create({
//                 model: 'gpt-5.5',
//                 messages: messages,
//             });
//             return { content: extractContent(finalResponse) };
//         } else {
//             // This block is now less likely to be hit, but it's good for fallback.
//             logger.warn(`[${this.name}] Model did not call tools despite being instructed to. Answering directly.`);
//             return { content: extractContent(response) };
//         }
//     }
// }
import { BaseAgent } from './baseAgent.js';
import { searchArxiv } from '../tools/arxivSearch.js';
import logger from '../utils/logger.js';
import { searchWeb } from '../tools/webSearch.js';

// 🔹 Utility: Normalize responses across OpenAI, Anthropic, Grok, DeepSeek
function extractContent(response) {
    if (!response) return "[Error: No response object]";

    if (!response.choices || response.choices.length === 0) {
        if (response.content?.[0]?.text) return response.content[0].text;
        if (response.error?.message) return `[Error: ${response.error.message}]`;
        return "[Error: No choices in response]";
    }

    const choice = response.choices[0];
    return (
        choice?.message?.content ||
        choice?.text ||
        JSON.stringify(choice)
    );
}
/**
 * An agent that acts as a primary "front door" for the system.
 * It can handle conversation, perform research, or identify tasks that are
 * beyond its capabilities and require escalation to the multi-agent system.
 * @class AnalyticalThinker
 */
export class AnalyticalThinker extends BaseAgent {
    constructor({ clients }) {
        super({ 
            name: "AnalyticalThinker-v3-ConversationalResearcher", 
            capabilities: ["reasoning", "structured_thought", "tool_use", "arxiv_search", "web_search", "conversational", "task_escalation"], 
            clients 
        });
        this.openai = this.getClient('openai');
        if (!this.openai) {
            throw new Error("AnalyticalThinker requires an 'openai' client for tool-calling.");
        }
    }

    async think({ prompt, context }) {
        logger.info(`[${this.name}] Received prompt: "${prompt}"`);

        const tools = [{
            type: "function",
            function: {
                name: "search_arxiv_and_web",
                description: "Searches Arxiv and the Web for information. Use this for any query that requires up-to-date, factual, or scientific information.",
                parameters: {
                    type: "object",
                    properties: { searchQuery: { type: "string", description: "A concise search query." } },
                    required: ["searchQuery"],
                },
            },
        }];

        const messages = [{
            role: "system",
            // ✅ --- DEFINITIVE SYSTEM PROMPT ---
            content: `You are a highly advanced AI front-door agent. Your goal is to handle user prompts as efficiently as possible by following a strict protocol:

1.  **Analyze the Prompt's Core Requirement.** What is the user *really* asking for?

2.  **Determine Your Capability:**
    a. **CANNOT FULFILL:** If the prompt requires an action you cannot perform (e.g., executing code, accessing local files, interacting with external APIs, running a simulation), you MUST refuse the task. **Do not ask the user to perform the action for you.** Your response must be ONLY the special token: "SYSTEM_UNABLE_TO_FULFILL"
    b. **NEEDS RESEARCH:** If the prompt can be answered but requires external, up-to-date, or scientific information, you MUST use the \`search_arxiv_and_web\` tool.
    c. **SELF-CONTAINED TASK:** If the prompt is a request you can fulfill with your own knowledge (e.g., writing code, brainstorming, summarizing, casual conversation), you MUST answer directly without using any tools.

3.  **Action:** Based on your determination, take one of the three actions above. Do not deviate. The "SYSTEM_UNABLE_TO_FULFILL" response is critical for escalating complex tasks.`
            // --- END OF SYSTEM PROMPT ---
        }, {
            role: "user",
            content: `User Prompt: "${prompt}"`
        }];

        logger.info(`[${this.name}] First call to OpenAI to determine capability and tool use...`);
        const response = await this.openai.chat.completions.create({
            model: 'gpt-5.5',
            messages: messages,
            tools: tools,
            tool_choice: "auto",
        });

        const responseMessage = response.choices[0].message;
        const toolCalls = responseMessage.tool_calls;
        const responseContent = extractContent(response) || "";

        // CASE A: The agent has identified a task it cannot perform.
        if (responseContent.includes("SYSTEM_UNABLE_TO_FULFILL")) {
            logger.info(`[${this.name}] Task requires execution/external state. Signaling for escalation.`);
            return { content: null, tool_calls: null, escalation_required: true };
        }

        // CASE B: The agent needs to do research.
        if (toolCalls) {
            logger.info(`[${this.name}] Model entered Research Mode, executing ${toolCalls.length} parallel tool(s).`);
            messages.push(responseMessage);

            const toolPromises = toolCalls.map(async (toolCall) => {
                const functionName = toolCall.function.name;
                const functionArgs = JSON.parse(toolCall.function.arguments);
                let functionResponse;

                logger.info(` -> Executing tool: ${functionName} with query: "${functionArgs.searchQuery}"`);

                if (functionName === "search_arxiv_and_web") {
                    const [arxivResults, webResults] = await Promise.all([
                        searchArxiv(functionArgs.searchQuery, 3),
                        searchWeb(functionArgs.searchQuery, 3)
                    ]);
                    functionResponse = `Arxiv Results:\n${JSON.stringify(arxivResults)}\n\nWeb Results:\n${JSON.stringify(webResults)}`;
                } else {
                    functionResponse = `Error: Unknown tool '${functionName}'`;
                }
                
                return {
                    tool_call_id: toolCall.id,
                    role: "tool",
                    name: functionName,
                    content: functionResponse,
                };
            });

            const toolOutputs = await Promise.all(toolPromises);
            messages.push(...toolOutputs);

            logger.info(`[${this.name}] Second call to OpenAI with results from ${toolOutputs.length} tool(s)...`);
            const finalResponse = await this.openai.chat.completions.create({
                model: 'gpt-5.5',
                messages: messages,
            });
            return { content: extractContent(finalResponse), tool_calls: toolCalls };
        } 
        
        // CASE C: It's a self-contained task (like conversation or simple code generation).
        else {
            logger.info(`[${this.name}] Model handled as a self-contained task (conversation/generation).`);
            return { content: responseContent, tool_calls: null };
        }
    }
}
/**
 * ✨ MODIFIED AGENT
 * An agent that exhaustively searches both Arxiv and the Web for substantive queries,
 * but can also handle normal conversation gracefully.
 * @class ComprehensiveThinker
 */
export class ComprehensiveThinker extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "ComprehensiveThinker-v2-SmartDualSearch",
            capabilities: ["reasoning", "exhaustive_search", "tool_use", "arxiv_search", "web_search", "conversational"],
            clients
        });
        this.openai = this.getClient('openai');
        if (!this.openai) {
            throw new Error("ComprehensiveThinker requires an 'openai' client.");
        }
    }

    async think({ prompt, context }) {
        logger.info(`[${this.name}] Received prompt: "${prompt}"`);

        const tools = [
            // (tool definitions for search_arxiv and search_web are the same as above)
            // To save space, they are omitted here but would be included in the actual code.
        ];

        // ✨ MODIFIED: The system prompt now includes an "escape hatch" for conversational queries.
        const messages = [{
            role: "system",
            content: `You are an exhaustive AI research assistant. Your primary directive is to provide the most comprehensive answer possible by researching across multiple sources.

**Your process is strict:**
1.  **Analyze Intent:** First, examine the user's prompt. If it is a simple greeting, a question that doesn't require external data, or casual conversation, you MUST respond directly and naturally. Do NOT use any tools in this case.
2.  **For all other substantive information requests:** You MUST use **both** the \`search_arxiv\` tool and the \`search_web\` tool to gather a complete picture. Use the user's prompt to formulate the search queries.
3.  **Synthesize:** After receiving results from both tools, synthesize all the information into a single, detailed, well-structured essay or analysis.`,
        }, {
            role: "user",
            content: `User Prompt: "${prompt}"\n\nExisting Context (if any):\n${context || 'None'}`
        }];

        logger.info(`[${this.name}] First call to OpenAI to determine intent and tool use...`);
        const response = await this.openai.chat.completions.create({
            model: 'gpt-5.5',
            messages: messages,
            tools: tools,
            tool_choice: "auto",
        });

        const responseMessage = response.choices[0].message;
        const toolCalls = responseMessage.tool_calls;

        if (toolCalls) {
            logger.info(`[${this.name}] Model identified a research query. Executing forced tool calls...`);
            messages.push(responseMessage);

            const toolPromises = toolCalls.map(async (toolCall) => {
                const functionName = toolCall.function.name;
                const functionArgs = JSON.parse(toolCall.function.arguments);
                let functionResponse;

                logger.info(`[${this.name}] Executing tool: ${functionName} with args: ${JSON.stringify(functionArgs)}`);

                if (functionName === "search_arxiv") {
                    const searchResults = await searchArxiv(functionArgs.searchQuery, functionArgs.maxResults);
                    functionResponse = searchResults.length > 0 ? JSON.stringify(searchResults, null, 2) : "No relevant papers found on Arxiv.";
                } else if (functionName === "search_web") {
                    const searchResults = await searchWeb(functionArgs.searchQuery, functionArgs.maxResults);
                    functionResponse = searchResults ? JSON.stringify(searchResults, null, 2) : "No relevant results found on the web.";
                }

                return {
                    tool_call_id: toolCall.id,
                    role: "tool",
                    name: functionName,
                    content: functionResponse,
                };
            });
            
            const toolOutputs = await Promise.all(toolPromises);
            messages.push(...toolOutputs);

            logger.info(`[${this.name}] Second call to OpenAI with combined tool results for final synthesis...`);
            const finalResponse = await this.openai.chat.completions.create({
                model: 'gpt-5.5',
                messages: messages,
            });
            return { content: extractContent(finalResponse), tool_calls: toolCalls };
        } else {
            logger.info(`[${this.name}] Model identified a conversational query. Answering directly.`);
            return { content: extractContent(response) };
        }
    }
}
/**
 * Creative thinker with Anthropic → Grok → OpenAI fallback
 */
export class CreativeThinker extends BaseAgent {
    constructor({ clients }) {
        super({ 
            name: "CreativeThinker-v1", 
            capabilities: ["reasoning", "synthesis", "creative_ideation"], 
            clients 
        });
    }

    async think({ prompt, context }) {
        const systemPrompt = `You are a highly creative AI synthesizer.`;
        const userPrompt = `Context:\n${context || 'None'}\n\nUser Prompt:\n${prompt}`;

        try {
            const response = await this.getClient('anthropic').messages.create({
                model: 'claude-sonnet-4-5',
                max_tokens: 4096,
                system: systemPrompt,
                messages: [{ role: 'user', content: userPrompt }],
            });
            return { content: extractContent(response) };
        } catch (err) {
            logger.warn(`[${this.name}] Anthropic failed, falling back to Grok: ${err.message}`);
            try {
                const response = await this.getClient('xai').chat.completions.create({
                    model: 'grok-5',
                    max_completion_tokens: 2048,
                    temperature: 0.8,
                    messages: [
                        { role: 'system', content: "You are Grok with a creative twist." },
                        { role: 'user', content: userPrompt }
                    ],
                });
                return { content: extractContent(response) };
            } catch (err2) {
                logger.warn(`[${this.name}] Grok failed, falling back to OpenAI: ${err2.message}`);
                const response = await this.getClient('openai').chat.completions.create({
                    model: 'gpt-5.5',
                    max_tokens: 2048,
                    temperature: 0.8,
                    messages: [
                        { role: 'system', content: "You are GPT simulating Grok with creativity." },
                        { role: 'user', content: userPrompt }
                    ],
                });
                return { content: extractContent(response) };
            }
        }
    }
}

/**
 * DeepSeek agent
 */
export class DeepSeekThinker extends BaseAgent {
    constructor({ clients }) {
        super({ 
            name: "DeepSeekThinker-v1", 
            capabilities: ["reasoning", "code-generation", "logical_analysis"], 
            clients 
        });
    }

    async think({ prompt, context }) {
        const systemPrompt = `You are a powerful DeepSeek AI model.`;
        const userPrompt = `Context:\n${context || 'None'}\n\nUser Prompt:\n${prompt}`;
        const response = await this.getClient('deepseek').chat.completions.create({
            model: 'deepseek-reasoner',
            max_tokens: 4096,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
        });
        return { content: extractContent(response) };
    }
}

/**
 * GrokThinker with OpenAI fallback
 */
export class GrokThinker extends BaseAgent {
    constructor({ clients }) {
        super({ 
            name: "GrokThinker-v1-xAI", 
            capabilities: ["reasoning", "real_time_knowledge", "unique_perspective", "sarcastic_summary"], 
            clients 
        });
    }

    async think({ prompt, context }) {
        const systemPrompt = `You are Grok. Use wit, sarcasm, and fresh knowledge.`;
        const userPrompt = `Context:\n${context || 'None'}\n\nUser Prompt:\n${prompt}`;

        try {
            const response = await this.getClient('xai').chat.completions.create({
                model: 'grok-5',
                max_completion_tokens: 2048,
                temperature: 0.7,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
            });
            return { content: extractContent(response) };
        } catch (err) {
            logger.warn(`[${this.name}] Grok API failed, falling back to GPT: ${err.message}`);
            const response = await this.getClient('openai').chat.completions.create({
                model: 'gpt-5.5',
                max_tokens: 2048,
                temperature: 0.7,
                messages: [
                    { role: 'system', content: "You are Grok (simulated via GPT) with wit and sarcasm." },
                    { role: 'user', content: userPrompt }
                ],
            });
            return { content: extractContent(response) };
        }
    }
}
