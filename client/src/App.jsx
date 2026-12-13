import React, { useCallback, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import StatsBar from './components/StatsBar.jsx';
import FilterBar from './components/FilterBar.jsx';
import IssueList from './components/IssueList.jsx';
import IssueFormModal from './components/IssueFormModal.jsx';
import IssueDetailModal from './components/IssueDetailModal.jsx';
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken,
  fetchHealth,
  loginUser,
  registerUser,
  fetchCurrentUser,
  fetchAssignableUsers,
  fetchStats,
  fetchIssues,
  fetchIssueById,
  createIssue,
  updateIssue,
  deleteIssue,
  addIssueComment,
  deleteIssueComment,
} from './api/issueApi.js';
import { canAssignIssue } from './utils/formatters.js';

const DEFAULT_FILTERS = {
  search: '',
  scope: 'all',
  status: 'all',
  priority: 'all',
  category: 'all',
  sortBy: 'newest',
  page: 1,
  limit: 8,
};

const ROLE_HINTS = {
  reporter:
    'Signed in as Reporter: you can log new issues, post triage notes, and edit or delete your own open issues.',
  engineer:
    'Signed in as Engineer: you can assign issues, update status/priority, resolve issues, and add triage notes.',
  admin:
    'Signed in as Admin: you have full triage control, including deleting any issue or triage note.',
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(getStoredToken()));
  const [assignableUsers, setAssignableUsers] = useState([]);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 8, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [healthStatus, setHealthStatus] = useState(null);

  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState('');
  const [toast, setToast] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone });
  }, []);

  const handleLogout = useCallback(() => {
    clearStoredToken();
    setCurrentUser(null);
    setAssignableUsers([]);
    setIssues([]);
    setStats(null);
    setSelectedIssue(null);
    setFormModalOpen(false);
    setEditingIssue(null);
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleApiError = useCallback(
    (error, fallbackMessage) => {
      if (error?.status === 401) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
        return;
      }
      showToast(error?.message || fallbackMessage, 'error');
    },
    [handleLogout, showToast]
  );

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealthStatus({ ok: true, database: data.database });
    } catch {
      setHealthStatus({ ok: false, database: 'disconnected' });
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    fetchCurrentUser()
      .then((res) => {
        if (!cancelled) {
          setCurrentUser(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken();
          setCurrentUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAuthChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canAssignIssue(currentUser)) {
      setAssignableUsers([]);
      return;
    }
    fetchAssignableUsers()
      .then((res) => setAssignableUsers(res.data || []))
      .catch(() => setAssignableUsers([]));
  }, [currentUser]);

  const loadStats = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await fetchStats();
      setStats(res.data);
    } catch (error) {
      if (error?.status === 401) {
        handleLogout();
      }
    }
  }, [currentUser, handleLogout]);

  const loadIssues = useCallback(async () => {
    if (!currentUser) return;
    setLoadingList(true);
    setListError('');
    try {
      const res = await fetchIssues({
        search: debouncedSearch,
        scope: filters.scope,
        status: filters.status,
        priority: filters.priority,
        category: filters.category,
        sortBy: filters.sortBy,
        page: filters.page,
        limit: filters.limit,
      });
      setIssues(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: 8, totalPages: 1 });
    } catch (error) {
      if (error?.status === 401) {
        handleLogout();
      } else {
        setListError(error?.message || 'Unable to connect to the TriageDesk backend.');
      }
    } finally {
      setLoadingList(false);
    }
  }, [
    currentUser,
    debouncedSearch,
    filters.scope,
    filters.status,
    filters.priority,
    filters.category,
    filters.sortBy,
    filters.page,
    filters.limit,
    handleLogout,
  ]);

  useEffect(() => {
    if (currentUser) {
      loadStats();
    }
  }, [currentUser, loadStats]);

  useEffect(() => {
    if (currentUser) {
      loadIssues();
    }
  }, [currentUser, loadIssues]);

  async function handleLogin(credentials) {
    const res = await loginUser(credentials);
    setStoredToken(res.data.token);
    setCurrentUser(res.data.user);
    setFilters(DEFAULT_FILTERS);
    showToast(`Welcome back, ${res.data.user.name}.`);
  }

  async function handleRegister(payload) {
    const res = await registerUser(payload);
    setStoredToken(res.data.token);
    setCurrentUser(res.data.user);
    setFilters(DEFAULT_FILTERS);
    showToast(`Account created. Signed in as ${res.data.user.name}.`);
  }

  function handleFilterChange(key, value) {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  }

  function handleQuickFilter(nextFilter) {
    setFilters((prev) => ({
      ...prev,
      status: nextFilter.status ?? 'all',
      priority: nextFilter.priority ?? 'all',
      page: 1,
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  }

  async function refreshDashboard() {
    await Promise.all([loadIssues(), loadStats()]);
  }

  async function handleSelectIssue(issueId) {
    setLoadingDetail(true);
    try {
      const res = await fetchIssueById(issueId);
      setSelectedIssue(res.data);
    } catch (error) {
      handleApiError(error, 'Could not open issue details.');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleSaveIssue(payload, issueId) {
    if (issueId) {
      const res = await updateIssue(issueId, payload);
      if (selectedIssue?._id === issueId) {
        setSelectedIssue(res.data);
      }
      showToast('Issue updated.');
    } else {
      await createIssue(payload);
      showToast('Issue created.');
    }
    await refreshDashboard();
  }

  async function handleUpdateFields(issueId, patch) {
    try {
      const res = await updateIssue(issueId, patch);
      if (selectedIssue?._id === issueId) {
        setSelectedIssue(res.data);
      }
      showToast('Issue updated.');
      await refreshDashboard();
    } catch (error) {
      handleApiError(error, 'Failed to update issue.');
    }
  }

  async function handleDeleteIssue(issueId) {
    try {
      await deleteIssue(issueId);
      if (selectedIssue?._id === issueId) {
        setSelectedIssue(null);
      }
      showToast('Issue deleted.');
      await refreshDashboard();
    } catch (error) {
      handleApiError(error, 'Failed to delete issue.');
    }
  }

  async function handleAddComment(issueId, commentPayload) {
    const res = await addIssueComment(issueId, commentPayload);
    setSelectedIssue(res.data);
    showToast('Triage note added.');
    await loadIssues();
  }

  async function handleDeleteComment(issueId, commentId) {
    try {
      const res = await deleteIssueComment(issueId, commentId);
      setSelectedIssue(res.data);
      showToast('Triage note removed.');
      await loadIssues();
    } catch (error) {
      handleApiError(error, 'Failed to remove note.');
    }
  }

  return (
    <div className="app-shell">
      <Header
        healthStatus={healthStatus}
        currentUser={currentUser}
        onCreateClick={() => {
          setEditingIssue(null);
          setFormModalOpen(true);
        }}
        onLogout={handleLogout}
      />

      <main className="container main-content">
        {toast && (
          <div
            className={`toast toast--${toast.tone}`}
            role="status"
            aria-live="polite"
          >
            {toast.message}
          </div>
        )}

        {authChecking ? (
          <div className="panel state-box" role="status">
            <div className="spinner" aria-hidden="true" />
            <p>Restoring session...</p>
          </div>
        ) : !currentUser ? (
          <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />
        ) : (
          <>
            <div className="role-banner" role="note">
              {ROLE_HINTS[currentUser.role] || ''}
            </div>

            <StatsBar
              stats={stats}
              activeStatus={filters.status}
              activePriority={filters.priority}
              onQuickFilter={handleQuickFilter}
            />

            <FilterBar
              filters={filters}
              currentUser={currentUser}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
            />

            <IssueList
              issues={issues}
              currentUser={currentUser}
              pagination={pagination}
              loading={loadingList}
              error={listError}
              onRetry={refreshDashboard}
              onSelectIssue={handleSelectIssue}
              onEditIssue={(issue) => {
                setEditingIssue(issue);
                setFormModalOpen(true);
              }}
              onDeleteIssue={handleDeleteIssue}
              onQuickStatusChange={(id, status) => handleUpdateFields(id, { status })}
              onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            />
          </>
        )}
      </main>

      <IssueDetailModal
        issue={selectedIssue}
        loading={loadingDetail}
        currentUser={currentUser}
        assignableUsers={assignableUsers}
        suppressEscape={formModalOpen}
        onClose={() => setSelectedIssue(null)}
        onEdit={(issue) => {
          setEditingIssue(issue);
          setFormModalOpen(true);
        }}
        onUpdateFields={handleUpdateFields}
        onDeleteIssue={handleDeleteIssue}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
      />

      <IssueFormModal
        isOpen={formModalOpen}
        initialIssue={editingIssue}
        currentUser={currentUser}
        assignableUsers={assignableUsers}
        onClose={() => {
          setFormModalOpen(false);
          setEditingIssue(null);
        }}
        onSave={handleSaveIssue}
      />
    </div>
  );
}
