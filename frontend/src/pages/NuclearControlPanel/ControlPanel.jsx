import React, { useState, useEffect, useCallback } from 'react';
import ProposalList from './ProposalList';
import Logs from './Logs';
import StateSwitch from './StateSwitch';
import './ControlPanel.css';

const ControlPanel = () => {
  const [proposals, setProposals] = useState([]);
  const [logs, setLogs] = useState([]);
  const [agiState, setAgiState] = useState({});
  const [error, setError] = useState('');

//   const fetchData = useCallback(async () => {
//     try {
//       const [proposalsRes, logsRes, stateRes] = await Promise.all([
//         fetch('/api/nuclear/proposals'),
//         fetch('/api/nuclear/logs'),
//         fetch('/api/nuclear/state'),
//       ]);
//       setProposals(await proposalsRes.json());
//       setLogs(await logsRes.json());
//       setAgiState(await stateRes.json());
//       setError('');
//     } catch (err) {
//       setError('Failed to fetch data from the Nuclear Control server.');
//       console.error(err);
//     }
//   }, []);
const fetchData = useCallback(async () => {
  // Add a console log to confirm this function is running
  console.log('Attempting to fetch control panel data...');

  try {
    // 1. Get the authentication token from localStorage
    const token = localStorage.getItem('token');
    console.log('Token from localStorage:', token); // DEBUG: Check if the token exists!

    if (!token) {
      throw new Error('Authentication token not found. Please log in.');
    }

    // 2. Create the authorization headers
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`, // Standard JWT format
    };
const BASE = 'http://localhost:8000';  // direct backend URL
const endpoints = [
  `${BASE}/api/nuclear/proposals`,
  `${BASE}/api/nuclear/logs`,
  `${BASE}/api/nuclear/state`
];
    // const endpoints = [
    //   '/api/nuclear/proposals',
    //   '/api/nuclear/logs',
    //   '/api/nuclear/state'
    // ];

    // 3. Add the headers to every fetch request
    const responses = await Promise.all(
      endpoints.map(url => fetch(url, { headers })) // Pass the headers object here
    );

    // Check for any failing responses
    const failedResponses = responses.filter(res => !res.ok);
    if (failedResponses.length > 0) {
      const errorDetails = await Promise.all(failedResponses.map(async res => {
        const text = await res.text(); // Get response text to see what server sent
        return `  - URL: ${res.url}, Status: ${res.status} ${res.statusText}, Response: ${text.substring(0, 100)}`;
      }));
      throw new Error(`One or more API requests failed:\n${errorDetails.join('\n')}`);
    }

    const [proposals, logs, agiState] = await Promise.all(
      responses.map(res => res.json())
    );
    if (!Array.isArray(proposals)) {
    throw new Error('Expected an array of proposals, got: ' + JSON.stringify(proposals));
    } 
    setProposals(proposals);
    setLogs(logs);
    setAgiState(agiState);
    setError('');

  } catch (err) {
    console.error('Fetch Error:', err);
    setError(`Failed to fetch data. Details: ${err.message}`);
  }
}, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

//   const handleDecision = async (id, action, reason) => {
//     await fetch(`/api/nuclear/${action}/${id}`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ reason }),
//     });
//     fetchData(); // Refresh data after action
//   };
  const handleDecision = async (id, action, reason) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication token not found.');

await fetch(`/api/nuclear/proposals/${id}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason }),
      });
      fetchData(); // Refresh data after action
    } 
 catch (err) {
      console.error(`Failed to ${action} proposal:`, err);
      setError(`Failed to perform action. Details: ${err.message}`);
    }
  };
//   const handleUpdateState = async (newState) => {
//     await fetch('/api/nuclear/state', {
//       method: 'PATCH',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(newState),
//     });
//     fetchData(); // Refresh data after action
//   };
  const handleUpdateState = async (newState) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentication token not found.');

      await fetch('/api/nuclear/state', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // <-- ADD THIS LINE
        },
        body: JSON.stringify(newState),
      });
      fetchData(); // Refresh data after action
    } catch (err) {
      console.error('Failed to update state:', err);
      setError(`Failed to update state. Details: ${err.message}`);
    }
  };
  return (
    <div className="nuclear-container">
      <header className="nuclear-header">
        <h1>Nuclear X - AGI Control Panel</h1>
        <p>Human Oversight Interface for Muavia</p>
      </header>
      
      {error && <p className="error-message">{error}</p>}

      <StateSwitch currentState={agiState} onUpdateState={handleUpdateState} />
      
      <main className="nuclear-main-content">
        <div className="column">
          <h2>Improvement Proposals</h2>
          <ProposalList 
            proposals={proposals} 
            onApprove={(id, reason) => handleDecision(id, 'approve', reason)}
            onReject={(id, reason) => handleDecision(id, 'reject', reason)}
          />
        </div>
        <div className="column">
          <h2>System Logs</h2>
          <Logs logs={logs} />
        </div>
      </main>
    </div>
  );
};

export default ControlPanel;