FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN npm install --no-audit --no-fund || yarn || true
COPY . .
RUN npm run build || true
EXPOSE 5173
CMD ["npm","run","dev"]
