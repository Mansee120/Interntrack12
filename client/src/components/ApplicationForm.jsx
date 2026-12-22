import { useEffect, useState } from 'react';
import { STATUSES } from '../constants.js';
import { getErrorMessage } from '../api/client.js';

function toDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

const emptyForm = {
  company: '',
  role: '',
  location: '',
  status: 'Applied',
  appliedDate: new Date().toISOString().slice(0, 10),
  salary: '',
  jobUrl: '',
  notes: '',
};

export default function ApplicationForm({ initial, onClose, onSubmit }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          company: initial.company,
          role: initial.role,
          location: initial.location || '',
          status: initial.status,
          appliedDate: toDateInput(initial.appliedDate),
          salary: initial.salary || '',
          jobUrl: initial.jobUrl || '',
          notes: initial.notes || '',
        }
      : emptyForm
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.');
      return;
    }

    const payload = {
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim(),
      status: form.status,
      salary: form.salary.trim(),
      jobUrl: form.jobUrl.trim(),
      notes: form.notes.trim(),
    };
    if (form.appliedDate) payload.appliedDate = new Date(`${form.appliedDate}T00:00:00`).toISOString();

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="application-form-title">
        <h2 id="application-form-title">{initial ? 'Edit application' : 'New application'}</h2>
        <p className="muted">Keep the details of this opportunity together.</p>

        {error && <div className="alert" role="alert">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="company">Company *</label>
              <input
                id="company"
                name="company"
                className="input"
                value={form.company}
                onChange={handleChange}
                maxLength={120}
                autoFocus
              />
            </div>

            <div className="field">
              <label htmlFor="role">Role *</label>
              <input
                id="role"
                name="role"
                className="input"
                value={form.role}
                onChange={handleChange}
                maxLength={120}
              />
            </div>

            <div className="field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                className="input"
                value={form.location}
                onChange={handleChange}
                placeholder="Remote, Pune, …"
                maxLength={120}
              />
            </div>

            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" className="input" value={form.status} onChange={handleChange}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="appliedDate">Applied on</label>
              <input
                id="appliedDate"
                name="appliedDate"
                type="date"
                className="input"
                value={form.appliedDate}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="salary">Salary / stipend</label>
              <input
                id="salary"
                name="salary"
                className="input"
                value={form.salary}
                onChange={handleChange}
                placeholder="₹20,000 / month"
                maxLength={60}
              />
            </div>

            <div className="field full">
              <label htmlFor="jobUrl">Job link</label>
              <input
                id="jobUrl"
                name="jobUrl"
                className="input"
                type="url"
                value={form.jobUrl}
                onChange={handleChange}
                placeholder="https://…"
              />
            </div>

            <div className="field full">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                name="notes"
                className="input"
                rows={4}
                value={form.notes}
                onChange={handleChange}
                maxLength={2000}
                placeholder="Contacts, interview rounds, follow-up dates…"
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
