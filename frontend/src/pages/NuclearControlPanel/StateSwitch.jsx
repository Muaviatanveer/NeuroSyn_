import React, { useState } from 'react';
import StateEditModal from './StateEditModal'; // <-- Import the new modal

const StateSwitch = ({ currentState, onUpdateState }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleHalt = () => {
    if (window.confirm('Are you sure you want to HALT Nuclear X? This will set autonomy to 0 and engage safe mode.')) {
      onUpdateState({ safeMode: true, autonomyLevel: 0 });
    }
  };
  
  const safeModeClass = currentState.safeMode ? 'status-safe' : 'status-danger';
  const autonomyLevel = currentState.autonomyLevel ?? 'N/A';

  return (
    <>
      <div className="state-switch-panel">
          <div className="state-indicators">
              <span>Current Directives:</span>
              {/* Make the indicators clickable */}
              <span 
                className={`status-indicator ${safeModeClass} clickable`}
                onClick={() => setIsModalOpen(true)}
                title="Click to edit directives"
              >
                  {currentState.safeMode ? 'Safe Mode ON' : 'Safe Mode OFF'}
              </span>
              <span 
                className="status-indicator status-autonomy clickable"
                onClick={() => setIsModalOpen(true)}
                title="Click to edit directives"
              >
                  Autonomy Level: {autonomyLevel} / 10
              </span>
          </div>
          <button className="btn-halt" onClick={handleHalt}>
              HALT SYSTEM
          </button>
      </div>

      {/* Render the modal */}
      <StateEditModal 
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentState={currentState}
        onSave={onUpdateState} // The onSave function directly calls the onUpdateState prop
      />
    </>
  );
};

export default StateSwitch;