FROM node:20-slim

WORKDIR /app

# install minimal native deps libsignal/whatsapp-rust-bridge may need
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates libc6 \
 && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
CMD ["node", "src/index.js"]
