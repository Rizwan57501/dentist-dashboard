import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiLock, FiArrowLeft, FiEye, FiEyeOff } from 'react-icons/fi';
import { DEMO_ADMIN_ACCOUNT } from '../../data/authData';
import { setDemoPassword } from '../../utils/authStorage';
import { isValidEmail } from '../../utils/storage';
import '../Login/Login.css';

export default function ForgotPassword() {
  const [step, setStep] = useState('verify'); // verify | reset | done
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');

  const handleVerifyEmail = (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (email.trim().toLowerCase() !== DEMO_ADMIN_ACCOUNT.email.toLowerCase()) {
      setError(
        `No matching demo account found. Use ${DEMO_ADMIN_ACCOUNT.email} for this frontend demo.`
      );
      return;
    }
    setStep('reset');
  };

  const handleResetPassword = (e) => {
    e.preventDefault();
    setError('');
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setDemoPassword(newPassword);
    setStep('done');
  };

  return (
    <div className="auth-page">
      {/* Left Branding Panel */}
      <section className="auth-brand-panel" aria-label="DentaCare Password Recovery">
        <div className="auth-brand-top">
          <div className="auth-logo-mark" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 3C4.8 3 3 4.8 3 7c0 2.5 1.2 4.3 2 6.8.7 2.2 1.2 5.2 2.8 5.2 1.1 0 1.6-1.8 2.2-3.4.4-1 1.6-1 2 0 .6 1.6 1.1 3.4 2.2 3.4 1.6 0 2.1-3 2.8-5.2.8-2.5 2-4.3 2-6.8 0-2.2-1.8-4-4-4-1.3 0-2.4.6-3 1.4C11.4 3.6 10.3 3 9 3H7z" />
            </svg>
          </div>
          <div>
            <div className="auth-brand-title">DentaCare</div>
            <div className="auth-brand-sub">Demo Password Recovery</div>
          </div>
        </div>

        <div className="auth-visual">
          <h2 className="auth-visual-heading">Local Demo Password Recovery</h2>
          <p className="auth-visual-copy">
            Verify the demo administrator email to update the local demo password in your browser without sending any external email.
          </p>
        </div>

        <div className="auth-brand-footer">
          <span>Frontend demonstration only · No clinic records are modified</span>
        </div>
      </section>

      {/* Right Recovery Form */}
      <main className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-card-header">
            <h1 className="auth-card-title">Reset Demo Password</h1>
            <p className="auth-card-subtitle">
              {step === 'verify' && 'Enter your demo administrator email to continue.'}
              {step === 'reset' && `Updating local demo password for ${DEMO_ADMIN_ACCOUNT.email}.`}
              {step === 'done' && 'Your local demo password has been updated.'}
            </p>
          </div>

          {error && (
            <div className="auth-alert error" role="alert" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          {step === 'verify' && (
            <form className="auth-form" onSubmit={handleVerifyEmail} noValidate>
              <div className="auth-field">
                <label className="auth-label" htmlFor="fp-email">
                  Administrator Email
                </label>
                <div className="auth-input-wrap">
                  <FiMail className="auth-input-icon" size={16} aria-hidden="true" />
                  <input
                    id="fp-email"
                    type="email"
                    className="auth-input"
                    placeholder={DEMO_ADMIN_ACCOUNT.email}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                Verify Demo Account
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form className="auth-form" onSubmit={handleResetPassword} noValidate>
              <div className="auth-field">
                <label className="auth-label" htmlFor="fp-new-pw">
                  New Demo Password
                </label>
                <div className="auth-input-wrap">
                  <FiLock className="auth-input-icon" size={16} aria-hidden="true" />
                  <input
                    id="fp-new-pw"
                    type={showNew ? 'text' : 'password'}
                    className="auth-input"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? 'Hide password' : 'Show password'}
                  >
                    {showNew ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="fp-confirm-pw">
                  Confirm New Password
                </label>
                <div className="auth-input-wrap">
                  <FiLock className="auth-input-icon" size={16} aria-hidden="true" />
                  <input
                    id="fp-confirm-pw"
                    type="password"
                    className="auth-input"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary auth-submit-btn">
                Update Demo Password
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="auth-form">
              <div className="auth-alert success" role="status">
                Demo password updated locally in browser storage. No real email was sent, and no clinic records were modified.
              </div>
              <Link to="/login" className="btn btn-primary auth-submit-btn" style={{ textDecoration: 'none' }}>
                Return to Sign In
              </Link>
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <Link
              to="/login"
              className="auth-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <FiArrowLeft size={14} /> Back to Login
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
