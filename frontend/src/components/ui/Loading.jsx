import React from 'react';

const Loading = ({ label }) => (
  <div className="loading" role="status">
    <span className="spinner" aria-hidden="true" />
    {label}
  </div>
);

export default Loading;
