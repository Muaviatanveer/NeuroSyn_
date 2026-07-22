import logger from '../utils/logger.js';
import SelfModel from './selfModel.js'; // This is referenced in your original file.

/**
 * @class MetaReactor
 * @description A robust orchestrator for the AGI's self-improvement and a quality control unit.
 */
export class MetaReactor {
    /**
     * @param {object} dependencies
     * @param {object} dependencies.ethicsCritic - The instantiated EthicsCriticAgent.
     * @param {object} dependencies.deployer - The instantiated AutonomousDeployer.
     * @param {object} dependencies.strategyMutator - The instantiated StrategyMutator.
     * @param {object} dependencies.clients - The collection of LLM clients.
     */
    constructor({ ethicsCritic, deployer, strategyMutator, clients }) {
        if (!ethicsCritic || !deployer || !strategyMutator || !clients) {
            throw new Error("MetaReactor requires all dependencies (ethicsCritic, deployer, strategyMutator, clients) to be provided.");
        }
        this.ethicsCritic = ethicsCritic;
        this.deployer = deployer;
        this.strategyMutator = strategyMutator;
        this.clients = clients;

        logger.info(`MetaReactor received clients: ${Object.keys(this.clients).join(', ')}`);

        this.llmClient = this.clients.anthropic || this.clients.openai;
        if (!this.llmClient) {
            throw new Error("MetaReactor could not find a required 'anthropic' or 'openai' client in the provided clients object.");
        }

        this.currentProposal = null;
        logger.info('MetaReactor v3+ (real-life) initialized with injected dependencies.');
    }

    /**
     * Performs a quality check on a final synthesized text.
     */
    async detectIncompletenessOrBias({ text, query }) {
        logger.info('[MetaReactor] Performing final quality check on synthesized output...');
        
        const anthropicClient = this.clients.anthropic;

        if (!anthropicClient || typeof anthropicClient.messages?.create !== 'function') {
            const errorMsg = "Anthropic client is missing or invalid. It does not have a 'messages.create' function.";
            logger.error(`[MetaReactor] ${errorMsg}`);
            logger.debug(`[MetaReactor] Invalid anthropicClient object: ${JSON.stringify(anthropicClient)}`);
            return { isSufficient: false, feedback: `Quality check system failed: ${errorMsg}` };
        }

        const systemPrompt = `
You are an extremely strict Quality Assurance and Compliance AI. Your single most important job is to ensure the generated text EXACTLY matches the user's original request in terms of format, persona, and intent.
Analyze the provided "Synthesized Text" against the "Original User Query."
Your evaluation has two steps:
1.  **Compliance Check (Highest Priority):** Did the text fulfill the user's core command? If the user asked for a four-paragraph abstract in the persona of a mathematician, did it produce exactly that? Or did it produce a summary, an analysis, or something else? Failure to meet the requested format or persona is an automatic failure.
2.  **Quality Check:** If and only if the compliance check passes, is the text high-quality (coherent, fact-based, unbiased)?
Respond with ONLY a valid JSON object in the format:
{
  "is_sufficient": <true_or_false>,
  "feedback": "<A concise, one-sentence explanation for your decision. If it fails compliance, state EXACTLY how it failed (e.g., 'The output is an analysis of the topic, not the requested pre-print abstract.'). If it passes, state 'The output meets all format, persona, and quality requirements.'>"
}
`;

        const userPrompt = `Original User Query: "${query}"\n\nSynthesized Text for Review:\n"""\n${text}\n"""`;
        
        try {
            const response = await anthropicClient.messages.create({
                // --- FIX: Use the current, stable model identifier ---
                model: 'claude-sonnet-4-6',
                max_tokens: 512,
                system: systemPrompt,
                messages: [{ 
                    role: "user", 
                    content: [{ type: 'text', text: userPrompt }] 
                }],
            });

            const responseText = response.content?.[0]?.text;
            if (!responseText) {
                throw new Error("LLM response was empty or in an unexpected format.");
            }

            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error("LLM did not return a valid JSON object in its response.");
            
            const result = JSON.parse(jsonMatch[0]);
            logger.info(`[MetaReactor] Quality check complete. Sufficient: ${result.is_sufficient}. Feedback: ${result.feedback}`);
            return { isSufficient: result.is_sufficient, feedback: result.feedback };
        } catch (error) {
            logger.error(`[MetaReactor] Quality check analysis failed: ${error.message}\nSTACK: ${error.stack}`);
            return { isSufficient: false, feedback: `Quality check system failed: ${error.message}` };
        }
    }
    
