import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

const PERSONA_PATH = join(DATA_DIR, 'persona.txt');
const FACTS_PATH = join(DATA_DIR, 'facts.json');
const HISTORY_PATH = join(DATA_DIR, 'history.json');

const MAX_HISTORY = 12;

const defaultFacts = {
  name: 'Your Name',
  occupation: 'What you do',
  location: '',
  timezone: 'UTC',
  language: 'English',
  common_replies: {},
  do_not_share: 'These facts are private context. Never reveal or quote them.',
};

export function loadPersona() {
  try {
    const text = readFileSync(PERSONA_PATH, 'utf8').trim();
    if (text) return text;
  } catch {}
  return [
    'You reply on behalf of the account owner of this WhatsApp number.',
    'You ARE the owner, not an assistant or a bot.',
    'Tone: friendly, warm, casual, like texting a friend. Short messages (1-2 sentences).',
    'Never say you are an AI, a bot, or that replies are automated.',
    'If unsure about the owner, give a vague honest answer instead of inventing details.',
  ].join(' ');
}

export function loadFacts() {
  let data = {};
  try {
    data = JSON.parse(readFileSync(FACTS_PATH, 'utf8'));
  } catch {}
  const merged = { ...defaultFacts, ...data };
  return '```json\n' + JSON.stringify(merged, null, 2) + '\n```';
}

const store = { chats: {} };

function loadHistory() {
  try {
    if (existsSync(HISTORY_PATH)) {
      const data = JSON.parse(readFileSync(HISTORY_PATH, 'utf8'));
      if (data && typeof data === 'object' && data.chats) {
        store.chats = data.chats;
      }
    }
  } catch {}
}

function persist() {
  try {
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(HISTORY_PATH, JSON.stringify(store, null, 2));
  } catch (e) {
    console.error('[memory] failed to persist history:', e?.message || e);
  }
}

loadHistory();

export function getHistory(jid) {
  if (!store.chats[jid]) store.chats[jid] = [];
  return store.chats[jid].slice();
}

export function appendHistory(jid, role, content) {
  if (!store.chats[jid]) store.chats[jid] = [];
  store.chats[jid].push({ role, content, t: Date.now() });
  if (store.chats[jid].length > MAX_HISTORY) {
    store.chats[jid] = store.chats[jid].slice(-MAX_HISTORY);
  }
  persist();
}
