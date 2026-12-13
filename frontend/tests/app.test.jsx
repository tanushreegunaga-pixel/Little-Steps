import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { Header } from '../src/components/Header.jsx';
import { OpportunityCard } from '../src/components/OpportunityCard.jsx';
import { EligibilityCheckerPage } from '../src/pages/EligibilityCheckerPage.jsx';
import { AuthPage } from '../src/pages/AuthPage.jsx';

beforeEach(() => {
  if (typeof window !== 'undefined' && typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

describe('Little Steps Frontend UI & Bilingual Switcher', () => {
  it('switches navigation and brand tagline between English and Kannada', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <Header />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(screen.getByText('Government Scholarships')).toBeInTheDocument();
    const langBtn = screen.getByRole('button', { name: /Switch to Kannada/i });
    fireEvent.click(langBtn);
    expect(screen.getByText('ಸರ್ಕಾರಿ ವಿದ್ಯಾರ್ಥಿವೇತನ')).toBeInTheDocument();
  });

  it('renders OpportunityCard with verification badge, classes 1-7, and Kannada title when toggled', () => {
    const sampleOpp = {
      id: 'gov-sch-ka-ssp-sc-st',
      type: 'government_scholarship',
      title: 'Karnataka SSP Pre-Matric Scholarship',
      titleKn: 'ಕರ್ನಾಟಕ SSP ಪೂರ್ವ-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿವೇತನ',
      description: 'Pre-matric scholarship for Karnataka students.',
      descriptionKn: 'ಕರ್ನಾಟಕ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೂರ್ವ-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿವೇತನ.',
      provider: 'Government of Karnataka (SSP)',
      eligibleClasses: [1, 2, 3, 4, 5, 6, 7],
      stateCoverage: ['Karnataka'],
      benefits: 'DBT Scholarship',
      benefitsKn: 'DBT ವಿದ್ಯಾರ್ಥಿವೇತನ',
      officialUrl: 'https://ssp.karnataka.gov.in',
      verificationStatus: 'Verified',
      lastVerifiedDate: '2026-12-13',
    };

    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <Header />
            <OpportunityCard opportunity={sampleOpp} />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(screen.getByText('Karnataka SSP Pre-Matric Scholarship')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText(/Classes 1, 2, 3, 4, 5, 6, 7/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Switch to Kannada/i }));
    expect(screen.getByText('ಕರ್ನಾಟಕ SSP ಪೂರ್ವ-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿವೇತನ')).toBeInTheDocument();
  });

  it('restricts EligibilityCheckerPage class options strictly to Classes 1-7 and displays disclaimer', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <EligibilityCheckerPage />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    const classSelect = screen.getByLabelText(/Student’s Class \(1–7\)/i);
    const options = Array.from(classSelect.querySelectorAll('option')).map((o) => o.value);
    expect(options).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(screen.getByText(/Preliminary guidance only/i)).toBeInTheDocument();
  });

  it('shows clear Firebase setup notice on AuthPage when Firebase env vars are not yet configured', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <AuthPage />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    expect(screen.getByText(/Parent & Guardian Login/i)).toBeInTheDocument();
    expect(screen.getByText(/Firebase Web configuration is not set yet/i)).toBeInTheDocument();
  });
});
