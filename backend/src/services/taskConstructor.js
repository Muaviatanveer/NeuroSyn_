// import { v4 as uuidv4 } from 'uuid';
// import logger from '../utils/logger.js';

// // --- ENHANCEMENT: Define a library of prioritized rules with regex ---
// const TASK_RULES = [
//     // Priority 1: System & Self-Improvement Tasks (Most specific)
//     { regex: /self_improvement|optimize|fix the bug|enhance/i, task: 'self_improvement', assignedAgent: 'SelfOptimizerAgent', log: "V3+ route: Assigning self-improvement task to 'SelfOptimizerAgent'." },
//     { regex: /learning cycle|ingest new data/i, task: 'learning', assignedAgent: 'ContinuousLearner', log: "V3+ route: Assigning learning task to 'ContinuousLearner'." },
//     { regex: /ethical review|ethics check/i, task: 'ethical_review', assignedAgent: 'EthicsCriticAgent', log: "V3+ route: Assigning ethics review task to 'EthicsCriticAgent'." },
//     { regex: /deploy|apply the change/i, task: 'deployment', assignedAgent: 'AutonomousDeployer', log: "V3+ route: Assigning deployment task to 'AutonomousDeployer'." },

//     // Priority 2: File I/O Operations
//     { regex: /create (a )?new file|create file named|create .+?\.(js|jsx|ts|py|json|css|html|md)/i, task: 'create_file', log: 'File I/O route: Task is to create a new file.' },
//     { regex: /modify (the )?file|update file|edit file|add to .+?\.(js|jsx|ts|py|json|css|html|md)/i, task: 'modify_file', log: 'File I/O route: Task is to modify an existing file.' },
//     { regex: /read the content of|load file/i, task: 'read_file', log: 'File I/O route: Task is to read a file.' },
    
//     // Priority 3: Specific Code Generation Tasks
//     { regex: /define (a )?(mongoose|mongodb|mongo) schema/i, task: 'generate_mongoose_schema', log: 'Code route: Task is to generate a Mongoose schema.' },
//     { regex: /create (an )?express route|register new api endpoint/i, task: 'generate_express_route', log: 'Code route: Task is to generate an Express route.' },
//     { regex: /write (a )?react component/i, task: 'generate_react_component', log: 'Code route: Task is to generate a React component.' },
//     { regex: /implement (a )?service|create (a )?logic service/i, task: 'generate_service_logic', log: 'Code route: Task is to generate business logic for a service.' },
    
//     // Priority 3.5 (CRITICAL): Specific Problem-Solving & Verification
//     { 
//         regex: /verify|validate|test case|check the result/i, 
//         task: 'verify_solution', 
//         log: "V3+ route: Assigning solution verification task." 
//     },

//     // Priority 4: General Code & Retrieval
//     { regex: /python|script|code|visualize|mathematical problem/i, task: 'generate_and_refine_code', assignedAgent: 'DeepSeekThinker-v1', log: "Special route: Assigning general code generation task to 'DeepSeekThinker-v1'." },
//     { regex: /retrieve|find|historical context|overview|significance/i, task: 'retrieve_context', log: 'Standard route: Task is to retrieve context.' },

//     // Priority 5: Fallback for generic thinking/synthesis
//     { regex: /explain|summarize|synthesize|formulate|describe|brainstorm/i, task: 'generate_thoughts', log: 'Standard route: Task is a generic thought generation or synthesis.' }
// ];

// class TaskConstructor {
//     constructor() {
//         logger.info("TaskConstructor initialized.");
//     }

//     /**
//      * --- ENHANCEMENT: This function is now rule-based and much more accurate ---
//      * Maps a high-level step to a concrete task using a prioritized rule set.
//      * @param {string} stepDescription - A natural language description of the step.
//      * @returns {{ task: string, parameters: object, assignedAgent: string|null }} A task definition.
//      */
//     mapStepToTask(stepDescription) {
//         // --- NEW LOGIC: Iterate through the rules and find the first match ---
//         for (const rule of TASK_RULES) {
//             if (rule.regex.test(stepDescription)) {
//                 if (rule.log) {
//                     logger.info(`[TaskConstructor] ${rule.log}`);
//                 }
//                 // Pass the original description for context
//                 const parameters = { original_step: stepDescription };
//                 // Add language parameter if a code task is detected
//                 if (rule.task.startsWith('generate_')) {
//                     const langMatch = stepDescription.match(/\.(js|jsx|py|ts)/);
//                     if (langMatch) parameters.language = langMatch[1];
//                 }
                
