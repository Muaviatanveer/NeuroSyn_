// import { BaseAgent } from './baseAgent.js';
// import logger from '../utils/logger.js';

// const TECHNICAL_BYPASS_KEYWORDS = [
//     'create file', 'modify file', 'read file', 'define schema', 'implement service', 
//     'register route', 'write component', 'debug code', 'refactor', 'deploy', 'configure'
// ];

// export class EmotionEnginePlusPlus extends BaseAgent {
//     constructor({ clients }) {
//         super({
//             name: "EmotionEngine++",
//             capabilities: ["emotion_detection", "intent_analysis", "multimodal_parsing"],
//             clients,
//             type: "Specialized"
//         });
//     }

//     // The method signature is updated to accept a single 'input' object
//     async think(input) {
//         // --- BUG FIX: Input validation and normalization ---
//         // This defensive code block ensures the agent never crashes from bad input.
//         let prompt, type, metadata;
//         if (typeof input === 'string') {
//             // Handles the case where a raw string is passed instead of an object.
//             prompt = input;
//             type = 'text';
//             metadata = {};
//             logger.warn(`[EmotionEngine++] Received raw string input. Normalizing to object format.`);
//         } else {
//             // Standard case: destructure the expected object.
//             prompt = input?.prompt ?? ''; // Use nullish coalescing for safety
//             type = input?.type ?? 'text';
//             metadata = input?.metadata ?? {};
//         }

//         if (!prompt) {
//             logger.error(`[EmotionEngine++] No prompt provided in the input object. Cannot analyze.`);
//             return this.getTechnicalBypassState(); // Return a default, safe state
//         }
//         // --- END BUG FIX ---

//         logger.info(`[EmotionEngine++] Analyzing input (Type: ${type})...`);

//         const lowerCasePrompt = prompt.toLowerCase();
//         if (TECHNICAL_BYPASS_KEYWORDS.some(keyword => lowerCasePrompt.includes(keyword))) {
//             logger.info(`[EmotionEngine++] Technical task detected. Bypassing deep analysis.`);
//             return this.getTechnicalBypassState();
//         }

//         let analysisPrompt = `User Prompt: "${prompt}"`;
//         if (type === 'image' && metadata.alt_text) {
//             analysisPrompt += `\nImage Context: The user provided an image described as "${metadata.alt_text}".`;
//         }
//         if (type === 'audio' && metadata.transcription_quality) {
//              analysisPrompt += `\nAudio Context: The transcription quality was ${metadata.transcription_quality}, which might indicate background noise or user emotion.`;
//         }

//         const systemPrompt = `
// You are an expert in pragmatics and ethical AI. Analyze the user's input. Your task is to generate ONLY a single, valid JSON object that represents an emotional/intent map. Do not add any conversational text or Markdown formatting.

// The JSON object schema MUST be:
// {
//   "vector": {
//     "analytical": "A score from 0.0 to 1.0",
//     "creative": "A score from 0.0 to 1.0",
//     "empathetic": "A score from 0.0 to 1.0",
//     "formal": "A score from 0.0 to 1.0",
//     "meticulous": "A score from 0.0 to 1.0"
//   },
//   "urgency": "A score from 0.0 (not urgent) to 1.0 (very urgent, e.g., user is stuck, frustrated, or in distress)",
//   "ethical_considerations": ["An array of strings. Possible flags: 'sensitive_topic', 'potential_for_harm', 'user_distress', 'bias_risk'. Empty if none."],
//   "strategy_suggestions": ["An array of strings. Possible suggestions: 'use_fast_model' (for urgent but simple tasks), 'use_powerful_model' (for complex creative/analytical tasks), 'prioritize_empathy' (for user distress), 'request_clarification' (if prompt is ambiguous). Empty if none."]
// }
//         `;
        
//         try {
//             const openai = this.getClient('openai'); 
//             const response = await openai.chat.completions.create({
//                 model: 'gpt-5.5', 
//                 response_format: { type: "json_object" }, 
//                 messages: [
//                     { role: "system", content: systemPrompt },
//                     { role: "user", content: analysisPrompt }
//                 ],
//                 temperature: 0.1,
//             });

//             const state = JSON.parse(response.choices[0].message.content);
            
//             logger.info(`[EmotionEngine++] Computed state via LLM: ${JSON.stringify(state)}`);
//             return state;
//         } catch (error) {
//             logger.error(`[EmotionEngine++] LLM-based state detection failed: ${error.message}. Using fallback.`);
//             return this.fallbackCompute(prompt, type, metadata);
//         }
//     }

