import { v4 as uuidv4 } from 'uuid';
import Chat from '../../models/Chat.js';
import logger from '../../utils/logger.js';

// ADRE Module Imports
import { FinalSynthesizer } from './finalSynthesizer.js';
import { GlobalCritic } from './globalCritic.js';
import { HypothesisGenerator } from './hypothesisGenerator.js';
import { TaskDecomposer } from './taskDecomposer.js';
import { ToolExecutor } from './toolExecutor.js';
import { WorkspaceManager } from './workspaceManager.js';

// Existing Service Imports
import { MODEL_CONFIG } from '../../config/modelConfig.js';
import { CognitiveMirror } from '../cognitiveMirror.js';
import { Contextualizer } from '../contextualizer.js';
import { MemoryIntegrator } from '../memoryIntegrator.js';
import { storeResearchSessionResult } from '../memoryService.js';
import selfModel from '../selfModel.js';
import worldModel from '../worldModel.js';

// Constants
const MAX_ITERATIONS = 5;
const CONFIDENCE_CONVERGENCE_THRESHOLD = 0.85;

export class AuraDeepReasoningOrchestrator {
  constructor({ clients, agentRegistry }) {
    this.clients = clients;
    this.agentRegistry = agentRegistry;
    this.hypothesisGenerator = new HypothesisGenerator({ clients });
    this.taskDecomposer = new TaskDecomposer({ clients });
    this.workspaceManager = new WorkspaceManager();
    this.toolExecutor = new ToolExecutor({ clients });
    this.availableToolNames = Object.keys(this.toolExecutor.availableTools);
    this.globalCritic = new GlobalCritic({ clients });
    this.finalSynthesizer = new FinalSynthesizer({ clients });
    this.contextualizer = new Contextualizer({ clients });
    this.cognitiveMirror = new CognitiveMirror({ clients });
    this.memoryIntegrator = new MemoryIntegrator({ clients });
    this.worldModel = worldModel;
    this.selfModel = selfModel;
  }

