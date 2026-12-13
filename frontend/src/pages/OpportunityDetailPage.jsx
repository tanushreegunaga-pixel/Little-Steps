import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { VerificationBadge } from '../components/VerificationBadge.jsx';

export function OpportunityDetailPage() {
  const { type, id } = useParams();
  const { t, lang, pickLocalized } = useLanguage();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [opp, setOpp] = useState(null);
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('general');
  const [checklistItems, setChecklistItems] = useState([]);
  const [completionPct, setCompletionPct] = useState(0);
  const [savedMsg, setSavedMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api.getOpportunity(type, id);
        if (!active) return;
        const o = res.opportunity;
        setOpp(o);
        const initialDocs = (o.requiredDocuments || []).map((doc) => ({
          docKey: doc.docKey,
          name: doc.name,
          nameKn: doc.nameKn || '',
          description: doc.description || '',
          status: 'pending',
        }));
        setChecklistItems(initialDocs);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [type, id]);

  useEffect(() => {
    if (!isAuthenticated || !token || !opp) return;
    api
      .getChildren(token)
      .then((res) => setChildren(res.children || []))
      .catch(() => {});
  }, [isAuthenticated, token, opp]);

  useEffect(() => {
    if (!isAuthenticated || !token || !opp) return;
    api
      .getChecklist(opp.type, opp.id, selectedChildId, token)
      .then((res) => {
        if (res.checklist && Array.isArray(res.checklist.items) && res.checklist.items.length > 0) {
          setChecklistItems(res.checklist.items);
          setCompletionPct(res.checklist.completionPercentage || 0);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, token, opp, selectedChildId]);

  const toggleDocStatus = (docKey) => {
    setChecklistItems((prev) => {
      const next = prev.map((item) =>
        item.docKey === docKey
          ? { ...item, status: item.status === 'available' ? 'pending' : 'available' }
          : item
      );
      const avail = next.filter((i) => i.status === 'available').length;
      setCompletionPct(next.length ? Math.round((avail / next.length) * 100) : 0);
      return next;
    });
    setSavedMsg('');
  };

  const handleSaveChecklist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.saveChecklist(
        opp.type,
        opp.id,
        {
          childId: selectedChildId,
          items: checklistItems.map((i) => ({
            docKey: i.docKey,
            name: i.name,
            nameKn: i.nameKn || '',
            status: i.status,
          })),
        },
        token
      );
      setCompletionPct(res.checklist.completionPercentage);
      setSavedMsg(t.guide.checklistSavedMsg);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveOpportunity = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    await api.saveOpportunity({ opportunityId: opp.id, opportunityType: opp.type }, token);
    setSavedMsg('Saved to your parent dashboard.');
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="empty-state">{t.common.loading}</div>
      </div>
    );
  }

  if (error || !opp) {
    return (
      <div className="container section">
        <div className="alert alert-danger">{error || 'Opportunity not found.'}</div>
        <Link to="/" className="btn btn-outline" style={{ marginTop: '1rem' }}>
          <ArrowLeft size={16} /> {t.guide.backBtn}
        </Link>
      </div>
    );
  }

  const backRoute =
    opp.type === 'private_scholarship'
      ? '/private-scholarships'
      : opp.type === 'government_scheme'
        ? '/government-schemes'
        : '/government-scholarships';

  const mistakes =
    lang === 'kn' && Array.isArray(opp.commonMistakesKn) && opp.commonMistakesKn.length > 0
      ? opp.commonMistakesKn
      : opp.commonMistakes || [];

  return (
    <div className="container section">
      <div style={{ marginBottom: '1rem' }}>
        <Link to={backRoute} className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> {t.guide.backBtn}
        </Link>
      </div>

      <article className="card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
        <div className="badge-row">
          <VerificationBadge status={opp.verificationStatus} />
          <span className="badge badge-gov">{opp.governmentLevel}</span>
          <span className="badge badge-scheme">
            {t.guide.eligibleClasses}: {opp.eligibleClasses?.join(', ')}
          </span>
        </div>

        <h1 style={{ marginBottom: '0.4rem' }}>{pickLocalized(opp.title, opp.titleKn)}</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.02rem' }}>
          {pickLocalized(opp.description, opp.descriptionKn)}
        </p>

        {opp.verificationStatus !== 'Verified' ? (
          <div className="alert alert-warn">
            <AlertTriangle size={18} />
            <span>
              <strong>Status Notice ({opp.verificationStatus}):</strong> Confirm active academic cycle
              details directly on the official portal before applying.
            </span>
          </div>
        ) : null}

        <div className="meta-list" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
          <div>
            <strong>{t.directory.providerLabel}:</strong> {opp.provider}
          </div>
          <div>
            <strong>{t.directory.departmentLabel}:</strong> {opp.department}
          </div>
          <div>
            <strong>{t.directory.coverageLabel}:</strong> {opp.stateCoverage?.join(', ')}
          </div>
          <div>
            <strong>{t.directory.benefitsLabel}:</strong> {pickLocalized(opp.benefits, opp.benefitsKn)}
          </div>
          <div>
            <strong>{t.directory.incomeLabel}:</strong> {opp.incomeCriteriaText || 'Check official portal'}
          </div>
          <div>
            <strong>{t.guide.deadlineInfo}:</strong> {opp.deadline || opp.deadlineNote || 'Check official website'}
          </div>
          <div>
            <strong>{t.directory.lastVerifiedLabel}:</strong> {opp.lastVerifiedDate}
          </div>
          <div>
            <strong>{t.guide.officialWebsite}:</strong>{' '}
            <a href={opp.officialUrl} target="_blank" rel="noopener noreferrer">
              {opp.officialUrl}
            </a>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem' }}>
          <a href={opp.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-teal">
            <ExternalLink size={16} /> {t.common.openExternal}
          </a>
          <button type="button" className="btn btn-primary" onClick={handleSaveOpportunity}>
            <Bookmark size={16} /> {t.directory.saveBtn}
          </button>
          <Link to="/dashboard?tab=tracker" className="btn btn-outline">
            <ClipboardCheck size={16} /> {t.guide.trackApplicationBtn}
          </Link>
        </div>
      </article>

      <div className="grid grid-2">
        {/* Application Guide */}
        <section className="card">
          <h2>{t.guide.whoCanApply} &amp; {t.guide.eligibilityConditions}</h2>
          <p>{pickLocalized(opp.eligibilitySummary, opp.eligibilitySummaryKn)}</p>
          {opp.fullClassRangeNote ? (
            <p className="alert alert-info" style={{ margin: 0 }}>
              {opp.fullClassRangeNote}
            </p>
          ) : null}

          <h3 style={{ marginTop: '0.75rem', marginBottom: '0.25rem' }}>{t.guide.applicationSteps}</h3>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
              margin: 0,
              color: 'var(--text-primary)',
              background: 'var(--bg-muted)',
              padding: '0.9rem',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            {pickLocalized(opp.applicationInstructions, opp.applicationInstructionsKn)}
          </pre>

          {mistakes.length > 0 ? (
            <>
              <h3 style={{ marginTop: '0.75rem', marginBottom: '0.25rem' }}>{t.guide.commonMistakes}</h3>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--text-secondary)' }}>
                {mistakes.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        {/* Interactive Document Checklist */}
        <section className="card">
          <h2>{t.guide.requiredDocuments}</h2>

          {isAuthenticated && children.length > 0 ? (
            <div className="form-field">
              <label htmlFor="checklist-child">Select Child Profile for Checklist</label>
              <select
                id="checklist-child"
                value={selectedChildId}
                onChange={(e) => setSelectedChildId(e.target.value)}
              >
                <option value="general">General Parent Checklist</option>
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.displayName} (Class {c.classLevel})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.3rem' }}>
              <strong>{t.guide.checklistProgress}</strong>
              <span>{completionPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${completionPct}%` }} />
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {checklistItems.map((item) => (
              <div
                key={item.docKey}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.7rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  background: item.status === 'available' ? 'var(--teal-50)' : '#fff',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{pickLocalized(item.name, item.nameKn)}</div>
                  {item.description ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.description}</div>
                  ) : null}
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${item.status === 'available' ? 'btn-teal' : 'btn-outline'}`}
                  onClick={() => toggleDocStatus(item.docKey)}
                >
                  <CheckCircle2 size={14} />
                  {item.status === 'available' ? t.guide.markAvailable : t.guide.markPending}
                </button>
              </div>
            ))}
          </div>

          {savedMsg ? <div className="alert alert-success">{savedMsg}</div> : null}

          {isAuthenticated ? (
            <button type="button" className="btn btn-primary" onClick={handleSaveChecklist}>
              {t.guide.saveChecklistBtn}
            </button>
          ) : (
            <div className="alert alert-info">
              <span>{t.guide.loginForChecklist}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
