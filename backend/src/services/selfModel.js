// import { createClient } from 'redis';
// import logger from '../utils/logger.js';

// const LATENCY_LIST_MAX_LENGTH = 1000;
// const SYSTEM_ACTION_LOG_MAX_LENGTH = 500;

// /**
//  * @class SelfModel
//  * @description The introspective core of the AGI. It tracks performance telemetry, system events,
//  * and maintains a real-time model of its own architecture and capabilities.
//  * It provides the Metacognitive Cortex with the self-awareness needed for intelligent planning.
//  */
// class SelfModel {
//     constructor() {
//         if (SelfModel.instance) {
//             return SelfModel.instance;
//         }

//         // --- NEW: Define the system's core architectural capabilities here ---
//         // This is the single source of truth for what the Apeiron Substrate can forge.
//         this.architecturalCapabilities = {
//             cognitiveSubstrates: [
//                 "PatternDetector",
//                 "CausalInferenceEngine",
//                 "SymbolicLogicVerifier",
//                 "HypothesisGenerator",
//                 "DataCorrelator",
//                 "EthicalImpactAssessor",
//                 "NoveltySynthesizer",
//                 "SimulationEngine"
//             ],
//             reasoningParadigms: [
//                 "Metacognitive Forging (Bespoke Mind Creation)",
//                 "Parallel Realities Architecture (Competitive Evolution)",
//                 "Deep Cognitive Cycle (Graph-Based Execution)",
//                 "Fast-Path Reflex (Single-Agent Solution)"
//             ]
//         };

//         try {
//             this.redisClient = createClient({ url: process.env.REDIS_URL });
//             this.redisClient.on('error', (err) => logger.error('SelfModel: Redis Client Error', { error: err }));
//             this.connect();
//         } catch (error) {
//             logger.error('SelfModel: Failed to create Redis client instance.', { error });
//             this.redisClient = null;
//         }
//         SelfModel.instance = this;
//     }

//     async connect() {
//         if (!this.redisClient) return;
//         try {
//             await this.redisClient.connect();
//             logger.info('SelfModel: Connection to Redis database established.');
//         } catch (error) {
//             logger.error('SelfModel: Could not connect to Redis.', { error });
//         }
//     }

//     /**
//      * Primary entry point for recording task outcomes. Atomically updates relevant telemetry.
//      */
//     async logTaskCompletion({ agentName, durationMs, wasSuccessful, taskId }) {
//         if (!this.redisClient?.isOpen) return;
//         const key = `agent:${agentName}`;
//         const latencyKey = `${key}:latencies`;
//         try {
//             await this.redisClient.multi()
//                 .hIncrBy(key, 'totalQueries', 1)
//                 .hIncrBy(key, wasSuccessful ? 'successes' : 'failures', 1)
//                 .rPush(latencyKey, durationMs.toString())
//                 .lTrim(latencyKey, 0, LATENCY_LIST_MAX_LENGTH - 1)
//                 .exec();
//         } catch (error) {
//             logger.error(`SelfModel: Failed to log task completion for agent '${agentName}'.`, { error });
//         }
//     }

//     /**
//      * Provides a high-level overview of system health.
//      */
//     async getPerformanceSummary() {
//         if (!this.redisClient?.isOpen) return { errorRate: 0, p95Latency: 0, totalQueries: 0 };
//         const agentKeys = (await this.redisClient.keys('agent:*')).filter(k => !k.endsWith(':latencies'));
//         if (agentKeys.length === 0) return { errorRate: 0, p95Latency: 0, totalQueries: 0 };
        
//         let totalQueries = 0;
//         let totalFailures = 0;
//         const allLatencies = [];

//         for (const key of agentKeys) {
//             const stats = await this.redisClient.hGetAll(key);
//             totalQueries += Number(stats.totalQueries || 0);
//             totalFailures += Number(stats.failures || 0);
//             const latencies = (await this.redisClient.lRange(`${key}:latencies`, 0, -1)).map(Number);
//             allLatencies.push(...latencies);
//         }

//         const errorRate = totalQueries > 0 ? totalFailures / totalQueries : 0;
//         allLatencies.sort((a, b) => a - b);
//         const p95Index = Math.floor(allLatencies.length * 0.95);
//         const p95Latency = allLatencies[p95Index] || 0;

//         return { errorRate, p95Latency, totalQueries };
//     }

