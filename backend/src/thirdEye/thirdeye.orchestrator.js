import logger from '../utils/logger.js';
import PredictionReport from './models/PredictionReport.model.js';

// --- CORE SERVICE IMPORTS ---
import { dataFusionService } from './services/2_dataFusion.service.js';
import * as ScenarioPrimer from './services/0_scenarioPrimer.service.js';
import * as IntentParser from './services/1_intentParser.service.js';
import { cognitiveMeshService } from './services/4_cognitiveMesh.service.js';
import { simulationEngineService } from './services/4_simulationEngine.service.js';
import { metaEvaluatorService } from './services/5_metaEvaluator.service.js';
import { governanceService } from './services/8_governance.service.js';
import { ethicsService } from './services/10_ethics.service.js';
import * as ActionEngine from './services/9_action.service.js';
import { synthesisService } from './services/6_synthesis.service.js';
// --- DELETED: SynthesizerBoss is no longer imported or instantiated here. ---

let synthesizerBoss; // This will be set by the initializer.

// --- MODIFIED: The initializer now accepts the synthesizer as a direct dependency. ---
export function initializeThirdEye({ clients, synthesizer }) {
    if (!clients) throw new Error("ThirdEye Orchestrator requires a 'clients' object for initialization.");
    if (!synthesizer) throw new Error("ThirdEye Orchestrator requires a 'synthesizer' instance for initialization.");
    
    synthesizerBoss = synthesizer; // Assign the pre-initialized instance.
    
    // You can also pass clients to other services here if they need it in the future.
    // e.g., dataFusionService.initialize(clients);

    logger.info('✅ ThirdEye Orchestrator has been successfully initialized with all dependencies.');
}
const LOW_CONFIDENCE_THRESHOLD = 0.6;

const prepareSynthesizerInput = (report) => {
    const agentOutputs = [
        `Initial Mission Brief: ${JSON.stringify(report.parsedIntent, null, 2)}`,
        `Scenario Analysis: ${report.scenarioBrief}`,
        `Core Analytical Findings: ${JSON.stringify(report.evaluatedAnalysis, null, 2)}`
    ];
    
    // Start with the default instructions
    let outputInstructions = report.parsedIntent.output_format_instructions || "A structured, board-level report.";

    // Safely get the certainty score from the report data
    const certainty = report.evaluatedAnalysis?.metrics?.certainty ?? 1.0; // Default to 1.0 if not found

    // If certainty is below our threshold, inject the warning instruction
    if (certainty < LOW_CONFIDENCE_THRESHOLD) {
        const warningInstruction = `
CRITICAL INSTRUCTION: The underlying analysis for this report yielded a low certainty score of ${certainty.toFixed(2)}.
You MUST begin your final report with a prominent "Low Confidence Warning" section. This section must explicitly state that the analysis is preliminary and based on sparse or conflicting data.
After presenting this warning, you may proceed to synthesize the available information, but you must maintain a cautious and probabilistic tone throughout, using phrases like 'it is possible that,' 'some sources suggest,' or 'this finding is not yet conclusive.'
        `;
        // Prepend the critical instruction to the original ones
        outputInstructions = warningInstruction + "\n\n---\n\n" + outputInstructions;
        logger.warn(`[Orchestrator][${report._id}] Low certainty detected (${certainty.toFixed(2)}). Injecting warning instruction for Synthesizer.`);
    }

    return {
        agentOutputs,
        researchQuery: report.prompt,
        outputFormatInstructions: outputInstructions, // Use the potentially modified instructions
    };
};

