// backend/src/services/contextualizer.js
import nlp from 'compromise';

/**
 * @class Contextualizer
 * Pre-processes prompts using the 'compromise' NLP library for real semantic analysis.
 */
export class Contextualizer {
    constructor() {
        // Using logger is better than console.log for production code
        // logger.info("Contextualizer initialized with 'compromise' NLP.");
        console.log("Contextualizer initialized with 'compromise' NLP.");
    }

    async process(rawInput) {
        const input = (typeof rawInput === 'string') ? { prompt: rawInput, type: 'text' } : rawInput;
        if (!input.prompt) {
            // It's good practice to return a safe object or throw, depending on desired behavior.
            // Throwing is fine here as SynapseFabric's _executeAgentSafe will catch it.
            throw new Error("Input to Contextualizer must contain a 'prompt' property.");
        }
        
        const doc = nlp(input.prompt);
        const semanticCore = await this.extractSemanticCore(doc, input.metadata);

        // --- THE FIX IS HERE ---
        // Add the 'prompt' property to the returned object.
        return {
            prompt: input.prompt, // This is the required property for the next agent
            originalInput: input,
            normalizedText: doc.text('reduced'), // e.g., "what is the capital of france?"
            semanticCore,
            language: 'en' // compromise is primarily for English
        };
    }
    
    async extractSemanticCore(doc, metadata) {
        let intent = 'general_query';
        const verbs = doc.verbs().toInfinitive().out('array');

        // A more robust way to determine intent
        if (doc.has('#QuestionWord')) intent = 'question_answering';
        else if (verbs.includes('summarize')) intent = 'summarization';
        else if (verbs.includes('create') || verbs.includes('write') || verbs.includes('generate')) intent = 'generation';
        else if (verbs.includes('explain') || verbs.includes('define')) intent = 'explanation';
        
        const jsonResult = doc.json({
            offset: false,
            terms: false,
            tags: true,
        });

        const entities = (jsonResult[0]?.topics?.map(topic => ({
            text: topic.text,
            // Provide a simplified mapping of compromise tags to our system's types
            type: this.mapTags(topic.tags)
        })) || []);

        if (metadata?.filename) {
             entities.push({ text: metadata.filename, type: "FILE" });
        }

        const core_question = doc.clone().remove('please|can you|tell me').out('text');
        
        return { intent, entities, core_question };
    }
    
    mapTags(tags) {
        if (tags.includes('Place') || tags.includes('Country') || tags.includes('City')) return 'GPE';
        if (tags.includes('Person')) return 'PERSON';
        if (tags.includes('Organization')) return 'ORG';
        if (tags.includes('Date')) return 'DATE';
        if (tags.includes('Noun')) return 'CONCEPT';
        return 'UNKNOWN';
    }
}
const instance = new Contextualizer();
export default instance;