import 'dotenv/config';

function bool(v, d) {
  if (v === undefined || v === '') return d;
  return v === 'true' || v === '1' || v === 'yes';
}

export const config = {
  jugaarApiKey: process.env.JUGAAR_API_KEY || process.env.OPENAI_API_KEY || '',
  jugaarBaseUrl: process.env.JUGAAR_BASE_URL || 'https://llm2.jugaar.ai/v1',
  model: process.env.MODEL || 'opencode:glm-5.2',

  // Bot chat provider (defaults to jugaar; switch to Groq via env for ~1s replies)
  botApiKey: process.env.BOT_API_KEY || process.env.JUGAAR_API_KEY || process.env.OPENAI_API_KEY || '',
  botBaseUrl: process.env.BOT_BASE_URL || process.env.JUGAAR_BASE_URL || 'https://llm2.jugaar.ai/v1',
  botModel: process.env.BOT_MODEL || process.env.MODEL || 'opencode:glm-5.2',

  botNumber: (process.env.BOT_NUMBER || '').replace(/[^0-9]/g, ''),
  usePairingCode: bool(process.env.USE_PAIRING_CODE, true),

  enabled: bool(process.env.ENABLED, true),
  logLevel: process.env.LOG_LEVEL || 'info',
  maxRepliesPerMin: parseInt(process.env.MAX_REPLIES_PER_MIN || '8', 10),
  freshnessSeconds: parseInt(process.env.FRESHNESS_SECONDS || '30', 10),
  replyDelayMs: parseInt(process.env.REPLY_DELAY_MS || '0', 10),
};

const derivedOwner =
  config.botNumber && !process.env.OWNER_JID
    ? `${config.botNumber}@s.whatsapp.net`
    : process.env.OWNER_JID || '';

config.ownerJid = derivedOwner;

if (!config.jugaarApiKey) {
  console.warn('[config] WARNING: JUGAAR_API_KEY is not set. AI replies will fail.');
}
