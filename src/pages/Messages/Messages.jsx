import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiMessageSquare,
  FiMail,
  FiSend,
  FiCornerUpLeft,
  FiTrash2,
  FiCheck,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  initialMessages,
  CLINIC_CONTACTS,
  CURRENT_USER,
} from '../../data/messagesData';
import { useLocalStorageState } from '../../utils/storage';
import '../../styles/management.css';
import './Messages.css';

function formatNowLabel() {
  const time = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Today, ${time}`;
}

export default function Messages() {
  const [messages, setMessages] = useLocalStorageState(
    'dentacare_messages_v1',
    initialMessages
  );

  const [folder, setFolder] = useState('inbox');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(() => initialMessages[0]?.id || null);

  // Reply state
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');

  // Compose modal state
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeForm, setComposeForm] = useState({
    recipient: CLINIC_CONTACTS[0],
    subject: '',
    body: '',
  });
  const [composeErrors, setComposeErrors] = useState({});

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Overview KPIs
  const stats = useMemo(() => ({
    total: messages.length,
    unread: messages.filter((m) => !m.read).length,
    sent: messages.filter((m) => m.folder === 'sent').length,
  }), [messages]);

  // Filtered message list
  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      const matchesFolder =
        folder === 'inbox'
          ? m.folder === 'inbox'
          : folder === 'sent'
          ? m.folder === 'sent'
          : !m.read;
      const matchesSearch =
        !q ||
        m.subject.toLowerCase().includes(q) ||
        m.sender.toLowerCase().includes(q) ||
        m.recipient.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q);
      return matchesFolder && matchesSearch;
    });
  }, [messages, folder, search]);

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) || filteredMessages[0] || null,
    [messages, selectedId, filteredMessages]
  );

  const handleSelectMessage = (msg) => {
    setSelectedId(msg.id);
    setReplyOpen(false);
    setReplyText('');
    setReplyError('');
    if (!msg.read) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, read: true } : m))
      );
    }
  };

  const toggleReadStatus = (msg) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, read: !m.read } : m))
    );
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) {
      setReplyError('Please enter a reply message.');
      return;
    }
    const newReply = {
      id: `REP-${Date.now()}`,
      sender: CURRENT_USER,
      timestamp: formatNowLabel(),
      body: replyText.trim(),
    };
    setMessages((prev) =>
      prev.map((m) =>
        m.id === selectedMessage.id
          ? { ...m, read: true, replies: [...(m.replies || []), newReply] }
          : m
      )
    );
    setReplyText('');
    setReplyError('');
    setReplyOpen(false);
  };

  const openCompose = () => {
    setComposeForm({
      recipient: CLINIC_CONTACTS[0],
      subject: '',
      body: '',
    });
    setComposeErrors({});
    setComposeOpen(true);
  };

  const handleSendCompose = (e) => {
    e.preventDefault();
    const errs = {};
    if (!composeForm.recipient) errs.recipient = 'Recipient is required.';
    if (!composeForm.subject.trim()) errs.subject = 'Subject is required.';
    if (!composeForm.body.trim()) errs.body = 'Message content is required.';
    setComposeErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const newMsg = {
      id: `MSG-${Date.now()}`,
      folder: 'sent',
      sender: CURRENT_USER,
      recipient: composeForm.recipient,
      subject: composeForm.subject.trim(),
      body: composeForm.body.trim(),
      timestamp: formatNowLabel(),
      read: true,
      replies: [],
    };
    setMessages((prev) => [newMsg, ...prev]);
    setFolder('sent');
    setSelectedId(newMsg.id);
    setComposeOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Messages</h1>
          <p className="mgmt-subtitle">Manage communication within your dental clinic.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCompose}>
          <FiPlus size={16} /> Compose Message
        </button>
      </div>

      {/* Overview KPIs */}
      <div className="msg-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiMessageSquare />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Messages</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiMail />
          </div>
          <div>
            <div className="mgmt-stat-label">Unread Messages</div>
            <div className="mgmt-stat-value">{stats.unread}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiSend />
          </div>
          <div>
            <div className="mgmt-stat-label">Sent Messages</div>
            <div className="mgmt-stat-value">{stats.sent}</div>
          </div>
        </div>
      </div>

      {/* Two-Panel Messaging Shell */}
      <div className="card msg-shell">
        {/* Left Panel */}
        <div className="msg-list-panel">
          <div className="msg-tabs" role="tablist">
            {[
              { key: 'inbox', label: 'Inbox' },
              { key: 'sent', label: 'Sent' },
              { key: 'unread', label: `Unread (${stats.unread})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={folder === tab.key}
                className={`msg-tab${folder === tab.key ? ' active' : ''}`}
                onClick={() => setFolder(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="msg-search-wrap">
            <div className="mgmt-search" style={{ minWidth: 0 }}>
              <FiSearch className="mgmt-search-icon" size={14} />
              <input
                type="text"
                className="mgmt-search-input"
                placeholder="Search messages..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search messages"
              />
            </div>
          </div>

          <div className="msg-list">
            {filteredMessages.length === 0 ? (
              <div className="mgmt-empty">No messages in this view.</div>
            ) : (
              filteredMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  className={`msg-list-item${
                    selectedMessage?.id === msg.id ? ' selected' : ''
                  }${!msg.read ? ' unread' : ''}`}
                  onClick={() => handleSelectMessage(msg)}
                >
                  <div className="msg-list-item-top">
                    <span className="msg-list-sender">
                      {!msg.read && <span className="msg-unread-dot" aria-label="Unread" />}
                      {msg.folder === 'sent' ? `To: ${msg.recipient}` : msg.sender}
                    </span>
                    <span className="msg-list-time">{msg.timestamp}</span>
                  </div>
                  <div className="msg-list-subject">{msg.subject}</div>
                  <div className="msg-list-preview">{msg.body}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Panel */}
        <div className="msg-detail-panel">
          {!selectedMessage ? (
            <div className="msg-empty-detail">
              Select a message from the list to read its details.
            </div>
          ) : (
            <>
              <div className="msg-detail-header">
                <div>
                  <h2 className="msg-detail-subject">{selectedMessage.subject}</h2>
                  <div className="msg-detail-meta">
                    <span>
                      <strong>From:</strong> {selectedMessage.sender}
                    </span>
                    <span>
                      <strong>To:</strong> {selectedMessage.recipient} · {selectedMessage.timestamp}
                    </span>
                  </div>
                </div>

                <div className="msg-detail-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setReplyOpen((v) => !v)}
                  >
                    <FiCornerUpLeft size={14} /> Reply
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => toggleReadStatus(selectedMessage)}
                  >
                    <FiCheck size={14} />
                    {selectedMessage.read ? 'Mark Unread' : 'Mark Read'}
                  </button>
                  <button
                    type="button"
                    className="mgmt-action-btn danger"
                    title="Delete Message"
                    aria-label="Delete message"
                    onClick={() => setDeleteTarget(selectedMessage)}
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="msg-detail-body">
                <div className="msg-bubble">{selectedMessage.body}</div>

                {(selectedMessage.replies || []).map((rep) => (
                  <div key={rep.id} className="msg-reply-item">
                    <div className="msg-reply-meta">
                      <strong>{rep.sender}</strong>
                      <span>{rep.timestamp}</span>
                    </div>
                    <div style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                      {rep.body}
                    </div>
                  </div>
                ))}
              </div>

              {replyOpen && (
                <form className="msg-reply-box" onSubmit={handleSendReply}>
                  <textarea
                    rows={3}
                    className="mgmt-form-textarea"
                    placeholder={`Reply to ${selectedMessage.sender}...`}
                    value={replyText}
                    onChange={(e) => {
                      setReplyText(e.target.value);
                      setReplyError('');
                    }}
                  />
                  {replyError && <span className="mgmt-form-error">{replyError}</span>}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setReplyOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      <FiSend size={14} /> Send Reply
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compose Message Modal */}
      <Modal
        isOpen={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Compose Message"
        subtitle="Send an internal message to clinic staff or doctors"
        size="md"
      >
        <form onSubmit={handleSendCompose} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="cmp-recipient">Recipient *</label>
              <select
                id="cmp-recipient"
                className={`mgmt-form-select${composeErrors.recipient ? ' error' : ''}`}
                value={composeForm.recipient}
                onChange={(e) =>
                  setComposeForm({ ...composeForm, recipient: e.target.value })
                }
              >
                {CLINIC_CONTACTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {composeErrors.recipient && (
                <span className="mgmt-form-error">{composeErrors.recipient}</span>
              )}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="cmp-subject">Subject *</label>
              <input
                id="cmp-subject"
                type="text"
                className={`mgmt-form-input${composeErrors.subject ? ' error' : ''}`}
                value={composeForm.subject}
                onChange={(e) =>
                  setComposeForm({ ...composeForm, subject: e.target.value })
                }
                placeholder="e.g. Patient chart update"
              />
              {composeErrors.subject && (
                <span className="mgmt-form-error">{composeErrors.subject}</span>
              )}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="cmp-body">Message *</label>
              <textarea
                id="cmp-body"
                rows={4}
                className={`mgmt-form-textarea${composeErrors.body ? ' error' : ''}`}
                value={composeForm.body}
                onChange={(e) =>
                  setComposeForm({ ...composeForm, body: e.target.value })
                }
                placeholder="Write your message..."
              />
              {composeErrors.body && (
                <span className="mgmt-form-error">{composeErrors.body}</span>
              )}
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setComposeOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <FiSend size={14} /> Send Message
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Message"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to delete <strong>{deleteTarget?.subject}</strong>?
        </p>
        <div className="mgmt-modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Message
          </button>
        </div>
      </Modal>
    </div>
  );
}
