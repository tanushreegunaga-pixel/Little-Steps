import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Award,
  Building2,
  Landmark,
  CheckSquare,
  Bell,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { OpportunityCard } from '../components/OpportunityCard.jsx';

export function HomePage() {
  const { t, pickLocalized } = useLanguage();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        setLoading(true);
        const [oppRes, annRes, siteRes] = await Promise.all([
          api.listOpportunities({ limit: 6, sortBy: 'verified_first' }),
          api.getAnnouncements(),
          api.getSiteContent(),
        ]);
        if (!active) return;
        setFeatured(oppRes.items || []);
        setAnnouncements(annRes.announcements || []);
        setFaqs(siteRes.content?.faqs || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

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

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .getSuggestions(q)
        .then((res) => setSuggestions(res.suggestions || []))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSuggestions([]);
    navigate(`/government-scholarships?search=${encodeURIComponent(searchQuery.trim())}`);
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
    <div>
      {/* Hero */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-eyebrow">
            <ShieldCheck size={16} />
            <span>{t.home.heroEyebrow}</span>
          </div>
          <h1>{t.home.heroTitle}</h1>
          <p className="hero-subtitle">{t.home.heroSubtitle}</p>

          <form className="hero-search-form" onSubmit={handleSearchSubmit} role="search">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              aria-label={t.home.searchPlaceholder}
            />
            <button type="submit" className="btn btn-teal">
              <Search size={18} />
              <span>{t.home.searchBtn}</span>
            </button>

            {suggestions.length > 0 ? (
              <div className="suggestions-dropdown" role="listbox">
                {suggestions.map((s) => (
                  <button
                    key={`${s.type}-${s.id}`}
                    type="button"
                    className="suggestion-item"
                    onClick={() => navigate(`/opportunity/${s.type}/${s.id}`)}
                  >
                    <span>
                      <strong>{pickLocalized(s.title, s.titleKn)}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.provider}</div>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            ) : null}
          </form>

          <div className="hero-cta-grid">
            <Link to="/government-scholarships" className="btn btn-teal">
              <Landmark size={17} /> {t.home.exploreGovScholarships}
            </Link>
            <Link to="/private-scholarships" className="btn btn-outline">
              <Building2 size={17} /> {t.home.explorePrivateScholarships}
            </Link>
            <Link to="/government-schemes" className="btn btn-outline">
              <Award size={17} /> {t.home.exploreGovSchemes}
            </Link>
            <Link to="/eligibility-checker" className="btn btn-outline">
              <CheckSquare size={17} /> {t.home.checkEligibilityBtn}
            </Link>
          </div>
        </div>
      </section>

      {/* Important Announcements */}
      {announcements.length > 0 ? (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 0 }}>
                <Bell size={22} color="#0d9488" /> {t.home.announcementsTitle}
              </h2>
            </div>
            <div className="grid grid-2">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className={`alert ${ann.severity === 'important' ? 'alert-warn' : 'alert-info'}`}
                  style={{ flexDirection: 'column', gap: '0.4rem' }}
                >
                  <strong>{pickLocalized(ann.title, ann.titleKn)}</strong>
                  <span>{pickLocalized(ann.body, ann.bodyKn)}</span>
                  {ann.officialUrl ? (
                    <a href={ann.officialUrl} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>
                      {t.common.openExternal} →
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Featured Verified Opportunities */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <h2 style={{ marginBottom: 0 }}>{t.home.featuredTitle}</h2>
            <Link to="/government-scholarships" className="btn btn-outline btn-sm">
              {t.home.viewAll} →
            </Link>
          </div>

          {error ? <div className="alert alert-danger">{error}</div> : null}

          {loading ? (
            <div className="empty-state">{t.directory.loading}</div>
          ) : featured.length === 0 ? (
            <div className="empty-state">{t.directory.noResults}</div>
          ) : (
            <div className="grid grid-3">
              {featured.map((opp) => (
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
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <h2 style={{ marginBottom: '1.5rem' }}>{t.home.howItWorksTitle}</h2>
          <div className="grid grid-4">
            {t.home.howSteps.map((step) => (
              <div key={step.title} className="card">
                <h3 style={{ fontSize: '1.05rem', marginBottom: 0 }}>{step.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Little Steps */}
      <section className="section section-alt">
        <div className="container">
          <h2 style={{ marginBottom: '1.5rem' }}>{t.home.whyChooseTitle}</h2>
          <div className="grid grid-4">
            {t.home.whyChooseItems.map((item) => (
              <div key={item.title} className="card" style={{ borderTop: '4px solid var(--teal-600)' }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: 0 }}>{item.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      {faqs.length > 0 ? (
        <section className="section">
          <div className="container">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <HelpCircle size={22} color="#0f2a4a" /> {t.home.faqTitle}
            </h2>
            <div className="grid grid-2">
              {faqs.map((faq) => (
                <div key={faq.id} className="card">
                  <h3 style={{ fontSize: '1.02rem', marginBottom: 0 }}>
                    {pickLocalized(faq.question, faq.questionKn)}
                  </h3>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    {pickLocalized(faq.answer, faq.answerKn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Contact CTA */}
      <section className="section section-alt">
        <div className="container">
          <div className="card" style={{ background: 'var(--navy-900)', color: '#ffffff', padding: '2rem' }}>
            <h2 style={{ color: '#ffffff', marginBottom: '0.5rem' }}>{t.home.contactSectionTitle}</h2>
            <p style={{ color: '#dbeafe', maxWidth: '680px', marginTop: 0 }}>{t.home.contactSectionBody}</p>
            <div>
              <Link to="/contact" className="btn btn-teal">
                {t.home.goToContact}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
