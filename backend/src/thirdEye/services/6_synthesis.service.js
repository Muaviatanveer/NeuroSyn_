// src/thirdEye/services/6_synthesis.service.js — Final Nuclear X Style Upgrade

import logger from '../../utils/logger.js';
import { llmClient } from '../../utils/llmClient.js';

const generateDriverBasedRecommendations = (keyDrivers) => {
    return keyDrivers.map(driver => ({
        topic: driver.label || driver.name || "Unknown Driver",
        action: `Monitor this driver closely — it has high influence on outcomes.`,
        priority: driver.centrality > 30 ? 'Critical' : driver.centrality > 10 ? 'High' : 'Medium',
        influenceScore: Math.min(99, Math.round(driver.centrality || 50)) + '%'  
    }));
};

class SynthesisService {
    async generateReport(jobContext) {

        if (jobContext?.cachedReport) {
        logger.info(`[Synthesis][${reportId}] Using cached report`);
        return jobContext.cachedReport;
        }
        const { reportId, evaluatedAnalysis, missionBrief } = jobContext || {};

        logger.info(`[Synthesis][${reportId}] Starting report generation...`);

        if (!evaluatedAnalysis?.dominantNarrative || !evaluatedAnalysis.keyDrivers?.length) {
            logger.warn(`[Synthesis][${reportId}] Insufficient graph data.`);
            return this._generateFallbackReport(evaluatedAnalysis);
        }

        const markdownReport = await this._generateExecutiveMarkdown(evaluatedAnalysis, missionBrief?.prompt || "");

        const finalReport = {
            markdownReport,
            summary: [{ text: markdownReport, evidence: [] }],
            keyMetrics: evaluatedAnalysis.metrics || { certainty: 0.429, distribution: 'Diffuse' },
            dominantNarrative: evaluatedAnalysis.dominantNarrative,
            keyDrivers: evaluatedAnalysis.keyDrivers,
            recommendations: generateDriverBasedRecommendations(evaluatedAnalysis.keyDrivers),
            isPartial: false,
        };

        logger.info(`[Synthesis][${reportId}] Report generated successfully.`);
        return finalReport;
    }

async _generateExecutiveMarkdown(analysis, prompt) {
    const systemPrompt = `
You are a Nuclear X senior strategic intelligence analyst writing a classified, high-stakes brief for Fortune 500 C-suites, NATO/EU planners, and government principals.

Write a sharp, non-generic, deeply reasoned report. Avoid boilerplate. Show second- and third-order thinking. Be specific, contrarian where warranted, and avoid vague phrases like "geopolitical maneuvers" or "diversify supply chains" unless backed by concrete mechanisms.

**Must deliver exactly these sections:**
1. Executive Summary (300–400 words, bold BLUF + certainty score)
2. Key Drivers & Assumptions (top 6 — specific mechanisms, not generic labels)
3. Scenario Matrix (5 futures: Base, Best, Worst, Wildcard, Black Swan) — realistic %, precise indicators, meaningful second- & third-order global impacts
4. Low-Certainty Flags & Deepening Recommendations (be explicit about what to watch/how to deepen)
5. Policy Recommendations — three separate, tailored sections:
   - Fortune 500 energy CEOs (concrete actions, timelines, capital allocation)
   - Mid-size governments (India, Pakistan, Turkey, South Korea) — energy security & diplomacy
   - NATO/EU defense planners — military posture & escalation control
6. Risk Matrix (top 10 risks ranked by likelihood × severity, with smart, non-obvious mitigation notes)

Use clean Markdown + tables. Anchor EVERY claim in the ground truth data below.

**Ground Truth Data:**
- Dominant Narrative: ${analysis.dominantNarrative?.causalChain?.join(' → ') || 'Not available'}
- Certainty Score: ${(analysis.metrics?.certainty * 100 || 0).toFixed(1)}%
- Key Drivers: ${analysis.keyDrivers?.map(d => `${d.label || d.name} (${d.centrality})`).join(', ') || 'None'}
`;

    try {
        const response = await llmClient.chat.completions.create({
            model: 'gpt-4o',
            temperature: 0.22,          // lower for sharper reasoning
            max_tokens: 2200,           // allow longer, deeper output
            messages: [{ role: 'system', content: systemPrompt }],
        });

        let text = response.choices[0].message.content.trim();
        text = text.replace(/^```markdown?\n?/, '').replace(/\n```$/, '');

        // Quick clean-up
        text = text.replace(/\*\*BLUF:\*\*/g, '**BLUF:**'); // ensure bold
        return text;
    } catch (e) {
        logger.error(`[Synthesis] Markdown generation failed: ${e.message}`);
        return "## Executive Summary\n\nSynthesis error — partial data available.";
    }
}

    _generateFallbackReport(analysis) {
        return {
            markdownReport: `## Partial Analysis — Limited Graph Data
        Certainty: ${(analysis?.metrics?.certainty * 100 || 0).toFixed(1)}%

        The knowledge graph did not produce a strong dominant narrative. Key observations:
        - Central nodes: ${analysis?.keyDrivers?.map(d => d.label || d.name).join(', ') || 'None detected'}
        - Dominant path: ${analysis?.dominantNarrative?.causalChain?.join(' → ') || 'Not available'}

        Recommendations: Re-run with more data sources or deepen analysis.`,
                summary: [{ text: "Partial analysis due to insufficient graph connectivity.", evidence: [] }],
                keyMetrics: analysis?.metrics || { certainty: 0.429, distribution: 'Diffuse' },
                isPartial: true,
            };
        }
}

export const synthesisService = new SynthesisService();