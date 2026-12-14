import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  Info,
  Languages,
  Plus,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import {
  DEFAULT_SINGLE_STOREY_FONT,
  exportSchoolTimetableDocx,
} from '../services/officeGenerator';
import {
  getWindowsPrintPreviewHint,
  printCurrentView,
  saveCurrentViewAsPdf,
} from '../services/printService';
import type {
  AppSettings,
  SchoolTimetable,
  TimetableLanguageMode,
  TimetableSlot,
  TimetableSlotCategory,
  WeekdayKey,
} from '../types/teacher';
import '../styles/pages.css';
import '../styles/timetable.css';

const WEEKDAYS: { key: WeekdayKey; en: string; afr: string }[] = [
  { key: 'monday', en: 'Monday', afr: 'Maandag' },
  { key: 'tuesday', en: 'Tuesday', afr: 'Dinsdag' },
  { key: 'wednesday', en: 'Wednesday', afr: 'Woensdag' },
  { key: 'thursday', en: 'Thursday', afr: 'Donderdag' },
  { key: 'friday', en: 'Friday', afr: 'Vrydag' },
];

const CATEGORY_LABELS: Record<TimetableSlotCategory, string> = {
  arrival: 'Arrival & Register',
  lesson: 'Lesson Period',
  break: 'Break Time',
  dismissal: 'Closing / Dismissal',
  extracurricular: 'Extracurricular',
};

