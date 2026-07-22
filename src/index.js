import { config } from './config.js';
import { startSock } from './whatsapp.js';
import { handleMessage } from './handler.js';
import { warmup } from './ai.js';

console.log('Starting WhatsApp AI agent...');
console.log('Provider:', config.jugaarBaseUrl, '| model:', config.model);
console.log('Bot number:', config.botNumber || '(not set)', '| pairing code:', config.usePairingCode);
console.log('Owner JID:', config.ownerJid || '(none)');
console.log('Auto-reply enabled at start:', config.enabled);

warmup();

await startSock((sock, m) => {
  handleMessage(sock, m).catch((e) => {
    console.error('[index] handler error:', e?.message || e);
  });
});
