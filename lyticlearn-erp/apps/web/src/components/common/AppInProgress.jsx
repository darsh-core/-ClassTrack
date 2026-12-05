import React from 'react';
import { useNavigate } from 'react-router-dom';
import './AppInProgress.css';

const STEPS = [
  { key: 'select', label: 'PLANNED', state: 'done' },
  { key: 'progress', label: 'IN PROGRESS', state: 'active' },
  { key: 'review', label: 'REVIEW', state: 'pending' },
  { key: 'live', label: 'READY', state: 'pending' },
];

export default function AppInProgress({ featureName = 'This Module' }) {
  const navigate = useNavigate();

  return (
    <section className="aip-stage" aria-labelledby="aip-heading">
      <div className="aip-backdrop" aria-hidden="true">
        <span className="aip-diamond aip-diamond--green" />
        <span className="aip-diamond aip-diamond--gold" />
        <span className="aip-diamond aip-diamond--pink" />
      </div>

      <div className="aip-card-stack">
        <article className="aip-card">
          <hgroup className="aip-header">
            <span className="aip-badge">{featureName}</span>
            <h1 id="aip-heading" className="aip-title">
              APP IN PROGRESS
            </h1>
            <p className="aip-subtitle">
              {featureName} is currently in progress for this trial release. Core academic modules remain active.
            </p>
          </hgroup>

          <ol className="aip-stepper" aria-label="Module rollout progress">
            {STEPS.map((step) => (
              <li
                key={step.key}
                className={`aip-step aip-step--${step.state}`}
                aria-current={step.state === 'active' ? 'step' : undefined}
              >
                <span className="aip-node" aria-hidden="true">
                  {step.state === 'done' && (
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {step.state === 'active' && <span className="aip-active-dot" />}
                  {step.state === 'pending' && <span className="aip-pending-dot" />}
                </span>
                <span className="aip-step-label">{step.label}</span>
              </li>
            ))}
          </ol>

          <footer className="aip-footer">
            <button
              type="button"
              className="aip-back-btn"
              onClick={() => navigate('/dashboard')}
            >
              Back to Dashboard
            </button>
          </footer>
        </article>
      </div>
    </section>
  );
}
