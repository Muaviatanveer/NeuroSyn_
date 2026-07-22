// ./routes/notebook.js

// --- CHANGE 1: Convert all 'require' statements to 'import' ---
// Note: ES Modules require you to use the full file path, including the .js extension, for local files.
import express from 'express';
import { executeCodeInContainer } from '../services/codeExecutorService.js';
import notebookAI from '../services/NotebookAIService.js';
import logger from '../utils/logger.js';
import Notebook from '../models/Notebook.js';
import { authenticate, checkPlan } from '../middleware/auth.js';

const router = express.Router();

// --- CRUD for Notebooks ---

router.post('/', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const { name, project, cells } = req.body;
    const newNotebook = new Notebook({ user: req.user._id, name, project, cells });
    const savedNotebook = await newNotebook.save();
    res.status(201).json(savedNotebook);
  } catch (error) {
    logger.error('Error creating notebook:', error);
    res.status(500).json({ msg: 'Server error while creating notebook.' });
  }
});

router.get('/all', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const notebooks = await Notebook.find({ user: req.user._id })
      .select('-cells').sort({ updatedAt: -1 });
    res.json(notebooks);
  } catch (error) {
    logger.error('Error fetching notebooks:', error);
    res.status(500).json({ msg: 'Server error while fetching notebooks.' });
  }
});

router.get('/:id', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const notebook = await Notebook.findById(req.params.id);
    if (!notebook) return res.status(404).json({ msg: 'Notebook not found.' });
    if (notebook.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ msg: 'User not authorized.' });
    }
    res.json(notebook);
  } catch (error) {
    logger.error(`Error fetching notebook ${req.params.id}:`, error);
    res.status(500).json({ msg: 'Server error while fetching notebook.' });
  }
});

router.put('/:id', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const { name, project, cells } = req.body;
    const notebook = await Notebook.findById(req.params.id);
    if (!notebook) return res.status(404).json({ msg: 'Notebook not found.' });
    if (notebook.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ msg: 'User not authorized.' });
    }
    notebook.name = name || notebook.name;
    notebook.project = project || notebook.project;
    notebook.cells = cells || notebook.cells;
    const updated = await notebook.save();
    res.json(updated);
  } catch (error) {
    logger.error(`Error updating notebook ${req.params.id}:`, error);
    res.status(500).json({ msg: 'Server error while updating notebook.' });
  }
});

router.delete('/:id', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const notebook = await Notebook.findById(req.params.id);
    if (!notebook) return res.status(404).json({ msg: 'Notebook not found.' });
    if (notebook.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ msg: 'User not authorized.' });
    }
    await notebook.deleteOne();
    res.json({ msg: 'Notebook removed successfully.' });
  } catch (error) {
    logger.error(`Error deleting notebook ${req.params.id}:`, error);
    res.status(500).json({ msg: 'Server error while deleting notebook.' });
  }
});


// --- SECURE, DOCKER-BASED EXECUTE ROUTE ---
router.post('/execute', authenticate, checkPlan('premium'), async (req, res) => {
    const { code, language } = req.body;

    if (!code) {
        return res.status(400).json({ msg: 'Code cannot be empty.' });
    }
    
    const executableLanguages = ['python', 'javascript', 'java'];
    if (!executableLanguages.includes(language)) {
        return res.status(400).json({ msg: `Execution for language '${language}' is not supported.` });
    }

    try {
        let installPackages = [];
        let codeBody = code;

        if (language === 'python') {
            const lines = code.split('\n');
            const installCommands = lines.filter(l => l.trim().startsWith('!pip install'));
            codeBody = lines.filter(l => !l.trim().startsWith('!pip install')).join('\n');
            
            installPackages = installCommands.flatMap(cmd => 
                cmd.replace('!pip install', '').trim().split(' ')
            ).filter(Boolean);
        }

        logger.info(`Executing ${language} code for user ${req.user._id}. Packages: [${installPackages.join(', ')}]`);

        const result = await executeCodeInContainer(language, codeBody, installPackages);
        const fullOutput = (result.output + result.error).trim();

        res.json({ success: true, output: fullOutput });

    } catch (error) {
        logger.error(`Execution failed for user ${req.user._id}:`, error);
        res.status(500).json({ 
            success: false, 
            output: 'An unexpected error occurred on the server during execution.' 
        });
    }
}); 


// --- AI Explanation Route (Server-Sent Events) ---
router.post('/ask', authenticate, checkPlan('premium'), async (req, res) => {
  try {
    const { code, output } = req.body;

    if (!code || !output) {
      return res.status(400).json({ msg: 'Code and output are required.' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendStreamData = (type, content) => {
      const payload = `data: ${JSON.stringify({ type, content })}\n\n`;
      res.write(payload);
    };

    await notebookAI.explainCodeHybridStream({ code, output }, sendStreamData);

    sendStreamData('done', '[✓] Explanation complete.');
    res.end();

  } catch (err) {
    console.error('❌ Error in /ask stream:', err);
    // Ensure we attempt to send an error to the client even if headers are already sent
    if (!res.headersSent) {
      res.status(500).json({ type: 'error', content: 'AI service failed.' });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', content: 'AI service failed: ' + err.message })}\n\n`);
      res.end();
    }
  }
});


// --- CHANGE 2: Use 'export default' instead of 'module.exports' ---
export default router;