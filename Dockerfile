# Pepparkaksgänget: the game, fieldkit's static host and the shared room. No npm dependencies, so nothing to install.
FROM node:22-alpine
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0
WORKDIR /app
COPY package.json server.js room.js ./
COPY shared ./shared
COPY public ./public
# the engine parts the server and the page use (not its tests or examples)
COPY fieldkit/package.json ./fieldkit/
COPY fieldkit/server ./fieldkit/server
COPY fieldkit/pwa ./fieldkit/pwa
COPY fieldkit/core ./fieldkit/core
COPY fieldkit/wire ./fieldkit/wire
COPY fieldkit/gfx ./fieldkit/gfx
COPY fieldkit/client ./fieldkit/client
COPY fieldkit/audio ./fieldkit/audio
COPY fieldkit/input ./fieldkit/input
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server.js"]
