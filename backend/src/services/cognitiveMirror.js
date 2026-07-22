// backend/src/services/cognitiveMirror.js (FIXED)

import SelfModel from './selfModel.js';
import WorldModel from './worldModel.js';
import logger from '../utils/logger.js';

/**
 * @class CognitiveMirror
 * The internal reflection module for Nuclear X (Phase 6).
 * It analyzes a completed cognitive cycle to generate insights, track performance,
 * and update the system's self-model and world-model.
 */
export class CognitiveMirror {
    constructor({ clients }) {
        if (!clients?.openai) {
            throw new Error("[CognitiveMirror] Requires OpenAI client for generating commentary.");
        }
        this.openai = clients.openai;
        logger.info('CognitiveMirror v2 initialized.');
    }

    /**
     * The main entry point for self-reflection after a cognitive cycle is complete.
     * @param {object} cognitiveTrace - The complete record of the concluded cycle.
     */
    async reflect(cognitiveTrace) {
        logger.info(`[CognitiveMirror] Beginning reflection for trace ID: ${cognitiveTrace.id}`);

        // 1. Generate the internal analytical summary.
        const commentary = await this.generateInternalCommentary(cognitiveTrace);
        cognitiveTrace.reflection = commentary; // Attach reflection to the trace
        
        // 2. Update the SelfModel with performance metrics and lessons learned.
        await this.updateSelfModel(cognitiveTrace);

        // 3. (Optional) Update the WorldModel if new, high-confidence knowledge was discovered.
        if (cognitiveTrace.newKnowledge) {
            await this.updateWorldModel(cognitiveTrace.newKnowledge);
        }

        logger.info(`[CognitiveMirror] Reflection complete for trace ID: ${cognitiveTrace.id}`);
        return cognitiveTrace;
    }

    // --- generateInternalCommentary remains unchanged ---
    async generateInternalCommentary(cognitiveTrace) {
        // More concise trace summarization for the prompt
        const summarizedThoughts = cognitiveTrace.thoughts?.map(t =>
            `- Agent ${t.agentName}: [Status: ${t.status}] ${t.content?.substring(0, 150)}...`
        ).join('\n') || 'No thoughts recorded.';
        
        const systemPrompt = "You are the CognitiveMirror, an internal analysis module for a multi-agent AI. Your task is to analyze the provided cognitive cycle trace and create a concise, structured internal commentary. Focus on cause-and-effect for learning. Identify the root cause of failures or the key contributors to success.";
        
        const userPrompt = `
# Cognitive Cycle Trace Analysis
- **Trace ID:** ${cognitiveTrace.id}
- **Final Status:** ${cognitiveTrace.finalStatus}
- **Final Confidence:** ${cognitiveTrace.confidence ? `${(cognitiveTrace.confidence.score * 100).toFixed(1)}% (Reason: ${cognitiveTrace.confidence.reason})` : 'N/A (Cycle failed before confidence calculation)'}
- **Meta-Loop Activated:** ${cognitiveTrace.metaStrategicLoopActivated ? 'Yes' : 'No'}

# Trace Summary
**Initial Plan:** 
${cognitiveTrace.taskGraph?.mainGoal || 'N/A'}

**Agent Thoughts:**
${summarizedThoughts}

**Critique Council Summary:**
${JSON.stringify(cognitiveTrace.critique, null, 2)}

---
## Required Analysis (Provide in Markdown):

### 1. Root Cause Analysis:
What was the primary reason for the final outcome (success or failure)? Pinpoint the specific step (e.g., poor retrieval, flawed thought from Agent-X, effective critique).

### 2. Key Insight / Lesson Learned:
What is the single most important lesson from this cycle that the system should learn for the future?

### 3. Actionable Feedback:
Suggest one specific, actionable change for future cycles (e.g., "Prioritize Agent-Y for this task type", "Adjust retriever K value", "Refine system prompt for critique").
`;

        try {
            const response = await this.openai.chat.completions.create({
                model: "gpt-5.5",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                temperature: 0.3,
                max_tokens: 1024,
            });
            return response.choices[0].message.content;
        } catch (error) {
            logger.error(`[CognitiveMirror] Failed to generate internal commentary: ${error.message}`);
            return "Internal commentary generation failed due to an error.";
        }
    }


    /**
     * Updates the SelfModel based on the reflection outcome.
     * @param {object} cognitiveTrace
     * @private
     */
    async updateSelfModel(cognitiveTrace) {
        // --- START OF FIX ---
        // We will now call the correct SelfModel method: logTaskCompletion
        
        if (cognitiveTrace.thoughts) {
            const successfulAgentName = cognitiveTrace.critique?.bestThought?.agentName || null;
            
            for (const thought of cognitiveTrace.thoughts) {
                if (!thought.agentName) continue; // Skip thoughts without a clear agent owner

                const wasSuccessful = (thought.agentName === successfulAgentName);
                
                // Construct the payload for the logTaskCompletion method.
                // We don't have duration here, so we'll use a placeholder.
                const taskData = {
                    agentName: thought.agentName,
                    durationMs: 0, // Placeholder as we don't track per-thought duration here
                    wasSuccessful: wasSuccessful,
                    taskId: cognitiveTrace.id, // Use the trace ID as a reference
                };

                // Await the correct function call
                await SelfModel.logTaskCompletion(taskData);
            }
        }
        
        // This part was likely intended but missing, let's make it robust.
        // There is no logStrategyOutcome function, but logSystemAction is perfect for this.
        const strategy = cognitiveTrace.strategy;
        if (strategy?.mutationReason) { // A good indicator that MetaReactor ran
             await SelfModel.logSystemAction('STRATEGY_MUTATION', {
                strategy,
                reason: strategy.mutationReason,
                confidence: cognitiveTrace.confidence?.score,
                success: cognitiveTrace.finalStatus === 'success' // Did the mutation ultimately succeed?
            });
        }
        // --- END OF FIX ---
    }


    /**
     * Updates the WorldModel with new, validated facts.
     * @param {object[]} newKnowledge - An array of new facts to add.
     * @private
     */
    async updateWorldModel(newKnowledge) {
        logger.info(`[CognitiveMirror] Updating WorldModel with ${newKnowledge.length} new facts.`);
        for (const fact of newKnowledge) {
            await WorldModel.addFact(fact.sourceNode, fact.relationship, fact.targetNode);
        }
    }
}