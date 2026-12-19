# Card API — container image for Google Cloud Run (same setup as CS Dashboard).
# Cloud Run injects PORT and terminates TLS. Config comes from env vars set on
# the service; never bake .env into the image.
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "src/index.js"]
