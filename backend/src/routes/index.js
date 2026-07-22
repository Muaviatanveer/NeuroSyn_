const express = require('express');
const router = express.Router();

// Import memory persistence route modules
const memoryRoutes = require('./memoryRoutes');

// Register memory persistence routes with appropriate base path
router.use('/api/memories', memoryRoutes);

// Health check route
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Default route for API
router.get('/', (req, res) => {
  res.status(200).json({
    message: 'Memory Persistence API',
    version: '1.0.0',
  });
});

// Export the router to be mounted in the main app
module.exports = router;