import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  completePasswordReset,
  loginParent,
  registerParent,
  requestPasswordReset,
} from '../config/firebase.js';
import { api } from '../services/api.js';

export function AuthPage() {
  const { t } = useLanguage();
  const { isFirebaseConfigured, refreshTokenAndProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode') || '';

  const [mode, setMode] = useState(
    searchParams.get('mode') === 'resetPassword' && oobCode ? 'reset' : 'login'
  ); // 'login' | 'register' | 'forgot' | 'reset'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'reset') {
      if (password.length < 6) {
        setError(t.auth.validationPassword);
        return;
      }
      if (password !== confirmPassword) {
        setError(t.auth.validationMatch);
        return;
      }
      try {
        setLoading(true);
        await completePasswordReset(oobCode, password);
        setSuccess('Your password has been reset. You may now sign in.');
        setMode('login');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email.includes('@')) {
      setError(t.auth.validationEmail);
      return;
    }

    if (mode === 'forgot') {
      try {
        setLoading(true);
        await requestPasswordReset(email.trim());
        setSuccess(t.auth.resetSent);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (password.length < 6) {
      setError(t.auth.validationPassword);
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError(t.auth.validationName);
        return;
      }
      if (password !== confirmPassword) {
        setError(t.auth.validationMatch);
        return;
      }
    }

    try {
      setLoading(true);
      if (mode === 'register') {
        const user = await registerParent({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
        });
        const idToken = await user.getIdToken();
        await api.updateMyProfile({ fullName: fullName.trim(), preferredLanguage: 'en' }, idToken);
      } else {
        await loginParent({ email: email.trim(), password });
      }
      await refreshTokenAndProfile().catch(() => {});
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: '520px' }}>
      <div className="card" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--teal-700)', fontWeight: 700 }}>
          <ShieldCheck size={18} />
          <span>{t.scopeBadge}</span>
        </div>

        <h1 style={{ marginBottom: '0.25rem', fontSize: '1.6rem' }}>
          {mode === 'register'
            ? t.auth.registerTitle
            : mode === 'forgot'
              ? t.auth.forgotTitle
              : t.auth.loginTitle}
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>{t.auth.subtitle}</p>

        {!isFirebaseConfigured ? (
          <div className="alert alert-warn">
            <AlertTriangle size={18} />
            <span>{t.auth.firebaseNotReady}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          {mode === 'register' ? (
            <div className="form-field">
              <label htmlFor="auth-name">{t.auth.fullName}</label>
              <input
                id="auth-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          ) : null}

          {mode !== 'forgot' && mode !== 'reset' ? (
            <div className="form-field">
              <label htmlFor="auth-email">{t.auth.email}</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          ) : mode === 'forgot' ? (
            <div className="form-field">
              <label htmlFor="auth-email">{t.auth.email}</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          ) : null}

          {mode !== 'forgot' ? (
            <div className="form-field">
              <label htmlFor="auth-password">{t.auth.password}</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          ) : null}

          {mode === 'register' || mode === 'reset' ? (
            <div className="form-field">
              <label htmlFor="auth-confirm">{t.auth.confirmPassword}</label>
              <input
                id="auth-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          ) : null}

          {error ? <div className="alert alert-danger">{error}</div> : null}
          {success ? <div className="alert alert-success">{success}</div> : null}

          <button type="submit" className="btn btn-primary" disabled={loading || !isFirebaseConfigured}>
            {loading
              ? t.common.loading
              : mode === 'register'
                ? t.auth.registerBtn
                : mode === 'forgot'
                  ? t.auth.sendResetBtn
                  : t.auth.loginBtn}
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.5rem' }}>
          {mode === 'login' ? (
            <>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setSuccess('');
                }}
              >
                {t.auth.forgotLink}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
              >
                {t.auth.switchToRegister}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
            >
              {mode === 'forgot' ? t.auth.backToLogin : t.auth.switchToLogin}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
