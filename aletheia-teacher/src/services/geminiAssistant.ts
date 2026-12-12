import type { Learner } from '../types/teacher';

export const GEMINI_API_KEY_STORAGE = 'aletheia-gemini-api-key';

export interface AnonymizationResult {
  sanitizedPrompt: string;
  replacementsCount: number;
  redactedLabels: string[];
}

export interface GeminiAssistantResponse {
  reply: string;
  mode: 'live' | 'offline';
  sanitizedPrompt: string;
  replacementsCount: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * POPIA Shield helper: replaces learner names, learner codes, and 13-digit SA ID
 * numbers with anonymized placeholders before any prompt leaves the device.
 */
export function anonymizePromptForAI(
  rawPrompt: string,
  learners: Learner[],
): AnonymizationResult {
  let sanitized = rawPrompt;
  let replacementsCount = 0;
  const redactedLabels: string[] = [];

  // 1. Redact 13-digit South African ID numbers or 8+ digit student IDs
  const idPattern = /\b\d{8,13}\b/g;
  if (idPattern.test(sanitized)) {
    sanitized = sanitized.replace(idPattern, () => {
      replacementsCount += 1;
      redactedLabels.push('[ID_REDACTED]');
      return '[ID_REDACTED]';
    });
  }

  // 2. Replace learner full names, individual names, and anonymized codes
  let learnerIndex = 0;
  for (const learner of learners) {
    const fullName = `${learner.firstName} ${learner.lastName}`.trim();
    const fullRegex = new RegExp(`\\b${escapeRegExp(fullName)}\\b`, 'gi');
    const firstRegex = new RegExp(`\\b${escapeRegExp(learner.firstName)}\\b`, 'gi');
    const lastRegex = new RegExp(`\\b${escapeRegExp(learner.lastName)}\\b`, 'gi');
    const codeRegex = new RegExp(`\\b${escapeRegExp(learner.anonymizedCode)}\\b`, 'gi');

    const matchesAny =
      fullRegex.test(sanitized) ||
      firstRegex.test(sanitized) ||
      lastRegex.test(sanitized) ||
      codeRegex.test(sanitized);

    if (matchesAny) {
      learnerIndex += 1;
      const placeholder = `[LEARNER_${learnerIndex}]`;

      const applyReplace = (regex: RegExp) => {
        sanitized = sanitized.replace(regex, () => {
          replacementsCount += 1;
          return placeholder;
        });
      };

      applyReplace(fullRegex);
      applyReplace(firstRegex);
      applyReplace(lastRegex);
      applyReplace(codeRegex);
      redactedLabels.push(placeholder);
    }
  }

  return {
    sanitizedPrompt: sanitized,
    replacementsCount,
    redactedLabels,
  };
}

export function getStoredGeminiApiKey(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(GEMINI_API_KEY_STORAGE);
      if (saved && saved.trim()) {
        return saved.trim();
      }
    } catch {
      // Ignore storage read errors
    }
  }
  const envKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  return envKey?.trim() ?? '';
}

export function setStoredGeminiApiKey(apiKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_API_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_API_KEY_STORAGE);
    }
  } catch {
    // Ignore storage write errors
  }
}

