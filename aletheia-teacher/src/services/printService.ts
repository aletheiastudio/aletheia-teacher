import type { SavePdfResult } from '../types/updater';

const PAGE_RULE_STYLE_ID = 'aletheia-dynamic-print-page-rule';

export function setPrintPageOrientation(orientation: 'portrait' | 'landscape'): void {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(PAGE_RULE_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = PAGE_RULE_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@page { size: A4 ${orientation}; margin: 9mm; }`;
  document.documentElement.dataset.printOrientation = orientation;
}

export function printCurrentView(options?: { landscape?: boolean }): void {
  const orientation = options?.landscape ? 'landscape' : 'portrait';
  setPrintPageOrientation(orientation);
  if (typeof window !== 'undefined') {
    window.print();
  }
}

export async function saveCurrentViewAsPdf(options: {
  landscape?: boolean;
  defaultFileName: string;
}): Promise<SavePdfResult> {
  const orientation = options.landscape ? 'landscape' : 'portrait';
  setPrintPageOrientation(orientation);

  if (typeof window !== 'undefined' && window.aletheiaPrint?.savePdf) {
    // Allow CSS @page / orientation layout to settle one animation frame before printToPDF
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    return window.aletheiaPrint.savePdf({
      landscape: Boolean(options.landscape),
      defaultFileName: options.defaultFileName,
    });
  }

  // Fallback for plain browser preview (outside Electron)
  if (typeof window !== 'undefined') {
    const previousTitle = document.title;
    document.title = options.defaultFileName.replace(/\.pdf$/i, '');
    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 300);
  }
  return { ok: true };
}

export function getWindowsPrintPreviewHint(lang: 'en' | 'af' = 'en'): string {
  if (lang === 'af') {
    return 'Let wel: Windows kan "This app doesn\'t support print preview" in die drukdialoog wys — Print werk steeds, en Save PDF of Export .docx werk direk.';
  }
  return 'Tip: Windows may show "This app doesn\'t support print preview" in the system print dialog — clicking Print still works, or use Save PDF / Export .docx directly.';
}
