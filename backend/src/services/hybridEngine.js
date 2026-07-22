// services/hybridEngine.js

import aiService from './NotebookAIService.js'; // Corrected file path
import logger from '../utils/logger.js';

const generateCodeFromLayout = async (layoutJson) => {
    const codeGenerationPrompt = createPromptForCodeGeneration(layoutJson);

    try {
        logger.info('Sending layout to AIService for code generation...');
        const rawAiResponse = await aiService.getClaudeResponse(codeGenerationPrompt);

        logger.info('Received raw code response from AI. Parsing now...');
        const generatedCode = parseAiResponse(rawAiResponse);

        logger.info('Successfully parsed generated code from AI response.');
        return generatedCode;

    } catch (error) {
        logger.error(`Hybrid Engine code generation failed: ${error.message}`);
        throw new Error('The AI failed to generate valid code from the provided layout.');
    }
};

function createPromptForCodeGeneration(layoutJson) {
    const stringifiedLayout = JSON.stringify(layoutJson, null, 2);

    return `
        You are an expert full-stack web developer specializing in creating clean, modern, and functional code from high-level specifications.
        You will be given a JSON object that describes the layout, components, and theme of a webpage.

        Your task is to generate the complete HTML, CSS, and JavaScript code required to build this webpage.

        **Instructions:**
        1.  **HTML:** Create clean, semantic HTML5. Use appropriate tags based on the component types in the JSON.
        2.  **CSS:** Write modern, responsive CSS. Use Flexbox or Grid for layouts. The styling should visually match the component descriptions and theme from the input JSON. Make it look professional. All CSS should be in a single block.
        3.  **JavaScript:** Add basic interactivity. For example, for a button with text "Sign In", add a click listener that logs "Sign In button clicked" to the console.

        **CRITICAL OUTPUT FORMAT:**
        You MUST return your response as a single, raw JSON object. Do not add any other text, explanations, or markdown fences (like \`\`\`json). The JSON object must have exactly three string keys: "html", "css", and "js".

        **Example of a perfect output:**
        {
          "html": "...",
          "css": "...",
          "js": "..."
        }

        ---
        **Input Layout JSON:**
        ${stringifiedLayout}
        ---

        Now, generate the code based on the provided JSON layout, adhering strictly to the output format.
    `;
}

function parseAiResponse(rawResponse) {
    const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        logger.error("AI response did not contain a valid JSON object.", { rawResponse });
        throw new Error("AI did not return a parsable JSON object.");
    }

    const jsonString = jsonMatch[0];
    const parsedCode = JSON.parse(jsonString);

    if (!parsedCode.html || typeof parsedCode.html !== 'string' ||
        !parsedCode.css || typeof parsedCode.css !== 'string' ||
        parsedCode.js === undefined || typeof parsedCode.js !== 'string') {
        logger.error("Parsed JSON from AI is missing required keys (html, css, js).", { parsedCode });
        throw new Error("AI response is missing required code keys.");
    }

    return parsedCode;
}

export default {
    generateCodeFromLayout,
};