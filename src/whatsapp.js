import makeWASocket, { useMultiFileAuthState, DisconnectReason } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import pino from 'pino';
import QRCode from 'qrcode';
import { config } from './config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const AUTH_DIR = join(DATA_DIR, 'auth_state');
const QR_PNG = join(DATA_DIR, 'qr.png');
const STATUS_FILE = join(DATA_DIR, 'status.txt');
const CODE_FILE = join(DATA_DIR, 'pairing_code.txt');

const logger = pino({ level: config.logLevel });

function writeStatus(state, extra) {
  try {
    const line = `[${new Date().toISOString()}] ${state}${extra ? ' | ' + extra : ''}\n`;
    writeFileSync(STATUS_FILE, line);
  } catch {}
}

function writePairingCode(code) {
  try {
    writeFileSync(CODE_FILE, `${code}\nGenerated: ${new Date().toISOString()}\n`);
  } catch {}
}

const FALLBACK_VERSION = [2, 3000, 1043372739];

async function getWaVersion() {
  try {
    const res = await fetch('https://web.whatsapp.com/sw.js', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'sec-fetch-site': 'none',
      },
    });
    if (!res.ok) throw new Error('sw.js status ' + res.status);
    const text = await res.text();
    const m = text.match(/\\?"client_revision\\?"\s*:\s*(\d+)/);
    if (m && m[1]) {
      const v = [2, 3000, parseInt(m[1], 10)];
      console.log('[whatsapp] fetched WA version:', v.join('.'));
      return v;
    }
    throw new Error('client_revision not found in sw.js');
  } catch (e) {
    console.warn('[whatsapp] version fetch failed, using fallback', FALLBACK_VERSION.join('.'), '|', e?.message || e);
    return FALLBACK_VERSION;
  }
}

async function renderQr(qr) {
  try {
    await QRCode.toFile(QR_PNG, qr, { width: 480, margin: 2, color: { dark: '#000000', light: '#ffffff' } });
    console.log('[whatsapp] QR refreshed -> ' + QR_PNG + '  (scan quickly; refreshes ~every 20s)');
  } catch (e) {
    console.error('[whatsapp] QR render failed:', e?.message || e);
  }
}

export async function startSock(onMessage) {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const version = await getWaVersion();

  const sock = makeWASocket({
    auth: { creds: state.creds, keys: state.keys },
    logger,
    version,
    printQROnTerminal: false,
    browser: ['task_ai', 'Chrome', '1.0.0'],
    connectTimeoutMs: 20000,
    defaultQueryTimeoutMs: 60000,
    qrTimeout: 60000,
  });

  let pairingRequested = false;
  let pairingFailed = false;

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      if (
        config.usePairingCode &&
        config.botNumber &&
        !pairingFailed &&
        !pairingRequested &&
        !sock.authState.creds.registered
      ) {
        pairingRequested = true;
        try {
          const code = await sock.requestPairingCode(config.botNumber);
          console.log('\n=================== PAIRING CODE ===================');
          console.log('   ' + code);
          console.log('WhatsApp -> Settings -> Linked Devices -> Link a Device');
          console.log('         -> "Link with phone number instead"');
          console.log('====================================================\n');
          writePairingCode(code);
          writeStatus('WAITING_FOR_PAIR', 'code=' + code);
          return;
        } catch (e) {
          console.error('[whatsapp] pairing code failed, switching to QR mode:', e?.message || e);
          pairingFailed = true;
          pairingRequested = false;
        }
      }
      await renderQr(qr);
    }

    if (connection === 'connecting') {
      console.log('[whatsapp] connecting...');
      writeStatus('CONNECTING');
    }
    if (connection === 'open') {
      console.log('[whatsapp] CONNECTED as', sock.user?.id || '(unknown)');
      writeStatus('CONNECTED', 'as ' + (sock.user?.id || '(unknown)'));
    }
    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      console.log('[whatsapp] connection closed. code:', code);
      writeStatus('CLOSED', 'code=' + code);
      pairingRequested = false;
      if (code === 515) {
        console.log('[whatsapp] restart required (post-pairing) - reconnecting quickly...');
        writeStatus('RESTART_REQUIRED');
        setTimeout(() => startSock(onMessage), 1500);
      } else if (code === DisconnectReason.loggedOut || code === 401 || code === 410) {
        // A rejected/stale companion identity (very common with unofficial clients after
        // many reconnects). Clear the cached identity so the next connect re-pairs
        // (QR shown) instead of dying.
        if (sock.authState.creds.me) {
          try {
            sock.authState.creds.me = undefined;
            sock.authState.creds.pairingCode = undefined;
            await saveCreds();
            console.log('[whatsapp] session rejected (401) - cleared identity; will show QR to re-pair');
            writeStatus('REPAIR_NEEDED', 'session rejected - re-scan QR');
          } catch (e) {
            console.warn('[whatsapp] creds cleanup failed:', e?.message || e);
          }
        }
        setTimeout(() => startSock(onMessage), 4000);
      } else {
        console.log('[whatsapp] reconnecting in 4s...');
        setTimeout(() => startSock(onMessage), 4000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const m of messages) {
      try {
        await onMessage(sock, m);
      } catch (e) {
        console.error('[whatsapp] handler error:', e?.message || e);
      }
    }
  });

  return sock;
}
