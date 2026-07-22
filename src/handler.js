import { config } from './config.js';
import { generateReply } from './ai.js';
import { getHistory, appendHistory } from './memory.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LEADS_FILE = join(__dirname, '..', 'data', 'leads.json');

const LEAD_KEYWORDS = [
  'website', 'web site', 'web design', 'web developer', 'web dev', 'web development',
  'online presence', 'portfolio site', 'landing page', 'web page', 'webpage',
  'e-commerce', 'ecommerce', 'online store', 'shopify', 'wordpress', 'woocommerce',
  'business website', 'company website', 'stall website', 'khareed', 'online business',
  'website ban', 'website bana', 'website chah', 'site banwa', 'site banao',
  'apni website', 'online banwa', 'blog ban', 'online store khol', 'website mang',
  'webstie', 'websit', 'websaite',
  // broader service / development requests
  'hire you', 'hire a developer', 'looking for a developer', 'need a developer', 'need someone to build',
  'can you build', 'can you make', 'can you develop', 'build me', 'build a', 'develop a', 'develop me',
  'make me an app', 'make me a', 'create a website', 'create an app', 'create a system',
  'mobile app', 'android app', 'ios app', 'flutter app', 'software', 'application',
  'erp', 'management system', 'crm', 'dashboard', 'inventory system', 'booking system',
  'api', 'backend', 'freelance', 'freelancer', 'your service', 'your services', 'what do you charge',
  'your rate', 'get a quote', 'quote', 'estimate', 'how much to build', 'pricing',
  'kaam karwa', 'kaam karwana', 'karwana hai', 'banwana hai', 'develop karwa', 'app banwa',
  'software banwa', 'system banwa', 'manage karwa',
];

function looksLikeLead(text) {
  const t = (text || '').toLowerCase();
  return LEAD_KEYWORDS.some((k) => t.includes(k));
}

const INTRO_KEYWORDS = [
  'who are you', 'who r u', 'who is this', "who's this", 'about you', 'about yourself',
  'about u', 'tell me about yourself', 'tell me about you', 'tell me about u',
  'introduce yourself', 'your introduction', 'your intro', 'self intro', 'self-intro',
  'describe yourself', 'what do you do', 'what do u do', 'what you do', 'what do you work',
  'your profile', 'about himself', 'about himself', 'more about you',
  'aap kaun', 'aap kon', 'aap kaun hain', 'aap kon hain', 'kaun ho aap', 'kon ho aap',
  'tum kaun', 'tu kaun', 'apne baare mein batao', 'apne baare me batao', 'apne baare batao',
  'hamein apne baare', 'apna intro', 'intro do', 'introduction do', 'aap kya karte',
  'aap kya karte hain', 'tum kya karte', 'aap kaam kya', 'aapki profile', 'aap ki profile',
  'aap kaun h', 'kaun bol raha', 'kon bol raha', 'aap khud', 'khud ko introduce',
  'mujhe apne baare mein', 'batayein apne baare', 'aapne khud',
];

function looksLikeIntro(text) {
  const t = ' ' + (text || '').toLowerCase() + ' ';
  return INTRO_KEYWORDS.some((k) => t.includes(k));
}

function logLead({ jid, name, incoming, reply }) {
  try {
    let arr = [];
    if (existsSync(LEADS_FILE)) {
      const data = JSON.parse(readFileSync(LEADS_FILE, 'utf8'));
      if (Array.isArray(data)) arr = data;
    }
    arr.push({
      t: new Date().toISOString(),
      jid,
      name: name || '',
      incoming,
      reply,
    });
    mkdirSync(dirname(LEADS_FILE), { recursive: true });
    writeFileSync(LEADS_FILE, JSON.stringify(arr, null, 2));
    console.log('[handler] lead captured ->', LEADS_FILE);
  } catch (e) {
    console.warn('[handler] logLead failed:', e?.message || e);
  }
}

let enabled = config.enabled;
const rateBuckets = new Map();

function messageTs(m) {
  const t = m?.messageTimestamp;
  if (t == null) return Date.now();
  const n = typeof t === 'number' ? t : Number(t);
  const mult = n > 1e12 ? 1 : 1000;
  return n * mult;
}

function isFresh(m) {
  return Date.now() - messageTs(m) <= config.freshnessSeconds * 1000;
}

function extractText(m) {
  const msg = m?.message || {};
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    null
  );
}

function isAllowedChat(jid) {
  if (!jid) return false;
  if (jid === 'status@broadcast') return false;
  if (jid.endsWith('@broadcast')) return false;
  if (jid.endsWith('@newsletter')) return false;
  if (jid.endsWith('@g.us')) return false;
  return true;
}

function allowRate(jid) {
  const now = Date.now();
  const arr = (rateBuckets.get(jid) || []).filter((t) => now - t < 60000);
  if (arr.length >= config.maxRepliesPerMin) {
    rateBuckets.set(jid, arr);
    return false;
  }
  arr.push(now);
  rateBuckets.set(jid, arr);
  return true;
}

async function startTyping(sock, jid) {
  try { await sock.sendPresenceUpdate('composing', jid); } catch {}
  const timer = setInterval(() => {
    try { sock.sendPresenceUpdate('composing', jid); } catch {}
  }, 2500);
  return function stop() {
    clearInterval(timer);
    try { sock.sendPresenceUpdate('paused', jid); } catch {}
  };
}

export function isEnabled() {
  return enabled;
}

export function setEnabled(v) {
  enabled = !!v;
  return enabled;
}

export async function handleMessage(sock, m) {
  const jid = m?.key?.remoteJid;
  if (!jid) return;
  if (m.key?.fromMe) return;
  if (!isAllowedChat(jid)) return;
  if (!isFresh(m)) return;

  const text = extractText(m);
  if (!text) return;
  const trimmed = text.trim();

  if (config.ownerJid && jid === config.ownerJid) {
    const lc = trimmed.toLowerCase();
    if (lc === '!off') {
      setEnabled(false);
      await sock.sendMessage(jid, { text: 'Auto-reply OFF.' });
      return;
    }
    if (lc === '!on') {
      setEnabled(true);
      await sock.sendMessage(jid, { text: 'Auto-reply ON.' });
      return;
    }
    if (lc === '!status') {
      await sock.sendMessage(jid, {
        text: 'Auto-reply: ' + (enabled ? 'ON' : 'OFF') + ' | model: ' + config.model,
      });
      return;
    }
  }

  if (!enabled) return;
  if (!allowRate(jid)) {
    console.warn('[handler] rate limit hit for', jid);
    return;
  }

  const history = getHistory(jid);
  const introMode = looksLikeIntro(trimmed);
  const leadMode = !introMode && looksLikeLead(trimmed);

  const stopTyping = await startTyping(sock, jid);
  if (config.replyDelayMs > 0) {
    await new Promise((r) => setTimeout(r, config.replyDelayMs));
  }

  let reply;
  try {
    reply = await generateReply({
      senderJid: jid,
      senderName: m.pushName,
      history,
      userText: trimmed,
      leadMode,
      introMode,
    });
  } catch (e) {
    stopTyping();
    console.error('[handler] generateReply threw:', e?.message || e);
    return;
  }
  stopTyping();

  if (!reply) return;

  try {
    await sock.sendMessage(jid, { text: reply });
  } catch (e) {
    console.error('[handler] sendMessage failed:', e?.message || e);
    return;
  }

  if (leadMode) {
    logLead({ jid, name: m.pushName, incoming: trimmed, reply });
  }

  appendHistory(jid, 'user', trimmed);
  appendHistory(jid, 'assistant', reply);
}