//     /**
//      * [NEW] Provides a summary of the system's fundamental architecture.
//      * This is used by high-level agents to understand the system's design.
//      * @returns {Promise<object>} An object detailing the system's architecture.
//      */
//     async getArchitecturalOverview() {
//         return {
//             summary: "The system is a Proto-ASI based on the Eidolon Framework, featuring a three-strata design: The Nexus Core (human interface), the Metacognitive Cortex (strategy & planning), and the Apeiron Substrate (execution).",
//             ...this.architecturalCapabilities,
//         };
//     }

//     /**
//      * ADAPTER METHOD for high-level queries from orchestrators like AlphaPlanner.
//      * Translates natural language queries into calls to its internal methods.
//      * @param {string} queryString - A query like "list forgeable substrates" or "system health".
//      * @returns {Promise<object>} A summary object tailored to the query.
//      */
//     async query(queryString) {
//         if (!this.redisClient?.isOpen) {
//             return { summary: "Self-model is offline; capabilities unknown." };
//         }

//         const lowerCaseQuery = queryString.toLowerCase();

//         if (lowerCaseQuery.includes('substrate') || lowerCaseQuery.includes('forgeable') || lowerCaseQuery.includes('capabilities')) {
//             // --- DYNAMIC CAPABILITY REPORTING ---
//             // The AlphaPlanner can now ask the SelfModel what it's capable of building.
//             return {
//                 summary: `The Apeiron Substrate can forge the following Cognitive Substrates: ${this.architecturalCapabilities.cognitiveSubstrates.join(', ')}.`,
//                 forgeableSubstrates: this.architecturalCapabilities.cognitiveSubstrates
//             };
//         }
        
//         if (lowerCaseQuery.includes('health') || lowerCaseQuery.includes('performance')) {
//             const summary = await this.getPerformanceSummary();
//             return {
//                 summary: `System performance summary: Total Queries=${summary.totalQueries}, P95 Latency=${summary.p95Latency.toFixed(0)}ms, Error Rate=${(summary.errorRate * 100).toFixed(2)}%`,
//                 data: summary,
//             };
//         }
        
//         if (lowerCaseQuery.includes('architecture') || lowerCaseQuery.includes('design')) {
//             const overview = await this.getArchitecturalOverview();
//             return {
//                 summary: overview.summary,
//                 data: overview,
//             };
//         }

//         return { summary: `The SelfModel does not understand the query: "${queryString}". Available queries: 'capabilities', 'health', 'architecture'.` };
//     }

//     /**
//      * Creates an immutable log entry for a significant autonomous system action.
//      */
//     async logSystemAction(actionType, payload) {
//         if (!this.redisClient?.isOpen) return;
//         const logEntry = JSON.stringify({
//             timestamp: new Date().toISOString(),
//             action: actionType,
//             payload
//         });
//         await this.redisClient.lPush('system_action_log', logEntry);
//         await this.redisClient.lTrim('system_action_log', 0, SYSTEM_ACTION_LOG_MAX_LENGTH - 1);
//     }
    
//     /**
//      * Updates a mutable "belief" about the system's state or configuration.
//      */
//     async updateSelfBelief(key, value) {
//         if (!this.redisClient?.isOpen) return;
//         logger.info(`SelfModel: Updating self-belief '${key}'.`);
//         await this.redisClient.set(`self_belief:${key}`, JSON.stringify(value));
//     }
    
//     async disconnect() {
//         if (this.redisClient?.isOpen) {
//             await this.redisClient.quit();
//             logger.info('SelfModel: Connection to Redis database gracefully disconnected.');
//         }
//     }
// }

// const instance = new SelfModel();
// export default instance;
// utils/selfModel.js
import { createClient } from 'redis';
import logger from '../utils/logger.js';

const LATENCY_LIST_MAX_LENGTH = 1000;
const SYSTEM_ACTION_LOG_MAX_LENGTH = 500;
const DEFAULT_REDIS_RETRIES = 5;
const DEFAULT_BASE_DELAY_MS = 200;

/**
 * @class SelfModel
 * @description The introspective core of the AGI. Tracks telemetry, system events,
 * and maintains a real-time model of its own architecture and capabilities.
 *
 * Improvements:
 * - Resilient connect with exponential backoff
 * - SCAN-based key discovery to avoid blocking operations
 * - Pipelined reads for performance
 * - Sanitization of latency values
 * - Versioned & publishable belief updates
 * - Stream-friendly system action logging with fallback
 */
