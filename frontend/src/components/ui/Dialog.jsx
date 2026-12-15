import React, { useEffect, useId, useRef } from 'react';
import Icon from './Icon';

// A window over the page. The browser keeps the focus inside, closes it with
// Escape and puts the focus back afterwards.
const Dialog = ({ title, small = false, onClose, children }) => {
  const dialog = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      opener?.focus?.();
    };
  }, []);

  // Only a click next to the window hits the dialog element itself.
  const closeOnBackdrop = (e) => {
    const box = dialog.current.getBoundingClientRect();
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    if (e.target === dialog.current && !inside) onClose();
  };

  const handleCancel = (e) => {
    e.preventDefault();
    onClose();
  };

  return (
    <dialog ref={dialog} className={`dialog ${small ? 'small' : ''}`} aria-labelledby={titleId} onCancel={handleCancel} onMouseDown={closeOnBackdrop}>
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="btn icon" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </dialog>
  );
};

export default Dialog;
