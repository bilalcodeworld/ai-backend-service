/**
 * Express REST Controllers
 * Author: Bilal Khan
 */
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { aiJobQueue } from './queue';

const prisma = new PrismaClient();

const CreateJobSchema = z.object({
    prompt: z.string().min(5)
});

// Submit a new job to the asynchronous BullMQ queue
export const submitJob = async (req: Request, res: Response) => {
    try {
        const { prompt } = CreateJobSchema.parse(req.body);

        // 1. Create the persistent tracking record in PostgreSQL
        const jobRecord = await prisma.aiJob.create({
            data: {
                prompt,
                status: 'PENDING'
            }
        });

        // 2. Offload the heavy lifting to the Redis Queue
        // The Worker process will pick this up asynchronously
        await aiJobQueue.add('AnalyzePrompt', {
            jobId: jobRecord.id,
            prompt
        }, {
            jobId: jobRecord.id // Bind the BullMQ ID to the DB ID
        });

        // 3. Immedatiely return a 202 Accepted. Do NOT wait for OpenAI.
        res.status(202).json({
            message: 'Job successfully queued for processing',
            jobId: jobRecord.id,
            status: jobRecord.status
        });

    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Invalid prompt provided', details: error.errors });
        }
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Poll the status of a long-running job
export const getJobStatus = async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        const job = await prisma.aiJob.findUnique({
            where: { id },
            select: {
                id: true,
                status: true,
                result: true,
                error: true,
                createdAt: true,
                completedAt: true
            }
        });

        if (!job) {
            return res.status(404).json({ error: 'Job not found' });
        }

        res.json(job);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
};