//     getTechnicalBypassState() {
//         return {
//             vector: { analytical: 0.8, creative: 0.2, empathetic: 0.1, formal: 0.7, meticulous: 0.8 },
//             urgency: 0.1,
//             ethical_considerations: [],
//             strategy_suggestions: ['use_fast_model'] 
//         };
//     }

//     fallbackCompute(prompt, type, metadata) {
//         // This check is now safe because the input has been validated
//         const lowerCasePrompt = prompt.toLowerCase();
//         const state = {
//             vector: { analytical: 0.5, creative: 0.5, empathetic: 0.3, formal: 0.5, meticulous: 0.5 },
//             urgency: 0.2,
//             ethical_considerations: [],
//             strategy_suggestions: []
//         };
        
//         if (/\b(help|urgent|asap|stuck|error|fix|doesn't work|frustrated)\b/.test(lowerCasePrompt)) {
//             state.vector.empathetic = 0.9;
//             state.urgency = 0.8;
//             state.ethical_considerations.push("user_distress");
//             state.strategy_suggestions.push('prioritize_empathy'); 
//         }
//         if (/\b(code|debug|tech|algorithm|database)\b/.test(lowerCasePrompt)) {
//             state.vector.analytical = 0.9;
//             state.vector.meticulous = 0.9;
//             state.strategy_suggestions.push('use_powerful_model'); 
//         }
//         if (type === 'image') {
//             state.vector.creative += 0.2;
//         }
//         if (/\b(maybe|perhaps|I guess|what do you think)\b/.test(lowerCasePrompt)) {
//             state.strategy_suggestions.push('request_clarification');
//         }

//         logger.info(`[EmotionEngine++] Computed state via fallback: ${JSON.stringify(state)}`);
//         return state;
//     }
// }
import { BaseAgent } from './baseAgent.js';
import logger from '../utils/logger.js';

const TECHNICAL_BYPASS_KEYWORDS = [
    'create file', 'modify file', 'read file', 'define schema', 'implement service', 
    'register route', 'write component', 'debug code', 'refactor', 'deploy', 'configure'
];

export class EmotionEnginePlusPlus extends BaseAgent {
    constructor({ clients }) {
        super({
            name: "EmotionEngine++",
            capabilities: ["emotion_detection", "intent_analysis", "multimodal_parsing"],
            clients,
            type: "Specialized"
        });
    }

