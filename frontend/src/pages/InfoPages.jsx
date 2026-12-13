import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { api } from '../services/api.js';

export function HowItWorksPage() {
  const { t } = useLanguage();
  return (
    <div className="container section">
      <h1>{t.home.howItWorksTitle}</h1>
      <div className="grid grid-2" style={{ marginTop: '1.25rem' }}>
        {t.home.howSteps.map((step) => (
          <div key={step.title} className="card">
            <h3>{step.title}</h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{step.desc}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/eligibility-checker" className="btn btn-teal">
          {t.home.checkEligibilityBtn}
        </Link>
        <Link to="/government-scholarships" className="btn btn-primary">
          {t.home.exploreGovScholarships}
        </Link>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { t, pickLocalized } = useLanguage();
  const [content, setContent] = useState(null);

  useEffect(() => {
    api
      .getSiteContent()
      .then((res) => setContent(res.content))
      .catch(() => {});
  }, []);

  return (
    <div className="container section">
      <h1>{t.nav.about}</h1>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>{t.brandName} — {t.tagline}</h3>
        <p style={{ margin: 0 }}>
          {content
            ? pickLocalized(content.aboutMission, content.aboutMissionKn)
            : t.footer.mission}
        </p>
      </div>
      <div className="grid grid-2">
        {t.home.whyChooseItems.map((item) => (
          <div key={item.title} className="card">
            <h4>{item.title}</h4>
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { t } = useLanguage();
  const [content, setContent] = useState(null);

  useEffect(() => {
    api
      .getSiteContent()
      .then((res) => setContent(res.content))
      .catch(() => {});
  }, []);

  return (
    <div className="container section" style={{ maxWidth: '760px' }}>
      <h1>{t.nav.contact}</h1>
      <div className="card">
        <p>
          <strong>Support Email:</strong>{' '}
          <a href={`mailto:${content?.contactEmail || 'support@littlesteps.org.in'}`}>
            {content?.contactEmail || 'support@littlesteps.org.in'}
          </a>
        </p>
        <p className="alert alert-info" style={{ margin: 0 }}>
          {content?.contactHelplineNote ||
            'Little Steps never charges application fees and never asks for Aadhaar numbers, OTPs, or banking passwords.'}
        </p>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
          For official scholarship queries, always contact the official government portal helpline
          listed on the scholarship guide page (e.g., Karnataka Labour Helpline 155214, NSP
          Helpdesk on scholarships.gov.in).
        </p>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  const { t } = useLanguage();
  return (
    <div className="container section" style={{ maxWidth: '860px' }}>
      <h1>{t.common.privacyPolicy}</h1>
      <div className="card">
        <h3>Child Privacy &amp; Minimal Data Collection</h3>
        <p>
          Little Steps is built exclusively for parents and guardians of students in Classes 1 to 7.
          Children do not create accounts independently.
        </p>
        <ul>
          <li>We collect only minimal profile fields required for preliminary eligibility checks (display name, class 1–7, state, district, school type).</li>
          <li>We explicitly reject Aadhaar numbers, OTPs, bank account passwords, and unnecessary identity uploads.</li>
          <li>Every child profile, saved scholarship, checklist, and application tracker entry is strictly isolated to the authenticated parent account.</li>
          <li>Parents may edit or permanently delete child profiles or their entire parent account at any time from the Parent Dashboard.</li>
        </ul>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { t } = useLanguage();
  return (
    <div className="container section" style={{ maxWidth: '860px' }}>
      <h1>{t.common.termsOfUse}</h1>
      <div className="card">
        <h3>Platform Scope &amp; Eligibility Disclaimer</h3>
        <ul>
          <li>Little Steps provides informational discovery, preliminary eligibility guidance, document checklists, and manual tracking tools for Classes 1–7.</li>
          <li>Final eligibility, verification, and scholarship disbursement are determined exclusively by the respective government department or private provider.</li>
          <li>Application tracker statuses are updated manually by parents and do not automatically sync with external government portals.</li>
        </ul>
      </div>
    </div>
  );
}
