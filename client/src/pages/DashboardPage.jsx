import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import StatCards from '../components/StatCards.jsx';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import { STATUSES } from '../constants.js';
import api, { getErrorMessage } from '../api/client.js';

export default function DashboardPage() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '', sort: 'newest' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => ({ ...current, search: searchInput.trim() }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    const params = {};
    if (filters.search) params.search = filters.search;
    if (filters.status) params.status = filters.status;
    if (filters.sort) params.sort = filters.sort;
    const { data } = await api.get('/applications', { params });
    setApplications(data.applications);
  }, [filters]);

  const loadStats = useCallback(async () => {
    const { data } = await api.get('/applications/stats');
    setStats(data.stats);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([loadApplications(), loadStats()])
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadApplications, loadStats]);

  const refresh = () => Promise.all([loadApplications(), loadStats()]);

  const handleSubmit = async (payload) => {
    if (editing) {
      await api.patch(`/applications/${editing.id}`, payload);
    } else {
      await api.post('/applications', payload);
    }
    setFormOpen(false);
    setEditing(null);
    refresh().catch((err) => setError(getErrorMessage(err)));
  };

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete the application at ${application.company}?`)) return;
    setError('');
    try {
      await api.delete(`/applications/${application.id}`);
      await refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (application) => {
    setEditing(application);
    setFormOpen(true);
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <header className="page-header">
          <div>
            <h1>Your applications</h1>
            <p className="muted">Stay on top of every opportunity you have applied to.</p>
          </div>
          <button type="button" className="btn" onClick={openCreate}>
            + New application
          </button>
        </header>

        <StatCards stats={stats} />

        {error && (
          <div className="alert" role="alert">
            {error}
            <button type="button" className="alert-close" onClick={() => setError('')} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}

        <section className="toolbar" aria-label="Filter applications">
          <input
            type="search"
            className="input search-input"
            placeholder="Search by company or role…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search applications"
          />

          <select
            className="input"
            value={filters.status}
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={filters.sort}
            onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}
            aria-label="Sort applications"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="company">Company A–Z</option>
            <option value="updated">Recently updated</option>
          </select>
        </section>

        {loading ? (
          <div className="page-loading">Loading your applications…</div>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <h2>No applications yet</h2>
            <p>
              {filters.search || filters.status
                ? 'No applications match your filters. Try clearing them.'
                : 'Add your first application and keep track of every step that follows.'}
            </p>
            {!filters.search && !filters.status && (
              <button type="button" className="btn" onClick={openCreate}>
                Add your first application
              </button>
            )}
          </div>
        ) : (
          <section className="applications-list" aria-label="Applications">
            {applications.map((application) => (
              <ApplicationCard
                key={application.id}
                application={application}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
            ))}
          </section>
        )}
      </main>

      {formOpen && (
        <ApplicationForm
          initial={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