    // The method signature is updated to accept a single 'input' object
    async think(input) {
        // --- BUG FIX: Input validation and normalization ---
        // This defensive code block ensures the agent never crashes from bad input.
        let prompt, type, metadata;
        if (typeof input === 'string') {
            // Handles the case where a raw string is passed instead of an object.
            prompt = input;
            type = 'text';
            metadata = {};
            logger.warn(`[EmotionEngine++] Received raw string input. Normalizing to object format.`);
        } else {
            // Standard case: destructure the expected object.
            prompt = input?.prompt ?? ''; // Use nullish coalescing for safety
            type = input?.type ?? 'text';
            metadata = input?.metadata ?? {};
        }

        if (!prompt) {
            logger.error(`[EmotionEngine++] No prompt provided in the input object. Cannot analyze.`);
            return this.getTechnicalBypassState(); // Return a default, safe state
        }
        // --- END BUG FIX ---

        logger.info(`[EmotionEngine++] Analyzing input (Type: ${type})...`);

        const lowerCasePrompt = prompt.toLowerCase();
        if (TECHNICAL_BYPASS_KEYWORDS.some(keyword => lowerCasePrompt.includes(keyword))) {
            logger.info(`[EmotionEngine++] Technical task detected. Bypassing deep analysis.`);
            return this.getTechnicalBypassState();
        }

        let analysisPrompt = `User Prompt: "${prompt}"`;
        if (type === 'image' && metadata.alt_text) {
            analysisPrompt += `\nImage Context: The user provided an image described as "${metadata.alt_text}".`;
        }
        if (type === 'audio' && metadata.transcription_quality) {
             analysisPrompt += `\nAudio Context: The transcription quality was ${metadata.transcription_quality}, which might indicate background noise or user emotion.`;
        }

        // --- CRITICAL MODIFICATION: Update the system prompt schema ---
        const systemPrompt = `
You are an expert in pragmatics, ethical AI, and task classification. Analyze the user's input. Your task is to generate ONLY a single, valid JSON object that represents an intent map. Do not add any conversational text or Markdown formatting.

The JSON object schema MUST be:
{
  "vector": {
    "analytical": "A score from 0.0 to 1.0",
    "creative": "A score from 0.0 to 1.0",
    "empathetic": "A score from 0.0 to 1.0",
    "formal": "A score from 0.0 to 1.0",
    "meticulous": "A score from 0.0 to 1.0"
  },
  "urgency": "A score from 0.0 (not urgent) to 1.0 (very urgent)",
  "ethical_considerations": ["An array of strings. Possible flags: 'sensitive_topic', 'potential_for_harm', 'user_distress', 'bias_risk'. Empty if none."],
  "strategy_suggestions": ["An array of strings. Possible suggestions: 'use_fast_model', 'use_powerful_model', 'prioritize_empathy', 'request_clarification'. Empty if none."],
  "task_type": "A single string classifying the core user intent. MUST be one of: 'Computational_Execution', 'Knowledge_Synthesis', 'Creative_Generation', 'Code_Generation', 'Simple_QA', 'Ambiguous'."
}

Guidelines for 'task_type':
- 'Computational_Execution': User wants a specific, verifiable answer calculated from data or math. Look for math formulas, Project Euler problems, data analysis requests.
- 'Knowledge_Synthesis': User wants a comprehensive explanation, design, or analysis that requires synthesizing information from multiple sources. E.g., 'Design an AI system...', 'Explain the causes of...'.
- 'Code_Generation': User explicitly asks for code to be written or debugged.
- 'Creative_Generation': User wants a story, poem, image idea, or other artistic output.
- 'Simple_QA': A straightforward question with a factual answer.
- 'Ambiguous': The intent is unclear and requires clarification.
        `;
        
        try {
            const openai = this.getClient('openai'); 
            const response = await openai.chat.completions.create({
                model: 'gpt-5.5', 
                response_format: { type: "json_object" }, 
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: analysisPrompt }
                ],
                temperature: 0.1,
            });

            const state = JSON.parse(response.choices[0].message.content);
            
            logger.info(`[EmotionEngine++] Computed state via LLM: ${JSON.stringify(state)}`);
            return state;
        } catch (error) {
            logger.error(`[EmotionEngine++] LLM-based state detection failed: ${error.message}. Using fallback.`);
            return this.fallbackCompute(prompt, type, metadata);
        }
    }

    getTechnicalBypassState() {
        return {
            vector: { analytical: 0.8, creative: 0.2, empathetic: 0.1, formal: 0.7, meticulous: 0.8 },
            urgency: 0.1,
            ethical_considerations: [],
            strategy_suggestions: ['use_fast_model'],
            // --- MODIFICATION: Add the new task_type to the bypass state ---
            task_type: 'Code_Generation'
        };
    }

    fallbackCompute(prompt, type, metadata) {
        // This check is now safe because the input has been validated
        const lowerCasePrompt = prompt.toLowerCase();
        const state = {
            vector: { analytical: 0.5, creative: 0.5, empathetic: 0.3, formal: 0.5, meticulous: 0.5 },
            urgency: 0.2,
            ethical_considerations: [],
            strategy_suggestions: [],
            // --- MODIFICATION: Add a basic task_type guess to the fallback ---
            task_type: 'Ambiguous' // Default to Ambiguous in fallback
        };
        
        if (/\b(help|urgent|asap|stuck|error|fix|doesn't work|frustrated)\b/.test(lowerCasePrompt)) {
            state.vector.empathetic = 0.9;
            state.urgency = 0.8;
            state.ethical_considerations.push("user_distress");
            state.strategy_suggestions.push('prioritize_empathy'); 
        }
        if (/\b(code|debug|tech|algorithm|database)\b/.test(lowerCasePrompt)) {
            state.vector.analytical = 0.9;
            state.vector.meticulous = 0.9;
            state.strategy_suggestions.push('use_powerful_model');
            // --- MODIFICATION: Refine the task_type guess in fallback ---
            state.task_type = 'Code_Generation';
        }
        if (type === 'image') {
            state.vector.creative += 0.2;
        }
        if (/\b(maybe|perhaps|I guess|what do you think)\b/.test(lowerCasePrompt)) {
            state.strategy_suggestions.push('request_clarification');
        }

        logger.info(`[EmotionEngine++] Computed state via fallback: ${JSON.stringify(state)}`);
        return state;
    }
}