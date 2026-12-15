import React, { useEffect, useState } from 'react';
import { previewUpdate } from '../../api/clientUpdates';
import ErrorMessage from '../ui/ErrorMessage';

const TYPING_PAUSE_MS = 300;

// Shows the email as the client gets it. The sandbox blocks scripts and links.
const UpdatePreview = ({ clientId, update }) => {
  const [preview, setPreview] = useState({ subject: '', html: '' });
  const [error, setError] = useState('');
  // As text, so the effect only runs when something in it changed.
  const content = JSON.stringify(update);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        const result = await previewUpdate(clientId, JSON.parse(content));
        if (!isCurrent) return;
        setPreview(result);
        setError('');
      } catch (err) {
        if (isCurrent) setError(err.message);
      }
    }, TYPING_PAUSE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [clientId, content]);

  return (
    <section className="panel">
      <div className="panel-head"><h2>Preview</h2></div>
      <p className="subtext">Subject: {preview.subject}</p>
      <ErrorMessage message={error} />
      <iframe className="email-preview" title="Email preview" sandbox="" srcDoc={preview.html} />
    </section>
  );
};

export default UpdatePreview;
