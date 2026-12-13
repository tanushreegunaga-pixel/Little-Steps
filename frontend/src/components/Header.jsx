import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Globe, Shield, LayoutDashboard, LogOut } from 'lucide-react';
import { Logo } from './Logo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function Header() {
  const { t, toggleLanguage } = useLanguage();
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="top-scope-bar">
        <div className="container top-scope-inner">
          <span>{t.scopeBadge}</span>
          <span>{t.tagline}</span>
        </div>
      </div>
      <div className="container nav-bar" style={{ position: 'relative' }}>
        <Link to="/" className="brand-link" onClick={closeMenu}>
          <Logo size={40} />
          <span className="brand-text-wrap">
            <span className="brand-name">{t.brandName}</span>
            <span className="brand-tagline">{t.tagline}</span>
          </span>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            {t.nav.home}
          </NavLink>
          <NavLink to="/government-scholarships" className="nav-link" onClick={closeMenu}>
            {t.nav.govScholarships}
          </NavLink>
          <NavLink to="/private-scholarships" className="nav-link" onClick={closeMenu}>
            {t.nav.privateScholarships}
          </NavLink>
          <NavLink to="/government-schemes" className="nav-link" onClick={closeMenu}>
            {t.nav.govSchemes}
          </NavLink>
          <NavLink to="/eligibility-checker" className="nav-link" onClick={closeMenu}>
            {t.nav.eligibility}
          </NavLink>
          <NavLink to="/how-it-works" className="nav-link" onClick={closeMenu}>
            {t.nav.howItWorks}
          </NavLink>
          <NavLink to="/about" className="nav-link" onClick={closeMenu}>
            {t.nav.about}
          </NavLink>
          <NavLink to="/contact" className="nav-link" onClick={closeMenu}>
            {t.nav.contact}
          </NavLink>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={toggleLanguage}
            title={t.nav.languageSwitchTitle}
            aria-label={t.nav.languageSwitchTitle}
          >
            <Globe size={15} />
            <span>{t.nav.languageLabel}</span>
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="btn btn-teal btn-sm" onClick={closeMenu}>
                <LayoutDashboard size={15} />
                <span>{t.nav.dashboard}</span>
              </Link>
              {isAdmin ? (
                <Link to="/admin" className="btn btn-primary btn-sm" onClick={closeMenu}>
                  <Shield size={15} />
                  <span>{t.nav.admin}</span>
                </Link>
              ) : null}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
                title={t.nav.logout}
              >
                <LogOut size={15} />
                <span>{t.nav.logout}</span>
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm" onClick={closeMenu}>
              {t.nav.loginRegister}
            </Link>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