  async runCognitiveFlywheel({ query, userId, chatId, sendStreamData = () => {} }) {
    const sessionId = uuidv4();
    const startTime = Date.now();
    let chatToSave = null;

    const logAndStream = (phase, status, details = {}) => {
      const message = `[ADRE|${sessionId}|${phase}] ${status}`;
      logger.info(message, details);
      sendStreamData('phase', { name: phase, status, ...details });
    };

    try {
      logAndStream('INGEST', 'in_progress');
      const contextualizedInput = await this.contextualizer.process(query);
      logAndStream('INGEST', 'complete', { core_question: contextualizedInput.semanticCore.core_question });
      
      logAndStream('GROK_DEFINE', 'in_progress');
      const problemDefinition = await this._defineProblem(contextualizedInput);
      logAndStream('GROK_DEFINE', 'complete');
      
      logAndStream('HYPOTHESIZE', 'in_progress');
      let activeHypotheses = await this.hypothesisGenerator.generate({ problemDefinition });
      this.workspaceManager.initializeWorkspaces(activeHypotheses);
      logAndStream('HYPOTHESIZE', 'complete', { count: activeHypotheses.length });
      
      let winningHypothesis = null;

      for (let i = 0; i < MAX_ITERATIONS; i++) {
        const cycleNum = i + 1;
        logAndStream('EXPLORE', `start_cycle_${cycleNum}`, { active_hypotheses: this.workspaceManager.getAllWorkspaces().filter(ws => ws.status === 'active').length });

        for (const workspace of this.workspaceManager.getAllWorkspaces()) {
          if (workspace.status !== 'active') continue;

          const planStep = workspace.currentPlan.shift();
          if (!planStep) {
            workspace.status = 'stalled';
            this.workspaceManager.logToWorkspace(workspace.id, 'Plan completed or stalled.');
            continue;
          }
          
          this.workspaceManager.logToWorkspace(workspace.id, `Decomposing plan step: "${planStep.step_title}"`);
          const decomposedTasks = await this.taskDecomposer.decompose({ planStep, problemContext: problemDefinition, pastEvidence: workspace.evidence, availableToolNames: this.availableToolNames });

          for (const task of decomposedTasks) {
            let taskResult;
            if (task.task_type === 'tool_use_task') {
              this.workspaceManager.logToWorkspace(workspace.id, `Executing tool: ${task.toolName} for "${task.task_name}"`);
              taskResult = await this.toolExecutor.execute(task);
              if (taskResult.success) {
                workspace.evidence.push({ source: task.toolName, summary: `Result of '${task.task_name}'`, data: taskResult.data });
              } else {
                this.workspaceManager.logToWorkspace(workspace.id, `Tool execution failed: ${taskResult.error}`);
              }
            } else if (task.task_type === 'thinking_task') {
              this.workspaceManager.logToWorkspace(workspace.id, `Executing thinking task: "${task.task_name}"`);
              
              // --- START: MODIFIED AGENT LOOKUP LOGIC ---
              let thinkerAgent;
              if (this.agentRegistry && typeof this.agentRegistry.findAgentByCapability === 'function') {
                thinkerAgent = this.agentRegistry.findAgentByCapability('thinking');
                
                // Fallback: Try finding specific agent types if general 'thinking' capability misses
                if (!thinkerAgent) {
                    thinkerAgent = this.agentRegistry.findAgentByCapability('analysis') || 
                                   this.agentRegistry.findAgentByCapability('synthesis');
                }
              }

              if (thinkerAgent && typeof thinkerAgent.think === 'function') {
                this.workspaceManager.logToWorkspace(workspace.id, `Using dedicated agent [${thinkerAgent.name || 'Thinker'}] with 'thinking' capability.`);
                taskResult = await thinkerAgent.think({ prompt: task.prompt, context: workspace.evidence });
              } else {
                // Improved Fallback Log
                logger.warn(`[ADRE|${sessionId}] No dedicated 'thinker' agent found. Falling back to Orchestrator LLM execution.`);
                this.workspaceManager.logToWorkspace(workspace.id, `Note: Executing via Orchestrator LLM (no dedicated agent).`);

                const fallbackPrompt = `You are an AI assistant performing a "thinking task". Based on the evidence collected so far, provide a thoughtful response to the following prompt.\n\n**Evidence/Context:**\n${JSON.stringify(workspace.evidence.slice(-5), null, 2)}\n\n**Prompt:**\n${task.prompt}`;
                
                const topTierModel = MODEL_CONFIG.REASONING.TOP_TIER;
                const response = await this.clients[topTierModel.client].chat.completions.create({ model: topTierModel.model, messages: [{ role: 'user', content: fallbackPrompt }] });
                taskResult = { content: response.choices[0].message.content };
              }
              // --- END: MODIFIED AGENT LOOKUP LOGIC ---
              
              if(taskResult && taskResult.content) {
                this.workspaceManager.logToWorkspace(workspace.id, `Thinking task result: ${taskResult.content.substring(0, 100)}...`);
              }
            }
            workspace.tasks.push({ ...task, result: taskResult });
          }
        }
        
        logAndStream('EXPLORE', `end_cycle_${cycleNum}`);
        
        logAndStream('CRITIQUE', `start_cycle_${cycleNum}`);
        const reviewResult = await this.globalCritic.review({ workspaces: this.workspaceManager.getAllWorkspaces() });
        activeHypotheses = reviewResult.nextActiveHypotheses;
        this.workspaceManager.getAllWorkspaces().forEach(ws => {
          if (ws.status === 'active' && !activeHypotheses.some(h => h.id === ws.id)) {
            this.workspaceManager.updateWorkspace(ws.id, { status: 'pruned' });
          }
        });
        logAndStream('CRITIQUE', `end_cycle_${cycleNum}`, { remaining: activeHypotheses.length, pruned: reviewResult.prunedCount });
        
        winningHypothesis = activeHypotheses.find(h => h.confidence >= CONFIDENCE_CONVERGENCE_THRESHOLD);
        if (winningHypothesis || activeHypotheses.length === 0) break;
      }

      if (!winningHypothesis) {
        logger.warn(`[ADRE|${sessionId}|CONVERGENCE] Convergence threshold not met. Selecting best-effort hypothesis.`);
        const viableWorkspaces = this.workspaceManager.getAllWorkspaces().filter(ws => ws.status !== 'pruned');
        if (viableWorkspaces.length === 0) throw new Error("Reasoning cycle concluded with all hypotheses pruned and no confident result.");
        viableWorkspaces.sort((a, b) => b.confidence - a.confidence);
        winningHypothesis = viableWorkspaces[0].hypothesis;
        logAndStream('CONVERGENCE', 'best_effort', { winner: winningHypothesis.title, confidence: viableWorkspaces[0].confidence });
      } else {
        const winnerWorkspaceForLog = this.workspaceManager.getWorkspace(winningHypothesis.id);
        logAndStream('CONVERGENCE', 'threshold_met', { winner: winningHypothesis.title, confidence: winnerWorkspaceForLog.confidence });
      }

      logAndStream('SYNTHESIZE', 'in_progress');
      const winnerWorkspace = this.workspaceManager.getWorkspace(winningHypothesis.id);
      
      // Generate the report
      const finalReport = await this.finalSynthesizer.composeReport({ 
          workspace: winnerWorkspace, 
          originalQuery: query, 
          problemDefinition: problemDefinition 
      });
      logAndStream('SYNTHESIZE', 'complete');
      
      // 1. Safely extract variables to prevent any backend crashes
      const winningHypothesisText = finalReport?.winningHypothesis || finalReport?.winning_hypothesis || 'Final Conclusion';
      const confidenceNum = finalReport?.confidenceScore || finalReport?.confidence_score || 0;
      const finalAnswerText = finalReport?.finalAnswer || finalReport?.final_answer || 'No detailed answer provided.';
      
      // 2. Guarantee evidence is an array
      const rawEvidence = finalReport?.supportingEvidence || finalReport?.supporting_evidence;
      const evidenceArray = Array.isArray(rawEvidence) ? rawEvidence : [];
      
      // 3. Build the Markdown String
      const formattedChatResponse = `### Aura Deep Reasoning Report\n\n**Winning Hypothesis:** *${winningHypothesisText}* (Confidence: ${(confidenceNum * 100).toFixed(1)}%)\n\n---\n\n**Executive Summary:**\n> ${finalReport?.summary || 'No summary generated.'}\n\n---\n\n**Detailed Answer:**\n${finalAnswerText}\n\n---\n\n**Key Supporting Evidence:**\n${evidenceArray.map(e => `* **[${e?.source || 'System'}]** ${(e?.summary || '').replace(/'/g, "")}`).join('\n')}`;
      
      // 4. SEND BOTH to the frontend! 
      // 'content' gets the text string, 'reportData' gets the JSON array.
      sendStreamData('final_response', { 
          content: formattedChatResponse,
          reportData: finalReport // Your frontend can safely read finalReport.supportingEvidence from here!
      });
      
      logAndStream('PERSIST', 'in_progress');
      const userMessage = { role: 'user', content: query };
      const assistantMessage = { role: 'assistant', content: formattedChatResponse };

      if (chatId) {
          chatToSave = await Chat.findOne({ _id: chatId, userId: userId, isActive: true });
          if (chatToSave) chatToSave.messages.push(userMessage, assistantMessage);
      }

      if (!chatToSave) {
          const title = query.length > 50 ? query.substring(0, 47) + '...' : query;
          chatToSave = new Chat({ userId: userId, title, messages: [userMessage, assistantMessage] });
      }
      await chatToSave.save();
      logger.info(`[ADRE|${sessionId}|PERSIST] Chat saved successfully to document ${chatToSave._id}`);
      logAndStream('PERSIST', 'complete');
            
      logAndStream('LEARN', 'in_progress');
      finalReport.traceId = sessionId;
      await storeResearchSessionResult({ userId, query, response: JSON.stringify(finalReport), metadata: { adreSessionId: sessionId, executionTimeMs: Date.now() - startTime } });
      await this.cognitiveMirror.reflect(finalReport);
      await this.memoryIntegrator.saveCognitiveTrace({ ...finalReport, prompt: query, finalStatus: 'success', attempt: 1, executionTimeMs: Date.now() - startTime });
      logAndStream('LEARN', 'complete');

    } catch (error) {
      logger.error(`[ADRE|${sessionId}] CRITICAL FAILURE in Cognitive Flywheel: ${error.message}`, { stack: error.stack });
      sendStreamData('error', { message: `A critical error occurred in the reasoning engine: ${error.message}` });
      if (this.memoryIntegrator) {
          try {
              await this.memoryIntegrator.saveCognitiveTrace({ traceId: sessionId, prompt: query, finalStatus: 'error', error: error.message, attempt: 1, summary: 'CRITICAL FAILURE', finalAnswer: `The reasoning process failed with the error: ${error.message}`, executionTimeMs: Date.now() - startTime });
              logger.info(`[ADRE|${sessionId}|LEARN] Logged CRITICAL FAILURE to memory.`);
          } catch (memError) {
              logger.error(`[ADRE|${sessionId}|LEARN] Failed to log the critical failure to memory.`, { memoryError: memError.message });
          }
      }
    } finally {
      if (typeof sendStreamData.writableEnded === 'undefined' || !sendStreamData.writableEnded) {
        sendStreamData('done', { message: "Reasoning process concluded.", chatId: chatToSave ? chatToSave._id.toString() : null });
      }
    }
  }

  async _defineProblem(contextualizedInput) {
    let worldKnowledgeQuery = contextualizedInput.semanticCore.entities.join(' ');
    if (!worldKnowledgeQuery || worldKnowledgeQuery.trim() === '') {
      logger.warn(`[ADRE|_defineProblem] No entities extracted. Falling back to use the core question for World Model query.`);
      worldKnowledgeQuery = contextualizedInput.semanticCore.core_question;
    }
    const worldKnowledge = await this.worldModel.query(worldKnowledgeQuery);
    const selfCapabilities = await this.selfModel.query("reasoning, web search, code execution, academic research");
    const prompt = `You are a world-class problem analyst. Your task is to deeply analyze the following user query and create a structured "Problem Definition".\n\n**User Query:** "${contextualizedInput.semanticCore.core_question}"\n\n**Relevant World Knowledge:** \n- ${worldKnowledge.summary}\n\n**My Known Capabilities:** \n- ${selfCapabilities.summary}\n\nBased on all the above, generate a JSON object with the following structure:\n{ "rephrased_problem": "A clear, concise, and unambiguous rephrasing of the user's core goal.", "success_criteria": ["An array of measurable, objective criteria that would define a successful resolution to this problem."], "key_constraints_and_boundaries": ["An array of known constraints, like ethical boundaries, resource limits, or specified user constraints."], "initial_unknowns": ["A list of critical information that is currently missing and must be found to solve the problem."], "required_tool_categories": ["A list of tool categories that will likely be needed, e.g., 'academic_search', 'web_search', 'data_analysis', 'code_execution'."] }`;
    const topTierModel = MODEL_CONFIG.REASONING.TOP_TIER;
    const response = await this.clients[topTierModel.client].chat.completions.create({ model: topTierModel.model, messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' } });
    return JSON.parse(response.choices[0].message.content);
  }
}