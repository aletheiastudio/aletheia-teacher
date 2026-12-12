import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { KeyRound, SendHorizontal, ShieldCheck, Sparkles, X } from 'lucide-react';
import { dataProvider } from '../services/dataProvider';
import {
  askGeminiCoPilot,
  getStoredGeminiApiKey,
  setStoredGeminiApiKey,
} from '../services/geminiAssistant';
import type { Learner } from '../types/teacher';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
  badge?: string;
}

interface GeminiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const FOUNDATION_PHASE_CHIPS = [
  'Grade 2 CAPS phonics (sh- / -sh) 15-min lesson',
  'Mental Maths warm-up: 0–50 & SA coins',
  'Life Skills Morning Ring: Everyone is Special',
  'Draft SIAS SNA1 reading support note for Thabo Radebe',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      'Sawubona! I am your Foundation Phase Co-Pilot for Grade 2B (Term 1, Week 4). Ask for CAPS-aligned lessons, DBE Rainbow Workbook differentiation, 7-point rubric descriptors, or SIAS support ideas.',
    timestamp: '07:45',
    badge: 'Offline CAPS Ready',
  },
];

function getCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function GeminiDrawer({ isOpen, onClose }: GeminiDrawerProps) {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);

  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getStoredGeminiApiKey());
  const [hasLiveKey, setHasLiveKey] = useState(() => Boolean(getStoredGeminiApiKey()));

  useEffect(() => {
    let active = true;
    dataProvider.getLearners().then((data) => {
      if (active) setLearners(data);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!isOpen) {
    return null;
  }

  const handleSaveApiKey = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStoredGeminiApiKey(apiKeyDraft);
    setHasLiveKey(Boolean(apiKeyDraft.trim()));
    setShowKeyConfig(false);
  };

  const submitPrompt = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) {
      return;
    }

    const time = getCurrentTimeLabel();
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: time,
    };

    setMessages((prev) => [...prev, userMessage]);
    setPrompt('');
    setSending(true);

    const result = await askGeminiCoPilot(trimmed, learners);

    const shieldSummary =
      result.replacementsCount > 0
        ? `POPIA: ${result.replacementsCount} identifier${result.replacementsCount > 1 ? 's' : ''} anonymized`
        : 'POPIA: 0 identifiers found';

    const assistantReply: ChatMessage = {
      id: `assistant-${Date.now() + 1}`,
      role: 'assistant',
      content: result.reply,
      timestamp: getCurrentTimeLabel(),
      badge: `${result.mode === 'live' ? 'Live Gemini' : 'Offline CAPS'} • ${shieldSummary}`,
    };

    setMessages((prev) => [...prev, assistantReply]);
    setSending(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitPrompt(prompt);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitPrompt(prompt);
    }
  };

  return (
    <aside
      id="gemini-copilot-drawer"
      className="gemini-drawer"
      aria-label="Gemini Co-Pilot assistant"
    >
      <div className="gemini-drawer-header">
        <div className="gemini-drawer-title-group">
          <span className="gemini-drawer-icon" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <div>
            <h2 className="gemini-drawer-title">Gemini Co-Pilot</h2>
            <p className="gemini-drawer-subtitle">
              {hasLiveKey ? 'Live Gemini API Connected' : 'Offline CAPS Fallback Mode'}
            </p>
          </div>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={() => setShowKeyConfig((prev) => !prev)}
            aria-label="Configure Gemini API key"
            title="Configure optional Gemini API key"
          >
            <KeyRound size={15} />
          </button>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close Gemini Co-Pilot drawer"
            title="Collapse drawer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="popia-shield-banner" role="status">
        <ShieldCheck size={18} strokeWidth={2.2} aria-hidden="true" />
        <span>POPIA Shield: Names anonymized before AI</span>
      </div>

      {showKeyConfig && (
        <form className="gemini-settings-bar" onSubmit={handleSaveApiKey}>
          <div className="gemini-settings-row">
            <strong style={{ color: 'var(--text-primary)' }}>Optional Gemini API Key</strong>
            <span style={{ color: 'var(--text-muted)' }}>
              {hasLiveKey ? 'Live' : 'Offline fallback'}
            </span>
          </div>
          <div className="gemini-settings-row">
            <input
              type="password"
              className="gemini-key-input"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="Paste AIza… key (or leave blank for offline)"
              aria-label="Gemini API key"
            />
            <button type="submit" className="filter-tab-btn filter-tab-btn--active">
              Save
            </button>
          </div>
        </form>
      )}

      <div className="prompt-chips-section">
        <div className="prompt-chips-label">Foundation Phase Quick Prompts</div>
        <div className="prompt-chips-list">
          {FOUNDATION_PHASE_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className="prompt-chip"
              onClick={() => void submitPrompt(chip)}
              disabled={sending}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="gemini-messages" aria-live="polite">
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`gemini-message ${
              msg.role === 'user' ? 'gemini-message--user' : 'gemini-message--assistant'
            }`}
          >
            <div className="gemini-message-meta">
              <span>{msg.role === 'user' ? 'Teacher (Grade 2B)' : 'Gemini Co-Pilot'}</span>
              <span>{msg.timestamp}</span>
            </div>
            <p className="gemini-message-body">{msg.content}</p>
            {msg.badge && (
              <div
                style={{
                  marginTop: '0.45rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: 'var(--accent-success)',
                }}
              >
                {msg.badge}
              </div>
            )}
          </article>
        ))}
      </div>

      <form className="gemini-input-form" onSubmit={handleSubmit}>
        <div className="gemini-input-row">
          <textarea
            className="gemini-textarea"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask for a CAPS activity, worksheet, or SIAS strategy…"
            aria-label="Prompt Gemini Co-Pilot"
          />
          <button
            type="submit"
            className="gemini-send-btn"
            disabled={!prompt.trim() || sending}
            aria-label="Send prompt"
            title="Send prompt"
          >
            <SendHorizontal size={17} />
          </button>
        </div>
        <span className="gemini-input-hint">
          Press Enter to send • Learner names &amp; IDs are anonymized automatically
        </span>
      </form>
    </aside>
  );
}
