/**
 * OpenAI API Integration
 * Author: Bilal Khan
 */
import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'sk-test-key',
});

// A robust wrapper to handle the actual LLM call. 
// If this fails (e.g., due to Rate Limits), the Error is bubbled up to BullMQ
// which will handle exponential backoff retrying automatically.
export const generateText = async (prompt: string): Promise<string> => {
    try {
        const completion = await openai.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'gpt-3.5-turbo',
            max_tokens: 500, // Keep it cheap and fast for testing
        });

        return completion.choices[0]?.message?.content || 'No response generated.';
    } catch (error: any) {
        console.error(`🚨 OpenAI Engine Error: ${error.message}`);
        // Bubble the error up so the BullMQ Worker marks the attempt as failed
        throw new Error(error.message);
    }
};
