import express from 'express';
import multer from 'multer';
import pdf from 'pdf-parse';
import Chat from '../models/Chat.js';
import insightService from '../services/insightService.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Configure multer for file uploads (in-memory)
const upload = multer({ storage: multer.memoryStorage() });

// Route: Generate and save insight report from uploaded PDFs
router.post('/generate-and-save', upload.array('files', 10), async (req, res) => {
  console.log('📥 Received POST /generate-and-save');
  console.log('➡️ Files:', req.files?.map(f => f.originalname));
  console.log('➡️ Authenticated user:', req.user?._id);

  if (!req.files || req.files.length < 2) {
    return res.status(400).json({ message: 'Please upload at least two files.' });
  }

  try {
    logger.info(`Processing ${req.files.length} uploaded files for insight generation.`);

    // Parse PDF files to extract text
    const documentPromises = req.files.map(async (file) => {
      const data = await pdf(file.buffer);
      return {
        title: file.originalname,
        text: data.text,
      };
    });

    const documents = await Promise.all(documentPromises);
    logger.info('Successfully parsed all PDF files.');

    // Generate final explanation from insightService
    const { explanation } = await insightService.generateInsightReport(documents);

    const filenames = req.files.map(f => f.originalname).join(', ');

    // Create and save a new Chat document
    const newInsightChat = new Chat({
      userId: req.user._id,
      title: `Insight: ${filenames.substring(0, 50)}...`,
      tags: ['insight-report'],
      messages: [
        {
          role: 'user',
          content: `Generated insight from files: ${filenames}`
        },
        {
          role: 'assistant',
          content: explanation
        }
      ]
    });

    await newInsightChat.save();
    logger.info(`Insight report saved as Chat ID: ${newInsightChat._id}`);

    res.status(201).json(newInsightChat);

  } catch (error) {
    logger.error('Error in /insight/generate-and-save:', error);
    res.status(500).json({ message: error.message || 'Failed to generate and save insight.' });
  }
});

router.get('/', async (req, res) => {
  const { tag } = req.query;

  try {
    const chats = tag
      ? await Chat.find({ tags: tag }).sort({ createdAt: -1 })
      : await Chat.find().sort({ createdAt: -1 });

    res.json(chats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to load chats.' });
  }
});

router.get('/health', (req, res) => {
  res.json({ ok: true, mountedAt: '/api/insight/health' });
});

export default router;
