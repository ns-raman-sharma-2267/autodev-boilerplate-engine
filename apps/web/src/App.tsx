import { useEffect, useMemo, useState } from 'react';

import { apiClient } from './services/apiClient.js';
import type { BoilerplateCreateInput } from './services/apiClient.js';
import type { Boilerplate, BoilerplateStatus } from './types/boilerplate.js';

const ALL_STATUSES = 'all';

function parseStack(stackText: string): string[] {
  return stackText
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function App() {
  const [boilerplates, setBoilerplates] = useState<Boilerplate[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'ready'>('idle');
  const [requestVersion, setRequestVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BoilerplateStatus | typeof ALL_STATUSES>(
    ALL_STATUSES,
  );
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    stack: 'MongoDB, Express, React, Node.js',
    status: 'draft' as BoilerplateStatus,
  });
  const [createState, setCreateState] = useState<'idle' | 'saving' | 'error'>('idle');
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadBoilerplates() {
      setStatus('loading');

      try {
        const items = await apiClient.listBoilerplates();

        if (mounted) {
          setBoilerplates(items);
          setStatus('ready');
        }
      } catch {
        if (mounted) {
          setStatus('error');
        }
      }
    }

    void loadBoilerplates();

    return () => {
      mounted = false;
    };
  }, [requestVersion]);

  const visibleBoilerplates = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return boilerplates.filter((item) => {
      const matchesStatus = statusFilter === ALL_STATUSES || item.status === statusFilter;
      const matchesQuery =
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.stack.join(' ').toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesQuery;
    });
  }, [boilerplates, query, statusFilter]);

  const counts = useMemo(
    () => ({
      total: boilerplates.length,
      active: boilerplates.filter((item) => item.status === 'active').length,
      draft: boilerplates.filter((item) => item.status === 'draft').length,
      archived: boilerplates.filter((item) => item.status === 'archived').length,
    }),
    [boilerplates],
  );

  async function handleCreate(event: any) {
    event.preventDefault();

    const payload: BoilerplateCreateInput = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      stack: parseStack(formData.stack),
      status: formData.status,
    };

    if (!payload.name || !payload.description || payload.stack.length === 0) {
      setCreateError('Name, description, and stack are required.');
      setCreateState('error');
      return;
    }

    setCreateState('saving');
    setCreateError('');

    try {
      const created = await apiClient.createBoilerplate(payload);
      setBoilerplates((current) => [created, ...current]);
      setCreateState('idle');
      setFormData((current) => ({
        ...current,
        name: '',
        description: '',
      }));
      setStatus('ready');
    } catch {
      setCreateState('error');
      setCreateError('Could not create boilerplate. Check form values and API connectivity.');
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">AutoDev Boilerplate Engine</p>
        <h1>Build full-stack project boilerplates with confidence.</h1>
        <p className="lede">
          Create boilerplates, track lifecycle state, and verify API integration directly from the
          workspace dashboard.
        </p>
      </section>

      <section className="stats-grid" aria-label="Registry summary">
        <article className="metric-card">
          <p>Total</p>
          <strong>{counts.total}</strong>
        </article>
        <article className="metric-card">
          <p>Active</p>
          <strong>{counts.active}</strong>
        </article>
        <article className="metric-card">
          <p>Draft</p>
          <strong>{counts.draft}</strong>
        </article>
        <article className="metric-card">
          <p>Archived</p>
          <strong>{counts.archived}</strong>
        </article>
      </section>

      <section className="panel panel-form">
        <div className="panel-header">
          <h2>Create boilerplate</h2>
          <span className={`status-badge status-${createState}`}>{createState}</span>
        </div>

        <form className="create-form" onSubmit={handleCreate}>
          <label>
            Name
            <input
              value={formData.name}
              onChange={(event) =>
                setFormData((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="MERN SaaS Starter"
            />
          </label>

          <label>
            Description
            <textarea
              value={formData.description}
              onChange={(event) =>
                setFormData((current) => ({ ...current, description: event.target.value }))
              }
              rows={3}
              placeholder="Opinionated starter for auth, billing, and test automation"
            />
          </label>

          <div className="form-row">
            <label>
              Stack (comma separated)
              <input
                value={formData.stack}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, stack: event.target.value }))
                }
                placeholder="MongoDB, Express, React, Node.js"
              />
            </label>

            <label>
              Status
              <select
                value={formData.status}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    status: event.target.value as BoilerplateStatus,
                  }))
                }
              >
                <option value="draft">draft</option>
                <option value="active">active</option>
                <option value="archived">archived</option>
              </select>
            </label>
          </div>

          {createError ? (
            <p role="alert" className="inline-alert">
              {createError}
            </p>
          ) : null}

          <button type="submit" disabled={createState === 'saving'}>
            {createState === 'saving' ? 'Creating...' : 'Create boilerplate'}
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>Boilerplate registry</h2>
          <span data-testid="status-pill" className={`status-badge status-${status}`}>
            {status}
          </span>
        </div>

        <div className="toolbar" role="region" aria-label="Registry filters">
          <input
            aria-label="Search boilerplates"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, description, or stack"
          />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as BoilerplateStatus | typeof ALL_STATUSES)
            }
          >
            <option value={ALL_STATUSES}>all</option>
            <option value="active">active</option>
            <option value="draft">draft</option>
            <option value="archived">archived</option>
          </select>
          <button type="button" onClick={() => setRequestVersion((current) => current + 1)}>
            Refresh
          </button>
        </div>

        {status === 'error' ? (
          <div className="state-panel">
            <p role="alert">Failed to load boilerplates.</p>
            <button type="button" onClick={() => setRequestVersion((current) => current + 1)}>
              Retry
            </button>
          </div>
        ) : null}

        {status === 'ready' && visibleBoilerplates.length === 0 ? (
          <p className="empty-message">
            No matching boilerplates yet. Create one above or adjust filters.
          </p>
        ) : null}

        <ul>
          {visibleBoilerplates.map((boilerplate) => (
            <li key={boilerplate.id}>
              <div className="list-top">
                <strong>{boilerplate.name}</strong>
                <span className={`status-chip status-${boilerplate.status}`}>
                  {boilerplate.status}
                </span>
              </div>
              <p>{boilerplate.description}</p>
              <p className="stack-line">{boilerplate.stack.join(' / ')}</p>
              <div className="list-meta">
                <small>Updated {formatDate(boilerplate.updatedAt)}</small>
                <button
                  type="button"
                  className="download-btn"
                  onClick={() => void apiClient.downloadBoilerplate(boilerplate.id)}
                  title="Download as ZIP"
                >
                  ↓ Download
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
