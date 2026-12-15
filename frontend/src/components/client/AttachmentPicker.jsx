import React, { useState } from 'react';
import ErrorMessage from '../ui/ErrorMessage';

const MB = 1024 * 1024;
const MAX_FILES = 10;

function findProblem(files) {
  const tooLarge = files.find((file) => file.size > 10 * MB);
  if (tooLarge) return `"${tooLarge.name}" is larger than 10 MB.`;
  if (files.length > MAX_FILES) return `You can attach at most ${MAX_FILES} files.`;
  if (files.reduce((total, file) => total + file.size, 0) > 20 * MB) return 'The files can be at most 20 MB together.';
  return '';
}

const formatSize = (bytes) => (bytes < MB ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / MB).toFixed(1)} MB`);

const AttachmentPicker = ({ files, onChange }) => {
  const [error, setError] = useState('');

  const handleAdd = (e) => {
    const combined = [...files, ...e.target.files];
    // Lets the same file be chosen again after removing it.
    e.target.value = '';
    const problem = findProblem(combined);
    setError(problem);
    if (!problem) onChange(combined);
  };

  return (
    <div className="form-row">
      <label htmlFor="attachments">Attachments (pdf, png, jpg, xlsx, docx or csv, at most 10 MB each)</label>
      <input id="attachments" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.xlsx,.docx,.csv" onChange={handleAdd} />
      <ErrorMessage message={error} />
      {files.map((file, index) => (
        <div className="attachment" key={`${file.name}-${index}`}>
          <span>{file.name} <span className="subtext">({formatSize(file.size)})</span></span>
          <button type="button" className="btn" aria-label={`Remove ${file.name}`} onClick={() => onChange(files.filter((other) => other !== file))}>Remove</button>
        </div>
      ))}
    </div>
  );
};

export default AttachmentPicker;
