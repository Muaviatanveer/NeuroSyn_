import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { useAuth } from './AuthContext';

const ModelContext = createContext();

export const useModel = () => useContext(ModelContext);

export const ModelProvider = ({ children }) => {
  const { user } = useAuth();
  // Default to 'free' when the app first loads
  const [selectedModel, setSelectedModel] = useState('free'); 

  // This automatically sets the correct default model when the user logs in
  useEffect(() => {
    if (user) {
      setSelectedModel(user.plan === 'premium' ? 'premium' : 'free');
    }
  }, [user]);

  const value = useMemo(() => ({
    selectedModel,
    setSelectedModel,
  }), [selectedModel]);

  return (
    <ModelContext.Provider value={value}>
      {children}
    </ModelContext.Provider>
  );
};