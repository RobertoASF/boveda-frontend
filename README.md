# Bóveda Mítica - Frontend

Aplicación Angular de la tienda y comunidad de cartas coleccionables Bóveda Mítica. Consume los microservicios a través del API Gateway (`/api/**`).

## Tecnologías

- Angular 22 con componentes standalone, signals y detección de cambios sin zone.js.
- Bootstrap 5.3 y hoja de estilos propia basada en tokens (`src/styles/tokens.css`).
- RxJS para el estado compartido (sesión y carrito).
- Jasmine y Karma para las pruebas unitarias, con cobertura en formato lcov.
- nginx 1.27 (Alpine) para servir la aplicación compilada en Docker.

## Requisitos

- Node.js 22 y npm 10.
- Google Chrome para las pruebas en modo headless.
- El backend levantado (gateway en `http://localhost:8080`) para usar la aplicación con datos.

## Ejecución local

```bash
npm ci
npm start
```

`npm start` levanta el servidor de desarrollo en `http://localhost:5173`. Elegí ese puerto porque el gateway ya lo acepta en su lista CORS por defecto.

La URL del gateway se lee de `public/config.json` antes de iniciar Angular. En desarrollo apunta a `http://localhost:8080`.

Cuentas de demostración que crea ms-usuarios:

- `admin` / `Admin#2026` (rol ADMIN)
- `moderador` / `Moderador#2026` (rol MODERADOR)
- `cliente` / `Cliente#2026` (rol CLIENTE)

## Compilación

```bash
npm run build
```

El resultado queda en `dist/boveda-frontend/browser`.

## Docker

```bash
docker build -t boveda-frontend .
docker run -p 80:80 -e API_URL=http://localhost:8080 boveda-frontend
```

El Dockerfile tiene dos etapas. La primera compila con `node:22-alpine`. La segunda copia los archivos a `nginx:1.27-alpine`, que trae `wget` para el healthcheck.

La URL del gateway se define al arrancar el contenedor, no al compilar:

- `API_URL` es la URL pública del gateway tal como la ve el navegador. Si no se define, vale `http://localhost:8080`.
- El script `docker/40-boveda-config.sh` corre desde `/docker-entrypoint.d/` al iniciar nginx. Genera `/usr/share/nginx/html/config.json` con `envsubst` a partir de `docker/config.json.template`.
- `main.ts` descarga `config.json` (sin caché) antes del bootstrap y entrega la URL a la aplicación con el token `CONFIGURACION`. Si el archivo falta o trae un valor inválido, la aplicación usa `http://localhost:8080`.
- nginx responde `index.html` para cualquier ruta del router (fallback de SPA) y marca `config.json` como `no-store`.

Así la misma imagen sirve para local y para Docker Lab: solo cambia `API_URL`. Si el frontend se publica en otro origen, ese origen tiene que estar en `CORS_ORIGENES` del gateway.

## Estructura

```
src/
  main.ts                    carga config.json y arranca la aplicación
  styles/                    tokens, base, componentes y transiciones globales
  app/
    app.ts, app.routes.ts    layout y rutas con carga diferida
    core/
      configuracion.ts       lectura de la URL del gateway
      modelos/               interfaces de los DTO del backend
      servicios/             un servicio por dominio, sesión, carrito, avisos
      interceptores/         token JWT y manejo de errores
      guards/                sesión, rol e invitado
      utilidades/            validadores, formato CLP y fechas, FLIP, movimiento
    compartido/              encabezado, carrito, modal, avisos, paleta, tarjeta
    paginas/
      tienda/                inicio, catálogo, detalle, checkout, pedidos
      cuenta/                ingreso, registro, recuperación, perfil
      foro/                  temas, detalle, editor, reportes
      moderacion/            reportes, sanciones, resumen
      admin/                 productos, pedidos, usuarios, categorías, normas
  testing/                   datos sintéticos y utilidades de prueba
```

## Funcionalidades

Tienda:

- Catálogo con filtros por edición, rareza, tipo, texto, disponibilidad y orden.
- Vista rápida, detalle de producto y temas del foro asociados al producto.
- Carrito persistido en `localStorage`, con tope de stock y de 20 unidades por producto.
- Checkout en tres pasos con despacho o retiro y pago simulado.
- Mis pedidos con detalle, historial de estados, pago y cancelación.

