import type { Learner } from '../types/teacher';

/* ==========================================================================
   Unified multi-provider AI adapter
   - Google Gemini (native generateContent API)
   - Groq / OpenRouter / Local Offline AI (OpenAI-compatible /chat/completions)
   Falls back gracefully to offline South African Foundation Phase templates.
   ========================================================================== */

export type AiProviderId = 'gemini' | 'groq' | 'openrouter' | 'local';

export interface AiQuickModel {
  id: string;
  label: string;
}

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  quickModels: AiQuickModel[];
  keyUrl: string;
  keyLinkLabel: string;
  keyRequired: boolean;
  nativeGemini: boolean;
}

export const AI_PROVIDER_PRESETS: Record<AiProviderId, AiProviderPreset> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini (Free AI Studio Key)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    quickModels: [
      { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
      { id: 'gemini-2.0-flash', label: 'gemini-2.0-flash' },
      { id: 'gemini-2.5-pro', label: 'gemini-2.5-pro' },
    ],
    keyUrl: 'https://aistudio.google.com/api-keys',
    keyLinkLabel: 'Get Free Gemini Key (No Card) ↗',
    keyRequired: true,
    nativeGemini: true,
  },
  groq: {
    id: 'groq',
    label: 'Groq (Free Key — Fast, No Card)',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'openai/gpt-oss-120b',
    quickModels: [
      { id: 'openai/gpt-oss-120b', label: 'openai/gpt-oss-120b' },
      { id: 'openai/gpt-oss-20b', label: 'openai/gpt-oss-20b' },
      { id: 'qwen/qwen3.8-27b', label: 'qwen/qwen3.8-27b' },
    ],
    keyUrl: 'https://console.groq.com/keys',
    keyLinkLabel: 'Get Free Groq Key (No Card) ↗',
    keyRequired: true,
    nativeGemini: false,
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (Free :free Models — No Card)',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/free',
    quickModels: [
      { id: 'openrouter/free', label: 'openrouter/free' },
      { id: 'google/gemma-4-31b-it:free', label: 'google/gemma-4-31b-it:free' },
    ],
    keyUrl: 'https://openrouter.ai/keys',
    keyLinkLabel: 'Get Free OpenRouter Key (No Card) ↗',
    keyRequired: true,
    nativeGemini: false,
  },
  local: {
    id: 'local',
    label: 'Local Offline AI (Ollama / LM Studio)',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'gemma4:12b',
    quickModels: [
      { id: 'gemma4:12b', label: 'gemma4:12b' },
      { id: 'llama3.2:3b', label: 'llama3.2:3b' },
    ],
    keyUrl: 'https://ollama.com/download',
    keyLinkLabel: 'Download Ollama for Offline AI ↗',
    keyRequired: false,
    nativeGemini: false,
  },
};

export const AI_PROVIDER_ORDER: AiProviderId[] = ['gemini', 'groq', 'openrouter', 'local'];

export interface AiConfig {
  provider: AiProviderId;
  baseUrl: string;
  model: string;
}

export const GEMINI_API_KEY_STORAGE = 'aletheia-gemini-api-key';
export const GEMINI_MODEL_STORAGE = 'aletheia-gemini-model';
export const GEMINI_POPIA_STORAGE = 'aletheia-gemini-popia';
export const AI_CONFIG_STORAGE = 'aletheia-ai-config-v1';
const AI_KEY_STORAGE_PREFIX = 'aletheia-ai-key-';

const SYSTEM_PROMPT =
  'You are AletheiaTeacher Co-Pilot for South African Foundation Phase (Grades 1-3) teachers. Align all advice to CAPS, DBE Rainbow Workbooks, the 1-7 achievement scale, and SIAS policy. Keep responses concise, practical, and classroom-ready. Never ask for learner names or ID numbers.';

interface StoredAiConfig {
  provider: AiProviderId;
  profiles: Partial<Record<AiProviderId, { baseUrl: string; model: string }>>;
}

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === '') {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

function readStoredConfig(): StoredAiConfig {
  const raw = readStorage(AI_CONFIG_STORAGE);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as StoredAiConfig;
      if (parsed && AI_PROVIDER_PRESETS[parsed.provider]) {
        return { provider: parsed.provider, profiles: parsed.profiles ?? {} };
      }
    } catch {
      // fall through
    }
  }
  return { provider: 'gemini', profiles: {} };
}