    // ... (rest of the class is unchanged)
    async handleProposal(proposal) {
        if (this.currentProposal) {
            const message = "Another self-improvement proposal is already in progress. Rejecting new proposal.";
            logger.warn(`[MetaReactor] ${message}`);
            return { status: 'REJECTED_AS_DUPLICATE', message, proposalId: this.currentProposal.id };
        }
        this.currentProposal = proposal;
        logger.warn(`[MetaReactor] Accepted new proposal for '${proposal.targetFile}'. Beginning review workflow.`);
        try {
            const reviewDecision = await this._runEthicalReview(proposal);
            if (reviewDecision.decision !== 'approved') {
                const result = { status: 'REJECTED_BY_ETHICS', message: reviewDecision.reason, proposal };
                await SelfModel.logSystemAction('SELF_IMPROVEMENT_REJECTED', result);
                return result;
            }
            const deploymentResult = await this._runDeployment(proposal);
            if (!deploymentResult.success) {
                const result = { status: 'DEPLOYMENT_FAILED', message: deploymentResult.reason, failedBranch: deploymentResult.failedBranch, proposal };
                await SelfModel.logSystemAction('SELF_IMPROVEMENT_FAILURE', result);
                return result;
            }
            const finalResult = {
                status: 'APPROVED_AND_DEPLOYED',
                message: 'Proposal was successfully reviewed, deployed, and activated.',
                deployment: deploymentResult,
                proposal
            };
            await SelfModel.logSystemAction('SELF_IMPROVEMENT_SUCCESS', finalResult);
            return finalResult;
        } catch (error) {
            logger.error(`[MetaReactor] Unhandled exception during proposal handling. ${error.message}\nSTACK: ${error.stack}`);
            const result = { status: 'CRITICAL_FAILURE', message: error.message, proposal };
            await SelfModel.logSystemAction('SELF_IMPROVEMENT_CRITICAL_FAILURE', result);
            return result;
        } finally {
            this.currentProposal = null;
        }
    }
    
    async _runEthicalReview(proposal) {
        logger.info(`[MetaReactor] Stage 1/2: Submitting proposal to EthicsCriticAgent.`);
        const reviewTask = { type: 'ethical_review', proposal };
        const decision = await this.ethicsCritic.handleTask(reviewTask); 
        logger.info(`[MetaReactor] EthicsCriticAgent responded with decision: '${decision.decision}'.`);
        return decision;
    }
    
    async _runDeployment(proposal) {
        logger.warn(`[MetaReactor] Stage 2/2: Proposal approved. Submitting to AutonomousDeployer.`);
        const deploymentTask = { type: 'deployment', proposal };
        const result = await this.deployer.handleTask(deploymentTask);
        if (result.success) {
            logger.info(`[MetaReactor] AutonomousDeployer reported successful deployment. Commit: ${result.commit}`);
        } else {
            logger.error(`[MetaReactor] AutonomousDeployer reported a deployment failure: ${result.reason}`);
        }
        return result;
    }
    
    async handleLowConfidence({ currentStrategy, confidence, cognitiveTrace }) {
        logger.warn(`[MetaReactor] Low confidence detected: ${confidence.score.toFixed(2)}. Invoking reactive strategy mutator.`);
        return this.strategyMutator.think({
            failedStrategy: currentStrategy,
            confidence,
            cognitiveTrace
        });
    }
}