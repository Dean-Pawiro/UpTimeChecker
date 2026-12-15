import React, { createContext, useCallback, useContext, useState } from 'react';
import Icon from '../components/ui/Icon';

const VISIBLE_MS = 5000;
const ToastContext = createContext();

let lastId = 0;

// Short messages about things that went well. Errors stay on the page instead,
// because a message that disappears can be missed.
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const close = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const showToast = useCallback((message) => {
    lastId += 1;
    const id = lastId;
    setToasts((current) => [...current, { id, message }]);
    setTimeout(() => close(id), VISIBLE_MS);
  }, [close]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toasts" role="status">
        {toasts.map(({ id, message }) => (
          <div className="toast" key={id}>
            {message}
            <button type="button" className="btn icon" aria-label="Close message" onClick={() => close(id)}><Icon name="close" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// Returns a function that shows a message for a few seconds.
export const useToast = () => useContext(ToastContext);
