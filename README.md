# WhatsApp AI Agent

A personal WhatsApp AI agent that replies on your behalf using your real number.
Built with [Baileys](https://github.com/WhiskeySockets/Baileys) (WhatsApp connection) + an OpenAI-compatible LLM endpoint (jugaar.ai / GLM).

## What it does

- Reads every incoming WhatsApp message on your number.
- Replies automatically as if it were you, in your tone.
- Keeps a rolling memory of recent messages per chat.
- Has a configurable persona (`data/persona.txt`) + personal facts (`data/facts.json`).
- Skips groups, broadcasts, status, and your own messages.
- Includes a kill switch, owner commands, rate limiting, and human-like typing delays.

## Stack

- Node.js (ESM)
- `@whiskeysockets/baileys` — WhatsApp connection (pairing-code auth)
- `openai` SDK pointed at `https://llm2.jugaar.ai/v1` (model `opencode:glm-5.2`)
- `pino` logging, `dotenv` config

## Project layout

```
task_ai/
├── src/
│   ├── index.js       # entry point
│   ├── whatsapp.js    # Baileys socket, pairing code, reconnect
│   ├── ai.js          # LLM client + prompt assembly
│   ├── memory.js      # persona + facts + per-chat history
│   ├── handler.js     # message filtering, rate limit, reply orchestration
│   └── config.js      # env parsing
├── data/
│   ├── persona.txt    # your tone / rules (edit this)
│   ├── facts.json     # your personal info (edit this)
│   ├── history.json   # auto-managed per-chat context (gitignored)
│   └── auth_state/    # Baileys session (gitignored)
├── .env               # secrets (gitignored)
├── .env.example       # template
└── ecosystem.config.cjs  # PM2 config
```

## Quick start (local)

1. Requirements: Node.js 20+.

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and set at least:
   - `JUGAAR_API_KEY` — your jugaar.ai key
   - `BOT_NUMBER` — your full international number, no `+`, no spaces (e.g. `919999999999`)

4. Run:
   ```bash
   npm start
   ```

5. On first run you'll see an **8-digit pairing code** in the terminal:
   ```
   =================== PAIRING CODE ===================
      12345678
   ====================================================
   ```
   On your phone: **WhatsApp → Settings → Linked Devices → Link a Device → "Link with phone number instead"** → enter the code.

   The session is saved to `data/auth_state/`, so you won't need to re-pair on restart.

> If you prefer scanning a QR code instead, set `USE_PAIRING_CODE=false` in `.env`.

## Configuring personality

- **`data/persona.txt`** — describes your tone, voice, and hard rules. Edit freely.
- **`data/facts.json`** — your name, occupation, common replies, etc. Used as private context. Never quoted back.
- Edit either file at any time; changes apply to the next message (restart not required).

## Owner commands

Send these to **yourself** (your own number's self-chat):
- `!on` — enable auto-reply
- `!off` — disable auto-reply
- `!status` — show current state and model

You can also force the bot off at startup with `ENABLED=false` in `.env`.

## Environment variables

| Var | Default | Description |
|---|---|---|
| `JUGAAR_API_KEY` | — | Required. jugaar.ai key. |
| `JUGAAR_BASE_URL` | `https://llm2.jugaar.ai/v1` | LLM endpoint. |
| `MODEL` | `opencode:glm-5.2` | Model id. Others: `opencode:glm-5.1`, `opencode:kimi-k2.7-code`, `opencode:deepseek-v4-pro`, `opencode:qwen3.7-max`. |
| `BOT_NUMBER` | — | Your number in international form (digits only). |
| `USE_PAIRING_CODE` | `true` | `true` = pairing code, `false` = QR. |
| `OWNER_JID` | `<BOT_NUMBER>@s.whatsapp.net` | JID allowed to use owner commands. |
| `ENABLED` | `true` | Auto-reply on at startup. |
| `LOG_LEVEL` | `info` | pino/baileys log level (`silent`, `warn`, `info`, `debug`). |
| `MAX_REPLIES_PER_MIN` | `8` | Per-chat rate limit to avoid spam detection. |
| `FRESHNESS_SECONDS` | `30` | Ignore messages older than this (prevents backlog replies on restart). |

## Deploy on DigitalOcean (recommended)

1. Create an Ubuntu 24.04 droplet (cheapest plan is fine). SSH in.

2. Install Node 20:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. Upload the project (or `git clone` your repo) and install:
   ```bash
   cd task_ai
   npm ci
   ```

4. Configure:
   ```bash
   cp .env.example .env
   nano .env   # set JUGAAR_API_KEY and BOT_NUMBER
   ```

5. Install PM2 and start:
   ```bash
   sudo npm install -g pm2
   pm2 start ecosystem.config.cjs
   pm2 logs wa-ai-agent     # watch the pairing code on first run
   ```

6. Make it survive reboots:
   ```bash
   pm2 save
   pm2 startup              # run the command it prints
   ```

7. Enter the pairing code on your phone once. Done.

### Useful PM2 commands
```bash
pm2 status
pm2 logs wa-ai-agent
pm2 restart wa-ai-agent
pm2 stop wa-ai-agent
```

## Safety / things to know

- **Unofficial**: Baileys is not affiliated with WhatsApp and is against their Terms of Service. There is a small risk of your number being banned. Mitigations already included: rate limiting, typing delays, no bulk sending. Use at your own risk.
- **Privacy**: every incoming message is sent to your LLM provider (jugaar.ai) for inference.
- **Accuracy**: the bot may say something slightly off while impersonating you. Constrain it via `data/persona.txt`, and keep sensitive decisions (money, codes, appointments) deflected via the persona rules already in place.
- **Stays online**: the bot only replies while the process is running. A VPS keeps it alive 24/7; your local PC will stop when it sleeps.

## Troubleshooting

- **Bot not replying**: run `pm2 logs wa-ai-agent`, confirm it says `connected as ...`. Check `ENABLED` and that the message isn't from yourself / a group.
- **"Connection closed"** / keeps reconnecting: WhatsApp may have dropped the session. Delete `data/auth_state/` and re-pair.
- **AI errors**: verify `JUGAAR_API_KEY` and `JUGAAR_BASE_URL`. Test with:
  ```bash
  curl -H "Authorization: Bearer $JUGAAR_API_KEY" https://llm2.jugaar.ai/v1/models
  ```
- **Replied to old messages after restart**: lower `FRESHNESS_SECONDS`.
