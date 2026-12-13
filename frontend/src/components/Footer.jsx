import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
              <Logo size={36} />
              <div>
                <div style={{ fontWeight: 800, color: '#ffffff' }}>{t.brandName}</div>
                <div style={{ fontSize: '0.8rem', color: '#99f6e4' }}>{t.tagline}</div>
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', margin: 0 }}>{t.footer.mission}</p>
          </div>

          <div>
            <h4>{t.nav.govScholarships} &amp; {t.nav.govSchemes}</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.4rem' }}>
              <li><Link to="/government-scholarships">{t.nav.govScholarships}</Link></li>
              <li><Link to="/private-scholarships">{t.nav.privateScholarships}</Link></li>
              <li><Link to="/government-schemes">{t.nav.govSchemes}</Link></li>
              <li><Link to="/eligibility-checker">{t.nav.eligibility}</Link></li>
            </ul>
          </div>

          <div>
            <h4>Platform</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.4rem' }}>
              <li><Link to="/how-it-works">{t.nav.howItWorks}</Link></li>
              <li><Link to="/about">{t.nav.about}</Link></li>
              <li><Link to="/contact">{t.nav.contact}</Link></li>
              <li><Link to="/privacy">{t.common.privacyPolicy}</Link></li>
              <li><Link to="/terms">{t.common.termsOfUse}</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>{t.footer.copyright}</span>
          <span>{t.footer.disclaimer}</span>
        </div>
      </div>
    </footer>
  );
}