export function getAiConfig(providerOverride?: AiProviderId): AiConfig {
  const stored = readStoredConfig();
  const provider = providerOverride ?? stored.provider;
  const preset = AI_PROVIDER_PRESETS[provider];
  const profile = stored.profiles[provider];
  return {
    provider,
    baseUrl: (profile?.baseUrl || preset.baseUrl).trim(),
    model: (profile?.model || preset.defaultModel).trim(),
  };
}

export function saveAiConfig(config: AiConfig): void {
  const stored = readStoredConfig();
  stored.provider = config.provider;
  stored.profiles[config.provider] = {
    baseUrl: config.baseUrl.trim(),
    model: config.model.trim(),
  };
  writeStorage(AI_CONFIG_STORAGE, JSON.stringify(stored));
}

export function getStoredAiProvider(): AiProviderId {
  return readStoredConfig().provider;
}

export function getStoredAiApiKey(provider?: AiProviderId): string {
  const id = provider ?? getStoredAiProvider();
  if (id === 'gemini') {
    return getStoredGeminiApiKey();
  }
  return (readStorage(`${AI_KEY_STORAGE_PREFIX}${id}`) ?? '').trim();
}

export function setStoredAiApiKey(apiKey: string, provider?: AiProviderId): void {
  const id = provider ?? getStoredAiProvider();
  if (id === 'gemini') {
    writeStorage(GEMINI_API_KEY_STORAGE, apiKey.trim());
    return;
  }
  writeStorage(`${AI_KEY_STORAGE_PREFIX}${id}`, apiKey.trim());
}

/** True when the active provider can be called (key present, or Local AI which needs no key). */
export function isAiConfigured(): boolean {
  const provider = getStoredAiProvider();
  if (!AI_PROVIDER_PRESETS[provider].keyRequired) {
    return true;
  }
  return Boolean(getStoredAiApiKey(provider));
}

export function getActiveProviderLabel(): string {
  const provider = getStoredAiProvider();
  const labels: Record<AiProviderId, string> = {
    gemini: 'Gemini',
    groq: 'Groq',
    openrouter: 'OpenRouter',
    local: 'Local AI',
  };
  return labels[provider];
}

/* ---------- Legacy Gemini key / model helpers (kept for existing callers) ---------- */

export function getStoredGeminiApiKey(): string {
  const saved = readStorage(GEMINI_API_KEY_STORAGE);
  if (saved && saved.trim()) {
    return saved.trim();
  }
  const envKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  return envKey?.trim() ?? '';
}

export function setStoredGeminiApiKey(apiKey: string): void {
  const previous = getStoredGeminiApiKey();
  writeStorage(GEMINI_API_KEY_STORAGE, apiKey.trim());
  // Entering a new Gemini key (e.g. in the Setup Wizard) selects Gemini as the provider.
  if (apiKey.trim() && apiKey.trim() !== previous) {
    const cfg = getAiConfig('gemini');
    saveAiConfig({ ...cfg, provider: 'gemini' });
  }
}

export function getStoredGeminiModel(): string {
  return readStorage(GEMINI_MODEL_STORAGE) || 'gemini-2.5-flash';
}

export function setStoredGeminiModel(model: string): void {
  writeStorage(GEMINI_MODEL_STORAGE, model);
}

export function getStoredPopiaAnonymize(): boolean {
  const val = readStorage(GEMINI_POPIA_STORAGE);
  return val === null ? true : val !== 'false';
}

export function setStoredPopiaAnonymize(enabled: boolean): void {
  writeStorage(GEMINI_POPIA_STORAGE, String(enabled));
}

/* ---------- Provider request routing ---------- */

class AiRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function friendlyHttpError(status: number, preset: AiProviderPreset, baseUrl: string): string {
  const name = preset.label.split(' (')[0];
  if (status === 401 || status === 403) {
    return `${name} did not accept this API key (error ${status}). Please check or re-paste your key in Settings → AI Assistant.`;
  }
  if (status === 429) {
    return `${name} free-tier limit reached (error 429). Please wait a minute and try again, or switch provider in Settings.`;
  }
  if (status === 404) {
    return `${name} could not find that model (error 404). Check the Model ID in Settings → AI Assistant.`;
  }
  if (status === 400) {
    return `${name} rejected the request (error 400). Check the Model ID and Base URL (${baseUrl}).`;
  }
  if (status >= 500) {
    return `${name} is temporarily unavailable (error ${status}). Please try again shortly.`;
  }
  return `${name} returned error ${status}. Please check your settings.`;
}

