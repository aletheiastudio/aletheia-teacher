import { useEffect, useMemo, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Columns3,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { dataProvider, WORKSPACE_CHANGE_EVENT } from '../services/dataProvider';
import type {
  AbilityGroup,
  CustomFieldDef,
  CustomFieldType,
  FoundationGrade,
  Learner,
} from '../types/teacher';
import '../styles/pages.css';
import '../styles/studio-assessment.css';

function parsePastedLines(
  raw: string,
  activeGrade: FoundationGrade,
): Array<Partial<Learner> & { firstName: string; lastName: string }> {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: Array<Partial<Learner> & { firstName: string; lastName: string }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const parts = line.includes('\t')
      ? line.split('\t').map((p) => p.trim())
      : line.split(',').map((p) => p.trim());

    // Skip likely header row
    if (
      i === 0 &&
      parts.some((p) => /^(first\s*name|name|surname|last\s*name|cemis)$/i.test(p))
    ) {
      continue;
    }

    if (parts.length === 1) {
      const tokens = parts[0].split(/\s+/);
      results.push({
        firstName: tokens[0] ?? 'Learner',
        lastName: tokens.slice(1).join(' ') || '-',
        grade: activeGrade,
      });
    } else {
      const [col0, col1, col2, col3] = parts;
      const isCol0Code = /^[A-Z0-9-]{6,}$/i.test(col0) && /\d/.test(col0);
      if (isCol0Code && col1) {
        results.push({
          cemisNumber: col0,
          firstName: col1,
          lastName: col2 || '-',
          abilityGroup: (['Lions', 'Zebras', 'Springboks'].includes(col3)
            ? col3
            : 'Zebras') as AbilityGroup,
          grade: activeGrade,
        });
      } else {
        results.push({
          firstName: col0 || 'Learner',
          lastName: col1 || '-',
          cemisNumber: col2 || '',
          abilityGroup: (['Lions', 'Zebras', 'Springboks'].includes(col3)
            ? col3
            : 'Zebras') as AbilityGroup,
          grade: activeGrade,
        });
      }
    }
  }

  return results;
}

