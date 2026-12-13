import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilterX } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { OpportunityCard } from '../components/OpportunityCard.jsx';

const STATES = [
  'All',
  'All India',
  'Karnataka',
  'Maharashtra',
  'West Bengal',
  'Delhi',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'Kerala',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
];

export function DirectoryPage({ opportunityType }) {
  const { t } = useLanguage();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [classLevel, setClassLevel] = useState(searchParams.get('classLevel') || '');
  const [state, setState] = useState(searchParams.get('state') || 'All');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('verified_first');

  const [items, setItems] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const pageMeta =
    opportunityType === 'private_scholarship'
      ? { title: t.directory.privSchTitle, subtitle: t.directory.privSchSubtitle }
      : opportunityType === 'government_scheme'
        ? { title: t.directory.govSchemesTitle, subtitle: t.directory.govSchemesSubtitle }
        : { title: t.directory.govSchTitle, subtitle: t.directory.govSchSubtitle };

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.listOpportunities({
        type: opportunityType,
        search,
        classLevel,
        state: state === 'All' ? '' : state,
        provider,
        category: category === 'All' ? '' : category,
        sortBy,
        limit: 50,
      });
      setItems(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [opportunityType, search, classLevel, state, provider, category, sortBy]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSavedIds(new Set());
      return;
    }
    api
      .getSaved(token)
      .then((res) => setSavedIds(new Set((res.saved || []).map((s) => s.opportunityId))))
      .catch(() => {});
  }, [isAuthenticated, token]);

  const handleClear = () => {
    setSearch('');
    setClassLevel('');
    setState('All');
    setProvider('');
    setCategory('All');
    setSortBy('verified_first');
    setSearchParams({});
  };

  const handleToggleSave = async (opp) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (savedIds.has(opp.id)) return;
    await api.saveOpportunity({ opportunityId: opp.id, opportunityType: opp.type }, token);
    setSavedIds((prev) => new Set([...prev, opp.id]));
  };

  return (
    <div className="container section">
      <header style={{ marginBottom: '1.5rem' }}>
        <h1>{pageMeta.title}</h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '780px' }}>{pageMeta.subtitle}</p>
      </header>

      <section className="card" style={{ marginBottom: '1.5rem' }} aria-label="Search and Filters">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="dir-search">{t.directory.searchLabel}</label>
            <input
              id="dir-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.home.searchPlaceholder}
            />
          </div>

          <div className="form-field">
            <label htmlFor="dir-class">{t.directory.classFilter}</label>
            <select
              id="dir-class"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value)}
            >
              <option value="">{t.directory.allClasses}</option>
              {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                <option key={c} value={c}>
                  {t.common.classPrefix} {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="dir-state">{t.directory.stateFilter}</label>
            <select id="dir-state" value={state} onChange={(e) => setState(e.target.value)}>
              {STATES.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? t.directory.allStates : st}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="dir-provider">{t.directory.providerFilter}</label>
            <input
              id="dir-provider"
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="e.g. Karnataka, NSP, HDFC"
            />
          </div>

          <div className="form-field">
            <label htmlFor="dir-category">{t.directory.categoryFilter}</label>
            <select id="dir-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="All">{t.directory.allCategories}</option>
              <option value="sc">SC</option>
              <option value="st">ST</option>
              <option value="obc">OBC / Cat-1</option>
              <option value="minority">Minority</option>
              <option value="ews">EWS</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="dir-sort">{t.directory.sortLabel}</label>
            <select id="dir-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="verified_first">{t.directory.sortVerifiedFirst}</option>
              <option value="title_asc">{t.directory.sortTitleAsc}</option>
              <option value="recent_verified">{t.directory.sortRecentVerified}</option>
            </select>
          </div>
        </div>

        <div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleClear}>
            <FilterX size={15} /> {t.directory.clearFilters}
          </button>
        </div>
      </section>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      {loading ? (
        <div className="empty-state">{t.directory.loading}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 700, marginBottom: '0.4rem' }}>{t.directory.noResults}</p>
          <p style={{ margin: 0 }}>{t.directory.resetHint}</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {items.map((opp) => (
            <OpportunityCard
              key={`${opp.type}-${opp.id}`}
              opportunity={opp}
              isSaved={savedIds.has(opp.id)}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
