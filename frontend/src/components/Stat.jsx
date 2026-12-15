import React from 'react';

// One key figure.
const Stat = ({ title, children }) => (
  <div className="stat">
    <h2>{title}</h2>
    <p>{children}</p>
  </div>
);

export default Stat;
