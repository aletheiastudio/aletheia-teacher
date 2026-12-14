const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const projectRoot = path.resolve(__dirname, '..');
const distIndex = path.join(projectRoot, 'dist', 'index.html');
const outDir = path.join(projectRoot, 'marketing-assets', 'screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1460,
    height: 920,
    show: false,
    backgroundColor: '#E9EEF5',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });

  const captureFresh = async (name) => {
    await sleep(450);
    await win.webContents.capturePage(); // flush compositor frame
    await sleep(200);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, name), img.toPNG());
    console.log('Captured fresh:', name);
  };

  await win.loadFile(distIndex);
  await sleep(900);

  await win.webContents.executeJavaScript(`
    localStorage.clear();
    localStorage.setItem('aletheia-teacher-theme', 'light');
    localStorage.setItem('aletheia-ui-language-v1', 'en');
    localStorage.setItem('aletheia-settings-v2', JSON.stringify({
      grade: 2, term: 1, academicYear: 2026,
      schoolName: 'Proteadal Primary School', emisNumber: '010412345',
      className: '2B', teacherName: 'Ms. N. Mokoena',
      languageOfInstruction: 'English', firstAdditionalLanguage: 'Afrikaans',
      schoolFontName: 'Teachers Pet', geminiModel: 'gemini-2.5-flash',
      popiaAnonymize: true, pinLockEnabled: false, localPin: '1234',
      idleAutoLockMinutes: 0, onboardingDismissed: true
    }));
    location.reload();
  `);
  await sleep(1000);

  // Load Sample Grade 2 Classroom
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Load Sample Grade 2 Classroom'))?.click();
  `);
  await sleep(700);

  // 1. Open Parent Notice -> Custom Message -> Dual-Language -> Reformat with AI
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Edit / Compose'))?.click();
  `);
  await sleep(300);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Custom Message')?.click();
  `);
  await sleep(250);
  await win.webContents.executeJavaScript(`
    const ta = document.querySelector('textarea[aria-label="Custom Message"]');
    if (ta) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(
        ta,
        'Friday is Civvies Day (R5 fundraiser for classroom readers).\\nSchool closes early at 13:00 on Friday.\\nPlease return school library books on Monday morning.'
      );
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const sel = document.getElementById('notice-lang-select');
    if (sel) {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, 'dual');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  `);
  await sleep(250);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reformat with AI'))?.click();
  `);
  await sleep(500);
  await win.webContents.executeJavaScript(`
    (function () {
      const m = document.querySelector('.shell-main');
      if (m) m.scrollTop = 940;
    })();
  `);
  await captureFresh('dual-parent-notice.png');

  // 2. SIAS Support Vault
  await win.webContents.executeJavaScript(`
    (function () {
      Array.from(document.querySelectorAll('.sidebar-nav-item')).find(b => (b.textContent || '').trim() === 'SIAS Support Vault')?.click();
      const m = document.querySelector('.shell-main');
      if (m) m.scrollTop = 0;
    })();
  `);
  await captureFresh('sias-vault-clean.png');

  // 3. Docs & Slides Studio
  await win.webContents.executeJavaScript(`
    (function () {
      Array.from(document.querySelectorAll('.sidebar-nav-item')).find(b => (b.textContent || '').trim() === 'Docs & Slides')?.click();
      const m = document.querySelector('.shell-main');
      if (m) m.scrollTop = 0;
    })();
  `);
  await captureFresh('docs-slides-clean.png');

  // Clear Sample Data cleanly
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('.sidebar-nav-item')).find(b => (b.textContent || '').trim() === 'Morning Ring & Today')?.click();
  `);
  await sleep(400);
  await win.webContents.executeJavaScript(`
    Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Clear Sample Data'))?.click();
  `);
  await sleep(300);
  app.quit();
});
