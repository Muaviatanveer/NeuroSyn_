// backend/src/app.js
// --- Core ---
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import session from 'express-session';
import MemoryStore from 'memorystore';
import quantixRoutes from './quantix/index.js';
// --- Local ---
import logger from './utils/logger.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { isAdmin } from './middleware/isAdmin.js';
import synapseFabric from './services/synapseFabric.js';
import clients from './config/clients.js';
import { initializeThirdEye } from './thirdEye/thirdeye.orchestrator.js';
import { SynthesizerBoss } from './services/synthesizer/SynthesizerBoss.js'; // <<< NEW IMPORT
// --- Routes ---
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import userRoutes from './routes/user.js';
import imageRoutes from './routes/image.js';
import insightsRoutes from './routes/insight.js';
import notebookRoutes from './routes/notebook.js';
import sketchRoutes from './routes/sketchRoutes.js';
import adminRoutes from './routes/admin.js';
import nuclearControlRoutes from './nuclearControl/routes.js';
import thirdEyeRoutes from './thirdEye/thirdEye.routes.js';
import createOrchestratorV5Routes from './routes/orchestratorRoutes.js';
import analysisRoutes from './routes/analysis.js';
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.FRONTEND_URL || "http://localhost:3000" , methods: ["GET", "POST"] } });
export { io };
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.set('trust proxy', 1);
app.use(helmet());
app.use(compression({ filter: (req, res) => !req.headers.accept?.includes('text/event-stream') }));
app.use(mongoSanitize());
app.use(xss());
const memoryStore = MemoryStore(session);
app.use(session({ secret: process.env.SESSION_SECRET || 'neurosyn-session-secret', resave: false, saveUninitialized: false, store: new memoryStore({ checkPeriod: 86400000 }), cookie: { maxAge: 86400000, httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' } }));
app.use(express.json());
const allowedOrigins = ['http://localhost:3000', 'http://localhost:8000', 'https://waiver-warrior-latin-implementing.trycloudflare.com', "http://192.168.100.8:3000"];
const corsOptions = { origin: (origin, callback) => { if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'development') { callback(null, true); } else { callback(new Error('Not allowed by CORS')); } }, credentials: true, };
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: 'Too many requests from this IP, please try again later.' });
app.use('/api/', apiLimiter);
// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/chat', authenticate, chatRoutes);
app.use('/api/user', userRoutes);
app.use('/api/image', authenticate, imageRoutes);
app.use('/api/insight', authenticate, insightsRoutes);
app.use('/api/notebook', authenticate, notebookRoutes);
app.use('/api', authenticate, sketchRoutes);
app.use('/api/admin', authenticate, isAdmin, adminRoutes);
app.use('/api/nuclear', authenticate, isAdmin, nuclearControlRoutes);
app.use('/api/quantix', authenticate, quantixRoutes);
app.use('/api/analysis', authenticate, analysisRoutes);
app.use('/api/thirdeye', thirdEyeRoutes);
logger.info('Third Eye AI routes registered under /api/thirdeye');
// --- Health & Errors ---
app.get('/api/health', (req, res) => res.json({ status: 'OK' }));
app.use(errorHandler);
app.use('*', (req, res) => res.status(404).json({ message: 'Route not found' }));
// --- Start Server ---
const PORT = process.env.PORT || 8000;
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/Duplicate');
    logger.info(`✅ MongoDB connected...`);
    logger.info('🧠 Initializing core cognitive services...');
    // 1. Create the single, master instance of SynthesizerBoss.
    const synthesizer = new SynthesizerBoss({ clients });
    // 2. Inject the dependencies into ThirdEye.
    initializeThirdEye({ clients, synthesizer });
    server.listen(PORT, () => {
      logger.info(`🚀 NeuroSyn server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('❌ Server startup failed:', error);
    process.exit(1);
  }
}
startServer();
// ... (Error Handling section remains the same) ...
process.on('unhandledRejection', (reason, promise) => { logger.error('Unhandled Rejection at:', promise, 'reason:', reason); });
process.on('uncaughtException', (error) => { logger.error('Uncaught Exception:', error); });
export default app;