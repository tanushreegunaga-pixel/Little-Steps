import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, ExternalLink, BookOpen } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { VerificationBadge } from './VerificationBadge.jsx';

export function OpportunityCard({ opportunity, isSaved, onToggleSave, saving }) {
  const { t, pickLocalized } = useLanguage();

  const title = pickLocalized(opportunity.title, opportunity.titleKn);
  const desc = pickLocalized(opportunity.description, opportunity.descriptionKn);
  const benefits = pickLocalized(opportunity.benefits, opportunity.benefitsKn);

  const typeBadge =
    opportunity.type === 'private_scholarship'
      ? { label: t.directory.distinctionPrivate, cls: 'badge-private' }
      : opportunity.type === 'government_scheme'
        ? { label: t.directory.distinctionScheme, cls: 'badge-scheme' }
        : { label: t.directory.distinctionGov, cls: 'badge-gov' };

  return (
    <article className="card card-hover">
      <div className="badge-row">
        <span className={`badge ${typeBadge.cls}`}>{typeBadge.label}</span>
        <VerificationBadge status={opportunity.verificationStatus} />
      </div>

      <h3 style={{ marginBottom: 0, fontSize: '1.08rem' }}>
        <Link to={`/opportunity/${opportunity.type}/${opportunity.id}`} style={{ color: 'inherit' }}>
          {title}
        </Link>
      </h3>

      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
        {desc.length > 175 ? `${desc.slice(0, 175)}...` : desc}
      </p>

      <div className="meta-list">
        <div>
          <strong>{t.directory.providerLabel}:</strong> {opportunity.provider}
        </div>
        <div>
          <strong>{t.directory.classesLabel}:</strong>{' '}
          {Array.isArray(opportunity.eligibleClasses)
            ? `Classes ${opportunity.eligibleClasses.join(', ')}`
            : 'Classes 1–7'}
        </div>
        <div>
          <strong>{t.directory.coverageLabel}:</strong>{' '}
          {Array.isArray(opportunity.stateCoverage) ? opportunity.stateCoverage.join(', ') : 'India'}
        </div>
        <div>
          <strong>{t.directory.benefitsLabel}:</strong> {benefits}
        </div>
        {opportunity.deadlineNote || opportunity.deadline ? (
          <div>
            <strong>{t.directory.deadlineLabel}:</strong>{' '}
            {opportunity.deadline || opportunity.deadlineNote}
          </div>
        ) : null}
        <div>
          <strong>{t.directory.lastVerifiedLabel}:</strong> {opportunity.lastVerifiedDate}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.5rem' }}>
        <Link
          to={`/opportunity/${opportunity.type}/${opportunity.id}`}
          className="btn btn-primary btn-sm"
        >
          <BookOpen size={15} /> {t.directory.viewGuideBtn}
        </Link>

        {onToggleSave ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onToggleSave(opportunity)}
            disabled={saving}
          >
            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
            {isSaved ? t.directory.savedBtn : t.directory.saveBtn}
          </button>
        ) : null}

        <a
          href={opportunity.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline btn-sm"
        >
          <ExternalLink size={15} /> {t.directory.officialSiteBtn}
        </a>
      </div>
    </article>
  );
}
