import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Bell,
  ShieldAlert,
  History,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { VerificationBadge } from '../components/VerificationBadge.jsx';

const APPLICATION_STATUSES = [
  'Not Started',
  'Preparing Documents',
  'Ready to Apply',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
];

const EMPTY_CHILD = {
  displayName: '',
  classLevel: 5,
  state: 'Karnataka',
  district: '',
  schoolType: 'government',
  gender: 'prefer_not_to_say',
  category: 'prefer_not_to_say',
  annualIncomeRange: '',
  previousYearPercentage: '',
  parentOccupationGroup: 'none',
  hasCrisisCircumstance: false,
  isCovidOrphan: false,
  hasPhilatelyAccountOrClub: false,
};

export function ParentDashboardPage() {
  const { t, pickLocalized, setLang } = useLanguage();
  const { token, profile, setProfile, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeTab = searchParams.get('tab') || 'overview';
  const setTab = (tab) => setSearchParams({ tab });

  const [dash, setDash] = useState(null);
  const [allOpportunities, setAllOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Child form state
  const [showChildForm, setShowChildForm] = useState(false);
  const [editingChildId, setEditingChildId] = useState(null);
  const [childForm, setChildForm] = useState(EMPTY_CHILD);

  // Tracker form state
  const [trackerForm, setTrackerForm] = useState({
    childId: '',
    opportunityKey: '',
    referenceNumber: '',
    status: 'Not Started',
    notes: '',
  });
  const [historyModal, setHistoryModal] = useState({ open: false, items: [], title: '' });

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    state: 'Karnataka',
    district: '',
    preferredLanguage: 'en',
  });
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [dashRes, oppRes] = await Promise.all([
        api.getDashboard(token),
        api.listOpportunities({ limit: 50 }),
      ]);
      setDash(dashRes);
      setAllOpportunities(oppRes.items || []);
      if (dashRes.profile) {
        setProfileForm({
          fullName: dashRes.profile.fullName || '',
          phone: dashRes.profile.phone || '',
          state: dashRes.profile.state || 'Karnataka',
          district: dashRes.profile.district || '',
          preferredLanguage: dashRes.profile.preferredLanguage || 'en',
        });
      }
      if (dashRes.children?.length > 0 && !trackerForm.childId) {
        setTrackerForm((f) => ({ ...f, childId: dashRes.children[0].id }));
      }
      if ((oppRes.items || []).length > 0 && !trackerForm.opportunityKey) {
        const first = oppRes.items[0];
        setTrackerForm((f) => ({ ...f, opportunityKey: `${first.type}::${first.id}` }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveChild = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const payload = {
        ...childForm,
        classLevel: Number(childForm.classLevel),
        previousYearPercentage:
          childForm.previousYearPercentage === '' ? null : Number(childForm.previousYearPercentage),
      };
      if (editingChildId) {
        await api.updateChild(editingChildId, payload, token);
        setSuccessMsg('Child profile updated.');
      } else {
        await api.createChild(payload, token);
        setSuccessMsg('Child profile added.');
      }
      setShowChildForm(false);
      setEditingChildId(null);
      setChildForm(EMPTY_CHILD);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditChild = (child) => {
    setEditingChildId(child.id);
    setChildForm({
      displayName: child.displayName || '',
      classLevel: child.classLevel || 5,
      state: child.state || 'Karnataka',
      district: child.district || '',
      schoolType: child.schoolType || 'government',
      gender: child.gender || 'prefer_not_to_say',
      category: child.category || 'prefer_not_to_say',
      annualIncomeRange: child.annualIncomeRange || '',
      previousYearPercentage:
        child.previousYearPercentage !== null && child.previousYearPercentage !== undefined
          ? String(child.previousYearPercentage)
          : '',
      parentOccupationGroup: child.parentOccupationGroup || 'none',
      hasCrisisCircumstance: Boolean(child.hasCrisisCircumstance),
      isCovidOrphan: Boolean(child.isCovidOrphan),
      hasPhilatelyAccountOrClub: Boolean(child.hasPhilatelyAccountOrClub),
    });
    setShowChildForm(true);
  };

  const handleDeleteChild = async (id) => {
    if (!window.confirm('Delete this child profile and its linked tracking records?')) return;
    await api.deleteChild(id, token);
    await loadDashboard();
  };

  const handleRemoveSaved = async (id) => {
    await api.removeSaved(id, token);
    await loadDashboard();
  };

  const handleCreateTracker = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const [opportunityType, opportunityId] = trackerForm.opportunityKey.split('::');
      await api.createApplication(
        {
          childId: trackerForm.childId,
          opportunityType,
          opportunityId,
          referenceNumber: trackerForm.referenceNumber,
          status: trackerForm.status,
          notes: trackerForm.notes,
        },
        token
      );
      setTrackerForm((f) => ({ ...f, referenceNumber: '', notes: '' }));
      setSuccessMsg('Application tracking entry added.');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (appId, status) => {
    await api.updateApplication(appId, { status }, token);
    await loadDashboard();
  };

  const handleDeleteApp = async (appId) => {
    if (!window.confirm('Remove this application tracking record?')) return;
    await api.deleteApplication(appId, token);
    await loadDashboard();
  };

  const openHistory = async (app) => {
    const res = await api.getApplicationHistory(app.id, token);
    setHistoryModal({
      open: true,
      items: res.history || [],
      title: app.opportunityTitleSnapshot,
    });
  };

  const handleMarkNotificationRead = async (id) => {
    await api.markNotificationRead(id, token);
    await loadDashboard();
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead(token);
    await loadDashboard();
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.updateMyProfile(profileForm, token);
      setProfile(res.profile);
      setLang(profileForm.preferredLanguage);
      setSuccessMsg('Parent profile updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      setError('Type DELETE to confirm permanent account deletion.');
      return;
    }
    await api.deleteMyAccount(token);
    await logout();
    navigate('/');
  };

  if (loading && !dash) {
    return (
      <div className="container section">
        <div className="empty-state">{t.common.loading}</div>
      </div>
    );
  }

  const unreadCount = (dash?.notifications || []).filter((n) => !n.isRead).length;

  return (
    <div className="container section">
      <div style={{ marginBottom: '1.25rem' }}>
        <h1 style={{ marginBottom: '0.25rem' }}>
          {t.dashboard.welcome} {profile?.fullName || dash?.profile?.fullName || 'Parent'}
        </h1>
        <div className="alert alert-info">
          <ShieldAlert size={18} />
          <span>{t.dashboard.privacyBanner}</span>
        </div>
      </div>

      {error ? <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>{error}</div> : null}
      {successMsg ? <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{successMsg}</div> : null}

      <div className="tabs-bar" role="tablist">
        {[
          ['overview', t.dashboard.tabs.overview],
          ['children', `${t.dashboard.tabs.children} (${dash?.children?.length || 0})`],
          ['saved', `${t.dashboard.tabs.saved} (${dash?.saved?.length || 0})`],
          ['tracker', `${t.dashboard.tabs.tracker} (${dash?.applications?.length || 0})`],
          ['checklists', `${t.dashboard.tabs.checklists} (${dash?.checklists?.length || 0})`],
          ['notifications', `${t.dashboard.tabs.notifications}${unreadCount ? ` (${unreadCount})` : ''}`],
          ['settings', t.dashboard.tabs.settings],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={`tab-btn ${activeTab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' ? (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div className="grid grid-4">
            <div className="card">
              <strong>Children (Classes 1–7)</strong>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                {dash?.children?.length || 0}
              </div>
            </div>
            <div className="card">
              <strong>{t.dashboard.tabs.saved}</strong>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--teal-700)' }}>
                {dash?.saved?.length || 0}
              </div>
            </div>
            <div className="card">
              <strong>{t.dashboard.tabs.tracker}</strong>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                {dash?.applications?.length || 0}
              </div>
            </div>
            <div className="card">
              <strong>Unread {t.dashboard.tabs.notifications}</strong>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--teal-700)' }}>
                {unreadCount}
              </div>
            </div>
          </div>

          {(dash?.recommendationsByChild || []).length === 0 ? (
            <div className="empty-state">
              <p>{t.dashboard.noChildren}</p>
              <button type="button" className="btn btn-teal" onClick={() => setTab('children')}>
                <Plus size={16} /> {t.dashboard.addChild}
              </button>
            </div>
          ) : (
            dash.recommendationsByChild.map((rec) => (
              <section key={rec.childId} className="card">
                <div className="section-header" style={{ marginBottom: '0.5rem' }}>
                  <h2 style={{ marginBottom: 0 }}>
                    Recommended for {rec.childName} (Class {rec.classLevel})
                  </h2>
                  <Link to="/eligibility-checker" className="btn btn-outline btn-sm">
                    Full Eligibility Report →
                  </Link>
                </div>
                <div className="grid grid-2">
                  <div>
                    <h3>Scholarships ({rec.eligibleScholarships.length})</h3>
                    <ul style={{ paddingLeft: '1.1rem', display: 'grid', gap: '0.45rem' }}>
                      {rec.eligibleScholarships.map((s) => (
                        <li key={s.opportunityId}>
                          <Link to={`/opportunity/${s.opportunityType}/${s.opportunityId}`}>
                            {pickLocalized(s.title, s.titleKn)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3>Government Schemes ({rec.eligibleSchemes.length})</h3>
                    <ul style={{ paddingLeft: '1.1rem', display: 'grid', gap: '0.45rem' }}>
                      {rec.eligibleSchemes.map((s) => (
                        <li key={s.opportunityId}>
                          <Link to={`/opportunity/${s.opportunityType}/${s.opportunityId}`}>
                            {pickLocalized(s.title, s.titleKn)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            ))
          )}
        </div>
      ) : null}

      {/* CHILDREN */}
      {activeTab === 'children' ? (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div>
            <button
              type="button"
              className="btn btn-teal"
              onClick={() => {
                setEditingChildId(null);
                setChildForm(EMPTY_CHILD);
                setShowChildForm((s) => !s);
              }}
            >
              <Plus size={16} /> {t.dashboard.addChild}
            </button>
          </div>

          {showChildForm ? (
            <form className="card" onSubmit={handleSaveChild}>
              <h3>{editingChildId ? t.dashboard.editChild : t.dashboard.addChild}</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="ch-name">Child Display Name</label>
                  <input
                    id="ch-name"
                    type="text"
                    required
                    value={childForm.displayName}
                    onChange={(e) => setChildForm({ ...childForm, displayName: e.target.value })}
                    placeholder="e.g. Aarav / Diya"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ch-class">Class (Strictly 1–7)</label>
                  <select
                    id="ch-class"
                    value={childForm.classLevel}
                    onChange={(e) => setChildForm({ ...childForm, classLevel: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                      <option key={c} value={c}>Class {c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ch-state">State</label>
                  <input
                    id="ch-state"
                    type="text"
                    required
                    value={childForm.state}
                    onChange={(e) => setChildForm({ ...childForm, state: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ch-dist">District</label>
                  <input
                    id="ch-dist"
                    type="text"
                    value={childForm.district}
                    onChange={(e) => setChildForm({ ...childForm, district: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ch-school">School Type</label>
                  <select
                    id="ch-school"
                    value={childForm.schoolType}
                    onChange={(e) => setChildForm({ ...childForm, schoolType: e.target.value })}
                  >
                    <option value="government">Government School</option>
                    <option value="government_aided">Government-Aided</option>
                    <option value="private_unaided">Private Unaided</option>
                    <option value="other">Other Recognized</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ch-cat">Category (Optional)</label>
                  <select
                    id="ch-cat"
                    value={childForm.category}
                    onChange={(e) => setChildForm({ ...childForm, category: e.target.value })}
                  >
                    <option value="prefer_not_to_say">Prefer not to say</option>
                    <option value="general">General</option>
                    <option value="sc">SC</option>
                    <option value="st">ST</option>
                    <option value="obc">OBC / Cat-1</option>
                    <option value="minority">Minority</option>
                    <option value="ews">EWS</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ch-income">Annual Income Range (Optional)</label>
                  <select
                    id="ch-income"
                    value={childForm.annualIncomeRange}
                    onChange={(e) => setChildForm({ ...childForm, annualIncomeRange: e.target.value })}
                  >
                    <option value="">Prefer not to specify</option>
                    <option value="under_1_lakh">Below ₹1,00,000</option>
                    <option value="1_to_2_lakh">₹1,00,000 – ₹2,00,000</option>
                    <option value="2_to_2_5_lakh">₹2,00,001 – ₹2,50,000</option>
                    <option value="2_5_to_6_lakh">₹2,50,001 – ₹6,00,000</option>
                    <option value="above_6_lakh">Above ₹6,00,000</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ch-gender">Gender (Optional)</label>
                  <select
                    id="ch-gender"
                    value={childForm.gender}
                    onChange={(e) => setChildForm({ ...childForm, gender: e.target.value })}
                  >
                    <option value="prefer_not_to_say">Prefer not to say</option>
                    <option value="female">Girl / Female</option>
                    <option value="male">Boy / Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="submit" className="btn btn-primary">{t.common.save}</button>
                <button type="button" className="btn btn-outline" onClick={() => setShowChildForm(false)}>
                  {t.common.cancel}
                </button>
              </div>
            </form>
          ) : null}

          <div className="grid grid-2">
            {(dash?.children || []).map((child) => (
              <div key={child.id} className="card">
                <h3 style={{ marginBottom: 0 }}>{child.displayName}</h3>
                <div className="meta-list">
                  <div><strong>Class:</strong> Class {child.classLevel}</div>
                  <div><strong>Location:</strong> {child.district ? `${child.district}, ` : ''}{child.state}</div>
                  <div><strong>School Type:</strong> {child.schoolType.replace('_', ' ')}</div>
                  <div>
                    <strong>Tracked Applications:</strong>{' '}
                    {(dash?.applications || []).filter((a) => a.childId === child.id).length}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <Link to="/eligibility-checker" className="btn btn-teal btn-sm">
                    Check Eligibility
                  </Link>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEditChild(child)}>
                    <Edit3 size={14} /> {t.common.edit}
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteChild(child.id)}>
                    <Trash2 size={14} /> {t.common.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* SAVED */}
      {activeTab === 'saved' ? (
        <div className="grid grid-2">
          {(dash?.saved || []).length === 0 ? (
            <div className="empty-state">No saved scholarships or schemes yet.</div>
          ) : (
            dash.saved.map((item) => (
              <div key={item.id} className="card">
                <VerificationBadge status={item.verificationStatusSnapshot} />
                <h3 style={{ marginBottom: 0 }}>
                  <Link to={`/opportunity/${item.opportunityType}/${item.opportunityId}`}>
                    {pickLocalized(item.titleSnapshot, item.titleKnSnapshot)}
                  </Link>
                </h3>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {item.providerSnapshot} • {item.deadlineSnapshot || item.deadlineNoteSnapshot || 'Check portal'}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a href={item.officialUrlSnapshot} target="_blank" rel="noopener noreferrer" className="btn btn-teal btn-sm">
                    <ExternalLink size={14} /> {t.directory.officialSiteBtn}
                  </a>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveSaved(item.id)}>
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* APPLICATION TRACKER */}
      {activeTab === 'tracker' ? (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div className="alert alert-warn">{t.dashboard.trackerNotice}</div>

          <form className="card" onSubmit={handleCreateTracker}>
            <h3>{t.dashboard.addTracker}</h3>
            {(dash?.children || []).length === 0 ? (
              <div className="alert alert-info">
                Add a child profile first under the Child Profiles tab to start tracking applications.
              </div>
            ) : (
              <>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="tr-child">Child</label>
                    <select
                      id="tr-child"
                      value={trackerForm.childId}
                      onChange={(e) => setTrackerForm({ ...trackerForm, childId: e.target.value })}
                      required
                    >
                      {dash.children.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.displayName} (Class {c.classLevel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="tr-opp">Scholarship / Scheme</label>
                    <select
                      id="tr-opp"
                      value={trackerForm.opportunityKey}
                      onChange={(e) => setTrackerForm({ ...trackerForm, opportunityKey: e.target.value })}
                      required
                    >
                      {allOpportunities.map((o) => (
                        <option key={`${o.type}-${o.id}`} value={`${o.type}::${o.id}`}>
                          {o.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="tr-status">Status (Manual)</label>
                    <select
                      id="tr-status"
                      value={trackerForm.status}
                      onChange={(e) => setTrackerForm({ ...trackerForm, status: e.target.value })}
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="tr-ref">Reference Number (Optional)</label>
                    <input
                      id="tr-ref"
                      type="text"
                      value={trackerForm.referenceNumber}
                      onChange={(e) => setTrackerForm({ ...trackerForm, referenceNumber: e.target.value })}
                      placeholder="e.g. SSP2026..."
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="tr-notes">Parent Notes</label>
                  <textarea
                    id="tr-notes"
                    value={trackerForm.notes}
                    onChange={(e) => setTrackerForm({ ...trackerForm, notes: e.target.value })}
                    placeholder="Notes about documents or school submission..."
                  />
                </div>

                <div>
                  <button type="submit" className="btn btn-primary">{t.dashboard.addTracker}</button>
                </div>
              </>
            )}
          </form>

          <div className="grid grid-2">
            {(dash?.applications || []).map((app) => (
              <div key={app.id} className="card">
                <div className="badge-row">
                  <span className="badge badge-gov">{app.childNameSnapshot} (Class {app.childClassSnapshot})</span>
                  <span className="badge badge-scheme">{app.status}</span>
                </div>
                <h3 style={{ marginBottom: 0 }}>
                  <Link to={`/opportunity/${app.opportunityType}/${app.opportunityId}`}>
                    {pickLocalized(app.opportunityTitleSnapshot, app.opportunityTitleKnSnapshot)}
                  </Link>
                </h3>
                {app.referenceNumber ? (
                  <div style={{ fontSize: '0.88rem' }}><strong>Ref #:</strong> {app.referenceNumber}</div>
                ) : null}
                {app.notes ? <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{app.notes}</p> : null}

                <div className="form-field">
                  <label htmlFor={`st-${app.id}`}>Update Manual Status</label>
                  <select
                    id={`st-${app.id}`}
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value)}
                  >
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openHistory(app)}>
                    <History size={14} /> History
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteApp(app.id)}>
                    <Trash2 size={14} /> {t.common.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {historyModal.open ? (
            <div className="card" style={{ borderColor: 'var(--navy-900)', borderWidth: '2px' }}>
              <div className="section-header" style={{ marginBottom: '0.5rem' }}>
                <h3 style={{ marginBottom: 0 }}>History: {historyModal.title}</h3>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setHistoryModal({ open: false, items: [], title: '' })}
                >
                  Close
                </button>
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                {historyModal.items.map((h) => (
                  <li key={h.id} style={{ marginBottom: '0.4rem' }}>
                    <strong>{h.newStatus}</strong> — {h.note} ({new Date(h.createdAt).toLocaleString()})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* CHECKLISTS */}
      {activeTab === 'checklists' ? (
        <div className="grid grid-2">
          {(dash?.checklists || []).length === 0 ? (
            <div className="empty-state">
              No saved document checklists yet. Open any scholarship or scheme Application Guide to save your document checklist.
            </div>
          ) : (
            dash.checklists.map((cl) => (
              <div key={cl.id} className="card">
                <h3 style={{ marginBottom: 0 }}>{cl.opportunityTitle}</h3>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Completion: <strong>{cl.completionPercentage}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${cl.completionPercentage}%` }} />
                </div>
                <Link to={`/opportunity/${cl.opportunityType}/${cl.opportunityId}`} className="btn btn-primary btn-sm">
                  Update Checklist
                </Link>
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* NOTIFICATIONS */}
      {activeTab === 'notifications' ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
              <CheckCircle2 size={15} /> {t.dashboard.markAllRead}
            </button>
          </div>
          {(dash?.notifications || []).map((n) => (
            <div
              key={n.id}
              className="card"
              style={{
                borderLeft: n.isRead ? '4px solid var(--border-color)' : '4px solid var(--teal-600)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Bell size={16} /> {pickLocalized(n.title, n.titleKn)}
                </strong>
                {!n.isRead ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleMarkNotificationRead(n.id)}
                  >
                    Mark as Read
                  </button>
                ) : (
                  <span className="badge badge-verified">Read</span>
                )}
              </div>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                {pickLocalized(n.message, n.messageKn)}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {/* SETTINGS & ACCOUNT DELETION */}
      {activeTab === 'settings' ? (
        <div style={{ display: 'grid', gap: '1.5rem', maxWidth: '680px' }}>
          <form className="card" onSubmit={handleUpdateProfile}>
            <h3>Parent Profile Settings</h3>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="pf-name">Full Name</label>
                <input
                  id="pf-name"
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="pf-phone">Phone (Optional)</label>
                <input
                  id="pf-phone"
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="pf-state">State</label>
                <input
                  id="pf-state"
                  type="text"
                  value={profileForm.state}
                  onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="pf-lang">Preferred Language</label>
                <select
                  id="pf-lang"
                  value={profileForm.preferredLanguage}
                  onChange={(e) => setProfileForm({ ...profileForm, preferredLanguage: e.target.value })}
                >
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-primary">{t.common.save}</button>
            </div>
          </form>

          <div className="card" style={{ borderColor: '#fecaca' }}>
            <h3 style={{ color: 'var(--danger-text)' }}>{t.dashboard.deleteAccountTitle}</h3>
            <p style={{ margin: 0 }}>{t.dashboard.deleteAccountWarning}</p>
            <div className="form-field">
              <label htmlFor="del-confirm">Type DELETE to confirm</label>
              <input
                id="del-confirm"
                type="text"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
              />
            </div>
            <div>
              <button type="button" className="btn btn-danger" onClick={handleDeleteAccount}>
                {t.dashboard.deleteAccountBtn}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
