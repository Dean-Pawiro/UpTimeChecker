import React, { useEffect, useRef } from 'react';
import LeftNav from './LeftNav';

// The frame around every page: menu, title and the actions of the page.
const PageLayout = ({ title, subtitle, actions, children }) => {
  const heading = useRef(null);

  useEffect(() => {
    document.title = `${title} - UpTimeChecker`;
  }, [title]);

  // Tells screen readers that another page opened, and starts at its top.
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current.focus({ preventScroll: true });
  }, []);

  return (
    <div className="app-shell">
      <button type="button" className="btn skip-link" onClick={() => heading.current.focus()}>Skip to content</button>
      <LeftNav />
      <main className="content-area">
        <div className="page-head">
          <div>
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
            {subtitle && <p className="subtext">{subtitle}</p>}
          </div>
          {actions && <div className="page-actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
};

export default PageLayout;