//                 return {
//                     task: rule.task,
//                     parameters,
//                     assignedAgent: rule.assignedAgent || null // Use rule's agent or null
//                 };
//             }
//         }
//         // --- END NEW LOGIC ---

//         // This is now the final fallback if NO rules match
//         logger.warn(`[TaskConstructor] No specific rule matched for step: "${stepDescription}". Defaulting to 'generate_thoughts'.`);
//         return { task: 'generate_thoughts', parameters: { original_step: stepDescription }, assignedAgent: null };
//     }

//     /**
//      * This existing graph-building logic is sound and remains unchanged.
//      */
//     buildGraph(contextualizedInput, highLevelPlan) {
//         const graphId = uuidv4();
//         const nodes = [];
//         const edges = [];
//         let previousNodeId = null;

//         const isMetaGoal = !!contextualizedInput.metaGoal;
//         const mainGoal = isMetaGoal ? contextualizedInput.metaGoal.description : contextualizedInput.semanticCore.core_question;
//         const rootNodeType = isMetaGoal ? 'meta_goal' : 'goal';

//         const rootNode = {
//             id: `task-${uuidv4()}`,
//             label: 'MainGoal',
//             details: `Achieve goal: "${mainGoal}"`,
//             status: 'pending',
//             type: rootNodeType,
//             task: null,
//             parameters: {},
//             dependencies: [],
//             assignedAgent: null,
//         };
//         nodes.push(rootNode);
//         previousNodeId = rootNode.id;
        
//         highLevelPlan.steps.forEach((stepDescription, index) => {
//             const { task, parameters, assignedAgent } = this.mapStepToTask(stepDescription);
//             const nodeId = `task-${uuidv4()}`;
//             const node = {
//                 id: nodeId,
//                 task: task,
//                 parameters: parameters,
//                 assignedAgent: assignedAgent, 
//                 label: `SubTask-${index + 1}: ${stepDescription}`,
//                 details: `Execute step: "${stepDescription}" to contribute to goal "${mainGoal}"`,
//                 status: 'pending',
//                 type: 'action',
//                 dependencies: [previousNodeId],
//             };
//             nodes.push(node);

//             const edge = {
//                 id: `edge-${uuidv4()}`,
//                 from: previousNodeId,
//                 to: nodeId,
//                 type: 'sequential_dependency'
//             };
//             edges.push(edge);
            
//             previousNodeId = nodeId;
//         });

//         const taskGraph = {
//             id: graphId,
//             mainGoal: mainGoal,
//             createdAt: new Date().toISOString(),
//             status: 'pending',
//             nodes,
//             edges,
//         };
        
//         logger.info(`TaskConstructor: Built TaskGraph ${graphId} for a ${rootNodeType} with ${nodes.length} nodes.`);
//         return taskGraph;
//     }
// }
// const instance = new TaskConstructor();
// export default instance;
// src/services/taskConstructor.js

import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';
// --- NEW: Import the agent registry to make it dynamic ---
import agentRegistry from './agentRegistry.js';

// --- DEPRECATED: We will no longer use this static list ---

class TaskConstructor {
    constructor() {
        logger.info("TaskConstructor initialized.");
    }

