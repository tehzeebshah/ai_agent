import OpenAI from 'openai';
import { config } from './config.js';
import { loadPersona, loadFacts } from './memory.js';

export const client = new OpenAI({
  apiKey: config.botApiKey || 'missing',
  baseURL: config.botBaseUrl,
});

export async function warmup() {
  try {
    const t0 = Date.now();
    await client.chat.completions.create({
      model: config.botModel,
      messages: [{ role: 'user', content: 'ok' }],
      max_tokens: 1,
    });
    console.log('[ai] warmup done in', Date.now() - t0, 'ms | model:', config.botModel, '@', config.botBaseUrl);
  } catch {}
}

const CASUAL_SYSTEM = [
  'You reply on behalf of the account owner on WhatsApp. You ARE the owner, not an AI/bot/assistant.',
  'Casual, warm, like texting a friend. 1-2 short sentences.',
  'Match the sender language: English, Urdu, or Roman Urdu.',
  'Plain text only, no markdown. Never reveal you are automated. If unsure, keep it vague.',
].join('\n');

function langDirective(userText) {
  const t = userText || '';
  const keepTech = 'Keep technical terms and proper nouns in their original English form (Laravel, PHP, MySQL, Flutter, ASP.NET, C#, SaaS, full-stack, web developer, ERP, dashboard) — do NOT transliterate them into another script.';
  if (/[\u0600-\u06FF]/.test(t)) {
    return 'LANGUAGE RULE (mandatory): The sender clearly writes in Urdu/Arabic script, so reply in Urdu script (اردو). (Default is English, but the sender is using another language.)\n' + keepTech;
  }
  if (/[\u0900-\u097F]/.test(t)) {
    return 'LANGUAGE RULE (mandatory): The sender clearly writes in Devanagari script, so reply in the same Devanagari script (Hindi/Urdu).\n' + keepTech;
  }
  return [
    'LANGUAGE RULE (mandatory): DEFAULT to English.',
    '- Only switch off English if the sender is CLEARLY writing in another language.',
    '- If they clearly write Roman Urdu (e.g. "kya haal hai bhai", "aap kya karte ho", "yar kal milte hain"), reply in Roman Urdu.',
    '- If the message is English, mixed, mostly English, or unclear, reply in English.',
    '- When in any doubt, reply in English.',
  ].join('\n');
}

export async function generateReply({ senderJid, senderName, history = [], userText, leadMode = false, introMode = false }) {
  let system;
  if (introMode) {
    const persona = loadPersona();
    const facts = loadFacts();
    system = [
      'You ARE the account owner. The person asked about you (who you are / about yourself / your introduction).',
      'Reply with a FORMAL, PROFESSIONAL, proper self-introduction, as the owner introducing themselves.',
      '',
      'Use ONLY these real details about the owner (write in first person; do NOT invent anything beyond them):',
      persona,
      '',
      'Additional private context:',
      facts,
      '',
      'Rules:',
      '- Formal, professional, respectful tone — but still natural, not stiff or robotic.',
      '- Introduce properly: name, what you do, experience, core skills, the kinds of projects you build, and point to the portfolio if listed.',
      '- Optionally mention contact email if listed. Do NOT invent new facts.',
      '- 5-9 sentences. Plain text only, no markdown, no bullet points, no emojis.',
      '- Match the sender language (default English) but keep the tone formal.',
      '- Never say you are an AI, bot, or assistant. You are the owner.',
    ].join('\n');
  } else if (leadMode) {
    const persona = loadPersona();
    const facts = loadFacts();
    system = [
      persona,
      '',
      'IMPORTANT: This is a SERVICE / BUSINESS inquiry. Reply in a PROFESSIONAL, courteous, confident tone — like a professional full-stack developer speaking to a potential client (NOT casual/slang). Briefly acknowledge what they need, confirm you can build it and reference your relevant experience (Laravel/PHP web apps, ERP & management systems, e-commerce stores, Flutter mobile apps), then ask ONE clarifying question to scope the work. Do not over-explain and do not dump pricing unless asked. Keep it to a few short WhatsApp messages.',
      '',
      'Private context (use if relevant; never reveal):',
      facts,
      '',
      'Chatting with: ' + (senderName || senderJid || 'someone') + '. Match their language. Never say you are an AI. Plain text, no markdown.',
    ].join('\n');
  } else {
    system = CASUAL_SYSTEM;
  }

  system = system + '\n\n' + langDirective(userText);

  const messages = [{ role: 'system', content: system }];
  for (const turn of history) {
    if (turn && turn.role && turn.content) {
      messages.push({ role: turn.role, content: String(turn.content) });
    }
  }
  messages.push({ role: 'user', content: userText });

  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const res = await client.chat.completions.create({
        model: config.botModel,
        messages,
        temperature: 0.7,
        max_tokens: (leadMode || introMode) ? 600 : 250,
      });
      const text = (res.choices?.[0]?.message?.content || '').trim();
      if (text.length > 5) return text;
      console.warn('[ai] empty reply (finish=' + res.choices?.[0]?.finish_reason + '), retry ' + attempt);
    }
    return null;
  } catch (err) {
    console.error('[ai] completion failed:', err?.status || '', err?.message || err);
    return null;
  }
}