function friendlyNetworkError(preset: AiProviderPreset, baseUrl: string): string {
  if (preset.id === 'local') {
    return `Could not reach local AI at ${baseUrl}. Make sure Ollama or LM Studio is running (and allows this app via OLLAMA_ORIGINS=*).`;
  }
  return `Could not reach ${preset.label.split(' (')[0]}. Check your internet connection — offline CAPS templates will be used instead.`;
}

async function callGeminiNative(
  config: AiConfig,
  apiKey: string,
  system: string,
  user: string,
): Promise<string> {
  const preset = AI_PROVIDER_PRESETS.gemini;
  const base = (config.baseUrl || preset.baseUrl).replace(/\/+$/, '');
  const endpoint = `${base}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
      }),
    });
  } catch {
    throw new AiRequestError(friendlyNetworkError(preset, base));
  }
  if (!response.ok) {
    throw new AiRequestError(friendlyHttpError(response.status, preset, base), response.status);
  }
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) {
    throw new AiRequestError('Gemini returned an empty answer. Please try again.');
  }
  return text;
}

async function callOpenAiCompatible(
  config: AiConfig,
  apiKey: string,
  system: string,
  user: string,
): Promise<string> {
  const preset = AI_PROVIDER_PRESETS[config.provider];
  const base = (config.baseUrl || preset.baseUrl).replace(/\/+$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://aletheiastudio.co.za';
    headers['X-Title'] = 'AletheiaTeacher';
  }

  let response: Response;
  try {
    response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.4,
      }),
    });
  } catch {
    throw new AiRequestError(friendlyNetworkError(preset, base));
  }
  if (!response.ok) {
    throw new AiRequestError(friendlyHttpError(response.status, preset, base), response.status);
  }
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AiRequestError(
      `${preset.label.split(' (')[0]} returned an empty answer. Try again or pick another model.`,
    );
  }
  return text;
}

async function callProvider(
  config: AiConfig,
  apiKey: string,
  system: string,
  user: string,
): Promise<string> {
  return AI_PROVIDER_PRESETS[config.provider].nativeGemini
    ? callGeminiNative(config, apiKey, system, user)
    : callOpenAiCompatible(config, apiKey, system, user);
}

export interface TestConnectionInput {
  provider: AiProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export async function testAiConnection(
  input?: TestConnectionInput,
): Promise<{ ok: boolean; message: string }> {
  const config: AiConfig = input
    ? { provider: input.provider, baseUrl: input.baseUrl, model: input.model }
    : getAiConfig();
  const preset = AI_PROVIDER_PRESETS[config.provider];
  const key = (input?.apiKey ?? getStoredAiApiKey(config.provider)).trim();

  if (preset.keyRequired && !key) {
    return {
      ok: false,
      message: 'No API key entered. Offline CAPS templates will be used automatically.',
    };
  }
  try {
    await callProvider(config, key, 'You are a connection test.', 'Reply with OK');
    return {
      ok: true,
      message: `Connected successfully to ${preset.label.split(' (')[0]} using ${config.model}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Connection failed.',
    };
  }
}

/** Backwards-compatible wrapper used by older callers. */
export async function testGeminiConnection(apiKeyOverride?: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const config = getAiConfig();
  return testAiConnection({
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    apiKey: apiKeyOverride ?? getStoredAiApiKey(config.provider),
  });
}

/* ---------- POPIA anonymizer ---------- */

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
  provider?: AiProviderId;
  errorMessage?: string;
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

/* ---------- Offline fallback ---------- */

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

/* ---------- Generic text generation for Docs & Slides Studio ---------- */

export interface AiTextResult {
  ok: boolean;
  text?: string;
  /** True when no provider is configured (caller should use offline template). */
  notConfigured?: boolean;
  error?: string;
}

export async function generateAiText(params: {
  system: string;
  prompt: string;
  learners?: Learner[];
}): Promise<AiTextResult> {
  if (!isAiConfigured()) {
    return { ok: false, notConfigured: true };
  }
  const shouldAnonymize = getStoredPopiaAnonymize();
  const prompt = shouldAnonymize
    ? anonymizePromptForAI(params.prompt, params.learners ?? []).sanitizedPrompt
    : params.prompt;
  const config = getAiConfig();
  try {
    const text = await callProvider(
      config,
      getStoredAiApiKey(config.provider),
      params.system,
      prompt,
    );
    return { ok: true, text };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'AI request failed.',
    };
  }
}

