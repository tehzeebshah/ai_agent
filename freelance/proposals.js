import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import OpenAI from 'openai';
import { config } from '../src/config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROFILE_PATH = join(__dirname, 'profile.md');
const OUT_DIR = join(__dirname, 'out');

function copyToClipboard(text) {
  return new Promise((resolve) => {
    try {
      const cmd = process.platform === 'win32' ? 'clip' : process.platform === 'darwin' ? 'pbcopy' : null;
      if (!cmd) return resolve(false);
      const p = spawn(cmd);
      p.stdin.end(text);
      p.on('exit', () => resolve(true));
      p.on('error', () => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

const client = new OpenAI({
  apiKey: config.jugaarApiKey || 'missing',
  baseURL: config.jugaarBaseUrl,
});

const PROPOSAL_MODEL = process.env.PROPOSAL_MODEL || 'opencode:mimo-v2.5';

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').trim();
}

function loadProfile() {
  if (!existsSync(PROFILE_PATH)) return '';
  return readFileSync(PROFILE_PATH, 'utf8');
}

const SYSTEM_PROPOSAL = [
  'You are a top-rated freelance web developer who wins ~30% of proposals on Upwork/Contra.',
  'Write a cover-letter proposal for the job the user pastes, using the developer profile below.',
  '',
  'Hard rules for the proposal:',
  '- Start with a 1-sentence hook that references ONE specific detail from the job (proves you read it). No "Dear sir", no "I hope you are doing well", no greetings.',
  '- 120-170 words total. Short paragraphs or a few tight bullet points.',
  '- Say exactly what you will build/do (specific deliverables), the tech you will use, and a realistic timeline.',
  '- Include ONE relevant clarifying question (shows expertise + invites a reply).',
  '- End with a simple call to action (e.g. "Want me to start with a quick mockup?").',
  '- Do NOT list every skill you have. Do NOT beg. Do NOT mention price unless the job asks.',
  '- Plain text. No markdown headings, no emojis.',
  '- Match the job language (English by default).',
].join('\n');

const SYSTEM_GIG = [
  'You are a Fiverr/Contra gig-copy expert. Write an SEO-optimized gig description for a web development service based on the topic the user gives.',
  'Use the developer profile below for credibility specifics.',
  '',
  'Rules:',
  '- Title (under 80 chars, keyword-rich), then a 5-6 line intro, then 5-7 bullets of deliverables, then "Why me" (3 bullets), then a soft CTA.',
  '- Tone: confident, benefit-driven, scannable. No emojis. Plain text with simple bullets using "- ".',
  '- 450-650 words total. Include the main keyword naturally 2-3 times.',
].join('\n');

const SYSTEM_PITCH = [
  'You write short, professional, personalized WhatsApp cold-outreach messages from a freelance web developer (the profile below) to a SINGLE specific business.',
  'The goal: get the business owner to reply, NOT to sell in one message.',
  '',
  'Rules:',
  '- One WhatsApp message, 70-110 words, plain text, no markdown, no emojis (or at most one).',
  '- Start warm and specific: mention the business name and ONE real detail about what they do (from the user description) — prove it is not a mass message.',
  '- In one line, note a gap they likely have (e.g. no website / hard to find on Google) and the benefit of fixing it (more customers, looks professional).',
  '- Offer briefly: professional website starting ~$500, mobile-friendly, delivered in days.',
  '- End with ONE easy question to invite a reply (e.g. "Mind if I send a quick mockup idea?").',
  '- Polite, not pushy. No fake urgency. No price pressure.',
  '- Match the language: Roman Urdu / Urdu if the business is Pakistan-based, otherwise English.',
].join('\n');

async function generate({ system, user, type }) {
  const profile = loadProfile();
  const messages = [
    { role: 'system', content: system + '\n\n=== DEVELOPER PROFILE ===\n' + profile },
    { role: 'user', content: user },
  ];
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await client.chat.completions.create({
      model: PROPOSAL_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 1500,
    });
    const choice = res.choices?.[0];
    const content = (choice?.message?.content || '').trim();
    if (content.length > 40) return content;
    console.log('[info] empty response (finish=' + choice?.finish_reason + '), retrying...');
  }
  return '(no output after 3 attempts)';
}

function saveOut(type, text) {
  mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const file = join(OUT_DIR, `${type}-${stamp}.md`);
  writeFileSync(file, text);
  return file;
}

function usage() {
  console.log(`Usage (run from the project root folder):
  node freelance/proposals.js                 # proposal mode: paste a job posting
  node freelance/proposals.js job.txt         # proposal from a saved job file
  node freelance/proposals.js gig             # gig mode: describe the service you offer
  node freelance/proposals.js pitch "Biz name - what they do"  # one-off cold pitch (send manually)
  node freelance/proposals.js profile         # just print your current profile

When pasting: paste the text, then press Ctrl+Z then Enter to finish.`);
}

async function main() {
  const mode = process.argv[2];

  if (mode === 'profile') {
    console.log(loadProfile() || '(profile.md not found)');
    return;
  }

  const isGig = mode === 'gig';
  const isPitch = mode === 'pitch';
  let input;
  if (isGig || isPitch) {
    input = process.argv.slice(3).join(' ').trim();
    if (!input) {
      console.log(
        isPitch
          ? 'Describe the business (name + what they do + city):'
          : 'Describe the service (e.g. "WordPress business website"):'
      );
      input = await readStdin();
    }
  } else {
    const fileArg = mode && existsSync(mode) ? mode : null;
    if (fileArg) {
      input = readFileSync(fileArg, 'utf8');
    } else {
      console.log('Paste the full job posting, then Ctrl+Z + Enter:');
      input = await readStdin();
    }
  }

  if (!input || input.length < 10) {
    console.log('Not enough input.');
    return;
  }

  const system = isGig ? SYSTEM_GIG : isPitch ? SYSTEM_PITCH : SYSTEM_PROPOSAL;
  const label = isGig ? 'gig' : isPitch ? 'pitch' : 'proposal';
  console.log('\nGenerating ' + label + ' with ' + PROPOSAL_MODEL + ' ...\n');
  try {
    const text = await generate({ system, user: input, type: label });
    const sep = '='.repeat(60);
    console.log(sep);
    console.log(text);
    console.log(sep);
    const saved = saveOut(label, text);
    console.log('Saved to: ' + saved);
    if (!isGig) {
      const copied = await copyToClipboard(text);
      if (copied) console.log('\n>> Copied to clipboard — Ctrl+V straight into Upwork/Contra.');
    }
    if (isPitch) {
      console.log('>> Send this BY HAND to that ONE business. Do NOT mass-send or use the bot for outbound.');
    } else if (!isGig) {
      console.log('Tip: tweak one line so it sounds like you, then submit. Apply to jobs < 2h old, < 10 proposals.');
    }
  } catch (e) {
    console.error('Generation failed:', e?.status || '', e?.message || e);
    process.exit(1);
  }
}

main();