class SelfModel {
    constructor() {
        if (SelfModel.instance) {
            return SelfModel.instance;
        }

        // --- System capabilities (single source of truth) ---
        this.architecturalCapabilities = {
            cognitiveSubstrates: [
                "PatternDetector",
                "CausalInferenceEngine",
                "SymbolicLogicVerifier",
                "HypothesisGenerator",
                "DataCorrelator",
                "EthicalImpactAssessor",
                "NoveltySynthesizer",
                "SimulationEngine"
            ],
            reasoningParadigms: [
                "Metacognitive Forging (Bespoke Mind Creation)",
                "Parallel Realities Architecture (Competitive Evolution)",
                "Deep Cognitive Cycle (Graph-Based Execution)",
                "Fast-Path Reflex (Single-Agent Solution)"
            ]
        };

        // runtime / telemetry config
        this._latencyListMax = Number(process.env.SELFMODEL_LATENCY_MAX) || LATENCY_LIST_MAX_LENGTH;
        this._systemLogMax = Number(process.env.SELFMODEL_SYSTEM_LOG_MAX) || SYSTEM_ACTION_LOG_MAX_LENGTH;

        try {
            this.redisClient = createClient({ url: process.env.REDIS_URL });
            this.redisClient.on('error', (err) => logger.error('SelfModel: Redis Client Error', { error: err }));
            // attempt connect with retries/backoff
            this.connect().catch(err => {
                logger.error('SelfModel: Redis connect failed after retries; running in degraded mode.', { error: err?.message || err });
            });
        } catch (error) {
            logger.error('SelfModel: Failed to create Redis client instance.', { error });
            this.redisClient = null;
        }

        // for health checks
        this._lastSuccessfulOp = null;

        SelfModel.instance = this;
    }