/* ---------- Main entry point ---------- */

export async function askGeminiCoPilot(
  rawPrompt: string,
  learners: Learner[],
): Promise<GeminiAssistantResponse> {
  const shouldAnonymize = getStoredPopiaAnonymize();
  const { sanitizedPrompt, replacementsCount } = shouldAnonymize
    ? anonymizePromptForAI(rawPrompt, learners)
    : { sanitizedPrompt: rawPrompt, replacementsCount: 0 };

  const config = getAiConfig();
  const preset = AI_PROVIDER_PRESETS[config.provider];

  if (!isAiConfigured()) {
    return {
      reply: buildOfflineFoundationPhaseReply(sanitizedPrompt),
      mode: 'offline',
      sanitizedPrompt,
      replacementsCount,
      provider: config.provider,
    };
  }

  try {
    const text = await callProvider(
      config,
      getStoredAiApiKey(config.provider),
      SYSTEM_PROMPT,
      sanitizedPrompt,
    );
    return {
      reply: text,
      mode: 'live',
      sanitizedPrompt,
      replacementsCount,
      provider: config.provider,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : `${preset.label.split(' (')[0]} request unavailable.`;
    return {
      reply: `${buildOfflineFoundationPhaseReply(
        sanitizedPrompt,
      )}\n\n(Note: ${message} Answered using the Offline Foundation Phase CAPS fallback.)`,
      mode: 'offline',
      sanitizedPrompt,
      replacementsCount,
      provider: config.provider,
      errorMessage: message,
    };
  }
}

/* ---------- Parent Notice (WhatsApp / d6) Reformat Adapter ---------- */

export type ParentNoticeStyle =
  | 'clean-structured'
  | 'shorten-whatsapp'
  | 'fix-grammar'
  | 'warm-clear';

export type ParentNoticeLanguage = 'en' | 'af' | 'dual';

export interface ReformatParentNoticeParams {
  sourceText: string;
  style: ParentNoticeStyle;
  language: ParentNoticeLanguage;
  classLabel: string;
  schoolName?: string;
  teacherName?: string;
  learners?: Learner[];
}

export interface ReformatParentNoticeResult {
  formatted: string;
  mode: 'live' | 'offline';
  providerLabel: string;
  note: string;
}

function tidyOfflineSentence(line: string): string {
  const cleaned = line
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\bi\b/g, 'I')
    .trim();
  if (!cleaned) return '';
  const cap = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}

function buildOfflineParentNoticeFormat(params: ReformatParentNoticeParams): string {
  const { sourceText, style, language, classLabel, schoolName, teacherName } = params;
  const schoolPrefix = schoolName?.trim() ? `${schoolName.trim()} — ` : '';
  const sig = teacherName?.trim() || `${classLabel} Teacher`;
  const sigAf = teacherName?.trim() || `${classLabel} Onderwyser`;

  const rawLines = sourceText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  const tidiedLines = rawLines.map(tidyOfflineSentence).filter(Boolean);
  if (tidiedLines.length === 0) {
    return '';
  }

  const formatBody = (lines: string[]) => {
    if (style === 'shorten-whatsapp') {
      // Preserve every line containing concrete facts (dates, days, times, Rand amounts, deadlines)
      const factPattern = /\b(r\s?\d+|\d{1,2}[:h]\d{2}|mon|tue|wed|thu|fri|sat|sun|maandag|dinsdag|woensdag|donderdag|vrydag|deadline|due|civvies|uniform|pt|sport|library|boek|geld)\b/i;
      const kept = lines.filter((l, idx) => idx < 5 || factPattern.test(l));
      return kept
        .map((l) => `• ${l.length > 130 ? `${l.slice(0, 127).trim()}…` : l}`)
        .join('\n');
    }
    if (style === 'clean-structured') {
      return lines.map((l) => `• ${l}`).join('\n');
    }
    return lines.join(' ');
  };

  const enBlock = [
    style === 'warm-clear'
      ? `Dear ${schoolPrefix}${classLabel} Parents & Guardians,\n\nWe hope you are having a wonderful week!`
      : `Dear ${schoolPrefix}${classLabel} Parents & Guardians,`,
    '',
    formatBody(tidiedLines),
    '',
    style === 'shorten-whatsapp'
      ? `Thank you! — ${sig}`
      : `Thank you for your ongoing support.\nWarm regards, ${sig}`,
  ].join('\n');

  const afBlock = [
    style === 'warm-clear'
      ? `Geagte ${schoolPrefix}${classLabel} Ouers en Voogde,\n\nOns hoop u het 'n heerlike week!`
      : `Geagte ${schoolPrefix}${classLabel} Ouers en Voogde,`,
    '',
    formatBody(tidiedLines),
    '',
    style === 'shorten-whatsapp'
      ? `Baie dankie! — ${sigAf}`
      : `Baie dankie vir u volgehoue ondersteuning.\nVriendelike groete, ${sigAf}`,
  ].join('\n');

  if (language === 'af') return afBlock;
  if (language === 'dual') {
    return `ENGLISH:\n${enBlock}\n\n---\n\nAFRIKAANS:\n${afBlock}`;
  }
  return enBlock;
}

