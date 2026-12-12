import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, MessageSquarePlus, X } from 'lucide-react';
import { APP_VERSION_LABEL, dataProvider } from '../services/dataProvider';
import type { BetaFeedbackNote, FoundationGrade } from '../types/teacher';

interface BetaFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BetaFeedbackModal({ isOpen, onClose }: BetaFeedbackModalProps) {
  const [grade, setGrade] = useState<FoundationGrade>(2);
  const [area, setArea] = useState('Morning Ring & CAPS Planner');
  const [message, setMessage] = useState('');
  const [notes, setNotes] = useState<BetaFeedbackNote[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    dataProvider.getBetaFeedbackNotes().then((saved) => {
      if (active) setNotes(saved);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    const saved = await dataProvider.saveBetaFeedbackNote({
      grade,
      area,
      message: message.trim(),
    });
    setNotes((prev) => [saved, ...prev]);
    setMessage('');
  };

  const handleCopyAll = async () => {
    const formatted = notes
      .map((n) => `[${APP_VERSION_LABEL} | Grade ${n.grade} | ${n.area} | ${n.createdAt}]\n${n.message}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-feedback-title"
      onClick={onClose}
    >
      <div className="modal-panel" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <MessageSquarePlus size={18} className="accent-primary" />
            <div>
              <h2 id="beta-feedback-title" style={{ margin: 0, fontSize: '1rem' }}>
                Send {APP_VERSION_LABEL} Feedback
              </h2>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Jot down any tweaks needed for your Grade 1–3 classroom (saved locally &amp; easy to
                copy).
              </p>
            </div>
          </div>
          <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="wizard-form-grid">
              <div className="control-group">
                <label htmlFor="fb-grade" className="control-label">
                  Grade Tested
                </label>
                <select
                  id="fb-grade"
                  className="control-select"
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value) as FoundationGrade)}
                >
                  <option value={1}>Grade 1</option>
                  <option value={2}>Grade 2</option>
                  <option value={3}>Grade 3</option>
                </select>
              </div>
              <div className="control-group">
                <label htmlFor="fb-area" className="control-label">
                  Feature Area
                </label>
                <select
                  id="fb-area"
                  className="control-select"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option value="Morning Ring & CAPS Planner">Morning Ring &amp; CAPS Planner</option>
                  <option value="Document Studio (.docx/.pptx)">Document Studio (.docx/.pptx)</option>
                  <option value="Print Studio & Canva">Print Studio &amp; Canva</option>
                  <option value="7-Point Assessment & SA-SAMS">7-Point Assessment &amp; SA-SAMS</option>
                  <option value="SIAS Vault & POPIA">SIAS Vault &amp; POPIA</option>
                  <option value="Onboarding & Gemini">Onboarding &amp; Gemini</option>
                </select>
              </div>
            </div>

            <div className="control-group">
              <label htmlFor="fb-message" className="control-label">
                Classroom Tweak or Feedback Note
              </label>
              <textarea
                id="fb-message"
                className="control-textarea"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g., Add Afrikaans sight words template for Grade 1 Term 2…"
              />
            </div>

            {notes.length > 0 && (
              <div className="control-group">
                <span className="control-label">Saved Beta 0.1 Notes ({notes.length})</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '170px', overflowY: 'auto' }}>
                  {notes.map((n) => (
                    <div key={n.id} className="sias-note-item">
                      <div className="sias-note-meta">
                        <span>
                          Grade {n.grade} • {n.area}
                        </span>
                        <span>{n.createdAt}</span>
                      </div>
                      <div>{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            {notes.length > 0 && (
              <button type="button" className="action-btn" onClick={handleCopyAll}>
                {copied ? (
                  <>
                    <Check size={14} /> Copied Notes
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copy All Notes
                  </>
                )}
              </button>
            )}
            <button
              type="submit"
              className="action-btn action-btn--primary"
              disabled={!message.trim()}
            >
              Save Feedback Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
