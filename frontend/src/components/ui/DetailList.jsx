import React from 'react';

// Names with their values. Leaves out what is empty.
const DetailList = ({ items }) => (
  <dl className="details">
    {items.filter(([, value]) => value).map(([name, value]) => (
      <React.Fragment key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </React.Fragment>
    ))}
  </dl>
);

export default DetailList;
