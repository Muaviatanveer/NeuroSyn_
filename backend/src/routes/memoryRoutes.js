import express from 'express';
import Memory from '../models/memoryModel.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

// Create a new memory
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    const newMemory = new Memory({
      title,
      content,
      tags,
      user: req.user._id
    });

    const savedMemory = await newMemory.save();
    res.status(201).json(savedMemory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all memories
router.get('/', authMiddleware, async (req, res) => {
  try {
    const memories = await Memory.find({ user: req.user._id });
    res.json(memories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single memory
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const memory = await Memory.findOne({ _id: req.params.id, user: req.user._id });
    if (!memory) return res.status(404).json({ message: 'Memory not found' });
    res.json(memory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update memory
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    const updatedMemory = await Memory.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title, content, tags },
      { new: true }
    );

    if (!updatedMemory) return res.status(404).json({ message: 'Memory not found' });
    res.json(updatedMemory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete memory
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deletedMemory = await Memory.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deletedMemory) return res.status(404).json({ message: 'Memory not found' });
    res.json({ message: 'Memory deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;