    /**
     * Resilient connect with exponential backoff.
     * If Redis is unreachable, the SelfModel will operate in degraded mode (no Redis).
     */
    async connect({ retries = DEFAULT_REDIS_RETRIES, baseDelayMs = DEFAULT_BASE_DELAY_MS } = {}) {
        if (!this.redisClient) return;
        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                await this.redisClient.connect();
                logger.info('SelfModel: Connection to Redis database established.');
                this._lastSuccessfulOp = Date.now();
                return;
            } catch (error) {
                const isLast = attempt === retries;
                const waitMs = baseDelayMs * Math.pow(2, attempt);
                logger.error('SelfModel: Redis connect attempt failed', { attempt, waitMs, error: error?.message || error });
                if (isLast) {
                    logger.error('SelfModel: Exhausted Redis connection attempts — SelfModel operating in degraded mode.');
                    return;
                }
                await new Promise(res => setTimeout(res, waitMs));
            }
        }
    }

    /**
     * Primary entry point for recording task outcomes. Uses pipeline to reduce RTTs.
     */
    async logTaskCompletion({ agentName, durationMs = 0, wasSuccessful = true, taskId = null } = {}) {
        if (!this.redisClient?.isOpen) return;
        const key = `agent:${agentName}`;
        const latencyKey = `${key}:latencies`;
        try {
            const safeDuration = Number.isFinite(Number(durationMs)) ? Math.round(Number(durationMs)) : 0;
            const pipeline = this.redisClient.multi();
            pipeline.hIncrBy(key, 'totalQueries', 1);
            pipeline.hIncrBy(key, wasSuccessful ? 'successes' : 'failures', 1);
            pipeline.rPush(latencyKey, String(safeDuration));
            pipeline.lTrim(latencyKey, 0, this._latencyListMax - 1);
            // optional TTL enforcement to bound storage if configured
            if (process.env.SELFMODEL_TTL_SECONDS) {
                const ttl = Number(process.env.SELFMODEL_TTL_SECONDS);
                if (Number.isFinite(ttl) && ttl > 0) {
                    pipeline.expire(key, ttl);
                    pipeline.expire(latencyKey, ttl);
                }
            }
            await pipeline.exec();
            this._lastSuccessfulOp = Date.now();
        } catch (error) {
            logger.error(`SelfModel: Failed to log task completion for agent '${agentName}'.`, { error: error?.message || error });
        }
    }

    /**
     * Provides a high-level overview of system health.
     * Iterates agent keys with SCAN to avoid blocking the Redis server.
     */
    async getPerformanceSummary() {
        // degraded fallback
        if (!this.redisClient?.isOpen) return { errorRate: 0, p95Latency: 0, totalQueries: 0 };

        const agentKeys = [];
        const pattern = 'agent:*';

        try {
            // Prefer the scanIterator if available on client (node-redis v4 exposes it)
            if (typeof this.redisClient.scanIterator === 'function') {
                for await (const key of this.redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
                    if (!key.endsWith(':latencies')) agentKeys.push(key);
                }
            } else {
                // older fallback: manual SCAN loop
                let cursor = '0';
                do {
                    // some clients provide .scan which returns [cursor, keys] or an object; handle common shapes
                    const res = await this.redisClient.scan(cursor, { MATCH: pattern, COUNT: 100 });
                    if (Array.isArray(res)) {
                        cursor = res[0];
                        const keys = res[1] || [];
                        for (const k of keys) if (!k.endsWith(':latencies')) agentKeys.push(k);
                    } else if (res && typeof res === 'object' && 'cursor' in res) {
                        cursor = String(res.cursor);
                        const keys = res.keys || [];
                        for (const k of keys) if (!k.endsWith(':latencies')) agentKeys.push(k);
                    } else {
                        break; // unknown shape, bail
                    }
                } while (cursor !== '0' && cursor !== 0);
            }

            if (agentKeys.length === 0) return { errorRate: 0, p95Latency: 0, totalQueries: 0 };

            // pipeline hash + latency list fetches to minimize round-trips
            const pipeline = this.redisClient.multi();
            for (const key of agentKeys) {
                pipeline.hGetAll(key);
                pipeline.lRange(`${key}:latencies`, 0, -1);
            }
            const pipelineResp = await pipeline.exec();

            let totalQueries = 0;
            let totalFailures = 0;
            const allLatencies = [];

            // pipelineResp returns array of [err, result] tuples depending on client; support both shapes
            // node-redis's multi().exec() usually returns array of results; older clients may include error tuples.
            for (let i = 0; i < pipelineResp.length; i += 2) {
                const statsResp = pipelineResp[i];
                const latResp = pipelineResp[i + 1];

                // detect tuple shape: [err, value]
                const stats = Array.isArray(statsResp) && statsResp.length === 2 ? (statsResp[1] || {}) : (statsResp || {});
                const latList = Array.isArray(latResp) && latResp.length === 2 ? (latResp[1] || []) : (latResp || []);

                totalQueries += Number(stats.totalQueries || 0);
                totalFailures += Number(stats.failures || 0);

                if (Array.isArray(latList)) {
                    for (const item of latList) {
                        const n = Number(item);
                        if (!Number.isFinite(n)) continue;
                        allLatencies.push(n);
                    }
                }
            }

            const errorRate = totalQueries > 0 ? (totalFailures / totalQueries) : 0;
            allLatencies.sort((a, b) => a - b);
            const p95Latency = allLatencies.length ? allLatencies[Math.floor((allLatencies.length - 1) * 0.95)] : 0;

            this._lastSuccessfulOp = Date.now();
            return { errorRate, p95Latency, totalQueries };
        } catch (error) {
            logger.error('SelfModel: getPerformanceSummary failed.', { error: error?.message || error });
            return { errorRate: 0, p95Latency: 0, totalQueries: 0 };
        }
    }

    /**
     * Provides a summary of the system's fundamental architecture.
     */
    async getArchitecturalOverview() {
        return {
            summary: "The system is a Proto-ASI based on the Eidolon Framework, featuring a three-strata design: The Nexus Core (human interface), the Metacognitive Cortex (strategy & planning), and the Apeiron Substrate (execution).",
            ...this.architecturalCapabilities,
        };
    }

    /**
     * Adapter method for high-level natural language queries.
     */
    async query(queryString) {
        // If Redis is offline, still allow architecture queries
        if (!queryString || typeof queryString !== 'string') {
            return { summary: 'Invalid query string.' };
        }

        const lowerCaseQuery = queryString.toLowerCase();

        if (lowerCaseQuery.includes('substrate') || lowerCaseQuery.includes('forgeable') || lowerCaseQuery.includes('capabilities')) {
            return {
                summary: `The Apeiron Substrate can forge the following Cognitive Substrates: ${this.architecturalCapabilities.cognitiveSubstrates.join(', ')}.`,
                forgeableSubstrates: this.architecturalCapabilities.cognitiveSubstrates
            };
        }

        if (lowerCaseQuery.includes('health') || lowerCaseQuery.includes('performance')) {
            const summary = await this.getPerformanceSummary();
            return {
                summary: `System performance summary: Total Queries=${summary.totalQueries}, P95 Latency=${summary.p95Latency.toFixed(0)}ms, Error Rate=${(summary.errorRate * 100).toFixed(2)}%`,
                data: summary,
            };
        }

        if (lowerCaseQuery.includes('architecture') || lowerCaseQuery.includes('design')) {
            const overview = await this.getArchitecturalOverview();
            return {
                summary: overview.summary,
                data: overview,
            };
        }

        return { summary: `The SelfModel does not understand the query: "${queryString}". Available queries: 'capabilities', 'health', 'architecture'.` };
    }

    /**
     * Log a significant autonomous system action.
     * Prefers Redis Streams (XADD) if available; falls back to LList push + trim.
     */
    async logSystemAction(actionType, payload = {}) {
        if (!this.redisClient?.isOpen) return;
        const timestamp = new Date().toISOString();
        const entry = {
            timestamp,
            action: actionType,
            payload: JSON.stringify(payload)
        };

        try {
            // Prefer Streams if client exposes xAdd or xadd command
            if (typeof this.redisClient.xAdd === 'function' || typeof this.redisClient.xadd === 'function') {
                const fn = this.redisClient.xAdd || this.redisClient.xadd;
                try {
                    // xAdd(key, id, obj, opts) variations exist; try common shapes
                    // node-redis v4 doesn't have high-level xAdd for some builds; best-effort:
                    await fn.call(this.redisClient, 'selfmodel:system:actions', '*', entry, { MAXLEN: this._systemLogMax });
                    this._lastSuccessfulOp = Date.now();
                    return;
                } catch (err) {
                    // fallthrough to lPush fallback
                    logger.warn('SelfModel: xAdd call failed, falling back to list push.', { error: err?.message || err });
                }
            }

            // Fallback: list push
            const logEntry = JSON.stringify(entry);
            await this.redisClient.lPush('selfmodel:system:actions:list', logEntry);
            await this.redisClient.lTrim('selfmodel:system:actions:list', 0, this._systemLogMax - 1);
            this._lastSuccessfulOp = Date.now();
        } catch (error) {
            logger.error('SelfModel: logSystemAction failed', { error: error?.message || error });
        }
    }

    /**
     * Updates a mutable "belief" about the system's state or configuration.
     * Adds a simple version counter and publishes changes for watchers.
     */
    async updateSelfBelief(key, value, { ttlSeconds = null } = {}) {
        if (!this.redisClient?.isOpen) {
            logger.warn(`SelfModel.updateSelfBelief: Redis is not open — skipping update for key='${key}'.`);
            return;
        }
        try {
            const storageKey = `self_belief:${key}`;
            const payload = JSON.stringify({ value, updatedAt: new Date().toISOString() });

            const pipeline = this.redisClient.multi();
            pipeline.set(storageKey, payload);
            pipeline.incr(`${storageKey}:version`);
            if (ttlSeconds && Number.isFinite(Number(ttlSeconds)) && Number(ttlSeconds) > 0) {
                pipeline.expire(storageKey, Number(ttlSeconds));
            }
            await pipeline.exec();

            // publish change so planners / watchers can react to updates
            try {
                await this.redisClient.publish('selfmodel:beliefs', JSON.stringify({ key, value }));
            } catch (pubErr) {
                logger.warn('SelfModel: publish on belief update failed', { error: pubErr?.message || pubErr });
            }

            logger.info(`SelfModel: Updated self-belief '${key}'.`);
            this._lastSuccessfulOp = Date.now();
        } catch (error) {
            logger.error('SelfModel: updateSelfBelief failed', { error: error?.message || error });
        }
    }

    /**
     * Health summary useful for orchestration & monitoring.
     */
    async getHealth() {
        return {
            redisConnected: !!(this.redisClient && this.redisClient.isOpen),
            lastSuccessfulOpAt: this._lastSuccessfulOp ? new Date(this._lastSuccessfulOp).toISOString() : null,
            redisUrl: process.env.REDIS_URL ? '[configured]' : '[not configured]'
        };
    }

    async disconnect() {
        if (this.redisClient?.isOpen) {
            try {
                await this.redisClient.quit();
                logger.info('SelfModel: Connection to Redis database gracefully disconnected.');
            } catch (err) {
                logger.warn('SelfModel: graceful disconnect failed, forcing quit', { error: err?.message || err });
                try { await this.redisClient.disconnect(); } catch (e) { /* noop */ }
            }
        }
    }
}

const instance = new SelfModel();
export default instance;
