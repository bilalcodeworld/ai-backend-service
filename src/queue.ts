/**
 * BullMQ Setup & Producer
 * Author: Bilal Khan
 */
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
export const redisConnection = new IORedis(REDIS_URL, {
    maxRetriesPerRequest: null // BullMQ explicitly requires this setting
});

redisConnection.on('error', (err) => console.log('Redis Queue Connection Error', err));
redisConnection.on('connect', () => console.log('🔌 Connected to Redis Job Queue'));

// Create the Job Queue Producer Core
export const aiJobQueue = new Queue('AI_Processing_Queue', {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3, // Retry failed OpenAI tasks up to 3 times
        backoff: {
            type: 'exponential',
            delay: 5000 // 5s, 25s, 125s (Helps massively with API Rate Limiting)
        },
        removeOnComplete: true, // Keep Redis memory clean, PostgreSQL is our source of truth
        removeOnFail: false     // Keep failed jobs in Redis for manual inspection if needed
    }
});
