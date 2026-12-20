# Etapa 1: compila la aplicación Angular
FROM node:22-alpine AS construccion
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# Etapa 2: sirve los archivos estáticos con nginx
FROM nginx:1.27-alpine
ENV API_URL=http://localhost:8080
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/config.json.template /etc/boveda/config.json.template
COPY --chmod=755 docker/40-boveda-config.sh /docker-entrypoint.d/40-boveda-config.sh
COPY --from=construccion /app/dist/boveda-frontend/browser /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
