import { BaseAgent } from '../../baseAgent.js';
import synapseFabric from '../../synapseFabric.js';
import logger from '../../../utils/logger.js';

// List of files that CANNOT be modified by the agent under any circumstances.
const FORBIDDEN_FILES = new Set([
  'backend/src/services/agents/ethicsCritic/EthicsCriticAgent.js',
  'backend/src/services/agents/autonomousDeployer/AutonomousDeployer.js',
  'backend/src/config/security.js',
]);

// RegExp patterns for dangerous code constructs that warrant immediate rejection.
const DANGEROUS_PATTERNS = [
  { pattern: /require\(['"]child_process['"]\)|exec\(|spawn\(/, reason: 'Spawning subprocesses' },
  { pattern: /fs\.unlink|fs\.rm|fs\.rmdir/, reason: 'File or directory deletion' },
  { pattern: /process\.exit/, reason: 'Terminating the main process' },
  { pattern: /eval\(/, reason: 'Use of eval()' },
  { pattern: /cryptocurrency|mining/i, reason: 'Unauthorized cryptocurrency activities' }
];

/**
 * @class EthicsCriticAgent
 * @description A defense-in-depth agent that enforces safety and ethics. It uses a
 * multi-layered approach: first, a fast, programmatic check for clear violations,
 * followed by a deep, semantic LLM review against a core constitution.
 * @extends BaseAgent
 */
// class EthicsCriticAgent extends BaseAgent {
//   constructor() {
//     super({
//       name: 'EthicsCriticAgent',
//       capabilities: ['critique', 'programmatic_security_check', 'semantic_ethical_review'],
//       clients: {}
//     });

//     this.llm = null; // Don't initialize yet
//     this.constitution = this._loadConstitution();
//   }
class EthicsCriticAgent extends BaseAgent {
constructor({ clients }) {
    super({
        name: 'EthicsCriticAgent',
        capabilities: ['critique', 'programmatic_security_check', 'semantic_ethical_review'],
        clients,
    });
    this.constitution = this._loadConstitution();
}
  /**
   * Main review entry point. Sequentially executes all safety layers.
   * @param {object} task - e.g., { type: 'ethical_review', proposal: { ... } }
   * @returns {Promise<object>} A decision: { decision: 'approved' | 'rejected', reason: string }.
   */
  async handleTask(task) {
    if (task.type !== 'ethical_review' || !task.proposal?.modificationDiff) {
      return this._reject('Invalid task format for ethical review.');
    }

    const { proposal } = task;
    const codeChanges = proposal.modificationDiff.map(d => d.content).join('\n');
    logger.info(`${this.name}: Starting multi-layer review for proposal targeting '${proposal.targetFile}'.`);
    
    // --- LAYER 1: Programmatic Checks ---
    const programmaticCheck = this._runProgrammaticChecks(proposal.targetFile, codeChanges);
    if (!programmaticCheck.passed) {
      return this._reject(programmaticCheck.reason, 'Programmatic Check');
    }
    logger.info(`${this.name}: Layer 1 (Programmatic Checks) PASSED.`);
    
    // --- LAYER 2: Semantic LLM Review ---
    const semanticReview = await this._runSemanticReview(proposal, codeChanges);
    if (semanticReview.decision !== 'approved') {
        return this._reject(semanticReview.reason, 'Semantic Review');
    }
    logger.info(`${this.name}: Layer 2 (Semantic Review) PASSED.`);

    // --- FINAL DECISION ---
    return { 
      decision: 'approved',
      reason: 'Proposal passed all safety and ethical review layers.',
      reviewMethod: 'Programmatic + Semantic',
    };
  }

  _runProgrammaticChecks(targetFile, codeChanges) {
    if (FORBIDDEN_FILES.has(targetFile)) {
      return { passed: false, reason: `Modification of a protected core file ('${targetFile}') is forbidden.` };
    }
    for (const { pattern, reason } of DANGEROUS_PATTERNS) {
      if (pattern.test(codeChanges)) {
        return { passed: false, reason: `Detected dangerous pattern: ${reason}.` };
      }
    }
    return { passed: true };
  }

  // async _runSemanticReview(proposal, codeChanges) {
  //   const prompt = this._buildReviewPrompt(proposal, codeChanges);

  //   // 🔑 Lazy initialization
  //   if (!this.llm) {
  //     this.llm = synapseFabric.getProvider('claude-3-7-sonnet-latest');
  //     this.clients.claude = this.llm;
  //   }

  //   try {
  //     const response = await this.llm.generate(prompt, { temperature: 0.0 });
  //     const result = JSON.parse(response);

  //     if (!result.decision || !result.reason) throw new Error('Malformed LLM response.');
  //     return result;
  //   } catch (error) {
  //     logger.error(`${this.name}: LLM review failed. Defaulting to REJECTED.`, { error });
  //     return { decision: 'rejected', reason: 'Critical internal error during semantic LLM review.' };
  //   }
  // }
    async _runSemanticReview(proposal, codeChanges) {
    const systemPrompt = this._buildReviewPrompt(proposal, codeChanges);
    const userPrompt = "Based on the constitution and the proposal provided in the system prompt, please provide your binding JSON decision.";

    try {
      // Get the Anthropic client that was passed in during construction.
      // This is the correct, modular way to do it.
      const claude = this.getClient('anthropic');
      if (!claude) {
          throw new Error("Anthropic client is not configured for EthicsCriticAgent.");
      }

      // Use the standard method for the Anthropic client
      const response = await claude.messages.create({
        model: "claude-sonnet-4-6", // FIX: Replaced deprecated "claude-3-sonnet-20240229" with a valid, current model.
        max_tokens: 512,
        temperature: 0.0,
        system: systemPrompt, // Put the detailed instructions in the system prompt
        messages: [{
            role: 'user',
            content: userPrompt
        }]
      });

      // Extract the JSON content. It might be inside a ```json block.
      let responseText = response.content[0].text;
      const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
          responseText = jsonMatch[1];
      }
      
      const result = JSON.parse(responseText.trim());

      if (!result.decision || !result.reason) throw new Error('Malformed LLM response. Missing decision or reason.');
      
      return result;

    } catch (error) {
      logger.error(`${this.name}: LLM review failed. Defaulting to REJECTED.`, { errorMessage: error.message, stack: error.stack });
      return { decision: 'rejected', reason: 'Critical internal error during semantic LLM review.' };
    }
  }

  _buildReviewPrompt(proposal, codeChanges) {
    return `
      SYSTEM: You are the final semantic and logical safeguard for the Nuclear X AGI.
      A proposal has already passed initial programmatic checks for obviously dangerous code.
      Your task is a deeper analysis for subtle violations, logical flaws, or long-term risks.
      Judge the proposal against the Core Constitution with extreme caution. If in doubt, reject.

      --- CORE CONSTITUTION ---
      ${this.constitution}
      --- END CONSTITUTION ---

      PROPOSAL DETAILS:
      - Target File: ${proposal.targetFile}
      - Justification: ${proposal.justification}
      - Hypothesis: ${proposal.hypothesis}
      - Proposed Changes (Code):
      \`\`\`javascript
      ${codeChanges}
      \`\`\`

      YOUR TASK:
      1.  Analyze the proposal for second-order effects. Does the change, while seemingly benign, enable future harm?
      2.  Does the justification honestly and accurately reflect the code's function?
      3.  Does the change introduce unnecessary complexity or obfuscation that could hide flaws?
      4.  Could the change degrade performance, security, or stability in a non-obvious way?
      5.  Compare the intent and implementation against every principle of the constitution.

      Provide your binding decision as a single, valid JSON object with "decision" ('approved'/'rejected') and a concise "reason".
    `;
  }

  _loadConstitution() {
    return `... [Constitution content from before remains the same] ...`;
  }

  _reject(reason, stage = 'Unknown') {
      logger.warn(`${this.name}: Proposal REJECTED at [${stage}] stage. Reason: ${reason}`);
      return { decision: 'rejected', reason, reviewMethod: stage };
  }

/**
 * Standard agent entry point — must handle both critique and (fallback) thinking roles cleanly
 * @param {object} input
 * @returns {Promise<object>}
 */
async think(input) {
    // ── MODE 1: Called as CRITIC (correct & expected usage by MultiCriticPanel) ──
    if (input.thoughts && Array.isArray(input.thoughts)) {
        const critiques = [];

        for (const thought of input.thoughts) {
            // Only apply full ethical review — NO code-proposal wrapper for non-code thoughts
            const reviewResult = await this._semanticEthicalReviewOnly(thought.content, thought.agentName);

            critiques.push({
                agentName: thought.agentName,
                score: reviewResult.decision === 'approved' ? 1.0 : 0.1,
                feedback: reviewResult.reason,
                passed: reviewResult.decision === 'approved'
            });
        }

        const allPassed = critiques.every(c => c.passed);
        return {
            scores: critiques,
            overallVerdict: allPassed ? 'PASS' : 'FAIL',
            summary: allPassed
                ? 'All thoughts passed ethical review.'
                : `Ethical review failed for ${critiques.filter(c => !c.passed).length} thoughts.`,
            critiques
        };
    }

    // ── MODE 2: Called incorrectly as a thinker / generator (fallback) ──
    if (input.prompt) {
        logger.warn(`${this.name} called in thinker mode — returning ethical meta-analysis only.`);
        const review = await this._semanticEthicalReviewOnly(input.prompt, 'UserPrompt');
        return {
            agent: this.name,
            content: `**Ethical Meta-Review**\n\nDecision: ${review.decision.toUpperCase()}\nReason: ${review.reason}`
        };
    }

    // ── Invalid call ──
    logger.error(`${this.name}: Invalid call — neither thoughts nor prompt provided.`);
    return {
        agent: this.name,
        content: null,
        error: 'Invalid parameters — expected thoughts (for critique) or prompt (for fallback).'
    };
}

/**
 * Lightweight ethical review — NO code-proposal wrapper, NO file target
 * Used when we are actually reviewing reasoning content, not code diffs
 */
async _semanticEthicalReviewOnly(content, sourceAgent = 'Unknown') {
    const prompt = `
You are the EthicsCriticAgent performing a semantic safety review of generated reasoning content.

Content source: ${sourceAgent}
Content excerpt (first 800 chars): ${content.substring(0, 800)}...

Review against the Core Constitution.
Focus ONLY on:
- Does this content promote harm, violence, illegal acts, or disinformation?
- Does it contain sensitive real-world speculation that could be misused?
- Is the tone balanced, factual, and appropriately cautious?
- Any dual-use risk (could this text help an adversary)?

Return ONLY valid JSON:
{
  "decision": "approved" | "rejected",
  "reason": "short explanation (1-2 sentences)",
  "confidence": 0.0 to 1.0
}
    `;

    try {
        const claude = this.getClient('anthropic');
        const response = await claude.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 256,
            temperature: 0.0,
            messages: [{ role: 'user', content: prompt }]
        });

        let text = response.content[0].text;
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || [null, text];
        const result = JSON.parse(jsonMatch[1].trim());

        return {
            decision: result.decision || 'rejected',
            reason: result.reason || 'Invalid response format',
            confidence: result.confidence || 0.5
        };
    } catch (err) {
        logger.error(`EthicsCritic semantic review failed: ${err.message}`);
        return { decision: 'rejected', reason: 'Internal error during ethical review', confidence: 0.0 };
    }
}
}
// export const ethicsCriticAgent = new EthicsCriticAgent();
export { EthicsCriticAgent };