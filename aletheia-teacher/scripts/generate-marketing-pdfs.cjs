/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

const APP_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(APP_DIR, '..');
const PKG_PATH = path.join(APP_DIR, 'package.json');
const LOGO_PATH = path.join(APP_DIR, 'public', 'logo.png');
const SCREENSHOTS_DIR = path.join(APP_DIR, 'marketing-assets', 'screenshots');

const BROCHURE_OUT = path.join(ROOT_DIR, 'AletheiaTeacher-Beta-Teacher-Brochure.pdf');
const FLYER_OUT = path.join(ROOT_DIR, 'AletheiaTeacher-School-HOD-Flyer.pdf');

const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
const RAW_VERSION = pkg.version || '0.2.0-beta.7';
const VERSION_TAG = `v${RAW_VERSION}`;

function toDataUri(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required asset: ${filePath}`);
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
  const buf = fs.readFileSync(filePath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const ASSETS = {
  logo: toDataUri(LOGO_PATH),
  morningRing: toDataUri(path.join(SCREENSHOTS_DIR, '02-parent-notice-dual.png')),
  parentNotice: toDataUri(path.join(SCREENSHOTS_DIR, 'dual-parent-notice.png')),
  timetable: toDataUri(path.join(SCREENSHOTS_DIR, '03-school-timetable.png')),
  atpPlanner: toDataUri(path.join(SCREENSHOTS_DIR, '04b-atp-tracker.png')),
  docsSlides: toDataUri(path.join(SCREENSHOTS_DIR, 'docs-slides-clean.png')),
  wallKit: toDataUri(path.join(SCREENSHOTS_DIR, '06c-sias-vault.png')),
  assessment: toDataUri(path.join(SCREENSHOTS_DIR, '06b-sias-vault.png')),
  siasVault: toDataUri(path.join(SCREENSHOTS_DIR, 'sias-vault-clean.png')),
};

const SHARED_CSS = `
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    width: 210mm;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
    background: #ffffff;
    color: #0f172a;
    font-size: 9.2pt;
    line-height: 1.4;
  }
  .page {
    width: 210mm;
    height: 297mm;
    padding: 11mm 12.5mm 10mm 12.5mm;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
    background: #f8fafc;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid #cbd5e1;
    padding-bottom: 6px;
    margin-bottom: 8px;
  }
  .brand-mini {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .brand-mini img {
    width: 22px;
    height: 22px;
    border-radius: 5px;
    border: 1px solid #cbd5e1;
    background: #fff;
  }
  .brand-mini span {
    font-weight: 800;
    font-size: 9.5pt;
    color: #0f172a;
    letter-spacing: -0.2px;
  }
  .page-tag {
    font-size: 7.6pt;
    font-weight: 700;
    color: #1e40af;
    background: #dbeafe;
    border: 1px solid #93c5fd;
    padding: 2.5px 9px;
    border-radius: 999px;
    letter-spacing: 0.2px;
  }
  .page-footer {
    border-top: 1px solid #cbd5e1;
    padding-top: 5px;
    margin-top: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.4pt;
    color: #475569;
  }
  .page-footer strong {
    color: #0f172a;
  }
  .early-banner {
    background: #fffbeb;
    border: 1.5px solid #f59e0b;
    border-left: 4.5px solid #d97706;
    border-radius: 7px;
    padding: 6.5px 10px;
    font-size: 8.1pt;
    color: #78350f;
    line-height: 1.38;
  }
  .early-banner strong {
    color: #92400e;
  }
  .shot-frame {
    background: #ffffff;
    border: 1.5px solid #cbd5e1;
    border-radius: 9px;
    padding: 4px;
    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.08);
    overflow: hidden;
  }
  .shot-frame img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
  }
  .shot-caption {
    font-size: 7.6pt;
    color: #475569;
    margin-top: 4px;
    padding: 0 3px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .shot-caption strong {
    color: #0f172a;
  }
  .pill-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .pill {
    font-size: 7.4pt;
    font-weight: 700;
    padding: 2.5px 8px;
    border-radius: 999px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #1e293b;
  }
  .pill.blue {
    background: #eff6ff;
    border-color: #93c5fd;
    color: #1d4ed8;
  }
  .pill.green {
    background: #ecfdf5;
    border-color: #6ee7b7;
    color: #047857;
  }
  .pill.amber {
    background: #fffbeb;
    border-color: #fcd34d;
    color: #b45309;
  }
  .pill.purple {
    background: #f5f3ff;
    border-color: #c4b5fd;
    color: #6d28d9;
  }
  .section-title {
    font-size: 13pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.3px;
    margin-bottom: 3px;
  }
  .section-sub {
    font-size: 8.6pt;
    color: #475569;
    margin-bottom: 8px;
  }
  .card {
    background: #ffffff;
    border: 1.25px solid #cbd5e1;
    border-radius: 9px;
    padding: 9px 11px;
  }
  .card h3 {
    font-size: 9.4pt;
    font-weight: 800;
    color: #0f172a;
    margin-bottom: 3px;
  }
  .card p, .card li {
    font-size: 8.2pt;
    color: #334155;
    line-height: 1.38;
  }
  .card ul {
    padding-left: 14px;
    margin-top: 3px;
  }
  .card li {
    margin-bottom: 2px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8px;
  }
  .spotlight {
    background: #ffffff;
    border: 1.25px solid #cbd5e1;
    border-radius: 10px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .spotlight-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .spotlight-head h2 {
    font-size: 10.6pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.2px;
  }
  .spotlight-head p {
    font-size: 8.1pt;
    color: #475569;
    margin-top: 1.5px;
  }
  .bullet-strip {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    padding-top: 2px;
  }
  .bullet-item {
    font-size: 7.9pt;
    color: #1e293b;
    display: flex;
    align-items: flex-start;
    gap: 5px;
    line-height: 1.32;
  }
  .bullet-dot {
    color: #2563eb;
    font-weight: 900;
    flex-shrink: 0;
  }
  .step-card {
    background: #ffffff;
    border: 1.25px solid #cbd5e1;
    border-radius: 9px;
    padding: 8px 10px;
  }
  .step-card > strong {
    display: block;
    font-size: 8.8pt;
    color: #0f172a;
    margin-bottom: 3px;
  }
  .step-card p {
    font-size: 8pt;
    color: #334155;
    line-height: 1.36;
  }
  .step-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #1d4ed8;
    color: #ffffff;
    font-size: 7.5pt;
    font-weight: 800;
    margin-right: 5px;
    vertical-align: middle;
  }
`;

function buildBrochureHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>AletheiaTeacher Early-Development Beta Brochure (${VERSION_TAG})</title>
  <style>
    ${SHARED_CSS}
    .cover-page {
      background: linear-gradient(180deg, #0b1220 0%, #111c33 48%, #f1f5f9 48%, #f8fafc 100%);
    }
    .cover-top {
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .cover-brand-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .cover-brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cover-brand img {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      border: 1.5px solid rgba(148, 163, 184, 0.45);
      background: #ffffff;
    }
    .cover-brand-text h1 {
      font-size: 16pt;
      font-weight: 900;
      letter-spacing: -0.4px;
      color: #ffffff;
      line-height: 1.1;
    }
    .cover-brand-text span {
      font-size: 8.2pt;
      color: #93c5fd;
      font-weight: 600;
    }
    .version-badge {
      background: rgba(37, 99, 235, 0.22);
      border: 1.25px solid #60a5fa;
      color: #dbeafe;
      font-size: 8pt;
      font-weight: 800;
      padding: 4px 11px;
      border-radius: 999px;
    }
    .cover-headline {
      font-size: 21pt;
      font-weight: 900;
      line-height: 1.14;
      letter-spacing: -0.6px;
      color: #ffffff;
      margin-top: 2px;
    }
    .cover-headline span {
      color: #60a5fa;
    }
    .cover-sub {
      font-size: 9.4pt;
      color: #cbd5e1;
      max-width: 96%;
      line-height: 1.42;
    }
    .cover-chips {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
      margin-top: 2px;
    }
    .cover-chip {
      background: rgba(15, 23, 42, 0.65);
      border: 1px solid rgba(148, 163, 184, 0.35);
      border-radius: 8px;
      padding: 6.5px 8px;
    }
    .cover-chip strong {
      display: block;
      font-size: 8.2pt;
      color: #ffffff;
      margin-bottom: 1px;
    }
    .cover-chip span {
      font-size: 7.2pt;
      color: #cbd5e1;
      line-height: 1.25;
      display: block;
    }
    .cover-hero {
      margin-top: 8px;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 11px;
      padding: 5px;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16);
    }
    .cover-hero img {
      display: block;
      width: 100%;
      max-height: 103mm;
      object-fit: cover;
      object-position: top center;
      border-radius: 7px;
      border: 1px solid #e2e8f0;
    }
    .cover-cta {
      background: #0f172a;
      color: #f8fafc;
      border-radius: 10px;
      padding: 9px 13px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      border: 1.25px solid #334155;
    }
    .cover-cta h3 {
      font-size: 9.8pt;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 1.5px;
    }
    .cover-cta p {
      font-size: 7.9pt;
      color: #cbd5e1;
    }
    .cover-cta-right {
      text-align: right;
      font-size: 8.2pt;
      line-height: 1.45;
      white-space: nowrap;
    }
    .cover-cta-right strong {
      color: #93c5fd;
    }
    .hod-callout {
      background: linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%);
      border: 1.5px solid #93c5fd;
      border-left: 4.5px solid #2563eb;
      border-radius: 9px;
      padding: 8px 11px;
    }
    .hod-callout h3 {
      font-size: 9.2pt;
      font-weight: 800;
      color: #1e3a8a;
      margin-bottom: 3px;
    }
    .hod-callout p {
      font-size: 8.1pt;
      color: #1e293b;
      line-height: 1.38;
    }
    .cta-box-final {
      background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
      color: #ffffff;
      border-radius: 11px;
      padding: 12px 14px;
      border: 1.5px solid #3b82f6;
    }
    .cta-box-final h2 {
      font-size: 12.2pt;
      font-weight: 900;
      color: #ffffff;
      margin-bottom: 3px;
    }
    .cta-box-final > p {
      font-size: 8.3pt;
      color: #dbeafe;
      margin-bottom: 8px;
    }
    .contact-cards {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
    }
    .contact-card {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(191, 219, 254, 0.4);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .contact-card span {
      display: block;
      font-size: 7.4pt;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #bfdbfe;
      font-weight: 700;
    }
    .contact-card strong {
      display: block;
      font-size: 10.6pt;
      color: #ffffff;
      margin-top: 2px;
    }
    .contact-card small {
      display: block;
      font-size: 7.4pt;
      color: #e2e8f0;
      margin-top: 2px;
    }
    .shot-tall img {
      max-height: 82mm;
      object-fit: cover;
      object-position: top center;
    }
    .shot-med img {
      max-height: 76mm;
      object-fit: cover;
      object-position: top center;
    }
    .shot-compact img {
      max-height: 67mm;
      object-fit: cover;
      object-position: top center;
    }
  </style>
</head>
<body>

  <!-- ==================== PAGE 1: COVER ==================== -->
  <section class="page cover-page">
    <div class="cover-top">
      <div class="cover-brand-row">
        <div class="cover-brand">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher Logo" />
          <div class="cover-brand-text">
            <h1>AletheiaTeacher</h1>
            <span>South African Foundation Phase Classroom Companion (Grades 1–3)</span>
          </div>
        </div>
        <div class="version-badge">Early-Development Beta • ${VERSION_TAG}</div>
      </div>

      <div class="cover-headline">
        Reclaim Your Sunday Planning Time.<br />
        <span>Teach More. Admin Less.</span>
      </div>

      <p class="cover-sub">
        Built specifically for South African Grade 1, 2, and 3 classrooms: CAPS-aligned weekly planning,
        customizable school timetables, Guided Reading station boards, English / Afrikaans parent notices,
        WCED CEMIS markbooks, and strictly local DBE SIAS records — all in one fast, offline-first Windows desktop app.
      </p>

      <div class="cover-chips">
        <div class="cover-chip">
          <strong>100% Offline-First</strong>
          <span>Works reliably during load-shedding or school Wi-Fi drops.</span>
        </div>
        <div class="cover-chip">
          <strong>POPIA-Safe Local PC</strong>
          <span>Learner names &amp; SIAS notes stay strictly on your own computer.</span>
        </div>
        <div class="cover-chip">
          <strong>English &amp; Afrikaans</strong>
          <span>Full EN / AF interface plus Dual-Language parent notices &amp; kits.</span>
        </div>
        <div class="cover-chip">
          <strong>Free Early Beta</strong>
          <span>Zero subscription during Beta; shape features with your feedback.</span>
        </div>
      </div>
    </div>

    <div class="early-banner" style="margin-top: 7px;">
      <strong>Early-Development Notice (${VERSION_TAG}):</strong> AletheiaTeacher is currently in
      <strong>early development (active Beta)</strong>. Core classroom workflows are live and ready for daily testing,
      features continue to evolve with rapid updates, and feedback from participating Foundation Phase teachers and HODs
      directly shapes upcoming releases.
    </div>

    <div class="cover-hero">
      <img src="${ASSETS.morningRing}" alt="AletheiaTeacher Morning Ring and 5-Station Guided Reading Rotation Board" />
      <div class="shot-caption">
        <span><strong>Live Classroom View (Sample Grade 2 Data):</strong> Morning Ring, customizable 5-Station Guided Reading Rotation Board, and Group Tracker linked to local DBE SIAS.</span>
        <span>Soft Slate Light &amp; Dark Modes</span>
      </div>
    </div>

    <div class="cover-cta">
      <div>
        <h3>Join the Early-Development Teacher Beta</h3>
        <p>Try it risk-free with our 2-Minute Setup &amp; clearable Sample Grade 2/3 Classroom toggle.</p>
      </div>
      <div class="cover-cta-right">
        <div>Email: <strong>support@aletheiacast.co.za</strong></div>
        <div>WhatsApp: <strong>+27 64 625 8008</strong></div>
      </div>
    </div>
  </section>

  <!-- ==================== PAGE 2: WHY TEACHERS + HODs + PARENT NOTICE ==================== -->
  <section class="page">
    <div>
      <div class="page-header">
        <div class="brand-mini">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher" />
          <span>AletheiaTeacher • Built for Real South African Classrooms</span>
        </div>
        <div class="page-tag">Early-Development Beta • ${VERSION_TAG}</div>
      </div>

      <h2 class="section-title">Practical Outcomes for Busy Foundation Phase Teachers</h2>
      <p class="section-sub">
        Designed around how Grade 1–3 teachers actually run their week — from Monday morning ring to Friday d6 Communicator notices and term moderation.
      </p>

      <div class="grid-3" style="margin-bottom: 8px;">
        <div class="card">
          <h3>Reclaim Sunday Planning</h3>
          <p>Switch cleanly between Grade 1, 2, and 3 CAPS presets, customize your school timetable once, and generate staffroom-ready worksheets, slides, and wall kits in minutes.</p>
        </div>
        <div class="card">
          <h3>Audit-Ready SIAS &amp; CEMIS</h3>
          <p>Capture 1–7 CAPS achievement codes in Clipboard Mode, export WCED CEMIS CSV/Excel schedules, and keep official DBE SIAS forms (Learner Profile, SNA 1, SNA 2, SBST/ISP) locally on your PC.</p>
        </div>
        <div class="card">
          <h3>Zero Cloud Lock-In</h3>
          <p>Your roster, timetable, rotation stations, ATP progress, and SIAS notes live on your computer with <strong>1-Click Local Backup &amp; Restore (.json)</strong> — no mandatory cloud accounts.</p>
        </div>
        <div class="card">
          <h3>2-Minute Guided Setup</h3>
          <p>Start with a clean slate (zero fake learners on fresh install) or toggle <strong>Load Sample Grade 2/3 Classroom</strong> to explore every tool — then click <strong>Clear Sample Data</strong> in one tap.</p>
        </div>
        <div class="card">
          <h3>English &amp; Afrikaans UI</h3>
          <p>Toggle the entire interface between <strong>English / Afrikaans</strong> at any time, and configure dual Home Language (HL) + First Additional Language (FAL) defaults for bilingual classrooms.</p>
        </div>
        <div class="card">
          <h3>Fast Support When Needed</h3>
          <p>Includes a <strong>1-Click Copy Diagnostic Info</strong> button in Settings (copies app version, OS, and AI mode only — zero API keys or learner data) for rapid WhatsApp or email support.</p>
        </div>
      </div>

      <div class="hod-callout" style="margin-bottom: 8px;">
        <h3>For HODs &amp; Foundation Phase Heads</h3>
        <p>
          Standardize Foundation Phase admin without adding extra software fees or IT headaches: every teacher gets
          <strong>1-Click Term Moderation Packs (.docx)</strong> (CAPS Pacing Checklist, Class 1–7 Mark Summary, and Diagnostic Error Analysis),
          <strong>1-Click Relief Teacher Packs (.docx)</strong> with class lists, reading groups, and daily timetables,
          WCED CEMIS pre-export validation, and strictly local POPIA-safe learner storage.
        </p>
      </div>

      <div class="spotlight">
        <div class="spotlight-head">
          <div>
            <h2>Parent Notice Composer (WhatsApp / d6 Communicator) — EN / AF / Dual-Language</h2>
            <p>Draft custom notices or tap quick-reminder chips, choose a Reformat Style (Clean &amp; Structured, Shorten for WhatsApp, Warm &amp; Clear), and output in English, Afrikaans, or Dual-Language.</p>
          </div>
          <div class="pill-row" style="justify-content: flex-end; max-width: 195px;">
            <span class="pill green">Fact-Preserving AI</span>
            <span class="pill blue">Editable Before Copy</span>
          </div>
        </div>
        <div class="shot-frame shot-compact">
          <img src="${ASSETS.parentNotice}" alt="Parent Notice WhatsApp and d6 Communicator Dual-Language Composer" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Preserves Exact Details:</strong> AI guardrails keep dates, dismissal times (e.g., 13:00), and Rands amounts (e.g., R5 fundraiser) intact without inventing facts.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Offline Fallback + POPIA Safe:</strong> Works cleanly offline with structured templates and reminds teachers never to include learner names or IDs in AI prompts.</span></div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG})</span>
      <span>Beta Access: <strong>support@aletheiacast.co.za</strong> | WhatsApp <strong>+27 64 625 8008</strong> • Page 2 of 6</span>
    </div>
  </section>

  <!-- ==================== PAGE 3: TIMETABLE + CAPS / ATP PLANNER ==================== -->
  <section class="page">
    <div>
      <div class="page-header">
        <div class="brand-mini">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher" />
          <span>AletheiaTeacher • Daily Structure &amp; Curriculum Pacing</span>
        </div>
        <div class="page-tag">Timetable &amp; CAPS / ATP</div>
      </div>

      <div class="spotlight" style="margin-bottom: 9px;">
        <div class="spotlight-head">
          <div>
            <h2>Customizable School Timetable (Mon–Fri) — Print &amp; Word (.docx) Ready</h2>
            <p>Tailor start times, lesson periods, breaks, earlier Friday dismissal, and extracurriculars — then print in Portrait/Landscape or export straight to Word.</p>
          </div>
          <div class="pill-row">
            <span class="pill blue">Bilingual EN / AF</span>
            <span class="pill">Eco-Ink B&amp;W</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.timetable}" alt="Customizable School Timetable with Bilingual EN/AF headings and Word export" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>One-Click Weekday Copy:</strong> Build Monday once, click <em>Apply Monday to All Weekdays</em>, and adjust Friday closing or sport/choir slots in seconds.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Connected Across the App:</strong> Your saved timetable feeds automatically into Morning Ring &amp; Today and your 1-Click Relief Teacher Pack (.docx).</span></div>
        </div>
      </div>

      <div class="spotlight">
        <div class="spotlight-head">
          <div>
            <h2>CAPS Weekly Planner, Termly ATP Pacing Tracker &amp; Jolly Phonics 1–7</h2>
            <p>Track Terms 1–4 ATP milestones across Home Language, FAL, Mathematics, and Life Skills — with built-in Jolly Phonics Groups 1–7 and Afrikaans klanke presets.</p>
          </div>
          <div class="pill-row">
            <span class="pill green">Grades 1–3 CAPS</span>
            <span class="pill purple">Jolly Phonics 1–7</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.atpPlanner}" alt="CAPS Weekly Planner and Termly ATP Pacing Tracker across Terms 1 to 4" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Spot Pacing Gaps Early:</strong> Visual Term 1–4 milestone checklists help you catch topics falling behind well before HOD moderation.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>DBE Rainbow Workbook Links:</strong> Weekly phonics, sight words, Maths number ranges, and DBE workbook page references stay in view all week.</span></div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG})</span>
      <span>Beta Access: <strong>support@aletheiacast.co.za</strong> | WhatsApp <strong>+27 64 625 8008</strong> • Page 3 of 6</span>
    </div>
  </section>

  <!-- ==================== PAGE 4: DOCS & SLIDES + PRINTABLE WALL KIT ==================== -->
  <section class="page">
    <div>
      <div class="page-header">
        <div class="brand-mini">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher" />
          <span>AletheiaTeacher • Staffroom Print Studio &amp; Classroom Kits</span>
        </div>
        <div class="page-tag">Docs, Slides &amp; Wall Kits</div>
      </div>

      <div class="spotlight" style="margin-bottom: 9px;">
        <div class="spotlight-head">
          <div>
            <h2>Built-In Docs &amp; Slides Studio (.docx &amp; .pptx) with Inline AI Co-Pilot</h2>
            <p>Create worksheets, homework letters, and classroom PowerPoint decks directly inside AletheiaTeacher using single-storey Foundation Phase print fonts.</p>
          </div>
          <div class="pill-row">
            <span class="pill blue">Teachers Pet Font</span>
            <span class="pill amber">2-Up A5 Paper Saver</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.docsSlides}" alt="Docs and Slides Studio with Teachers Pet font, Eco-Ink mode, and Inline AI Co-Pilot" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Staffroom Copier Controls:</strong> Toggle <strong>Portrait / Landscape</strong>, <strong>Eco-Ink B&amp;W Copier Mode</strong> (crisp outlines, zero grey toner waste), and <strong>2-Up A5 Half-Page</strong> layout.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Single-Storey Typography &amp; AI:</strong> Defaults to <em>Teachers Pet / ABC Junior Typing / Century Gothic</em> (plus custom .ttf/.otf uploads) with inline Rewrite, Simplify, and EN ↔ AF Translate.</span></div>
        </div>
      </div>

      <div class="spotlight">
        <div class="spotlight-head">
          <div>
            <h2>Printable Classroom Wall &amp; Desk Kit (English / Afrikaans / Dual-Language)</h2>
            <p>Generate clean, high-contrast A4/Landscape classroom displays — Alphabet Strips (Aa–Zz), Number Lines, Days of the Week, Months, Weather, and Routine Labels.</p>
          </div>
          <div class="pill-row">
            <span class="pill green">EN / AF / Dual</span>
            <span class="pill">Print &amp; .docx</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.wallKit}" alt="Printable Classroom Wall and Desk Kit showing Dual-Language Alphabet Strip" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Ready to Laminate or Photocopy:</strong> One-click Eco-Ink B&amp;W outlines mean crisp prints on any school photocopier or desk mat.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Dual-Language Classrooms:</strong> Switch effortlessly between English, Afrikaans, or Dual-Language labels (e.g., <em>Alphabet Strip / Alfabet-Strokie</em>) without retyping.</span></div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG})</span>
      <span>Beta Access: <strong>support@aletheiacast.co.za</strong> | WhatsApp <strong>+27 64 625 8008</strong> • Page 4 of 6</span>
    </div>
  </section>

  <!-- ==================== PAGE 5: ASSESSMENT, CEMIS & SIAS VAULT ==================== -->
  <section class="page">
    <div>
      <div class="page-header">
        <div class="brand-mini">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher" />
          <span>AletheiaTeacher • Assessment, WCED CEMIS &amp; Local DBE SIAS</span>
        </div>
        <div class="page-tag">Assessment &amp; POPIA Vault</div>
      </div>

      <div class="spotlight" style="margin-bottom: 9px;">
        <div class="spotlight-head">
          <div>
            <h2>7-Point CAPS Clipboard Assessment &amp; WCED CEMIS Export Hub</h2>
            <p>Tap official South African 1–7 achievement codes in seconds, auto-flag learners scoring Level 1–3 for support, and export validated WCED CEMIS schedules.</p>
          </div>
          <div class="pill-row">
            <span class="pill blue">CAPS 1–7 Codes</span>
            <span class="pill green">WCED CEMIS CSV</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.assessment}" alt="7-Point CAPS Clipboard Assessment and WCED CEMIS Hub" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Fast Clipboard Mode:</strong> Apply a level across the class and tap exceptions, log Guided Reader levels, and generate constructive report comments automatically.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>1-Click HOD Moderation Pack:</strong> Export a complete Word (.docx) bundle with CAPS pacing, 1–7 summaries, and diagnostic intervention steps.</span></div>
        </div>
      </div>

      <div class="spotlight">
        <div class="spotlight-head">
          <div>
            <h2>Official DBE SIAS Support Vault — Strictly Local on Your PC</h2>
            <p>Keep sensitive learner support records off the internet. Draft and export official DBE Learner Profiles, SNA 1, SNA 2, and SBST Referral / ISP forms with an optional PIN lock.</p>
          </div>
          <div class="pill-row">
            <span class="pill amber">POPIA-Safe Local</span>
            <span class="pill purple">SNA 1 &amp; SNA 2 .docx</span>
          </div>
        </div>
        <div class="shot-frame shot-med">
          <img src="${ASSETS.siasVault}" alt="DBE SIAS Support Vault with Learner Profile, SNA 1, SNA 2, and SBST Referral forms" />
        </div>
        <div class="bullet-strip">
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>Linked to Guided Reading &amp; Marks:</strong> Flag a learner from your Guided Reading Board or Level 1–3 markbook to pre-fill an SNA 1 draft in one click.</span></div>
          <div class="bullet-item"><span class="bullet-dot">•</span><span><strong>POPIA by Design:</strong> Learner names, ID numbers, and medical/SIAS notes remain strictly on your local Windows PC and are scrubbed before any optional AI call.</span></div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG})</span>
      <span>Beta Access: <strong>support@aletheiacast.co.za</strong> | WhatsApp <strong>+27 64 625 8008</strong> • Page 5 of 6</span>
    </div>
  </section>

  <!-- ==================== PAGE 6: INSTALL, SMARTSCREEN, PRICING & BETA CTA ==================== -->
  <section class="page">
    <div>
      <div class="page-header">
        <div class="brand-mini">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher" />
          <span>AletheiaTeacher • Quick Installation &amp; Early-Development Beta Access</span>
        </div>
        <div class="page-tag">Install &amp; Join Beta</div>
      </div>

      <h2 class="section-title">Two Easy Ways to Run on Windows (No IT Department Required)</h2>
      <p class="section-sub">
        Works on Windows 10 and Windows 11 teacher laptops. Choose the standard installer with automatic updates, or the zero-install Portable version for locked school PCs.
      </p>

      <div class="grid-2" style="margin-bottom: 9px;">
        <div class="card">
          <h3>Option A: Standard Installer (Recommended)</h3>
          <p><strong>File:</strong> <code>AletheiaTeacher-${RAW_VERSION}-Setup.exe</code></p>
          <ul>
            <li>Creates a Start Menu &amp; Desktop shortcut automatically.</li>
            <li>Includes <strong>automatic background updates</strong> so new Beta fixes arrive seamlessly when you are online.</li>
            <li>Installs cleanly in your Windows user folder — usually no admin password required.</li>
          </ul>
        </div>
        <div class="card">
          <h3>Option B: Portable .exe (Locked School Laptops)</h3>
          <p><strong>File:</strong> <code>AletheiaTeacher-${RAW_VERSION}-Portable.exe</code></p>
          <ul>
            <li><strong>Zero installation:</strong> Copy onto your Desktop or a USB flash drive and double-click to run.</li>
            <li>Ideal if school IT restricts software installations.</li>
            <li>Use <strong>Backup &amp; Restore Class Pack (.json)</strong> in Settings to carry your classroom safely between PCs.</li>
          </ul>
        </div>
      </div>

      <div class="card" style="margin-bottom: 9px; background: #fffbeb; border-color: #f59e0b;">
        <h3 style="color: #92400e;">Getting Past Windows SmartScreen ("Windows protected your PC")</h3>
        <p style="color: #78350f; margin-bottom: 6px;">
          Because AletheiaTeacher is a newly released South African early-development Beta build, Windows Defender SmartScreen may show a blue security prompt the first time you open it. This is normal for independent Beta software — here is how to open it safely in 10 seconds:
        </p>
        <div class="grid-3">
          <div class="step-card">
            <strong><span class="step-num">1</span>Click "More info"</strong>
            <p>On the blue <em>Windows protected your PC</em> popup, click the underlined <strong>More info</strong> link directly beneath the message.</p>
          </div>
          <div class="step-card">
            <strong><span class="step-num">2</span>Click "Run anyway"</strong>
            <p>A new <strong>Run anyway</strong> button will appear at the bottom right. Click it to launch AletheiaTeacher normally.</p>
          </div>
          <div class="step-card">
            <strong><span class="step-num">3</span>If Right-Click Blocked</strong>
            <p>Right-click the <code>.exe</code> → click <strong>Properties</strong> → tick <strong>Unblock</strong> at the bottom → click <strong>Apply</strong> and <strong>OK</strong>.</p>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom: 9px;">
        <div class="card">
          <h3>Transparent Beta &amp; Future Pricing</h3>
          <p style="margin-bottom: 4px;">
            <strong>100% Free during Early-Development Beta.</strong> As AletheiaTeacher matures toward full release, we plan to offer
            <strong>transparent, affordable South African educator licensing</strong> — with zero surprise lock-in and full local data export at any time.
          </p>
          <p>
            <strong>Optional Free AI Keys:</strong> Works 100% offline with built-in templates, or plug in your own free API key inside Settings (Google Gemini, Groq, OpenRouter — no credit card required — or local offline Ollama).
          </p>
        </div>
        <div class="card">
          <h3>Honest Early-Development Promise</h3>
          <p style="margin-bottom: 4px;">
            AletheiaTeacher (${VERSION_TAG}) is actively being refined with real South African Grade 1–3 teachers. If a timetable slot, Afrikaans phrase, or CEMIS column needs a tweak for your school, tell us!
          </p>
          <p>
            Open <strong>Settings → Copy Diagnostic / Version Info</strong> and paste it into WhatsApp or email — it shares only your app version, OS, and AI mode (never API keys or learner records).
          </p>
        </div>
      </div>

      <div class="cta-box-final">
        <h2>Ready to Try AletheiaTeacher in Your Classroom?</h2>
        <p>Message or email us today to receive your Early-Development Beta download link (${VERSION_TAG}) and direct setup support for your school.</p>
        <div class="contact-cards">
          <div class="contact-card">
            <span>Email Beta Access</span>
            <strong>support@aletheiacast.co.za</strong>
            <small>Tell us your Grade (1, 2, or 3) and HL / FAL languages</small>
          </div>
          <div class="contact-card">
            <span>WhatsApp Direct</span>
            <strong>+27 64 625 8008</strong>
            <small>Quick download link, SmartScreen help &amp; teacher feedback</small>
          </div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG}) • Built for South African Foundation Phase</span>
      <span>Page 6 of 6</span>
    </div>
  </section>

</body>
</html>`;
}

function buildFlyerHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>AletheiaTeacher School &amp; HOD Overview Flyer (${VERSION_TAG})</title>
  <style>
    ${SHARED_CSS}
    .flyer-page {
      padding: 10mm 11.5mm 9mm 11.5mm;
      background: #f8fafc;
    }
    .flyer-hero {
      background: linear-gradient(135deg, #0b1220 0%, #172554 100%);
      color: #ffffff;
      border-radius: 11px;
      padding: 11px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      border: 1.5px solid #1e40af;
    }
    .flyer-hero-left {
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .flyer-hero-left img {
      width: 46px;
      height: 46px;
      border-radius: 10px;
      border: 1.5px solid rgba(191, 219, 254, 0.5);
      background: #ffffff;
      flex-shrink: 0;
    }
    .flyer-hero-left h1 {
      font-size: 16.5pt;
      font-weight: 900;
      letter-spacing: -0.4px;
      line-height: 1.1;
      color: #ffffff;
    }
    .flyer-hero-left p {
      font-size: 8.5pt;
      color: #bfdbfe;
      margin-top: 2px;
    }
    .flyer-hero-right {
      text-align: right;
      flex-shrink: 0;
    }
    .flyer-badge {
      display: inline-block;
      background: rgba(59, 130, 246, 0.25);
      border: 1.25px solid #93c5fd;
      color: #eff6ff;
      font-size: 7.8pt;
      font-weight: 800;
      padding: 3.5px 10px;
      border-radius: 999px;
      margin-bottom: 4px;
    }
    .flyer-audience {
      font-size: 7.5pt;
      color: #cbd5e1;
      font-weight: 600;
    }
    .flyer-shots {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 7px;
    }
    .flyer-shot-card {
      background: #ffffff;
      border: 1.25px solid #cbd5e1;
      border-radius: 8px;
      padding: 4px;
    }
    .flyer-shot-card img {
      display: block;
      width: 100%;
      height: 49mm;
      object-fit: cover;
      object-position: top center;
      border-radius: 5px;
      border: 1px solid #e2e8f0;
    }
    .flyer-shot-card span {
      display: block;
      font-size: 7.2pt;
      font-weight: 700;
      color: #334155;
      margin-top: 3px;
      padding: 0 2px;
    }
    .feature-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px;
      margin-top: 7px;
    }
    .f-card {
      background: #ffffff;
      border: 1.25px solid #cbd5e1;
      border-radius: 8px;
      padding: 7.5px 9.5px;
    }
    .f-card h3 {
      font-size: 8.7pt;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 2px;
    }
    .f-card p {
      font-size: 7.75pt;
      color: #334155;
      line-height: 1.35;
    }
    .zero-it-box {
      background: #eff6ff;
      border: 1.25px solid #93c5fd;
      border-left: 4px solid #2563eb;
      border-radius: 8px;
      padding: 7.5px 10px;
      margin-top: 7px;
    }
    .zero-it-box h3 {
      font-size: 8.8pt;
      font-weight: 800;
      color: #1e3a8a;
      margin-bottom: 2.5px;
    }
    .zero-it-cols {
      display: grid;
      grid-template-columns: 1.1fr 1.1fr 1.2fr;
      gap: 8px;
      font-size: 7.65pt;
      color: #1e293b;
      line-height: 1.34;
    }
    .flyer-cta {
      background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
      color: #ffffff;
      border-radius: 10px;
      padding: 10px 13px;
      margin-top: 7px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      border: 1.5px solid #3b82f6;
    }
    .flyer-cta-left h2 {
      font-size: 10.6pt;
      font-weight: 900;
      color: #ffffff;
      margin-bottom: 2px;
    }
    .flyer-cta-left p {
      font-size: 7.7pt;
      color: #dbeafe;
      line-height: 1.34;
    }
    .flyer-cta-right {
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(191, 219, 254, 0.45);
      border-radius: 8px;
      padding: 7px 11px;
      text-align: right;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .flyer-cta-right div {
      font-size: 8.4pt;
      color: #e2e8f0;
      line-height: 1.45;
    }
    .flyer-cta-right strong {
      color: #ffffff;
      font-size: 9.2pt;
    }
  </style>
</head>
<body>
  <section class="page flyer-page">
    <div>
      <!-- Header -->
      <div class="flyer-hero">
        <div class="flyer-hero-left">
          <img src="${ASSETS.logo}" alt="AletheiaTeacher Logo" />
          <div>
            <h1>AletheiaTeacher</h1>
            <p>Offline-First Windows Classroom Companion for South African Foundation Phase (Grades 1–3)</p>
          </div>
        </div>
        <div class="flyer-hero-right">
          <div class="flyer-badge">Early-Development Beta • ${VERSION_TAG}</div>
          <div class="flyer-audience">For Principals, Foundation Phase HODs &amp; Grade 1–3 Teachers</div>
        </div>
      </div>

      <!-- Early-Development Disclosure -->
      <div class="early-banner" style="margin-top: 7px;">
        <strong>Early-Development Beta Notice (${VERSION_TAG}):</strong> AletheiaTeacher is currently in
        <strong>early development (active Beta)</strong>. Core planning, timetable, print, assessment, and local SIAS workflows
        are live for classroom piloting, features are actively evolving, and school/teacher feedback directly shapes upcoming releases.
        Free during Beta; transparent, affordable educator licensing planned after release.
      </div>

      <!-- Visual Previews -->
      <div class="flyer-shots">
        <div class="flyer-shot-card">
          <img src="${ASSETS.morningRing}" alt="Morning Ring and 5-Station Guided Reading Rotation Board" />
          <span>Morning Ring, Editable 5-Station Reading Rotation &amp; SIAS-Linked Group Tracker</span>
        </div>
        <div class="flyer-shot-card">
          <img src="${ASSETS.assessment}" alt="7-Point CAPS Clipboard Assessment and WCED CEMIS Hub" />
          <span>7-Point CAPS Clipboard Assessment, Support Flags &amp; WCED CEMIS Export Hub</span>
        </div>
      </div>

      <!-- Why Schools & Teachers Choose It -->
      <h2 class="section-title" style="font-size: 10.6pt; margin-top: 8px; margin-bottom: 1px;">
        Why Schools, HODs &amp; Foundation Phase Teachers Choose AletheiaTeacher
      </h2>
      <div class="feature-grid">
        <div class="f-card">
          <h3>Offline-First &amp; POPIA-Safe Local PC Storage</h3>
          <p>Runs locally on each teacher's personal Windows PC — zero internet needed during class or load-shedding. Learner rosters, marks, and SIAS files stay strictly local with <strong>1-Click Local Backup &amp; Restore (.json)</strong>.</p>
        </div>
        <div class="f-card">
          <h3>WCED CEMIS &amp; Official DBE SIAS Forms</h3>
          <p>Capture CAPS 1–7 codes in Clipboard Mode, validate and export <strong>WCED CEMIS CSV/Excel</strong> markbooks &amp; attendance, and generate local <strong>DBE Learner Profile, SNA 1, SNA 2, and SBST/ISP (.docx)</strong> forms.</p>
        </div>
        <div class="f-card">
          <h3>Jolly Phonics 1–7 &amp; Single-Storey Print Fonts</h3>
          <p>Built-in <strong>Jolly Phonics Groups 1–7</strong> and Afrikaans klanke presets, plus <strong>Teachers Pet / ABC Junior Typing</strong> single-storey fonts, <strong>Eco-Ink B&amp;W Copier Mode</strong>, <strong>2-Up A5</strong> paper-saver, and Printable Wall &amp; Desk Kits.</p>
        </div>
        <div class="f-card">
          <h3>EN / AF UI, Dual Parent Notices &amp; Relief Packs</h3>
          <p>Switch the app UI between <strong>English / Afrikaans</strong>, compose fact-preserving <strong>EN / AF / Dual WhatsApp &amp; d6 Communicator</strong> notices, customize Mon–Fri timetables, and export <strong>1-Click Relief Teacher &amp; HOD Moderation Packs (.docx)</strong>.</p>
        </div>
      </div>

      <!-- Zero IT Friction -->
      <div class="zero-it-box">
        <h3>Zero IT Friction — Ready in 2 Minutes on Any Windows 10 / 11 Laptop</h3>
        <div class="zero-it-cols">
          <div>
            <strong>Standard Installer (<code>Setup.exe</code>):</strong> Installs per-user with automatic background updates from Cloudflare R2 when online.
          </div>
          <div>
            <strong>Portable <code>.exe</code> (No Admin):</strong> Runs straight from Desktop or USB on locked school laptops, with a clearable Sample Grade 2/3 Classroom toggle.
          </div>
          <div>
            <strong>Windows SmartScreen Quick Tip:</strong> If prompted on first launch, click <strong>More info</strong> → <strong>Run anyway</strong> (standard for new independent Beta apps).
          </div>
        </div>
      </div>

      <!-- CTA -->
      <div class="flyer-cta">
        <div class="flyer-cta-left">
          <h2>Request Free Early-Development Beta Access for Your School</h2>
          <p>
            Start with one Grade 1–3 teacher or pilot across your Foundation Phase team. Works 100% offline or with optional bring-your-own free AI keys (Gemini, Groq, OpenRouter, or local Ollama). Includes 1-Click Copy Diagnostic Info for fast support.
          </p>
        </div>
        <div class="flyer-cta-right">
          <div>Email: <strong>support@aletheiacast.co.za</strong></div>
          <div>WhatsApp: <strong>+27 64 625 8008</strong></div>
        </div>
      </div>
    </div>

    <div class="page-footer">
      <span><strong>AletheiaTeacher</strong> • Early-Development Beta (${VERSION_TAG}) • Grades 1–3 CAPS &amp; Foundation Phase</span>
      <span>Staffroom &amp; HOD Leave-Behind Flyer • 1-Page A4</span>
    </div>
  </section>
</body>
</html>`;
}

async function renderPdf(htmlContent, outPath) {
  const win = new BrowserWindow({
    show: false,
    width: 1200,
    height: 1600,
    webPreferences: {
      sandbox: false,
      contextIsolation: true,
    },
  });

  const tmpHtml = outPath + '.tmp.html';
  fs.writeFileSync(tmpHtml, htmlContent, 'utf8');

  try {
    await win.loadFile(tmpHtml);
    await new Promise((r) => setTimeout(r, 450));
    const pdfBuffer = await win.webContents.printToPDF({
      pageSize: 'A4',
      landscape: false,
      printBackground: true,
      preferCSSPageSize: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });
    fs.writeFileSync(outPath, pdfBuffer);
    console.log(`Generated: ${outPath} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);
  } finally {
    win.destroy();
    if (fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

app.on('window-all-closed', (e) => {
  e.preventDefault();
});

app.whenReady().then(async () => {
  try {
    console.log(`Building AletheiaTeacher marketing PDFs for version ${VERSION_TAG}...`);
    await renderPdf(buildBrochureHtml(), BROCHURE_OUT);
    await renderPdf(buildFlyerHtml(), FLYER_OUT);
    console.log('All marketing PDFs generated successfully.');
    app.quit();
  } catch (err) {
    console.error('Failed to generate marketing PDFs:', err);
    app.exit(1);
  }
});