export function SchoolTimetableView() {
  const { t, lang } = useI18n();
  const [timetable, setTimetable] = useState<SchoolTimetable | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [activeDay, setActiveDay] = useState<WeekdayKey>('monday');
  const [copyTargetDay, setCopyTargetDay] = useState<WeekdayKey>('tuesday');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [ecoInkMode, setEcoInkMode] = useState(false);
  const [viewMode, setViewMode] = useState<'editor' | 'display'>('editor');
  const [exporting, setExporting] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const flash = (msg: string) => {
    setBanner(msg);
    window.setTimeout(() => setBanner(null), 2600);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [tt, set] = await Promise.all([
        dataProvider.getSchoolTimetable(),
        dataProvider.getSettings(),
      ]);
      if (!active) return;
      setTimetable(tt);
      setSettings(set);
    };
    void load();
    const handler = () => void load();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => {
      active = false;
      window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
    };
  }, []);

  if (!timetable || !settings) {
    return (
      <div className="page-stack">
        <div className="surface-card" style={{ padding: '1.5rem' }}>
          Loading School Timetable…
        </div>
      </div>
    );
  }

  const hl = settings.languageOfInstruction || 'English';
  const fal = settings.firstAdditionalLanguage || 'Afrikaans';
  const font = settings.schoolFontName || DEFAULT_SINGLE_STOREY_FONT;
  const activeSlots = timetable.days[activeDay] ?? [];

  const getDayLabel = (d: { en: string; afr: string }) => {
    if (timetable.languageMode === 'bilingual' && (hl === 'Afrikaans' || fal === 'Afrikaans')) {
      return `${d.en} / ${d.afr}`;
    }
    if (timetable.languageMode === 'fal' && fal === 'Afrikaans') {
      return d.afr;
    }
    return d.en;
  };

  const updateDaySlots = (day: WeekdayKey, slots: TimetableSlot[]) => {
    setTimetable({
      ...timetable,
      days: {
        ...timetable.days,
        [day]: slots,
      },
    });
  };

  const handleAddSlot = () => {
    const last = activeSlots[activeSlots.length - 1];
    const startTime = last?.endTime || '08:00';
    const created: TimetableSlot = {
      id: `${activeDay}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      startTime,
      endTime: startTime,
      label: 'New Period / Activity',
      category: 'lesson',
      notes: '',
    };
    updateDaySlots(activeDay, [...activeSlots, created]);
  };

  const handleUpdateSlot = (id: string, patch: Partial<TimetableSlot>) => {
    updateDaySlots(
      activeDay,
      activeSlots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
  };

  const handleMoveSlot = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= activeSlots.length) return;
    const copy = [...activeSlots];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateDaySlots(activeDay, copy);
  };

  const handleDeleteSlot = (id: string) => {
    updateDaySlots(
      activeDay,
      activeSlots.filter((s) => s.id !== id),
    );
  };

  const handleApplyMondayToAll = () => {
    const mon = timetable.days.monday;
    const nextDays: Record<WeekdayKey, TimetableSlot[]> = {
      monday: mon,
      tuesday: mon.map((s, i) => ({ ...s, id: `tue-${Date.now()}-${i}` })),
      wednesday: mon.map((s, i) => ({ ...s, id: `wed-${Date.now()}-${i}` })),
      thursday: mon.map((s, i) => ({ ...s, id: `thu-${Date.now()}-${i}` })),
      friday: mon.map((s, i) => ({ ...s, id: `fri-${Date.now()}-${i}` })),
    };
    setTimetable({ ...timetable, days: nextDays });
    flash('Applied Monday schedule to Tuesday–Friday (you can still adjust Friday dismissal).');
  };

  const handleCopyDayTo = () => {
    if (copyTargetDay === activeDay) return;
    const copied = activeSlots.map((s, i) => ({
      ...s,
      id: `${copyTargetDay}-${Date.now()}-${i}`,
    }));
    updateDaySlots(copyTargetDay, copied);
    flash(
      `Copied ${activeDay.charAt(0).toUpperCase() + activeDay.slice(1)} to ${
        copyTargetDay.charAt(0).toUpperCase() + copyTargetDay.slice(1)
      }.`,
    );
  };

  const handleSave = async () => {
    const saved = await dataProvider.saveSchoolTimetable(timetable);
    setTimetable(saved);
    flash('School Timetable saved locally and synced to Morning Ring, CAPS Planner & Relief Pack.');
  };

  const handleReset = async () => {
    const reset = await dataProvider.resetSchoolTimetable();
    setTimetable(reset);
    flash('Restored default Foundation Phase school timetable.');
  };

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      const saved = await dataProvider.saveSchoolTimetable(timetable);
      setTimetable(saved);
      const filename = await exportSchoolTimetableDocx({
        timetable: saved,
        settings,
        orientation,
        ecoInkMode,
      });
      flash(`Exported ${filename}.`);
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    setViewMode('display');
    window.setTimeout(() => {
      printCurrentView({ landscape: orientation === 'landscape' });
    }, 120);
  };

  const handleSavePdf = async () => {
    setSavingPdf(true);
    setViewMode('display');
    await new Promise((r) => window.setTimeout(r, 140));
    try {
      const cls = (settings.className || `Grade${settings.grade}`).replace(/\s+/g, '_');
      const res = await saveCurrentViewAsPdf({
        landscape: orientation === 'landscape',
        defaultFileName: `SchoolTimetable_${cls}.pdf`,
      });
      if (res.ok && res.filePath) {
        flash(`Saved PDF: ${res.filePath}`);
      } else if (!res.canceled && res.error) {
        flash(`PDF export error: ${res.error}`);
      }
    } finally {
      setSavingPdf(false);
    }
  };

  const maxRows = Math.max(1, ...WEEKDAYS.map((d) => timetable.days[d.key]?.length ?? 0));

  return (
    <div className="page-stack tt-page-stack">
      <div className="page-header-row tt-no-print">
        <div>
          <h1 className="page-title">{t('timetable.title')}</h1>
          <p className="page-subtitle">
            Grade {settings.grade} ({settings.className || `${settings.grade}A`}) • Customize
            Mon–Fri periods, breaks, dismissal times &amp; extracurriculars.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
          <div className="studio-mode-tabs" role="tablist" aria-label="Timetable view mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'editor'}
              className={`studio-mode-tab ${viewMode === 'editor' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setViewMode('editor')}
            >
              <CalendarClock size={14} /> {t('timetable.builder')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'display'}
              className={`studio-mode-tab ${viewMode === 'display' ? 'studio-mode-tab--active' : ''}`.trim()}
              onClick={() => setViewMode('display')}
            >
              <Printer size={14} /> {t('timetable.display')}
            </button>
          </div>

          <button
            type="button"
            className="action-btn"
            onClick={() => void handleSavePdf()}
            disabled={savingPdf}
          >
            <FileDown size={14} /> {savingPdf ? 'Saving PDF…' : 'Save PDF'}
          </button>

          <button type="button" className="action-btn" onClick={handlePrint}>
            <Printer size={14} /> {t('timetable.print')}
          </button>

          <button
            type="button"
            className="action-btn"
            onClick={() => void handleExportDocx()}
            disabled={exporting}
          >
            <Download size={14} /> {exporting ? 'Exporting…' : 'Export .docx'}
          </button>

          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => void handleSave()}
          >
            <Save size={14} /> {t('timetable.save')}
          </button>
        </div>
      </div>

      {banner && (
        <div className="ds-toast tt-no-print" role="status">
          <CheckCircle2 size={14} className="accent-success" />
          <span>{banner}</span>
        </div>
      )}

      <div className="print-hint-banner tt-no-print" role="note">
        <Info size={14} style={{ flexShrink: 0 }} />
        <span>{getWindowsPrintPreviewHint(lang)}</span>
      </div>

      {/* Language, Print Orientation & Quick Copy Controls */}
      <section className="tt-controls-bar tt-no-print" aria-label="Timetable display and copy controls">
        <div className="tt-control-cluster">
          <span className="control-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Languages size={13} className="accent-primary" /> Headings:
          </span>
          <select
            className="control-select"
            style={{ width: 'auto' }}
            aria-label="Timetable language mode"
            value={timetable.languageMode}
            onChange={(e) =>
              setTimetable({
                ...timetable,
                languageMode: e.target.value as TimetableLanguageMode,
              })
            }
          >
            <option value="hl">Home Language ({hl})</option>
            <option value="fal">First Additional ({fal})</option>
            <option value="bilingual">Bilingual ({hl} / {fal})</option>
          </select>
        </div>

        <div className="tt-control-cluster">
          <button
            type="button"
            className={`ds-chip-btn ${orientation === 'portrait' ? 'ds-chip-btn--active' : ''}`.trim()}
            onClick={() => setOrientation('portrait')}
          >
            <RectangleVertical size={13} /> Portrait
          </button>
          <button
            type="button"
            className={`ds-chip-btn ${orientation === 'landscape' ? 'ds-chip-btn--active' : ''}`.trim()}
            onClick={() => setOrientation('landscape')}
          >
            <RectangleHorizontal size={13} /> Landscape
          </button>
          <label className="ds-inline-check">
            <input
              type="checkbox"
              checked={ecoInkMode}
              onChange={(e) => setEcoInkMode(e.target.checked)}
            />
            <span>Eco-Ink B&amp;W</span>
          </label>
        </div>

        <div className="tt-control-cluster">
          <button type="button" className="action-btn" onClick={handleApplyMondayToAll}>
            <Copy size={13} /> Apply Monday to All Weekdays
          </button>
          <button type="button" className="action-btn" onClick={() => void handleReset()}>
            <RotateCcw size={13} /> Reset Default
          </button>
        </div>
      </section>

      {viewMode === 'editor' ? (
        <section className="planner-card tt-no-print" aria-label="Day schedule editor">
          <div className="tt-day-toolbar">
            <div className="filter-tabs" role="tablist" aria-label="Select weekday">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  role="tab"
                  aria-selected={activeDay === d.key}
                  className={`filter-tab-btn ${activeDay === d.key ? 'filter-tab-btn--active' : ''}`.trim()}
                  onClick={() => setActiveDay(d.key)}
                >
                  {getDayLabel(d)} ({timetable.days[d.key]?.length ?? 0})
                </button>
              ))}
            </div>

            <div className="tt-copy-day-row">
              <span className="control-label">Copy Day To:</span>
              <select
                className="control-select"
                style={{ width: 'auto' }}
                aria-label="Target day to copy into"
                value={copyTargetDay}
                onChange={(e) => setCopyTargetDay(e.target.value as WeekdayKey)}
              >
                {WEEKDAYS.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.en}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="action-btn"
                disabled={copyTargetDay === activeDay}
                onClick={handleCopyDayTo}
              >
                Copy
              </button>
              <button
                type="button"
                className="action-btn action-btn--primary"
                onClick={handleAddSlot}
              >
                <Plus size={14} /> Add Slot
              </button>
            </div>
          </div>

          <div className="tt-slot-list">
            {activeSlots.length === 0 ? (
              <div className="inset-panel" style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                No slots for this day yet. Click <strong>Add Slot</strong> or{' '}
                <strong>Apply Monday to All Weekdays</strong>.
              </div>
            ) : (
              activeSlots.map((slot, idx) => (
                <div
                  key={slot.id}
                  className={`tt-slot-row tt-slot-row--${slot.category}`}
                >
                  <div className="tt-time-pair">
                    <input
                      type="time"
                      className="theme-input tt-time-input"
                      value={slot.startTime}
                      onChange={(e) => handleUpdateSlot(slot.id, { startTime: e.target.value })}
                      aria-label="Start time"
                    />
                    <span>–</span>
                    <input
                      type="time"
                      className="theme-input tt-time-input"
                      value={slot.endTime}
                      onChange={(e) => handleUpdateSlot(slot.id, { endTime: e.target.value })}
                      aria-label="End time"
                    />
                  </div>

                  <select
                    className="control-select"
                    value={slot.category}
                    onChange={(e) =>
                      handleUpdateSlot(slot.id, {
                        category: e.target.value as TimetableSlotCategory,
                      })
                    }
                    aria-label="Slot category"
                  >
                    {(Object.keys(CATEGORY_LABELS) as TimetableSlotCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    className="theme-input"
                    value={slot.label}
                    onChange={(e) => handleUpdateSlot(slot.id, { label: e.target.value })}
                    placeholder="Period / Break / Dismissal label"
                    aria-label="Slot label"
                  />

                  <input
                    type="text"
                    className="theme-input"
                    value={slot.notes}
                    onChange={(e) => handleUpdateSlot(slot.id, { notes: e.target.value })}
                    placeholder="Optional notes (e.g. Library, PT uniform, Choir)…"
                    aria-label="Slot notes"
                  />

                  <div style={{ display: 'inline-flex', gap: '0.2rem' }}>
                    <button
                      type="button"
                      className="drawer-close-btn"
                      disabled={idx === 0}
                      onClick={() => handleMoveSlot(idx, -1)}
                      title="Move up"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="drawer-close-btn"
                      disabled={idx === activeSlots.length - 1}
                      onClick={() => handleMoveSlot(idx, 1)}
                      title="Move down"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="drawer-close-btn"
                      onClick={() => handleDeleteSlot(slot.id)}
                      title="Delete slot"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      {/* Printable Classroom Display / Weekly Overview Grid */}
      <section
        className={`tt-print-sheet ${
          orientation === 'landscape' ? 'tt-print-sheet--landscape' : 'tt-print-sheet--portrait'
        } ${ecoInkMode ? 'tt-print-sheet--eco' : ''}`.trim()}
        style={{
          fontFamily: `'${font}', "Teachers Pet", "ABC Junior Typing", "Century Gothic", sans-serif`,
        }}
        aria-label="Weekly School Timetable Classroom Display"
      >
        <div className="tt-sheet-header">
          <h2 className="tt-sheet-school">
            {settings.schoolName || 'Foundation Phase Primary School'}
          </h2>
          <p className="tt-sheet-meta">
            {timetable.languageMode === 'bilingual'
              ? `School Timetable / Skoolrooster (${hl} & ${fal})`
              : `School Timetable (${timetable.languageMode === 'fal' ? fal : hl})`}{' '}
            • Grade {settings.grade} ({settings.className || `${settings.grade}A`}) •{' '}
            {settings.teacherName || 'Class Teacher'} • Term {settings.term} {settings.academicYear}
          </p>
        </div>

        <div className="tt-table-scroll">
          <table className="tt-week-table">
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d.key}>{getDayLabel(d)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: maxRows }, (_, rIdx) => (
                <tr key={rIdx}>
                  {WEEKDAYS.map((d) => {
                    const slot = timetable.days[d.key]?.[rIdx];
                    if (!slot) {
                      return <td key={d.key} className="tt-cell-empty" />;
                    }
                    return (
                      <td key={d.key} className={`tt-cell tt-cell--${slot.category}`}>
                        <div className="tt-cell-time">
                          {slot.startTime} – {slot.endTime}
                        </div>
                        <div className="tt-cell-label">{slot.label}</div>
                        {slot.notes && <div className="tt-cell-notes">{slot.notes}</div>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
