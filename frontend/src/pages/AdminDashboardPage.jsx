import React, { useEffect, useState, useCallback } from 'react';
import { Shield, Plus, Trash2, CheckCircle2, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { VerificationBadge } from '../components/VerificationBadge.jsx';

const VERIFICATION_OPTIONS = [
  'Verified',
  'Needs Verification',
  'Expired',
  'Temporarily Unavailable',
];

const EMPTY_OPP = {
  type: 'government_scholarship',
  title: '',
  titleKn: '',
  description: '',
  descriptionKn: '',
  governmentLevel: 'Central',
  department: '',
  provider: '',
  eligibleClasses: [1, 2, 3, 4, 5, 6, 7],
  applicability: 'National',
  stateCoverageText: 'All India',
  eligibilitySummary: '',
  incomeCriteriaText: '',
  benefits: '',
  deadline: '',
  deadlineNote: '',
  applicationInstructions: '',
  officialUrl: 'https://scholarships.gov.in',
  sourceUrl: 'https://scholarships.gov.in',
  verificationStatus: 'Needs Verification',
  lastVerifiedDate: new Date().toISOString().slice(0, 10),
  isPublished: true,
};

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState('opportunities');
  const [stats, setStats] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingOpp, setEditingOpp] = useState(null);
  const [oppForm, setOppForm] = useState(EMPTY_OPP);
  const [siteForm, setSiteForm] = useState({
    aboutMission: '',
    aboutMissionKn: '',
    contactEmail: 'support@littlesteps.org.in',
    contactHelplineNote: '',
  });
  const [annForm, setAnnForm] = useState({
    title: '',
    titleKn: '',
    body: '',
    bodyKn: '',
    severity: 'info',
    officialUrl: '',
    isActive: true,
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const [statsRes, oppsRes, annsRes, logsRes, siteRes] = await Promise.all([
        api.adminGetStats(token),
        api.adminListOpportunities({ limit: 50 }, token),
        api.adminGetAnnouncements(token),
        api.adminGetAuditLogs(token),
        api.getSiteContent(),
      ]);
      setStats(statsRes.stats);
      setOpportunities(oppsRes.items || []);
      setAnnouncements(annsRes.announcements || []);
      setAuditLogs(logsRes.logs || []);
      if (siteRes.content) {
        setSiteForm({
          aboutMission: siteRes.content.aboutMission || '',
          aboutMissionKn: siteRes.content.aboutMissionKn || '',
          contactEmail: siteRes.content.contactEmail || 'support@littlesteps.org.in',
          contactHelplineNote: siteRes.content.contactHelplineNote || '',
        });
      }
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleClass = (cls) => {
    setOppForm((prev) => {
      const exists = prev.eligibleClasses.includes(cls);
      const next = exists
        ? prev.eligibleClasses.filter((c) => c !== cls)
        : [...prev.eligibleClasses, cls].sort((a, b) => a - b);
      return { ...prev, eligibleClasses: next };
    });
  };

  const handleCreateOpportunity = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const states = oppForm.stateCoverageText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        ...oppForm,
        stateCoverage: states,
        criteria: {
          allowedClasses: oppForm.eligibleClasses,
          allowedStates: states,
        },
      };
      if (editingOpp) {
        await api.adminUpdateOpportunity(editingOpp.type, editingOpp.id, payload, token);
        setMessage('Opportunity updated and logged to audit trail.');
      } else {
        await api.adminCreateOpportunity(payload, token);
        setMessage('Opportunity saved and logged to audit trail.');
      }
      setShowForm(false);
      setEditingOpp(null);
      setOppForm(EMPTY_OPP);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditOpp = (opp) => {
    setEditingOpp(opp);
    setOppForm({
      ...EMPTY_OPP,
      ...opp,
      stateCoverageText: Array.isArray(opp.stateCoverage) ? opp.stateCoverage.join(', ') : 'All India',
    });
    setShowForm(true);
  };

  const handleSaveSiteContent = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    await api.adminUpdateSiteContent(siteForm, token);
    setMessage('Website content updated.');
    await loadAll();
  };

  const handleVerifyChange = async (opp, verificationStatus) => {
    await api.adminUpdateVerification(
      opp.type,
      opp.id,
      {
        verificationStatus,
        lastVerifiedDate: new Date().toISOString().slice(0, 10),
      },
      token
    );
    setMessage(`Updated verification status for "${opp.title}" to ${verificationStatus}.`);
    await loadAll();
  };

  const handleDeleteOpp = async (opp) => {
    if (!window.confirm(`Delete "${opp.title}"?`)) return;
    await api.adminDeleteOpportunity(opp.type, opp.id, token);
    await loadAll();
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    await api.adminCreateAnnouncement(annForm, token);
    setAnnForm({ title: '', titleKn: '', body: '', bodyKn: '', severity: 'info', officialUrl: '', isActive: true });
    setMessage('Announcement published.');
    await loadAll();
  };

  const handleDeleteAnnouncement = async (id) => {
    await api.adminDeleteAnnouncement(id, token);
    await loadAll();
  };

  return (
    <div className="container section">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
        <Shield size={26} color="#0f2a4a" />
        <h1 style={{ marginBottom: 0 }}>Little Steps — Authorised Admin Portal</h1>
      </div>

      {error ? <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>{error}</div> : null}
      {message ? <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{message}</div> : null}

      {stats ? (
        <div className="grid grid-4" style={{ marginBottom: '1.5rem' }}>
          <div className="card">
            <strong>Gov Scholarships</strong>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.governmentScholarshipsCount}</div>
          </div>
          <div className="card">
            <strong>Private Scholarships</strong>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.privateScholarshipsCount}</div>
          </div>
          <div className="card">
            <strong>Gov Schemes</strong>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{stats.governmentSchemesCount}</div>
          </div>
          <div className="card">
            <strong>Parents / Children</strong>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              {stats.registeredParentsCount} / {stats.childProfilesCount}
            </div>
          </div>
        </div>
      ) : null}

      <div className="tabs-bar">
        {[
          ['opportunities', 'Opportunities & Verification'],
          ['announcements', 'Announcements'],
          ['content', 'Website Content'],
          ['audit', 'Audit History'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`tab-btn ${tab === k ? 'active' : ''}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'opportunities' ? (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div>
            <button type="button" className="btn btn-teal" onClick={() => setShowForm((s) => !s)}>
              <Plus size={16} /> Add Scholarship or Government Scheme (Classes 1–7)
            </button>
          </div>

          {showForm ? (
            <form className="card" onSubmit={handleCreateOpportunity}>
              <h3>Add Verified Opportunity</h3>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="ad-type">Directory Type</label>
                  <select
                    id="ad-type"
                    value={oppForm.type}
                    onChange={(e) => setOppForm({ ...oppForm, type: e.target.value })}
                  >
                    <option value="government_scholarship">Government Scholarship</option>
                    <option value="private_scholarship">Private Scholarship</option>
                    <option value="government_scheme">Government Educational Scheme</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ad-level">Level</label>
                  <select
                    id="ad-level"
                    value={oppForm.governmentLevel}
                    onChange={(e) => setOppForm({ ...oppForm, governmentLevel: e.target.value })}
                  >
                    <option value="Central">Central</option>
                    <option value="State">State</option>
                    <option value="Private">Private</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="ad-title">Title (English)</label>
                  <input
                    id="ad-title"
                    required
                    value={oppForm.title}
                    onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-title-kn">Title (Kannada)</label>
                  <input
                    id="ad-title-kn"
                    value={oppForm.titleKn}
                    onChange={(e) => setOppForm({ ...oppForm, titleKn: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-provider">Provider</label>
                  <input
                    id="ad-provider"
                    required
                    value={oppForm.provider}
                    onChange={(e) => setOppForm({ ...oppForm, provider: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-dept">Department</label>
                  <input
                    id="ad-dept"
                    required
                    value={oppForm.department}
                    onChange={(e) => setOppForm({ ...oppForm, department: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-states">States (comma-separated, e.g. All India or Karnataka)</label>
                  <input
                    id="ad-states"
                    required
                    value={oppForm.stateCoverageText}
                    onChange={(e) => setOppForm({ ...oppForm, stateCoverageText: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-url">Official URL</label>
                  <input
                    id="ad-url"
                    type="url"
                    required
                    value={oppForm.officialUrl}
                    onChange={(e) => setOppForm({ ...oppForm, officialUrl: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-source">Primary Source URL</label>
                  <input
                    id="ad-source"
                    type="url"
                    required
                    value={oppForm.sourceUrl}
                    onChange={(e) => setOppForm({ ...oppForm, sourceUrl: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-ver">Verification Status</label>
                  <select
                    id="ad-ver"
                    value={oppForm.verificationStatus}
                    onChange={(e) => setOppForm({ ...oppForm, verificationStatus: e.target.value })}
                  >
                    {VERIFICATION_OPTIONS.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <strong>Eligible Classes (Classes 1–7 only):</strong>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                  {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                    <label key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <input
                        type="checkbox"
                        checked={oppForm.eligibleClasses.includes(c)}
                        onChange={() => toggleClass(c)}
                      />
                      Class {c}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="ad-desc">Description</label>
                <textarea
                  id="ad-desc"
                  required
                  value={oppForm.description}
                  onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })}
                />
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="ad-elig">Eligibility Summary</label>
                  <textarea
                    id="ad-elig"
                    required
                    value={oppForm.eligibilitySummary}
                    onChange={(e) => setOppForm({ ...oppForm, eligibilitySummary: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ad-ben">Benefits</label>
                  <textarea
                    id="ad-ben"
                    required
                    value={oppForm.benefits}
                    onChange={(e) => setOppForm({ ...oppForm, benefits: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="ad-inst">Application Instructions</label>
                <textarea
                  id="ad-inst"
                  required
                  value={oppForm.applicationInstructions}
                  onChange={(e) => setOppForm({ ...oppForm, applicationInstructions: e.target.value })}
                />
              </div>

              <div>
                <button type="submit" className="btn btn-primary">Save Opportunity</button>
              </div>
            </form>
          ) : null}

          <div className="grid grid-2">
            {opportunities.map((opp) => (
              <div key={`${opp.type}-${opp.id}`} className="card">
                <div className="badge-row">
                  <VerificationBadge status={opp.verificationStatus} />
                  <span className="badge badge-gov">{opp.type}</span>
                </div>
                <h3 style={{ marginBottom: 0 }}>{opp.title}</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Classes: {opp.eligibleClasses?.join(', ')} • Verified: {opp.lastVerifiedDate}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    aria-label={`Verification status for ${opp.title}`}
                    value={opp.verificationStatus}
                    onChange={(e) => handleVerifyChange(opp, e.target.value)}
                    style={{ minHeight: '36px', padding: '0.3rem 0.6rem', borderRadius: '6px' }}
                  >
                    {VERIFICATION_OPTIONS.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEditOpp(opp)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteOpp(opp)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'announcements' ? (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <form className="card" onSubmit={handleCreateAnnouncement}>
            <h3>Publish Announcement</h3>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="ann-title">Title (English)</label>
                <input
                  id="ann-title"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="ann-title-kn">Title (Kannada)</label>
                <input
                  id="ann-title-kn"
                  value={annForm.titleKn}
                  onChange={(e) => setAnnForm({ ...annForm, titleKn: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="ann-sev">Severity</label>
                <select
                  id="ann-sev"
                  value={annForm.severity}
                  onChange={(e) => setAnnForm({ ...annForm, severity: e.target.value })}
                >
                  <option value="info">Info</option>
                  <option value="important">Important</option>
                  <option value="deadline">Deadline</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="ann-url">Official URL (Optional)</label>
                <input
                  id="ann-url"
                  type="url"
                  value={annForm.officialUrl}
                  onChange={(e) => setAnnForm({ ...annForm, officialUrl: e.target.value })}
                />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="ann-body">Body (English)</label>
              <textarea
                id="ann-body"
                required
                value={annForm.body}
                onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary">
                <CheckCircle2 size={16} /> Publish &amp; Notify Parents
              </button>
            </div>
          </form>

          <div className="grid grid-2">
            {announcements.map((a) => (
              <div key={a.id} className="card">
                <h4 style={{ marginBottom: 0 }}>{a.title}</h4>
                <p style={{ margin: 0 }}>{a.body}</p>
                <div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteAnnouncement(a.id)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'content' ? (
        <form className="card" onSubmit={handleSaveSiteContent}>
          <h3>Manage Website Mission &amp; Support Details</h3>
          <div className="form-field">
            <label htmlFor="sc-mission">About Mission (English)</label>
            <textarea
              id="sc-mission"
              value={siteForm.aboutMission}
              onChange={(e) => setSiteForm({ ...siteForm, aboutMission: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="sc-mission-kn">About Mission (Kannada)</label>
            <textarea
              id="sc-mission-kn"
              value={siteForm.aboutMissionKn}
              onChange={(e) => setSiteForm({ ...siteForm, aboutMissionKn: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="sc-email">Contact Support Email</label>
              <input
                id="sc-email"
                type="email"
                value={siteForm.contactEmail}
                onChange={(e) => setSiteForm({ ...siteForm, contactEmail: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="sc-note">Helpline &amp; Safety Note</label>
              <input
                id="sc-note"
                value={siteForm.contactHelplineNote}
                onChange={(e) => setSiteForm({ ...siteForm, contactHelplineNote: e.target.value })}
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-primary">Save Website Content</button>
          </div>
        </form>
      ) : null}

      {tab === 'audit' ? (
        <div className="card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <FileText size={18} /> Admin Audit Logs
          </h3>
          {auditLogs.length === 0 ? (
            <p>No admin audit logs recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.65rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.9rem',
                  }}
                >
                  <strong>{log.action}</strong> — {log.summary}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Actor: {log.actorEmail || log.actorUid} • {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
