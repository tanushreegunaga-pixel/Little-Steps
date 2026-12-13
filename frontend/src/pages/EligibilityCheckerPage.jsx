import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, XCircle, ExternalLink, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { VerificationBadge } from '../components/VerificationBadge.jsx';

const STATES = [
  'Karnataka',
  'Maharashtra',
  'West Bengal',
  'Andhra Pradesh',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Kerala',
  'Madhya Pradesh',
  'Odisha',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
];

export function EligibilityCheckerPage() {
  const { t, pickLocalized } = useLanguage();
  const { isAuthenticated, token } = useAuth();

  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [form, setForm] = useState({
    classLevel: 5,
    state: 'Karnataka',
    district: '',
    schoolType: 'government',
    category: 'prefer_not_to_say',
    annualIncomeRange: '',
    gender: 'prefer_not_to_say',
    previousYearPercentage: '',
    parentOccupationGroup: 'none',
    hasCrisisCircumstance: false,
    isCovidOrphan: false,
    hasPhilatelyAccountOrClub: false,
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    api
      .getChildren(token)
      .then((res) => setChildren(res.children || []))
      .catch(() => {});
  }, [isAuthenticated, token]);

  const handleSelectChild = (childId) => {
    setSelectedChildId(childId);
    const child = children.find((c) => c.id === childId);
    if (child) {
      setForm({
        classLevel: child.classLevel,
        state: child.state,
        district: child.district || '',
        schoolType: child.schoolType,
        category: child.category || 'prefer_not_to_say',
        annualIncomeRange: child.annualIncomeRange || '',
        gender: child.gender || 'prefer_not_to_say',
        previousYearPercentage:
          child.previousYearPercentage !== null && child.previousYearPercentage !== undefined
            ? String(child.previousYearPercentage)
            : '',
        parentOccupationGroup: child.parentOccupationGroup || 'none',
        hasCrisisCircumstance: Boolean(child.hasCrisisCircumstance),
        isCovidOrphan: Boolean(child.isCovidOrphan),
        hasPhilatelyAccountOrClub: Boolean(child.hasPhilatelyAccountOrClub),
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cls = Number(form.classLevel);
    if (cls < 1 || cls > 7) {
      setError(t.eligibility.validationClassError);
      return;
    }
    if (!form.state) {
      setError(t.eligibility.validationStateError);
      return;
    }

    try {
      setLoading(true);
      const payload = {
        ...(selectedChildId ? { childId: selectedChildId } : {}),
        classLevel: cls,
        state: form.state,
        district: form.district,
        schoolType: form.schoolType,
        category: form.category,
        annualIncomeRange: form.annualIncomeRange,
        gender: form.gender,
        previousYearPercentage:
          form.previousYearPercentage === '' ? null : Number(form.previousYearPercentage),
        parentOccupationGroup: form.parentOccupationGroup,
        hasCrisisCircumstance: form.hasCrisisCircumstance,
        isCovidOrphan: form.isCovidOrphan,
        hasPhilatelyAccountOrClub: form.hasPhilatelyAccountOrClub,
      };
      const res = await api.checkEligibility(payload, token);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderResultCard = (item, badgeIcon) => (
    <div key={`${item.opportunityType}-${item.opportunityId}`} className="card">
      <div className="badge-row">
        {badgeIcon}
        <VerificationBadge status={item.verificationStatus} />
        <span className="badge badge-gov">{item.governmentLevel}</span>
      </div>
      <h4 style={{ marginBottom: 0 }}>
        <Link to={`/opportunity/${item.opportunityType}/${item.opportunityId}`}>
          {pickLocalized(item.title, item.titleKn)}
        </Link>
      </h4>
      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
        <strong>{t.directory.providerLabel}:</strong> {item.provider}
      </div>
      <div style={{ fontSize: '0.88rem' }}>
        <strong>{t.eligibility.reasonLabel}:</strong>
        <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.2rem' }}>
          {(item.reasons || []).map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>
      {item.requiredDocuments && item.requiredDocuments.length > 0 ? (
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <strong>{t.eligibility.requiredDocsLabel}:</strong>{' '}
          {item.requiredDocuments.map((d) => pickLocalized(d.name, d.nameKn)).join(', ')}
        </div>
      ) : null}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
        <Link to={`/opportunity/${item.opportunityType}/${item.opportunityId}`} className="btn btn-primary btn-sm">
          {t.directory.viewGuideBtn}
        </Link>
        <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
          <ExternalLink size={14} /> {t.directory.officialSiteBtn}
        </a>
      </div>
    </div>
  );

  return (
    <div className="container section">
      <h1>{t.eligibility.title}</h1>
      <p style={{ color: 'var(--text-secondary)', maxWidth: '780px' }}>{t.eligibility.subtitle}</p>

      <div className="alert alert-info" style={{ marginBottom: '1.5rem' }}>
        <Info size={18} />
        <span>{t.eligibility.disclaimer}</span>
      </div>

      <form className="card" onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
        {isAuthenticated && children.length > 0 ? (
          <div className="form-field">
            <label htmlFor="elig-child">{t.eligibility.selectSavedChild}</label>
            <select
              id="elig-child"
              value={selectedChildId}
              onChange={(e) => handleSelectChild(e.target.value)}
            >
              <option value="">{t.eligibility.manualEntry}</option>
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName} (Class {c.classLevel}, {c.state})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="elig-class">{t.eligibility.classLevel}</label>
            <select
              id="elig-class"
              value={form.classLevel}
              onChange={(e) => setForm({ ...form, classLevel: Number(e.target.value) })}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                <option key={c} value={c}>
                  {t.common.classPrefix} {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="elig-state">{t.eligibility.state}</label>
            <select
              id="elig-state"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            >
              {STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="elig-district">{t.eligibility.district}</label>
            <input
              id="elig-district"
              type="text"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              placeholder="e.g. Bengaluru Urban"
            />
          </div>

          <div className="form-field">
            <label htmlFor="elig-school">{t.eligibility.schoolType}</label>
            <select
              id="elig-school"
              value={form.schoolType}
              onChange={(e) => setForm({ ...form, schoolType: e.target.value })}
            >
              <option value="government">Government School</option>
              <option value="government_aided">Government-Aided School</option>
              <option value="private_unaided">Private Unaided School</option>
              <option value="other">Other Recognized School</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="elig-income">{t.eligibility.incomeRange}</label>
            <select
              id="elig-income"
              value={form.annualIncomeRange}
              onChange={(e) => setForm({ ...form, annualIncomeRange: e.target.value })}
            >
              <option value="">Not specified / Prefer not to answer</option>
              <option value="under_1_lakh">Below ₹1,00,000</option>
              <option value="1_to_2_lakh">₹1,00,000 – ₹2,00,000</option>
              <option value="2_to_2_5_lakh">₹2,00,001 – ₹2,50,000</option>
              <option value="2_5_to_6_lakh">₹2,50,001 – ₹6,00,000</option>
              <option value="above_6_lakh">Above ₹6,00,000</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="elig-cat">{t.eligibility.category}</label>
            <select
              id="elig-cat"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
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
            <label htmlFor="elig-gender">{t.eligibility.gender}</label>
            <select
              id="elig-gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="prefer_not_to_say">Prefer not to say</option>
              <option value="female">Girl / Female</option>
              <option value="male">Boy / Male</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="elig-marks">{t.eligibility.prevMarks}</label>
            <input
              id="elig-marks"
              type="number"
              min="0"
              max="100"
              value={form.previousYearPercentage}
              onChange={(e) => setForm({ ...form, previousYearPercentage: e.target.value })}
              placeholder="e.g. 75"
            />
          </div>

          <div className="form-field">
            <label htmlFor="elig-occ">{t.eligibility.occupationGroup}</label>
            <select
              id="elig-occ"
              value={form.parentOccupationGroup}
              onChange={(e) => setForm({ ...form, parentOccupationGroup: e.target.value })}
            >
              <option value="none">None / Not applicable</option>
              <option value="construction_worker">Registered Construction Worker (KBOCWWB)</option>
              <option value="unclean_occupation">Unclean / Hazardous Occupation</option>
              <option value="beedi_mine_cine_worker">Registered Beedi / Mine / Cine Worker</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.25rem' }}>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.hasCrisisCircumstance}
              onChange={(e) => setForm({ ...form, hasCrisisCircumstance: e.target.checked })}
            />
            <span>{t.eligibility.crisisCheck}</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.isCovidOrphan}
              onChange={(e) => setForm({ ...form, isCovidOrphan: e.target.checked })}
            />
            <span>{t.eligibility.covidCheck}</span>
          </label>
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={form.hasPhilatelyAccountOrClub}
              onChange={(e) => setForm({ ...form, hasPhilatelyAccountOrClub: e.target.checked })}
            />
            <span>{t.eligibility.philatelyCheck}</span>
          </label>
        </div>

        {error ? <div className="alert alert-danger">{error}</div> : null}

        <div>
          <button type="submit" className="btn btn-teal" disabled={loading}>
            {loading ? t.eligibility.checking : t.eligibility.checkBtn}
          </button>
        </div>
      </form>

      {result ? (
        <div style={{ display: 'grid', gap: '2rem' }}>
          <div className="alert alert-warn">
            <AlertCircle size={18} />
            <span>{pickLocalized(result.disclaimer, result.disclaimerKn)}</span>
          </div>

          <section>
            <h2>
              {t.eligibility.resultsScholarships} ({result.eligibleScholarships.length})
            </h2>
            {result.eligibleScholarships.length === 0 ? (
              <div className="empty-state">No direct scholarship matches found for the current inputs.</div>
            ) : (
              <div className="grid grid-2">
                {result.eligibleScholarships.map((item) =>
                  renderResultCard(item, <CheckCircle2 size={16} color="#166534" />)
                )}
              </div>
            )}
          </section>

          <section>
            <h2>
              {t.eligibility.resultsSchemes} ({result.eligibleSchemes.length})
            </h2>
            {result.eligibleSchemes.length === 0 ? (
              <div className="empty-state">No direct government scheme matches found for the current inputs.</div>
            ) : (
              <div className="grid grid-2">
                {result.eligibleSchemes.map((item) =>
                  renderResultCard(item, <CheckCircle2 size={16} color="#0f766e" />)
                )}
              </div>
            )}
          </section>

          {result.missingInformation.length > 0 ? (
            <section>
              <h2>
                {t.eligibility.resultsMissing} ({result.missingInformation.length})
              </h2>
              <div className="grid grid-2">
                {result.missingInformation.map((item) =>
                  renderResultCard(item, <AlertCircle size={16} color="#92400e" />)
                )}
              </div>
            </section>
          ) : null}

          {result.notEligible.length > 0 ? (
            <section>
              <h2>
                {t.eligibility.resultsNotEligible} ({result.notEligible.length})
              </h2>
              <div className="grid grid-2">
                {result.notEligible.map((item) =>
                  renderResultCard(item, <XCircle size={16} color="#991b1b" />)
                )}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
