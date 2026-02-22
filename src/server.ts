/**
 * Main Express API Server
 * Author: Bilal Khan
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { submitJob, getJobStatus } from './routes';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Standard Healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'AI Backend Service running', port: PORT });
});

// REST Endpoints
app.post('/api/jobs', submitJob);
app.get('/api/jobs/:id', getJobStatus);

app.listen(PORT, () => {
    console.log(`🚀 API Server running on port ${PORT}`);
});
