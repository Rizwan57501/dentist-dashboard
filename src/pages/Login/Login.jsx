import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import clinicPhoto from '../../assets/dental-clinic-login.jpg';
import { useAuth } from '../../context/useAuth';
import { DEMO_ADMIN_ACCOUNT } from '../../data/authData';
import { getDemoPassword } from '../../utils/authStorage';
import { isValidEmail } from '../../utils/storage';
import './Login.css';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const intendedPath = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');

  const demoPassword = getDemoPassword();

  const handleFillDemo = () => {
    setEmail(DEMO_ADMIN_ACCOUNT.email);
    setPassword(demoPassword);
    setErrors({});
    setAuthError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setAuthError('');

    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    const result = login(email, password, rememberMe);
    setIsSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error);
      return;
    }

    navigate(intendedPath, { replace: true });
  };

  return (
    <div className="login-page">
      {/* Left: Dental Clinic Photo + Floating Care Card */}
      <section className="login-photo-panel" aria-label="DentaCare Clinic Showcase">
        <img
          src={clinicPhoto}
          alt="Modern sunlit DentaCare dental clinic treatment room"
          className="login-photo-img"
        />
        <div className="login-photo-overlay" aria-hidden="true" />

        <div className="login-floating-card">
          <div className="login-floating-title">Advanced Patient Care</div>
          <p className="login-floating-desc">
            Streamlined scheduling, clinical workflows, and billing built for modern dental practices.
          </p>
          <div className="login-floating-stats">
            <div>
              <div className="login-stat-val">1000+</div>
              <div className="login-stat-lbl">Patients</div>
            </div>
            <div>
              <div className="login-stat-val">24/7</div>
              <div className="login-stat-lbl">Support</div>
            </div>
            <div>
              <div className="login-stat-val">100%</div>
              <div className="login-stat-lbl">Secure</div>
            </div>
          </div>
        </div>
      </section>

      {/* Right: Clean White Login Panel */}
      <main className="login-form-panel">
        <div className="login-form-container">
          <div className="login-logo-row">
            <div className="login-logo-badge" aria-hidden="true">
              <svg
                width="20"
                height="20"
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
            <span className="login-logo-text">DentaCare</span>
          </div>

          <div className="login-card">
            <div className="login-card-head">
              <h1 className="login-title">Welcome Back</h1>
              <p className="login-subtitle">Sign in to your DentaCare dashboard</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {authError && (
                <div className="auth-alert error" role="alert">
                  {authError}
                </div>
              )}

              <div className="auth-field">
                <label className="auth-label" htmlFor="login-email">
                  Email Address
                </label>
                <div className="auth-input-wrap">
                  <FiMail className="auth-input-icon" size={15} aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className={`login-input${errors.email ? ' error' : ''}`}
                    placeholder="sarah.kim@dentacare.example"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {errors.email && <span className="auth-error-text">{errors.email}</span>}
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="login-password">
                  Password
                </label>
                <div className="auth-input-wrap">
                  <FiLock className="auth-input-icon" size={15} aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className={`login-input${errors.password ? ' error' : ''}`}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-pw-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                  </button>
                </div>
                {errors.password && <span className="auth-error-text">{errors.password}</span>}
              </div>

              <div className="auth-row-between">
                <label className="auth-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember Me</span>
                </label>

                <Link to="/forgot-password" className="login-link">
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="login-demo-hint">
              <div className="login-demo-top">
                <span>Demo Account</span>
                <button type="button" className="login-demo-btn" onClick={handleFillDemo}>
                  Fill Credentials
                </button>
              </div>
              <div>
                Email: <code>{DEMO_ADMIN_ACCOUNT.email}</code>
              </div>
              <div>
                Password: <code>{demoPassword}</code>
              </div>
            </div>
          </div>

          <p className="login-footer-text">
            DentaCare Dental Clinic Portal · Frontend Demo (LocalStorage)
          </p>
        </div>
      </main>
    </div>
  );
}
