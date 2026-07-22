// backend/src/nuclearControl/agents/FeatureImplementationAgent.js

import fs from 'fs/promises';
import path from 'path';
import logger from '../../utils/logger.js';
import synapseFabric from '../../services/synapseFabric.js';
import { robustJsonParse } from '../../utils/jsonUtils.js';
import { applyFileOperations } from '../../utils/fileUtils.js';

const PROJECT_ROOT = path.resolve(process.cwd());

class FeatureImplementationAgent {

  /**
   * Generates an initial, high-level implementation plan (a list of files to touch).
   * It does NOT generate the code content here.
   */
  static async _generateInitialPlan(highLevelPlan) {
    logger.info(`[FeatureImplementationAgent] Generating INITIAL plan for: "${highLevelPlan.title}"`);
    
    const prompt = `
      You are a Lead Software Architect. Your task is to identify which files need to be created or modified to implement a new feature.
      
      The project structure is:
      - Backend source code root: "/src"
      - Frontend source code root: "/frontend/src"
      
      The feature request is:
      - Title: "${highLevelPlan.title}"
      - Rationale: "${highLevelPlan.reasoning}"

      Based on this, provide a JSON object with a single "steps" key. The value must be an array of objects, where each object has:
      - "operation": either "create" or "modify".
      - "filePath": the full path from the project root (e.g., "/src/routes/newRoute.js" or "/frontend/src/pages/NewPage.jsx").
      - "description": A short, one-sentence description of what needs to be done in this file.

      DO NOT generate any code content. Only list the files to be touched. Respond in valid JSON only.

      Example:
      {
        "steps": [
          { "operation": "create", "filePath": "/frontend/src/components/Dashboard/Widget.jsx", "description": "Create a new widget component." },
          { "operation": "modify", "filePath": "/src/app.js", "description": "Import and register the new dashboard API routes." }
        ]
      }
    `;

    const llmResponse = await synapseFabric.processPrompt(prompt, {});
    const plan = robustJsonParse(llmResponse.finalResponse);

    if (!plan || !Array.isArray(plan.steps)) {
      throw new Error("Initial plan is invalid or does not contain a 'steps' array.");
    }
    return plan.steps;
  }

  /**
   * Takes a single step from the plan and generates the full file content for it.
   * If the operation is "modify", it reads the existing file content first.
   */
  static async _generateFileContentForStep(step) {
    let existingContent = '';
    
    // STEP 1: READ (if modifying)
    if (step.operation === 'modify') {
      try {
        const fullPath = path.join(PROJECT_ROOT, step.filePath);
        existingContent = await fs.readFile(fullPath, 'utf-8');
      } catch (err) {
        logger.warn(`[FeatureImplementationAgent] Could not read file for modification: ${step.filePath}. Treating as a 'create' operation.`);
        step.operation = 'create'; // Fallback to create if file doesn't exist
      }
    }

    // STEP 2: THINK
    const prompt = `
      You are an expert MERN stack developer. Your task is to write the full content for a single file based on the instructions.
      
      File Path: "${step.filePath}"
      Action: "${step.operation}"
      Task Description: "${step.description}"
      
      ${step.operation === 'modify' ? `THIS IS THE CURRENT CONTENT OF THE FILE. YOU MUST EDIT IT. PRESERVE ALL EXISTING CODE AND LOGIC THAT IS NOT DIRECTLY RELATED TO THE TASK.
      ------- EXISTING CONTENT START -------
      ${existingContent}
      ------- EXISTING CONTENT END -------` : ''}

      Based on these instructions, provide the complete, final source code for the file at "${step.filePath}".
      Respond with ONLY the raw code for the file. Do not wrap it in JSON, markdown, or any other text.
    `;

    const llmResponse = await synapseFabric.processPrompt(prompt, {});
    // The final response is the raw code itself
    return llmResponse.finalResponse; 
  }

  /**
   * Main execution loop.
   */
  static async execute(highLevelPlan) {
    logger.info(`[FeatureImplementationAgent] Beginning execution for feature: "${highLevelPlan.title}"`);

    try {
      // 1. Get the high-level plan (e.g., "modify app.js", "create component.jsx")
      const initialSteps = await this._generateInitialPlan(highLevelPlan);
      logger.info(`[FeatureImplementationAgent] Initial plan has ${initialSteps.length} step(s).`);

      const finalSteps = [];

      // 2. Iterate through each step to generate the full content
      for (const step of initialSteps) {
        logger.info(`[FeatureImplementationAgent] Processing step: ${step.operation} ${step.filePath}`);
        // This performs the "Read, Think, Write" logic for each file
        const newContent = await this._generateFileContentForStep(step);
        
        finalSteps.push({
          ...step,
          content: newContent
        });
      }
        
      // 3. Apply all the changes to the filesystem at once
      logger.info(`[FeatureImplementationAgent] Applying all ${finalSteps.length} file operations...`);
      await applyFileOperations(finalSteps);

      logger.info(`[FeatureImplementationAgent] Successfully executed all steps for feature "${highLevelPlan.title}".`);
    } catch (error) {
      logger.error(`[FeatureImplementationAgent] Execution failed: ${error.message}`);
      throw error;
    }
  }
}

export default FeatureImplementationAgent;