export async function reformatParentNoticeWithAi(
  params: ReformatParentNoticeParams,
): Promise<ReformatParentNoticeResult> {
  const { sourceText, style, language, classLabel, schoolName, teacherName, learners } = params;
  const trimmed = sourceText.trim();
  if (!trimmed) {
    return {
      formatted: '',
      mode: 'offline',
      providerLabel: 'Offline',
      note: 'Enter a message or notes first.',
    };
  }

  // Always enforce POPIA stripping before any prompt or offline formatting
  const { sanitizedPrompt } = anonymizePromptForAI(trimmed, learners ?? []);

  const styleGuide: Record<ParentNoticeStyle, string> = {
    'clean-structured':
      'Organize into a clean, easy-to-scan WhatsApp / d6 Communicator notice with a brief greeting, clear bullet points, and a short sign-off.',
    'shorten-whatsapp':
      'Shorten into a crisp, concise WhatsApp Broadcast message (under 75 words per language) using short bullets.',
    'fix-grammar':
      'Fix spelling, punctuation, and grammar while preserving the exact meaning and tone of the teacher notes.',
    'warm-clear':
      'Rewrite in a warm, encouraging South African Foundation Phase teacher tone that is crystal clear for busy parents.',
  };

  const langGuide: Record<ParentNoticeLanguage, string> = {
    en: 'Write the final notice in South African English only.',
    af: 'Write the final notice in natural, idiomatic South African Afrikaans only.',
    dual: 'Write a Dual-Language notice with an ENGLISH section followed by a matching AFRIKAANS section separated by "---".',
  };

  const ai = await generateAiText({
    system:
      'You are AletheiaTeacher Co-Pilot helping a South African Foundation Phase teacher format a POPIA-safe parent notice for WhatsApp Broadcast or d6 Communicator. ' +
      'STRICT FACT PRESERVATION: Preserve every concrete date, day of the week, time, Rand/cent amount (e.g., R5, R20), uniform/civvies note, item to bring, and deadline from the teacher notes. ' +
      'NEVER invent extra dates, times, amounts, or rules, and NEVER drop critical parent instructions. ' +
      'Never include learner names, ID numbers, or medical notes. Output ONLY the ready-to-copy message (no preamble or markdown code fences).',
    prompt: [
      `School: ${schoolName?.trim() || 'Primary School'} | Class: ${classLabel} | Teacher: ${teacherName?.trim() || 'Class Teacher'}`,
      `Style: ${styleGuide[style]}`,
      `Language: ${langGuide[language]}`,
      '',
      'Teacher draft / raw notes:',
      sanitizedPrompt,
    ].join('\n'),
    learners: learners ?? [],
  });

  if (ai.ok && ai.text) {
    const providerLabel = getActiveProviderLabel();
    return {
      formatted: ai.text.trim(),
      mode: 'live',
      providerLabel,
      note: `Reformatted with ${providerLabel}.`,
    };
  }

  return {
    formatted: buildOfflineParentNoticeFormat({
      ...params,
      sourceText: sanitizedPrompt,
    }),
    mode: 'offline',
    providerLabel: 'Offline Formatter',
    note: ai.error
      ? `${ai.error} Used structured offline formatter instead.`
      : 'Formatted using structured offline mode (configure an AI provider in Settings for full AI rewriting/translation).',
  };
}