function buildOfflineFoundationPhaseReply(sanitizedPrompt: string): string {
  const lower = sanitizedPrompt.toLowerCase();

  if (lower.includes('phonics') || lower.includes('sh') || lower.includes('sight')) {
    return [
      'Grade 2 CAPS Home Language • Term 1 Week 4 (sh- / -sh Digraphs)',
      '• Mat Warm-up (4 min): Clap & blend initial sh- words (ship, shop, shell, shed) and final -sh words (fish, dish, wish, brush).',
      '• Group Guided Reading (10 min):',
      '  - Lions: Write 3 original sentences using two sh- words and a sight word (she, should, show).',
      '  - Zebras: Complete DBE Rainbow Workbook HL Book 1 pp. 18–20 picture-word match.',
      '  - Springboks: Tactile letter-tile blending with teacher sound-box prompts.',
      '• Quick Check: 4-word oral dictation on mini whiteboards.',
    ].join('\n');
  }

  if (lower.includes('math') || lower.includes('coin') || lower.includes('bond') || lower.includes('50')) {
    return [
      'Grade 2 CAPS Mathematics • Term 1 Week 4 (0–50, 2s/5s & SA Coins)',
      '• Mental Maths (5 min): Forward & backward skip counting in 2s and 5s up to 50 using the class number chart.',
      '• Concrete Tuck-Shop Activity (12 min): Pair learners with play coins (10c, 20c, 50c, R1, R2, R5) to build R6, R8, and R12 in two different ways.',
      '• DBE Rainbow Workbook: Maths Book 1 pp. 16–21.',
      '• Scaffolding: Give Springboks a 0–50 desk number line and 1-to-1 coin sorting mats.',
    ].join('\n');
  }

  if (lower.includes('sias') || lower.includes('sna') || lower.includes('support') || lower.includes('intervention')) {
    return [
      'SIAS Policy Support Draft (POPIA-Safe • SNA 1 / SNA 2)',
      '• Classroom Differentiation: Seat learner near the front chalkboard, use 17mm enlarged writing strips, and pair oral instructions with visual icons.',
      '• Targeted Daily Support (10 min): Short high-frequency phonics or concrete counter check-in during independent DBE workbook time.',
      '• Documentation Tip: Record observable classroom progress on SNA 1 locally; keep only blank forms in Google Drive folder 04.',
    ].join('\n');
  }

  if (lower.includes('morning ring') || lower.includes('life skills') || lower.includes('special')) {
    return [
      'Grade 2 Life Skills • Morning Ring ("Everyone is Special & Healthy Habits")',
      '• Opening Circle (5 min): Weather chart, School Day counter, and greeting in Home Language + FAL.',
      '• Theme Talk (6 min): "One thing that makes me special" pass-the-beanbag sharing prompt.',
      '• Healthy Habits Action Song (4 min): Hand-washing & tooth-brushing sequence linked to DBE Life Skills Book 1 pp. 14–17.',
    ].join('\n');
  }

  return [
    `Grade 2B CAPS Co-Pilot (Offline Mode) — Draft for: "${sanitizedPrompt}"`,
    '• Warm-up (5 min): Oral mat review connected to Term 1 Week 4 theme ("Everyone is Special & Healthy Habits").',
    '• Guided Practice (12 min): Differentiated rotations for Lions (extension), Zebras (core DBE Rainbow Workbook), and Springboks (concrete apparatus & visual scaffolds).',
    '• Informal SBA Check: Log 1–7 CAPS observations in the Assessment Hub.',
  ].join('\n');
}

export async function askGeminiCoPilot(
  rawPrompt: string,
  learners: Learner[],
): Promise<GeminiAssistantResponse> {
  const { sanitizedPrompt, replacementsCount } = anonymizePromptForAI(rawPrompt, learners);
  const apiKey = getStoredGeminiApiKey();

  if (!apiKey) {
    return {
      reply: buildOfflineFoundationPhaseReply(sanitizedPrompt),
      mode: 'offline',
      sanitizedPrompt,
      replacementsCount,
    };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey,
    )}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: 'You are AletheiaTeacher Co-Pilot for South African Foundation Phase (Grades 1-3) teachers. Align all advice to CAPS, DBE Rainbow Workbooks, the 1-7 achievement scale, and SIAS policy. Keep responses concise, practical, and classroom-ready. Never ask for learner names or ID numbers.',
            },
          ],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: sanitizedPrompt }],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) {
      throw new Error('Empty Gemini response');
    }

    return {
      reply: text,
      mode: 'live',
      sanitizedPrompt,
      replacementsCount,
    };
  } catch {
    return {
      reply: `${buildOfflineFoundationPhaseReply(
        sanitizedPrompt,
      )}\n\n(Note: Live Gemini request unavailable — answered using Offline Foundation Phase CAPS fallback.)`,
      mode: 'offline',
      sanitizedPrompt,
      replacementsCount,
    };
  }
}