export const processPredictionPipeline = async (reportId) => {
    if (!synthesizerBoss) {
        const errorMessage = "ThirdEye Orchestrator has not been initialized. Please call initializeThirdEye() at application startup.";
        logger.error(`[Orchestrator][${reportId}] ${errorMessage}`);
        await PredictionReport.findByIdAndUpdate(reportId, { status: 'failed', error: { message: errorMessage } });
        return;
    }

    logger.info(`[Orchestrator][${reportId}] Processing job with dynamic state machine.`);

    let isProcessing = true;
    while (isProcessing) {
        const report = await PredictionReport.findById(reportId).lean();
        if (!report) {
            logger.error(`[Orchestrator][${reportId}] Report not found. Halting processing.`);
            return;
        }

        try {
            switch (report.status) {
                case 'queued':
                    logger.info(`[Orchestrator][${reportId}] State: queued -> INITIALIZING`);
                    const scenarioBrief = await ScenarioPrimer.prime(report, reportId);
                    const missionBrief = await IntentParser.parse(report);
                    await PredictionReport.findByIdAndUpdate(reportId, {
                        status: 'gathering_data',
                        scenarioBrief,
                        parsedIntent: missionBrief,
                    });
                    break;

                case 'gathering_data':
                    logger.info(`[Orchestrator][${reportId}] State: gathering_data -> FUSING`);
                    await dataFusionService.executeFusionCycle({
                        reportId: report._id.toString(),
                        missionBrief: report.parsedIntent,
                        scenarioBrief: report.scenarioBrief
                    });
                    await PredictionReport.findByIdAndUpdate(reportId, { status: 'analyzing' });
                    break;

                // --- MODIFIED: THE CORE LOGIC FOR ADAPTIVE ANALYSIS ---
                case 'analyzing':
                    logger.info(`[Orchestrator][${reportId}] State: analyzing -> COGNITION, SIMULATION & SAFETY SCAN`);
                    const jobContextForAnalysis = { 
                        reportId: report._id.toString(),
                        missionBrief: report.parsedIntent,
                        scenarioBrief: report.scenarioBrief
                    };
                    await cognitiveMeshService.generateThoughts(jobContextForAnalysis);
                    await simulationEngineService.runAllSimulations(jobContextForAnalysis);
                    const governanceResult = await governanceService.scanAndTagGraph(jobContextForAnalysis);
                    const ethicsVerdict = await ethicsService.scanForHazards(jobContextForAnalysis);
                    const evaluatedAnalysis = await metaEvaluatorService.critique(jobContextForAnalysis);
                    
                    // Always update the report with the latest analysis results
                    await PredictionReport.findByIdAndUpdate(reportId, { 
                        governanceResult,
                        ethicsVerdict,
                        evaluatedAnalysis
                    });
                    
                    const certainty = evaluatedAnalysis.metrics.certainty;
                    const CERTAINTY_THRESHOLD = 0.7; // Define the success threshold
                    const MAX_ATTEMPTS = 2;

                    // Decision Point: Is the analysis good enough?
                    if (certainty >= CERTAINTY_THRESHOLD && ethicsVerdict.compliance_status === 'PASS') {
                        logger.info(`[Orchestrator][${reportId}] Analysis passed certainty threshold (${certainty.toFixed(2)}). Moving to finalization.`);
                        await PredictionReport.findByIdAndUpdate(reportId, { status: 'finalizing' });
                    } else if ((report.attempt || 1) < MAX_ATTEMPTS) {
                        logger.warn(`[Orchestrator][${reportId}] Low certainty (${certainty.toFixed(2)}) detected. Transitioning to DEEPENING_ANALYSIS.`);
                        await PredictionReport.findByIdAndUpdate(reportId, { 
                            status: 'deepening_analysis', // <-- NEW STATE
                            attempt: (report.attempt || 1) + 1 
                        });
                    } else {
                        logger.warn(`[Orchestrator][${reportId}] Max attempts reached with low certainty (${certainty.toFixed(2)}). Forcing finalization.`);
                        await PredictionReport.findByIdAndUpdate(reportId, { status: 'finalizing' });
                    }
                    break;
                
                // --- NEW STATE: TARGETED DATA GATHERING ---
                case 'deepening_analysis':
                    logger.info(`[Orchestrator][${reportId}] State: deepening_analysis -> FUSING (Attempt ${report.attempt})`);
                    // We pass the recommendations from the previous `analyzing` state to the fusion service.
                    await dataFusionService.executeFusionCycle({
                        reportId: report._id.toString(),
                        missionBrief: report.parsedIntent,
                        scenarioBrief: report.scenarioBrief,
                        recommendations: report.evaluatedAnalysis.recommendations // <-- CRITICAL: Pass recommendations
                    });
                    // After deepening, we must re-analyze to see if it worked.
                    await PredictionReport.findByIdAndUpdate(reportId, { status: 'analyzing' });
                    break;

               case 'finalizing':
    logger.info(`[Orchestrator][${reportId}] State: finalizing -> TRANSPARENT SYNTHESIS`);
    
    // The job context now has everything the synthesis service needs.
    const jobContextForSynthesis = {
        reportId: report._id.toString(),
        evaluatedAnalysis: report.evaluatedAnalysis,
        missionBrief: report.parsedIntent // This contains the original prompt
    };

    logger.info(`[Orchestrator][${reportId}] Engaging SynthesisService for traceable report generation...`);
    
    // Call the new, reliable service instead of the old LLM-based one.
    const finalReportObject = await synthesisService.generateReport(jobContextForSynthesis);

    // This is no longer needed because the new service doesn't use the old input format.
    // const synthesizerInput = prepareSynthesizerInput(report); 
    // const synthesisResult = await synthesizerBoss.think(synthesizerInput);
    // const finalReport = synthesisResult.finalAnswer;

    await ActionEngine.executeActions({ governanceResult: report.governanceResult });
    
    await PredictionReport.findByIdAndUpdate(reportId, {
        status: 'completed',
        completedAt: new Date(),
        finalReport: finalReportObject, // Save the correctly generated report
    });
    
    isProcessing = false;
    break;
                
                case 'completed':
                case 'failed':
                    isProcessing = false;
                    break;

                default:
                    throw new Error(`Unknown report status: ${report.status}`);
            }
        } catch (error) {
            logger.error(`[Orchestrator][${reportId}] Critical error in state '${report.status}': ${error.message}`, { stack: error.stack });
            await PredictionReport.findByIdAndUpdate(reportId, { status: 'failed', error: { message: error.message, state: report.status } });
            isProcessing = false;
        }
    }
    logger.info(`[Orchestrator][${reportId}] Processing loop finished.`);
};