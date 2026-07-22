import dotenv from 'dotenv';
dotenv.config();
console.log("🟢 OpenAI:", process.env.OPENAI_API_KEY);
console.log("🟢 Google:", process.env.GOOGLE_API_KEY);
console.log("🟢 Anthropic:", process.env.ANTHROPIC_API_KEY);
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');

const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/user'); 
const chatRoutes = require('./src/routes/chat');
const insightRoutes = require('./src/routes/insight');
const fileRoutes = require('./src/routes/file'); 
const imageRoutes = require('./src/routes/image');
const { authenticate } = require('./src/middleware/auth');

const app = express(); // ✅ Declare app BEFORE using it

app.use(cors({
  origin: '*', // Allows any origin, perfect for local file/React dev
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ✅ Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ✅ API routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes); // ✅ Fix variable name
app.use('/api/chat', authenticate, chatRoutes);
app.use('/api/file', authenticate, fileRoutes);  
app.use('/api/image', authenticate, imageRoutes);
app.use('/api/insight', authenticate, insightRoutes);
console.log('✅ Insight routes registered at /api/insight');
// app.use('/api/insight', require('./routes/insight'));
// ✅ Health check
app.get('/api/health', (req, res) => {
  res.json({ message: '✅ API is running' });
});

// ✅ Serve frontend static files
app.use(express.static(path.join(__dirname, 'build')));

// ✅ Catch-all route for React Router
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// ✅ Start server and set timeout
const PORT = process.env.PORT || 8000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

// ✅ Set custom server timeout to 5 minutes (300,000 ms)
server.timeout = 300000;
