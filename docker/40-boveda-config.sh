#!/bin/sh
# Genera config.json con la URL pública del gateway cada vez que arranca el contenedor.
# Así la misma imagen funciona en local y en Docker Lab cambiando solo API_URL.
set -eu

API_URL="${API_URL:-http://localhost:8080}"
export API_URL

envsubst '${API_URL}' < /etc/boveda/config.json.template > /usr/share/nginx/html/config.json
echo "boveda-frontend: config.json generado con API_URL=${API_URL}"
