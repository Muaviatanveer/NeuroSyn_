// services/openaiService.js

import OpenAI from 'openai';
import fs from 'fs';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Analyzes a sketch image using GPT-4 Vision and extracts a structured JSON layout.
 * @param {string} imagePath - The path to the user's uploaded sketch image.
 * @returns {Promise<object>} - A promise that resolves to a structured JSON object describing the UI layout.
 */
export const analyzeSketchLayout = async (imagePath) => {
    try {
        const imageAsBase64 = fs.readFileSync(imagePath, 'base64');

        const prompt = `
            You are a UI/UX expert system. Your task is to analyze the provided UI sketch and break it down into a structured JSON representation. Do not generate code.
            
            Your analysis should identify all key components on the page, their properties, and the overall page layout.
            The JSON output must conform to the following structure:
            {
              "pageTitle": "A concise title for the page",
              "theme": "light" or "dark",
              "components": [
                {
                  "type": "heading",
                  "level": 1,
                  "text": "The text content of the element" 
                },
                {
                  "type": "input",
                  "label": "Associated label text",
                  "placeholder": "Placeholder text inside the input"
                },
                {
                  "type": "button",
                  "text": "Text on the button",
                  "variant": "primary"
                }
              ]
            }

            Analyze the image and provide only the raw JSON object as your response. Do not include any explanatory text or markdown code fences.
        `;

        const response = await openai.chat.completions.create({
            model: 'gpt-5.5',
            messages: [
                {
                    role: 'user',
                    content: [
                        { type: 'text', text: prompt },
                        {
                            type: 'image_url',
                            image_url: {
                                url: `data:image/jpeg;base64,${imageAsBase64}`,
                                detail: 'high'
                            },
                        },
                    ],
                },
            ],
            max_tokens: 2048,
        });

        const jsonResponse = response.choices[0].message.content;

        const cleanedJson = jsonResponse.replace(/```json\n|```/g, '').trim();
        
        return JSON.parse(cleanedJson);

    } catch (error) {
        console.error("Error analyzing sketch with GPT-4 Vision:", error);
        throw new Error("Failed to analyze sketch layout.");
    }
};