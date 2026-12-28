import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiSearch,
  FiCompass,
  FiUsers,
  FiCalendar,
  FiFileText,
  FiChevronDown,
  FiChevronUp,
  FiArrowRight,
  FiSend,
} from 'react-icons/fi';
import {
  HELP_CATEGORIES,
  GETTING_STARTED_STEPS,
  FAQ_ITEMS,
  USER_GUIDES,
  HELP_ARTICLES,
  SUPPORT_CATEGORIES,
} from '../../data/helpData';
import { isValidEmail } from '../../utils/storage';
import '../../styles/management.css';
import './HelpCenter.css';

const CATEGORY_ICONS = {
  'getting-started':         FiCompass,
  'patients-doctors':        FiUsers,
  'appointments-treatments': FiCalendar,
  'billing-inventory':       FiFileText,
};

const EMPTY_SUPPORT = {
  name: '',
  email: '',
  subject: '',
  category: SUPPORT_CATEGORIES[0],
  message: '',
};

export default function HelpCenter() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState(FAQ_ITEMS[0].id);

  // Contact Support demo form
  const [supportForm, setSupportForm] = useState(EMPTY_SUPPORT);
  const [supportErrors, setSupportErrors] = useState({});
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  const matchingArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return HELP_ARTICLES.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleArticleSelect = (art) => {
    if (art.targetId === 'section-faq') {
      setOpenFaqId(art.id);
    }
    scrollToSection(art.targetId);
  };

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    setSupportSubmitted(false);
    const errs = {};
    if (!supportForm.name.trim()) errs.name = 'Name is required.';
    if (!supportForm.email.trim()) {
      errs.email = 'Email is required.';
    } else if (!isValidEmail(supportForm.email)) {
      errs.email = 'Enter a valid email address.';
    }
    if (!supportForm.subject.trim()) errs.subject = 'Subject is required.';
    if (!supportForm.message.trim()) errs.message = 'Message is required.';

    setSupportErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSupportForm(EMPTY_SUPPORT);
    setSupportSubmitted(true);
  };

  return (
    <div className="mgmt-page">
      {/* A. Help Center Overview */}
      <div className="card help-hero">
        <div className="help-hero-top">
          <div>
            <h1 className="mgmt-title">Help Center</h1>
            <p className="mgmt-subtitle">
              Guides, FAQs, and clinic workflow documentation for DentaCare Dental Clinic.
            </p>
          </div>
        </div>

        <div className="help-search-wrap">
          <div className="mgmt-search">
            <FiSearch className="mgmt-search-icon" size={15} />
            <input
              type="text"
              className="mgmt-search-input"
              placeholder="Search help articles, FAQs, or module guides..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search help articles"
            />
          </div>
        </div>

        {searchQuery.trim() !== '' && (
          <div className="help-search-results" aria-live="polite">
            {matchingArticles.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                No help articles matched "{searchQuery}".
              </div>
            ) : (
              matchingArticles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  className="help-search-item"
                  onClick={() => handleArticleSelect(art)}
                >
                  <div>
                    <div className="help-search-item-title">{art.title}</div>
                    <div className="help-search-item-desc">{art.summary}</div>
                  </div>
                  <span className="mgmt-status teal">{art.category}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Quick-Access Category Cards */}
      <div className="help-cat-grid">
        {HELP_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || FiCompass;
          return (
            <button
              key={cat.id}
              type="button"
              className="card help-cat-card"
              onClick={() => scrollToSection(cat.targetId)}
            >
              <div className="help-cat-icon" aria-hidden="true">
                <Icon />
              </div>
              <div className="help-cat-title">{cat.title}</div>
              <div className="help-cat-desc">{cat.description}</div>
            </button>
          );
        })}
      </div>

      {/* E. Getting Started */}
      <section id="section-getting-started" className="help-section" aria-labelledby="gs-heading">
        <div className="help-section-head">
          <h2 id="gs-heading" className="help-section-title">Getting Started</h2>
          <p className="help-section-sub">
            Recommended onboarding steps for a new clinic administrator.
          </p>
        </div>

        <div className="help-onboarding-grid">
          {GETTING_STARTED_STEPS.map((item) => (
            <div key={item.step} className="card help-step-card">
              <div>
                <div className="help-step-num">{item.step}</div>
                <div className="help-step-title">{item.title}</div>
                <p className="help-step-detail">{item.detail}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate(item.route)}
              >
                {item.actionLabel} <FiArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* B. Frequently Asked Questions */}
      <section id="section-faq" className="help-section" aria-labelledby="faq-heading">
        <div className="help-section-head">
          <h2 id="faq-heading" className="help-section-title">Frequently Asked Questions</h2>
          <p className="help-section-sub">
            Click or press Enter on any question to view detailed answers.
          </p>
        </div>

        <div className="card help-faq-card">
          {FAQ_ITEMS.map((faq, idx) => {
            const isOpen = openFaqId === faq.id;
            const buttonId = `${faq.id}-btn`;
            const panelId = `${faq.id}-panel`;

            const handleFaqKeyDown = (e) => {
              let nextIndex = null;
              if (e.key === 'ArrowDown') nextIndex = (idx + 1) % FAQ_ITEMS.length;
              else if (e.key === 'ArrowUp') nextIndex = (idx - 1 + FAQ_ITEMS.length) % FAQ_ITEMS.length;
              else if (e.key === 'Home') nextIndex = 0;
              else if (e.key === 'End') nextIndex = FAQ_ITEMS.length - 1;

              if (nextIndex !== null) {
                e.preventDefault();
                const nextBtn = document.getElementById(`${FAQ_ITEMS[nextIndex].id}-btn`);
                nextBtn?.focus();
              }
            };

            return (
              <div key={faq.id} className="help-faq-item">
                <button
                  id={buttonId}
                  type="button"
                  className="help-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  onKeyDown={handleFaqKeyDown}
                >
                  <span className="help-faq-q">
                    <span className="mgmt-status teal">{faq.category}</span>
                    <span>{faq.question}</span>
                  </span>
                  {isOpen ? (
                    <FiChevronUp size={16} aria-hidden="true" />
                  ) : (
                    <FiChevronDown size={16} aria-hidden="true" />
                  )}
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="help-faq-answer"
                >
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* C. User Guide */}
      <section id="section-user-guide" className="help-section" aria-labelledby="guide-heading">
        <div className="help-section-head">
          <h2 id="guide-heading" className="help-section-title">User Guide</h2>
          <p className="help-section-sub">
            Step-by-step instructions for every DentaCare module.
          </p>
        </div>

        <div className="help-guide-grid">
          {USER_GUIDES.map((guide) => (
            <div key={guide.id} className="card help-guide-card">
              <div className="help-guide-top">
                <h3 className="help-guide-title">{guide.module}</h3>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => navigate(guide.route)}
                >
                  Open <FiArrowRight size={13} />
                </button>
              </div>
              <ol className="help-guide-steps">
                {guide.steps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* D. Contact Support */}
      <section id="section-support" className="help-section" aria-labelledby="support-heading">
        <div className="help-section-head">
          <h2 id="support-heading" className="help-section-title">Contact Support</h2>
          <p className="help-section-sub">
            Submit a demo support inquiry (validated locally with no external backend).
          </p>
        </div>

        <div className="card help-support-card">
          {supportSubmitted && (
            <div className="help-support-banner" role="status">
              Your support inquiry has been validated in this demo interface. No external email or backend request was sent.
            </div>
          )}

          <form onSubmit={handleSupportSubmit} noValidate>
            <div className="mgmt-form-grid">
              <div className="mgmt-form-field">
                <label className="mgmt-form-label" htmlFor="sup-req-name">Name *</label>
                <input
                  id="sup-req-name"
                  type="text"
                  className={`mgmt-form-input${supportErrors.name ? ' error' : ''}`}
                  value={supportForm.name}
                  onChange={(e) => setSupportForm({ ...supportForm, name: e.target.value })}
                  placeholder="Dr. Sarah Kim"
                />
                {supportErrors.name && <span className="mgmt-form-error">{supportErrors.name}</span>}
              </div>

              <div className="mgmt-form-field">
                <label className="mgmt-form-label" htmlFor="sup-req-email">Email *</label>
                <input
                  id="sup-req-email"
                  type="email"
                  className={`mgmt-form-input${supportErrors.email ? ' error' : ''}`}
                  value={supportForm.email}
                  onChange={(e) => setSupportForm({ ...supportForm, email: e.target.value })}
                  placeholder="admin@dentacare.example"
                />
                {supportErrors.email && <span className="mgmt-form-error">{supportErrors.email}</span>}
              </div>

              <div className="mgmt-form-field">
                <label className="mgmt-form-label" htmlFor="sup-req-subject">Subject *</label>
                <input
                  id="sup-req-subject"
                  type="text"
                  className={`mgmt-form-input${supportErrors.subject ? ' error' : ''}`}
                  value={supportForm.subject}
                  onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })}
                  placeholder="Brief summary of your question"
                />
                {supportErrors.subject && <span className="mgmt-form-error">{supportErrors.subject}</span>}
              </div>

              <div className="mgmt-form-field">
                <label className="mgmt-form-label" htmlFor="sup-req-cat">Category</label>
                <select
                  id="sup-req-cat"
                  className="mgmt-form-select"
                  value={supportForm.category}
                  onChange={(e) => setSupportForm({ ...supportForm, category: e.target.value })}
                >
                  {SUPPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="mgmt-form-field full">
                <label className="mgmt-form-label" htmlFor="sup-req-msg">Message *</label>
                <textarea
                  id="sup-req-msg"
                  rows={4}
                  className={`mgmt-form-textarea${supportErrors.message ? ' error' : ''}`}
                  value={supportForm.message}
                  onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })}
                  placeholder="Describe your question or workflow issue..."
                />
                {supportErrors.message && <span className="mgmt-form-error">{supportErrors.message}</span>}
              </div>
            </div>

            <div className="mgmt-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSupportForm(EMPTY_SUPPORT);
                  setSupportErrors({});
                  setSupportSubmitted(false);
                }}
              >
                Clear
              </button>
              <button type="submit" className="btn btn-primary">
                <FiSend size={14} /> Submit Request
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