Cuenta:

- Registro con las mismas reglas de clave que ms-usuarios: 8 a 64 caracteres, mayúscula, minúscula, número, carácter especial y sin espacios.
- Ingreso, perfil, cambio de clave, sanciones vigentes y mis reportes.
- Recuperación con código de 6 dígitos (en esta versión el backend devuelve el código y la pantalla lo muestra).

Foro:

- Categorías, búsqueda por texto y autor, detalle con comentarios.
- Crear y editar temas con producto opcional, comentar, editar y eliminar lo propio.
- Reportar temas o comentarios eligiendo la norma infringida.
- Aviso cuando la cuenta tiene una suspensión o baneo vigente.

Moderación (MODERADOR y ADMIN):

- Cola de reportes por estado, resolución con ocultamiento y sanción.
- Sanciones con opción de levantar (el baneo solo lo aplica o levanta ADMIN).
- Resumen con métricas y reportes por norma.
- Fijar, cerrar y ocultar temas y comentarios desde el foro.

Administración (ADMIN):

- Productos: crear, editar, ajustar stock, activar y desactivar.
- Pedidos: resumen por estado, filtro y cambio al siguiente estado permitido.
- Usuarios, categorías del foro y normas de la comunidad.

## Patrones

- Observer: `SesionService` y `CarritoService` publican su estado con un `BehaviorSubject`. Los componentes lo consumen como señal con `toSignal`.
- Servicios por dominio: `CatalogoService`, `PedidosService`, `CuentasService`, `ForoService` y `ModeracionService` usan `ApiService`, que antepone la URL del gateway y extrae `datos` de la respuesta `{exito, mensaje, datos, fecha}`.
- Interceptores: `tokenInterceptor` agrega `Authorization: Bearer` solo a las llamadas al gateway. `erroresInterceptor` muestra el `mensaje` del backend y, ante un 401, cierra la sesión y envía al ingreso.
- Guards: `sesionGuard`, `rolGuard(...roles)` e `invitadoGuard`. Las rutas privadas cargan su componente de forma diferida.
- Componentes agrupados por funcionalidad, con formularios reactivos que replican las validaciones de los DTO.

## Interfaz y movimiento

- Todos los colores, tipografías, radios, curvas y duraciones salen de `src/styles/tokens.css`.
- Las tipografías (Bricolage Grotesque, DM Sans, JetBrains Mono) vienen de `@fontsource`, sin depender de servicios externos.
- Las transiciones de ruta usan la View Transitions API (`withViewTransitions`).
- Modales, carrito y paleta siguen el ciclo `closed`, `opening`, `open`, `closing`. El DOM se desmonta recién cuando termina la animación de salida.
- `--m-scale` ajusta todas las duraciones. Vale 0,01 con `prefers-reduced-motion`.
- No usé librerías de animación: todo es CSS y Web Animations API.

## Pruebas

```bash
npm test          # modo observación
npm run test:ci   # una ejecución con cobertura
```

Karma usa `ChromeHeadless` (configurado en `karma.conf.js`). En un contenedor sin sandbox se puede usar `npx ng test --no-watch --coverage --browsers=ChromeHeadlessCI`.

Resultado de la última ejecución: 120 pruebas aprobadas. Cobertura:

- Sentencias: 97,34%
- Ramas: 94,04%
- Funciones: 89,98%
- Líneas: 98,78%

Las pruebas cubren servicios (contratos de cada endpoint), interceptores, guards, validador de clave, carga de `config.json`, componentes compartidos y cada página, incluida la interacción con el DOM. Todos los datos de prueba son sintéticos (`src/testing/datos.ts`), no corresponden a registros reales de la base de datos.

El reporte lcov queda en `coverage/boveda-frontend/lcov.info`.

## SonarQube

`sonar-project.properties` define las fuentes, excluye las pruebas y lee la cobertura desde `coverage/boveda-frontend/lcov.info`:

```bash
npm run test:ci
npx @sonar/scan -Dsonar.host.url=http://localhost:9000 -Dsonar.token=TU_TOKEN
```