export function ClassRosterView() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [fields, setFields] = useState<CustomFieldDef[]>([]);
  const [activeGrade, setActiveGrade] = useState<FoundationGrade>(2);
  const [searchQuery, setSearchQuery] = useState('');

  // Quick inline add row
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newCemis, setNewCemis] = useState('');
  const [newGroup, setNewGroup] = useState<AbilityGroup>('Zebras');

  // Panels
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const [showFieldManager, setShowFieldManager] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');

  // Profile Drawer
  const [profileLearnerId, setProfileLearnerId] = useState<string | null>(null);

  const loadData = async () => {
    const [loadedLearners, loadedFields, settings] = await Promise.all([
      dataProvider.getLearners(),
      dataProvider.getCustomFields(),
      dataProvider.getSettings(),
    ]);
    setLearners(loadedLearners);
    setFields(loadedFields);
    setActiveGrade(settings.grade);
  };

  useEffect(() => {
    void loadData();
    const handler = () => void loadData();
    window.addEventListener(WORKSPACE_CHANGE_EVENT, handler);
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, handler);
  }, []);

  const visibleFields = useMemo(() => fields.filter((f) => f.visible), [fields]);

  const filteredLearners = useMemo(() => {
    if (!searchQuery.trim()) return learners;
    const q = searchQuery.trim().toLowerCase();
    return learners.filter(
      (l) =>
        `${l.firstName} ${l.lastName}`.toLowerCase().includes(q) ||
        (l.cemisNumber ?? '').toLowerCase().includes(q) ||
        l.abilityGroup.toLowerCase().includes(q),
    );
  }, [learners, searchQuery]);

  const profileLearner = useMemo(
    () => learners.find((l) => l.id === profileLearnerId) ?? null,
    [learners, profileLearnerId],
  );

  const handleQuickAdd = async () => {
    if (!newFirst.trim() && !newLast.trim()) return;
    await dataProvider.addLearner({
      firstName: newFirst.trim() || 'Learner',
      lastName: newLast.trim() || '-',
      cemisNumber: newCemis.trim(),
      abilityGroup: newGroup,
      grade: activeGrade,
    });
    setNewFirst('');
    setNewLast('');
    setNewCemis('');
    await loadData();
  };

  const handleQuickAddKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleQuickAdd();
    }
  };

  const getFieldValue = (learner: Learner, field: CustomFieldDef): string | number | boolean => {
    if (field.id === 'cemisNumber') return learner.cemisNumber ?? '';
    if (field.id === 'abilityGroup') return learner.abilityGroup;
    if (field.id === 'homeLanguage') return learner.homeLanguage;
    return learner.customFields?.[field.id] ?? (field.type === 'checkbox' ? false : '');
  };

  const handleCellChange = async (
    learner: Learner,
    field: CustomFieldDef,
    value: string | number | boolean,
  ) => {
    if (field.id === 'cemisNumber') {
      await dataProvider.updateLearner(learner.id, { cemisNumber: String(value) });
    } else if (field.id === 'abilityGroup') {
      await dataProvider.updateLearner(learner.id, { abilityGroup: String(value) as AbilityGroup });
    } else if (field.id === 'homeLanguage') {
      await dataProvider.updateLearner(learner.id, { homeLanguage: String(value) });
    } else {
      await dataProvider.updateLearner(learner.id, {
        customFields: { [field.id]: value },
      });
    }
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

    const mapped = jsonRows
      .map((row) => {
        const keys = Object.keys(row);
        const findVal = (patterns: RegExp[]) => {
          const k = keys.find((key) => patterns.some((p) => p.test(key)));
          return k ? String(row[k] ?? '').trim() : '';
        };
        const firstName = findVal([/^first/i, /^name$/i, /learner\s*name/i]);
        const lastName = findVal([/^last/i, /surname/i]);
        const cemisNumber = findVal([/cemis/i, /emis/i, /id\s*no/i, /accession/i]);
        const homeLanguage = findVal([/lang/i, /hl/i]) || 'English';
        const groupRaw = findVal([/group/i, /tier/i]);
        const abilityGroup = (['Lions', 'Zebras', 'Springboks'].includes(groupRaw)
          ? groupRaw
          : 'Zebras') as AbilityGroup;
        return { firstName, lastName, cemisNumber, homeLanguage, abilityGroup, grade: activeGrade };
      })
      .filter((r) => r.firstName || r.lastName);

    const imported = await dataProvider.bulkImportLearners(mapped);
    setImportNotice(`Imported ${imported.length} learners from ${file.name}.`);
    event.target.value = '';
    await loadData();
  };

  const handlePasteImport = async () => {
    const parsed = parsePastedLines(pasteText, activeGrade);
    if (parsed.length === 0) return;
    const imported = await dataProvider.bulkImportLearners(parsed);
    setPasteText('');
    setImportNotice(`Imported ${imported.length} learners from pasted rows.`);
    await loadData();
  };

  const handleAddCustomField = async () => {
    if (!newFieldLabel.trim()) return;
    const id = `cf_${newFieldLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString().slice(-3)}`;
    const next: CustomFieldDef[] = [
      ...fields,
      {
        id,
        label: newFieldLabel.trim(),
        type: newFieldType,
        visible: true,
        options:
          newFieldType === 'dropdown'
            ? newFieldOptions
                .split(',')
                .map((o) => o.trim())
                .filter(Boolean)
            : undefined,
        order: fields.length,
      },
    ];
    await dataProvider.saveCustomFields(next);
    setNewFieldLabel('');
    setNewFieldOptions('');
    await loadData();
  };

  const handleMoveField = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await dataProvider.saveCustomFields(copy);
    await loadData();
  };

  const handleToggleFieldVisibility = async (id: string) => {
    const next = fields.map((f) => (f.id === id ? { ...f, visible: !f.visible } : f));
    await dataProvider.saveCustomFields(next);
    await loadData();
  };

  const handleRenameField = async (id: string, label: string) => {
    const next = fields.map((f) => (f.id === id ? { ...f, label } : f));
    await dataProvider.saveCustomFields(next);
    setFields(next);
  };

  const handleExportCsv = () => {
    const headers = ['FirstName', 'LastName', ...visibleFields.map((f) => f.label)];
    const rows = learners.map((l) => [
      l.firstName,
      l.lastName,
      ...visibleFields.map((f) => String(getFieldValue(l, f))),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Grade${activeGrade}_ClassList.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Class List Manager (Grade {activeGrade})</h1>
          <p className="page-subtitle">
            {learners.length} learners • Spreadsheet-style inline editing, Excel/CEMIS import &amp;
            customizable fields.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className="action-btn"
            onClick={() => {
              setShowImportPanel((p) => !p);
              setShowFieldManager(false);
            }}
          >
            <FileSpreadsheet size={15} /> Import CSV / Paste Excel
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => {
              setShowFieldManager((p) => !p);
              setShowImportPanel(false);
            }}
          >
            <Columns3 size={15} /> Customize Fields
          </button>
          <button type="button" className="action-btn" onClick={handleExportCsv}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Import Panel */}
      {showImportPanel && (
        <section className="planner-card" aria-label="Import class list">
          <div className="progress-header">
            <h2 style={{ margin: 0, fontSize: '0.98rem' }}>
              Import Class List (CSV / Excel Upload or Direct Paste)
            </h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={() => setShowImportPanel(false)}
              aria-label="Close import panel"
            >
              <X size={15} />
            </button>
          </div>

          <div className="wizard-form-grid">
            <div className="inset-panel" style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <span className="control-label">1. Upload .CSV or .XLSX File</span>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Auto-matches First Name, Surname, CEMIS Number, Group &amp; Home Language columns.
              </p>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileUpload}
                style={{ fontSize: '0.82rem' }}
              />
            </div>

            <div className="inset-panel" style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <span className="control-label">2. Paste Rows Directly from Excel / CEMIS</span>
              <textarea
                className="control-textarea"
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Amahle, Dlamini, WC20260001, Lions\nSipho, Mthembu, WC20260002, Zebras'}
              />
              <div>
                <button
                  type="button"
                  className="action-btn action-btn--primary"
                  onClick={handlePasteImport}
                  disabled={!pasteText.trim()}
                >
                  <ClipboardPaste size={14} /> Import Pasted Rows
                </button>
              </div>
            </div>
          </div>

          {importNotice && (
            <span className="status-pill status-pill--on-track" style={{ alignSelf: 'flex-start' }}>
              {importNotice}
            </span>
          )}
        </section>
      )}

      {/* Custom Fields Manager */}
      {showFieldManager && (
        <section className="planner-card" aria-label="Customize class list fields">
          <div className="progress-header">
            <h2 style={{ margin: 0, fontSize: '0.98rem' }}>
              Customize, Reorder &amp; Add Class List Fields
            </h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={() => setShowFieldManager(false)}
              aria-label="Close field customizer"
            >
              <X size={15} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {fields.map((f, idx) => (
              <div
                key={f.id}
                className="hod-metric-row"
                style={{ gap: '0.6rem', flexWrap: 'wrap' }}
              >
                <input
                  type="text"
                  className="theme-input"
                  style={{ padding: '0.3rem 0.55rem', fontSize: '0.82rem', minWidth: '170px' }}
                  value={f.label}
                  onChange={(e) => void handleRenameField(f.id, e.target.value)}
                  aria-label={`Rename ${f.label}`}
                />
                <span className="canva-tag" style={{ textTransform: 'uppercase' }}>
                  {f.type}
                </span>
                <div style={{ marginLeft: 'auto', display: 'inline-flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="drawer-close-btn"
                    onClick={() => void handleMoveField(idx, -1)}
                    disabled={idx === 0}
                    title="Move column left"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="drawer-close-btn"
                    onClick={() => void handleMoveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    title="Move column right"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="action-btn"
                    style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                    onClick={() => void handleToggleFieldVisibility(f.id)}
                  >
                    {f.visible ? <Eye size={13} /> : <EyeOff size={13} />}{' '}
                    {f.visible ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="inset-panel" style={{ padding: '0.85rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="text"
              className="theme-input"
              style={{ flex: 1, minWidth: '170px' }}
              value={newFieldLabel}
              onChange={(e) => setNewFieldLabel(e.target.value)}
              placeholder="New field name (e.g., Allergy Alert, Bus Route)…"
            />
            <select
              className="control-select"
              style={{ width: '150px' }}
              value={newFieldType}
              onChange={(e) => setNewFieldType(e.target.value as CustomFieldType)}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="dropdown">Dropdown / Tag</option>
              <option value="date">Date</option>
              <option value="checkbox">Checkbox</option>
            </select>
            {newFieldType === 'dropdown' && (
              <input
                type="text"
                className="theme-input"
                style={{ width: '210px' }}
                value={newFieldOptions}
                onChange={(e) => setNewFieldOptions(e.target.value)}
                placeholder="Options: Option A, Option B"
              />
            )}
            <button
              type="button"
              className="action-btn action-btn--primary"
              onClick={handleAddCustomField}
              disabled={!newFieldLabel.trim()}
            >
              <Plus size={14} /> Add Field
            </button>
          </div>
        </section>
      )}

      {/* Quick Inline Add Bar + Search */}
      <div className="planner-card" style={{ padding: '0.9rem 1.05rem', gap: '0.7rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="text"
            className="theme-input"
            style={{ flex: 1, minWidth: '140px' }}
            value={newFirst}
            onChange={(e) => setNewFirst(e.target.value)}
            onKeyDown={handleQuickAddKeyDown}
            placeholder="First name…"
            aria-label="New learner first name"
          />
          <input
            type="text"
            className="theme-input"
            style={{ flex: 1, minWidth: '140px' }}
            value={newLast}
            onChange={(e) => setNewLast(e.target.value)}
            onKeyDown={handleQuickAddKeyDown}
            placeholder="Surname…"
            aria-label="New learner surname"
          />
          <input
            type="text"
            className="theme-input"
            style={{ width: '155px' }}
            value={newCemis}
            onChange={(e) => setNewCemis(e.target.value)}
            onKeyDown={handleQuickAddKeyDown}
            placeholder="CEMIS No. (optional)"
            aria-label="New learner CEMIS number"
          />
          <select
            className="control-select"
            style={{ width: '130px' }}
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value as AbilityGroup)}
            aria-label="Ability group"
          >
            <option value="Lions">Lions</option>
            <option value="Zebras">Zebras</option>
            <option value="Springboks">Springboks</option>
          </select>
          <button
            type="button"
            className="action-btn action-btn--primary"
            onClick={() => void handleQuickAdd()}
            disabled={!newFirst.trim() && !newLast.trim()}
          >
            <Plus size={15} /> Add Learner
          </button>
          <input
            type="search"
            className="theme-input"
            style={{ width: '190px', marginLeft: 'auto' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter class list…"
            aria-label="Filter class list"
          />
        </div>
      </div>

      {/* Spreadsheet Class List Table */}
      <section className="mark-grid-card" aria-label="Class list spreadsheet">
        <div className="mark-grid-scroll" style={{ maxHeight: '520px' }}>
          <table className="mark-table">
            <thead>
              <tr>
                <th>#</th>
                <th>First Name</th>
                <th>Surname</th>
                {visibleFields.map((f) => (
                  <th key={f.id}>{f.label}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLearners.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + visibleFields.length}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}
                  >
                    No learners added yet for Grade {activeGrade}. Type a name above and press Enter,
                    or click <strong>Import CSV / Paste Excel</strong>.
                  </td>
                </tr>
              ) : (
                filteredLearners.map((learner, index) => (
                  <tr key={learner.id}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{index + 1}</td>
                    <td>
                      <input
                        type="text"
                        className="theme-input"
                        style={{ padding: '0.28rem 0.45rem', fontSize: '0.83rem', width: '130px' }}
                        value={learner.firstName}
                        onChange={(e) =>
                          void dataProvider.updateLearner(learner.id, { firstName: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="theme-input"
                        style={{ padding: '0.28rem 0.45rem', fontSize: '0.83rem', width: '140px' }}
                        value={learner.lastName}
                        onChange={(e) =>
                          void dataProvider.updateLearner(learner.id, { lastName: e.target.value })
                        }
                      />
                    </td>
                    {visibleFields.map((field) => {
                      const val = getFieldValue(learner, field);
                      return (
                        <td key={field.id}>
                          {field.type === 'checkbox' ? (
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                void handleCellChange(learner, field, e.target.checked)
                              }
                            />
                          ) : field.type === 'dropdown' ? (
                            <select
                              className="rating-select"
                              value={String(val)}
                              onChange={(e) =>
                                void handleCellChange(learner, field, e.target.value)
                              }
                            >
                              {(field.options ?? ['Lions', 'Zebras', 'Springboks']).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                              className="theme-input"
                              style={{ padding: '0.28rem 0.45rem', fontSize: '0.82rem', width: '135px' }}
                              value={String(val)}
                              onChange={(e) =>
                                void handleCellChange(
                                  learner,
                                  field,
                                  field.type === 'number' ? Number(e.target.value) : e.target.value,
                                )
                              }
                            />
                          )}
                        </td>
                      );
                    })}
                    <td>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="drawer-close-btn"
                          title="Open learner profile"
                          onClick={() => setProfileLearnerId(learner.id)}
                        >
                          <User size={14} />
                        </button>
                        <button
                          type="button"
                          className="drawer-close-btn"
                          title="Remove learner"
                          onClick={() => void dataProvider.deleteLearner(learner.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Learner Profile Drawer Modal */}
      {profileLearner && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setProfileLearnerId(null)}
        >
          <div className="modal-panel" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
                  {profileLearner.firstName} {profileLearner.lastName}
                </h2>
                <p className="page-subtitle" style={{ margin: 0 }}>
                  Grade {profileLearner.grade} • POPIA Code: {profileLearner.anonymizedCode}
                </p>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setProfileLearnerId(null)}
                aria-label="Close profile"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="wizard-form-grid">
                {fields.map((f) => (
                  <div key={f.id} className="hod-metric-row">
                    <span className="hod-metric-label">{f.label}</span>
                    <span className="hod-metric-value">
                      {f.type === 'checkbox'
                        ? getFieldValue(profileLearner, f)
                          ? 'Yes'
                          : 'No'
                        : String(getFieldValue(profileLearner, f) || '—')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
