// backend/src/thirdeye/services/queue.service.js

import { Queue } from 'bullmq';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const thirdEyeQueue = new Queue('thirdEyeQueue', {
    // --- DEFINITIVE FIX ---
    // Pass the URL string directly. BullMQ's underlying library (ioredis)
    // is designed to parse this format robustly and is the recommended approach.
    connection: REDIS_URL
});