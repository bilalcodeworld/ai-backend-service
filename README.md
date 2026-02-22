# 🤖 AI Backend Service with BullMQ Queue Processing

A production-grade, highly resilient asynchronous API designed to handle long-running LLM (OpenAI) tasks without blocking the main Node.js event loop. 

![NodeJS](https://img.shields.io/badge/Node.js-22.x-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-API-412991?style=for-the-badge&logo=openai&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

**Author**: Bilal Khan ([@bilalcodeworld](https://github.com/bilalcodeworld))

---

## 🏗️ Architecture

```text
┌────────────────┐        1. POST /api/jobs        ┌──────────────────┐
│                ├────────────────────────────────►│                  │
│     Client     │                                 │   Express API    │
│                │◄────────────────────────────────┤   (Produces Job) │
└───────┬────────┘    2. 202 Accepted { jobId }    └─────────┬────────┘
        │                                                    │
        │ 3. Polling / Webhook                               │ 
        ▼                                                    ▼
┌────────────────┐                                 ┌──────────────────┐
│                │◄───────── Job Status ───────────┤                  │
│   PostgreSQL   │                                 │   Redis Queue    │
│  (Source of    ├─────────── Updates ────────────►│    (BullMQ)      │
│    Truth)      │                                 │                  │
└────────────────┘                                 └─────────┬────────┘
        ▲                                                    │
        │                                                    │
        │                                                    ▼
┌───────┴────────┐                                 ┌──────────────────┐
│   Node.js      │        4. Consume Job           │                  │
│   Background   │◄────────────────────────────────┤  OpenAI API      │
│   Worker       ├────────────────────────────────►│ (Long operation) │
└────────────────┘       5. Retry w/ Backoff       └──────────────────┘
```

## ✨ Highlights

- **Asynchronous Architecture:** Solves the core problem of AI integrations. LLMs are slow; holding HTTP requests open for 60 seconds leads to dropped connections and bottlenecked web servers. Here, the Express API simply tosses the prompt onto a Redis Queue and instantly returns a `202 Accepted` to the client.
- **Dedicated Workers:** A disconnected Node.js daemon process acts as a BullMQ Worker, picking up jobs from Redis and executing the OpenAI API logic independently.
- **Resilience & Rate Limits:** OpenAI's API often throws `429 Too Many Requests`. The BullMQ adapter automatically catches OpenAI failures and implements an **Exponential Backoff** retry strategy (5s, 25s, 125s) before marking a job as permanently `FAILED`.
- **Database Tracking:** Every job's lifecycle (`PENDING` -> `PROCESSING` -> `COMPLETED`/`FAILED`) is strictly logged into PostgreSQL along with execution timestamps.
- **Docker Compose:** Utilizing a multi-stage Dockerfile, the `docker-compose.yml` expertly orchestrates 4 separate containers: The API, the Worker, Redis, and Postgres.

## 📁 Project Structure

```
ai-backend-service/
├── src/
│   ├── server.ts         # Main API (Producer)
│   ├── worker.ts         # Background Daemon (Consumer)
│   ├── queue.ts          # BullMQ Queue settings
│   ├── openai.ts         # Robust LLM execution wrapper
│   ├── routes.ts         # Express routes
│   └── prisma/           # PostgreSQL Schema
├── Dockerfile            # Multi-stage image for both Node processes
├── docker-compose.yml    # Runs all 4 interdependent infra services
└── postman/              # Pre-configured test collections
```

## 🚀 Quick Start (Local Docker Development)

```bash
# 1. Supply your OpenAI API key
export OPENAI_API_KEY="sk-..."

# 2. Start Postgres, Redis, the Node API, and the Node Worker
docker-compose up -d --build

# 3. View unified logs to watch the Worker pick up jobs from the API
docker-compose logs -f

# 4. Submit an Asynchronous AI Job
curl -X POST http://localhost:3000/api/jobs \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Write a 5 paragraph essay about Async processing."}'

# 5. The API will instantly return a JSON with your jobId. Check the status:
curl http://localhost:3000/api/jobs/YOUR_JOB_ID_HERE
```

## 📄 License
MIT Copyright (c) 2026 Bilal Khan
