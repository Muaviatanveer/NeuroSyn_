import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppContext } from '../context/AppContext';
import Sidebar from '../components/Sidebar';
import MessageBubble from '../components/MessageBubble';
import MemorySelector from '../components/MemorySelector';
import { API_BASE_URL } from '../config/config';
import '../styles/Chat.css';

const Chat = () => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const { user } = useAuth();
  const { memories, loading: contextLoading, error, addMemory, fetchMemories } = useAppContext();

  // State for active chat
  const [activeChat, setActiveChat] = useState(null);

  // State for context memory messages
  const [contextMessages, setContextMessages] = useState([]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (activeChat) {
      loadContextMemory(activeChat._id);
    }
  }, [activeChat]);

  useEffect(() => {
    scrollToBottom();
  }, [contextMessages]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeChat]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadContextMemory = async (contextId) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/memories/${contextId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
      });
      const memory = await response.json();
      setContextMessages(memory.messages || []);
    } catch (err) {
      console.error('Error loading context memory:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveContextMemory = async (contextId, messages) => {
    try {
      await fetch(`${API_BASE_URL}/memories/${contextId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({ messages }),
      });
    } catch (err) {
      console.error('Error saving context memory:', err);
    }
  };

  const handleContextChange = (context) => {
    setActiveChat(context);
    if (!context) {
      setContextMessages([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (message.trim() === '' || loading || !activeChat) return;

    try {
      setLoading(true);
      const newMessage = {
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };
      const updatedMessages = [...contextMessages, newMessage];
      setContextMessages(updatedMessages);
      await saveContextMemory(activeChat._id, updatedMessages);
      setMessage('');

      // Simulate assistant response
      const assistantMessage = {
        role: 'assistant',
        content: `Echo: ${message}`,
        timestamp: new Date().toISOString(),
      };
      setContextMessages([...updatedMessages, assistantMessage]);
      await saveContextMemory(activeChat._id, [...updatedMessages, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleClearChat = async () => {
    if (!activeChat) return;
    try {
      setLoading(true);
      setContextMessages([]);
      await saveContextMemory(activeChat._id, []);
    } catch (err) {
      console.error('Error clearing chat:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <Sidebar />
      
      <div className="chat-main">
        <div className="chat-header">
          <MemorySelector
            onContextChange={handleContextChange}
            currentContextId={activeChat?._id || ''}
          />
          {activeChat && (
            <button className="clear-chat-btn" onClick={handleClearChat} disabled={loading}>
              Clear Chat
            </button>
          )}
        </div>

        {error && <div className="error-message">{error}</div>}

        {activeChat ? (
          <>
            <div className="messages-container">
              {contextMessages.length === 0 ? (
                <div className="empty-chat">
                  <h3>Start a new conversation</h3>
                  <p>Your messages will appear here</p>
                </div>
              ) : (
                contextMessages.map((msg, index) => (
                  <MessageBubble
                    key={index}
                    message={msg}
                    isUser={msg.role === 'user'}
                  />
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="message-form" onSubmit={handleSubmit}>
              <textarea
                ref={inputRef}
                className="message-input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                disabled={loading || !activeChat}
              />
              <button
                type="submit"
                className="send-button"
                disabled={loading || !activeChat}
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </form>
          </>
        ) : (
          <div className="no-chat-selected">
            <h2>No chat selected</h2>
            <p>Select an existing chat or start a new one</p>
          </div>
        )}
      </div>

      {activeChat && contextMessages.length > 0 && (
        <div className="context-sidebar">
          <div className="context-header">
            <h3>Context Memory</h3>
            <button onClick={handleClearChat} disabled={loading}>
              Clear Context
            </button>
          </div>
          <div className="context-items">
            {contextMessages.map((item, index) => (
              <div key={index} className="context-item">
                <p>{item.content.substring(0, 50)}...</p>
                <span className="context-timestamp">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;