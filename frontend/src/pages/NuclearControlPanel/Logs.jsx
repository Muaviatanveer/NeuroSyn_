import React from 'react';

const Logs = ({ logs }) => {
  return (
    <div className="logs-container">
      {logs.map((log, index) => (
        <div key={log._id || index} className="log-entry">
          <span className="log-timestamp">
            {new Date(log.timestamp).toLocaleString()}
          </span>
          <span className="log-actor">[{log.actor}]</span>
          <span className="log-action">{log.action}:</span>
          <span className="log-details">{log.details}</span>
        </div>
      ))}
    </div>
  );
};

export default Logs;