    // --- COMPLETE REFACTOR of mapStepToTask ---
    /**
     * Maps a high-level step to a concrete task by consulting the AgentRegistry
     * and using a fallback LLM for ambiguous steps.
     * @param {string} stepDescription - A natural language description of the step.
     * @returns {Promise<{ task: string, parameters: object, assignedAgent: string|null }>} A task definition.
     */
    async mapStepToTask(stepDescription) {
        // For now, we'll use a simplified LLM call to map NL -> task.
        // This is more flexible than hardcoded regex.
        const allRegisteredTasks = agentRegistry.listAllAgents().flatMap(agent => 
            Object.keys(agent.metadata.capabilities)
        );
        // A generic 'generate_thoughts' should always be an option.
        allRegisteredTasks.push('generate_thoughts'); 

        const mappingPrompt = `
You are a task mapping specialist. Given a step from a plan, choose the single best-matching task from the provided list.
Respond with ONLY a single, valid JSON object with the format: {"task": "chosen_task_name"}

Plan Step: "${stepDescription}"
Available Tasks: ${JSON.stringify(allRegisteredTasks)}
`;
        // NOTE: You would use one of your LLM clients here.
        // This is a placeholder for the LLM call.
        // const chosenTask = await someLLMClient.complete(mappingPrompt); 
        // For this example, let's simulate the LLM's logic
        let chosenTaskName = 'generate_thoughts'; // Default fallback
        
        // --- Simulated LLM Logic ---
        // This simulates a more intelligent mapping than random chance.
        // In a real system, this block would be replaced by an actual LLM call.
        const agentInfoForStep = agentRegistry.findAgentForTask(stepDescription.split(' ')[0].toLowerCase());
        if (agentInfoForStep) {
            chosenTaskName = agentInfoForStep.capability.task;
        } else if (/optimize|enhance|refactor|improve/i.test(stepDescription)) {
            chosenTaskName = 'self_improvement';
        } else if (/verify|validate|test|check/i.test(stepDescription)) {
            chosenTaskName = 'verify_solution';
        } else if (/code|script|implement|generate/i.test(stepDescription)) {
            chosenTaskName = 'generate_and_refine_code';
        }
        // --- End Simulated LLM Logic ---

        const agentInfo = agentRegistry.findAgentForTask(chosenTaskName);
        
        if (agentInfo) {
            logger.info(`[TaskConstructor] Mapped step to task '${chosenTaskName}', to be handled by agent '${agentInfo.agentName}'.`);
            // --- CRITICAL: We now create parameters that fit the agent's schema ---
            // This is a simplified example. A real implementation would inspect `agentInfo.capability.schema`
            // and try to populate the parameters from the stepDescription.
            const parameters = {
                goal: stepDescription, // Pass the full step as the goal
                context: "This task is part of a larger plan." 
            };
            return {
                task: chosenTaskName,
                parameters: parameters,
                assignedAgent: agentInfo.agentName
            };
        } else {
            // This is the fallback for tasks that have no registered agent (like generate_thoughts).
            logger.warn(`[TaskConstructor] No agent found for task '${chosenTaskName}'. Defaulting to 'generate_thoughts'.`);
            return {
                task: 'generate_thoughts',
                parameters: { original_step: stepDescription },
                assignedAgent: null
            };
        }
    }

    /**
     * Builds a dependency graph of tasks from a high-level plan.
     * This is now an async function.
     */
    async buildGraph(contextualizedInput, highLevelPlan) {
        const graphId = uuidv4();
        const nodes = [];
        const edges = [];
        let previousNodeId = null;

        const isMetaGoal = !!contextualizedInput.metaGoal;
        const mainGoal = isMetaGoal ? contextualizedInput.metaGoal.description : (contextualizedInput.semanticCore?.core_question || contextualizedInput.originalInput.prompt);
        const rootNodeType = isMetaGoal ? 'meta_goal' : 'goal';

        const rootNode = {
            id: `task-${uuidv4()}`,
            label: 'MainGoal',
            details: `Achieve goal: "${mainGoal}"`,
            status: 'pending',
            type: rootNodeType,
            task: null,
            parameters: {},
            dependencies: [],
            assignedAgent: null,
        };
        nodes.push(rootNode);
        previousNodeId = rootNode.id;
        
        // --- MODIFICATION: Loop must handle async call ---
        for (const stepDescription of highLevelPlan.steps) {
            // --- MODIFICATION: This call is now asynchronous ---
            const { task, parameters, assignedAgent } = await this.mapStepToTask(stepDescription);
            
            const nodeId = `task-${uuidv4()}`;
            const node = {
                id: nodeId,
                task: task,
                parameters: parameters,
                assignedAgent: assignedAgent, 
                label: `SubTask: ${stepDescription}`,
                details: `Execute step: "${stepDescription}" to contribute to goal "${mainGoal}"`,
                status: 'pending',
                type: 'action',
                dependencies: [previousNodeId],
            };
            nodes.push(node);

            const edge = {
                id: `edge-${uuidv4()}`,
                from: previousNodeId,
                to: nodeId,
                type: 'sequential_dependency'
            };
            edges.push(edge);
            
            previousNodeId = nodeId;
        }

        const taskGraph = {
            id: graphId,
            mainGoal: mainGoal,
            createdAt: new Date().toISOString(),
            status: 'pending',
            nodes,
            edges,
        };
        
        logger.info(`TaskConstructor: Built TaskGraph ${graphId} for a ${rootNodeType} with ${nodes.length} nodes.`);
        return taskGraph;
    }
}
const instance = new TaskConstructor();
export default instance;