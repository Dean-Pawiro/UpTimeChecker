import React, { useEffect, useState } from 'react';
import { getContact, saveContact } from '../../api/monitors';

const ContactForm = ({ monitorId, contact, onSaved, onCancel }) => {
  const [values, setValues] = useState({ name: contact?.name || '', email: contact?.email || '' });
  const [error, setError] = useState('');

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      onSaved(await saveContact(monitorId, values));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="contact-info-form" onSubmit={handleSubmit} style={{ maxWidth: 400 }}>
      {error && <div className="alert error">{error}</div>}
      <div className="form-row">
        <label htmlFor="contactName">Name</label>
        <input id="contactName" name="name" type="text" value={values.name} onChange={handleChange} placeholder="Contact Name" required />
      </div>
      <div className="form-row">
        <label htmlFor="contactEmail">Email</label>
        <input id="contactEmail" name="email" type="email" value={values.email} onChange={handleChange} placeholder="Contact Email" required />
      </div>
      <div className="monitor-actions">
        <button type="submit" className="btn primary">Save Contact Info</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

const ContactDetails = ({ contact }) => {
  if (!contact) return <p className="subtext">No contact info set.</p>;
  return (
    <div className="contact-info-display" style={{ maxWidth: 400 }}>
      <div className="form-row">
        <label>Name</label>
        <div>{contact.name}</div>
      </div>
      <div className="form-row">
        <label>Email</label>
        <div>{contact.email}</div>
      </div>
    </div>
  );
};

const ContactPanel = ({ monitorId, canEdit }) => {
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    setError('');
    setEditing(false);
    getContact(monitorId)
      .then((data) => { if (isCurrent) setContact(data); })
      .catch((err) => { if (isCurrent) setError(err.message); })
      .finally(() => { if (isCurrent) setLoading(false); });
    return () => { isCurrent = false; };
  }, [monitorId]);

  const handleSaved = (saved) => {
    setContact(saved);
    setEditing(false);
  };

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Contact Info</h2>
        {canEdit && !editing && !loading && !error && (
          <button type="button" className="btn primary" onClick={() => setEditing(true)}>Edit</button>
        )}
      </div>
      {error && <div className="alert error">{error}</div>}
      {loading && <p className="subtext">Loading...</p>}
      {!loading && !error && (editing
        ? <ContactForm monitorId={monitorId} contact={contact} onSaved={handleSaved} onCancel={() => setEditing(false)} />
        : <ContactDetails contact={contact} />)}
    </section>
  );
};

export default ContactPanel;
