import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Form, Alert, Spinner } from 'react-bootstrap';
import { FaTrash, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import MemoryService from '../services/memoryService'; // Import the MemoryService
import './MemoryManager.css';

const MemoryManager = () => {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newMemory, setNewMemory] = useState({ title: '', content: '', tags: [] });
  const [editingId, setEditingId] = useState(null);
  const [editMemory, setEditMemory] = useState({ title: '', content: '', tags: [] });

  // Fetch memories from the backend
  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      setLoading(true);
      const data = await MemoryService.getAllMemories();
      setMemories(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to fetch context memories. Please try again later.');
      console.error('Error fetching memories:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add a new memory
  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!newMemory.title || !newMemory.content) {
      setError('Title and content are required');
      return;
    }

    try {
      setLoading(true);
      const response = await MemoryService.createMemory(newMemory);
      setMemories([...memories, response]);
      setNewMemory({ title: '', content: '', tags: [] });
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to add memory. Please try again.');
      console.error('Error adding memory:', err);
    } finally {
      setLoading(false);
    }
  };

  // Delete a memory
  const handleDeleteMemory = async (id) => {
    try {
      setLoading(true);
      await MemoryService.deleteMemory(id);
      setMemories(memories.filter((memory) => memory._id !== id));
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to delete memory. Please try again.');
      console.error('Error deleting memory:', err);
    } finally {
      setLoading(false);
    }
  };

  // Start editing a memory
  const handleEditStart = (memory) => {
    setEditingId(memory._id);
    setEditMemory({ title: memory.title, content: memory.content, tags: memory.tags || [] });
  };

  // Cancel editing
  const handleEditCancel = () => {
    setEditingId(null);
    setEditMemory({ title: '', content: '', tags: [] });
  };

  // Save edited memory
  const handleEditSave = async (id) => {
    if (!editMemory.title || !editMemory.content) {
      setError('Title and content are required');
      return;
    }

    try {
      setLoading(true);
      const response = await MemoryService.updateMemory(id, editMemory);
      setMemories(memories.map((memory) => (memory._id === id ? response : memory)));
      setEditingId(null);
      setEditMemory({ title: '', content: '', tags: [] });
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to update memory. Please try again.');
      console.error('Error updating memory:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle input changes for the edit form
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    if (name === 'tags') {
      setEditMemory({ ...editMemory, tags: value.split(',').map((tag) => tag.trim()) });
    } else {
      setEditMemory({ ...editMemory, [name]: value });
    }
  };

  // Handle input changes for the new memory form
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'tags') {
      setNewMemory({ ...newMemory, tags: value.split(',').map((tag) => tag.trim()) });
    } else {
      setNewMemory({ ...newMemory, [name]: value });
    }
  };

  return (
    <Container className="memory-manager">
      <h2 className="text-center mb-4">Context Memory Manager</h2>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="mb-4">
        <Card.Header as="h5">Add New Memory</Card.Header>
        <Card.Body>
          <Form onSubmit={handleAddMemory}>
            <Form.Group className="mb-3">
              <Form.Label>Title</Form.Label>
              <Form.Control
                type="text"
                name="title"
                value={newMemory.title}
                onChange={handleInputChange}
                placeholder="Enter memory title"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Content</Form.Label>
              <Form.Control
                as="textarea"
                name="content"
                value={newMemory.content}
                onChange={handleInputChange}
                rows={3}
                placeholder="Enter memory content"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Tags (comma-separated)</Form.Label>
              <Form.Control
                type="text"
                name="tags"
                value={newMemory.tags.join(', ')}
                onChange={handleInputChange}
                placeholder="Enter tags (e.g., work, personal)"
              />
            </Form.Group>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? <Spinner animation="border" size="sm" /> : 'Add Memory'}
            </Button>
          </Form>
        </Card.Body>
      </Card>

      <h3 className="mb-3">Stored Memories</h3>

      {loading && !memories.length ? (
        <div className="text-center py-5">
          <Spinner animation="border" role="status">
            <span className="visually-hidden">Loading...</span>
          </Spinner>
        </div>
      ) : memories.length === 0 ? (
        <Alert variant="info">No memories stored yet. Add your first memory above.</Alert>
      ) : (
        <Row xs={1} md={2} className="g-4">
          {memories.map((memory) => (
            <Col key={memory._id}>
              <Card className="h-100 memory-card">
                <Card.Body>
                  {editingId === memory._id ? (
                    <Form>
                      <Form.Group className="mb-3">
                        <Form.Label>Title</Form.Label>
                        <Form.Control
                          type="text"
                          name="title"
                          value={editMemory.title}
                          onChange={handleEditChange}
                          required
                        />
                      </Form.Group>
                      <Form.Group className="mb-3">
                        <Form.Label>Content</Form.Label>
                        <Form.Control
                          as="textarea"
                          name="content"
                          value={editMemory.content}
                          onChange={handleEditChange}
                          rows={3}
                          required
                        />
                      </Form.Group>
                      <Form.Group className="mb-3">
                        <Form.Label>Tags (comma-separated)</Form.Label>
                        <Form.Control
                          type="text"
                          name="tags"
                          value={editMemory.tags.join(', ')}
                          onChange={handleEditChange}
                          placeholder="Enter tags (e.g., work, personal)"
                        />
                      </Form.Group>
                    </Form>
                  ) : (
                    <>
                      <Card.Title>{memory.title}</Card.Title>
                      <Card.Text>{memory.content}</Card.Text>
                      {memory.tags && memory.tags.length > 0 && (
                        <Card.Text>
                          <strong>Tags:</strong> {memory.tags.join(', ')}
                        </Card.Text>
                      )}
                    </>
                  )}
                </Card.Body>
                <Card.Footer className="d-flex justify-content-end">
                  {editingId === memory._id ? (
                    <>
                      <Button
                        variant="success"
                        size="sm"
                        className="me-2"
                        onClick={() => handleEditSave(memory._id)}
                        disabled={loading}
                      >
                        <FaSave /> Save
                      </Button>
                      <Button variant="secondary" size="sm" onClick={handleEditCancel}>
                        <FaTimes /> Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline-primary"
                        size="sm"
                        className="me-2"
                        onClick={() => handleEditStart(memory)}
                      >
                        <FaEdit /> Edit
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeleteMemory(memory._id)}
                        disabled={loading}
                      >
                        <FaTrash /> Delete
                      </Button>
                    </>
                  )}
                </Card.Footer>
                <Card.Footer className="text-muted">
                  Created: {new Date(memory.createdAt).toLocaleString()}
                  {memory.updatedAt !== memory.createdAt &&
                    ` (Updated: ${new Date(memory.updatedAt).toLocaleString()})`}
                </Card.Footer>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
};

export default MemoryManager;