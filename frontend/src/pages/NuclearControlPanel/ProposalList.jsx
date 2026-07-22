import React, { useState } from 'react';

// The 'Proposal' sub-component is perfect as is. It's a "dumb" component that just displays data for a single proposal.
const Proposal = ({ proposal, onApprove, onReject }) => {
  const [reason, setReason] = useState('');

  // Summarize the file operations for a clean display.
  const operationsSummary = proposal.fileOperations?.map((op, index) =>
    `[${op.operation.toUpperCase()}] ${op.filePath}\n- ${op.diffSummary || 'No diff summary'}`
  ).join('\n\n') || 'No operations provided.';

  return (
    <div className="proposal-card">
      <h3>{proposal.title}</h3>
      <div className="proposal-meta">
        <span>Confidence: <strong>{proposal.confidence?.toFixed(1)}%</strong></span>
        <span>Author: {proposal.author || 'N/A'}</span>
      </div>
      <p><strong>Summary:</strong> {proposal.summary || 'N/A'}</p>
      <p><strong>AGI Rationale:</strong> {proposal.reasoning || 'No reasoning provided.'}</p>
      <div className="diff-preview">
        <h4>Implementation Plan</h4>
        <pre><code>{operationsSummary}</code></pre>
      </div>
      <div className="proposal-actions">
        <textarea 
          placeholder="Reason for approval/rejection (optional for approval)" 
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <button className="btn-approve" onClick={() => onApprove(proposal._id, reason)}>Approve</button>
        <button className="btn-reject" onClick={() => onReject(proposal._id, reason)}>Reject</button>
      </div>
    </div>
  );
};

// --- THIS IS THE CORRECTED MAIN COMPONENT ---
// It no longer contains any state management (useState) or data fetching (useEffect, axios).
// It's a "presentational" component that receives everything it needs as props.
const ProposalList = ({ proposals, onApprove, onReject }) => {
  
  // A loading indicator or error message can be handled in the parent (ControlPanel),
  // but a simple check for empty data is good practice here.
  if (!proposals || proposals.length === 0) {
    return <p>No pending proposals from Nuclear X.</p>;
  }

  // Render the list by mapping over the 'proposals' array received from props.
  return (
    <div className="proposal-list">
      {proposals.map(prop => (
        <Proposal 
          key={prop._id} 
          proposal={prop} 
          onApprove={onApprove}  // Pass the approval function down to the individual proposal card.
          onReject={onReject}    // Pass the rejection function down.
        />
      ))}
    </div>
  );
};

export default ProposalList;