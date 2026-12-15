import React from 'react';

// Stays on the page until it is solved. Shows nothing without a message.
const ErrorMessage = ({ message, onRetry }) => message && (
  <div className="alert error" role="alert">
    <p>{message}</p>
    {onRetry && <button type="button" className="btn" onClick={onRetry}>Try again</button>}
  </div>
);

export default ErrorMessage;
