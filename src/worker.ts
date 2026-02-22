/**
 * BullMQ Background Worker
 * Author: Bilal Khan
 */
import { Worker, Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { generateText } from './openai';
import { redisConnection } from './queue';

const prisma = new PrismaClient();

console.log('👷‍♂️ AI Worker Process Started. Listening for jobs...');

const worker = new Worker('AI_Processing_Queue', async (job: Job) => {
    const { jobId, prompt } = job.data;
    console.log(`[Worker] Picked up Job ${jobId}. Prompt: "${prompt.substring(0, 30)}..."`);

    try {
        // 1. Mark as Processing
        await prisma.aiJob.update({
            where: { id: jobId },
            data: { status: 'PROCESSING' }
        });

        // 2. Call OpenAI (Might take 5s - 60s)
        const result = await generateText(prompt);

        // 3. Mark as Completed
        await prisma.aiJob.update({
            where: { id: jobId },
            data: {
                status: 'COMPLETED',
                result,
                completedAt: new Date()
            }
        });

        console.log(`[Worker] ✅ Job ${jobId} Completed Successfully.`);

    } catch (error: any) {
        console.error(`[Worker] ❌ Job ${jobId} failed: ${error.message}`);

        // 4. If BullMQ has exhausted all retries, mark as permanently FAILED
        // job.attemptsMade is 0-indexed. If attemptsMade === job.opts.attempts - 1, it's the last try.
        if (job.attemptsMade >= (job.opts.attempts || 3) - 1) {
            await prisma.aiJob.update({
                where: { id: jobId },
                data: {
                    status: 'FAILED',
                    error: error.message,
                    completedAt: new Date()
                }
            });
            console.log(`[Worker] 🛑 Job ${jobId} marked as FAILED after exhausting retries.`);
        }

        // Throwing the error tells BullMQ to trigger the retry backoff mechanism
        throw error;
    }
}, { connection: redisConnection });

worker.on('error', err => {
    console.error('[Worker] Fatal Error:', err);
});
