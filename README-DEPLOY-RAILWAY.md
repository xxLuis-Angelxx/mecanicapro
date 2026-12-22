# MecánicaPro — preparación para despliegue gratuito en Railway

Esta copia está preparada para publicarse desde GitHub en Railway. Se excluyeron `node_modules`, el archivo local `backend/.env` y archivos de compilación. No publiques secretos ni archivos `.env` reales en GitHub.

## Arquitectura

- Website: React + Vite (`/frontend`), sitio estático gratuito de Railway.
- API: Node.js + Express (`/backend`).
- Datos: MySQL en Railway.

> Railway Free ofrece USD 5 mensuales de uso de contenedores. El backend y MySQL pueden suspenderse por inactividad y despertarse con la siguiente solicitud; al agotar el crédito, los servicios se detienen hasta el siguiente ciclo. Es apropiado para una primera demostración académica, no para prometer disponibilidad empresarial permanente.

## 1. Subir el código a GitHub

1. Crea un repositorio nuevo llamado `mecanicapro`.
2. Sube el contenido de esta carpeta (deben quedar `frontend/` y `backend/` directamente en la raíz del repositorio).
3. No subas `backend/.env`, contraseñas ni `node_modules`.

## 2. Crear el proyecto en Railway

1. Crea un proyecto vacío.
2. Añade un servicio **MySQL**.
3. Antes de la primera inicialización, configura `MYSQL_DATABASE=mecanicapro` en el servicio MySQL, si el template lo permite. Confirma que el servicio tenga un volumen persistente montado en `/var/lib/mysql`.
4. Añade un servicio de backend desde el mismo repositorio GitHub. Llámalo `Backend`.
   - Root Directory: `/backend`.
   - Build Command: `npm ci`
   - Start Command: `npm start`
   - El inicializador utiliza una copia de los datos de demostración ubicada en `backend/src/data/initialData.js`, por lo que el backend ya no depende de archivos fuera de su carpeta.
5. Añade un servicio **Website** desde el mismo repositorio. Llámalo `Frontend`.
   - Root Directory: `/frontend`
   - Build Command: `npm ci && npm run build`
   - Output Directory: `dist`
   - Fallback file para SPA: `index.html`

## 3. Variables del servicio Backend

Crea estas variables en `Backend`:

```env
CLIENT_ORIGIN=https://${{Frontend.RAILWAY_PUBLIC_DOMAIN}}
MYSQL_HOST=${{MySQL.MYSQLHOST}}
MYSQL_PORT=${{MySQL.MYSQLPORT}}
MYSQL_USER=${{MySQL.MYSQLUSER}}
MYSQL_PASSWORD=${{MySQL.MYSQLPASSWORD}}
MYSQL_DATABASE=${{MySQL.MYSQLDATABASE}}
JWT_SECRET=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO_DE_64_CARACTERES
JWT_EXPIRES_IN=8h
ADMIN_NAME=Administrador
ADMIN_EMAIL=TU_CORREO_ADMIN
ADMIN_PASSWORD=UNA_CLAVE_ADMIN_DE_AL_MENOS_12_CARACTERES
ADMIN_RESET_PASSWORD=false
```

No configures `PORT` manualmente: Railway proporciona esa variable. Genera un JWT_SECRET aleatorio; no reutilices la clave local ni una contraseña de ejemplo. `ADMIN_PASSWORD` debe tener entre 12 y 72 bytes según la validación del proyecto.

## 4. Variable del servicio Frontend

Crea en `Frontend`:

```env
VITE_API_URL=https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}/api
```

Vite inserta esta variable durante la compilación, por lo que después de añadirla debes volver a desplegar `Frontend`.

## 5. Inicializar el esquema y los datos

1. Ejecuta `backend/database/schema.sql` en la base MySQL `mecanicapro`. Este archivo contiene las tablas `users`, `services`, `quotes`, `quote_items` y `payments`.
2. No ejecutes un INSERT manual de administrador con un hash antiguo. El inicializador lo crea con `ADMIN_PASSWORD` y bcrypt.
3. Instala Railway CLI, inicia sesión y vincula el proyecto:

```bash
npm install -g @railway/cli
railway login
railway link
```

4. Ejecuta el inicializador dentro del servicio Backend, que dispone de conexión privada a MySQL:

```bash
railway ssh --service Backend -- npm run db:init
```

El inicializador agrega servicios y cotizaciones de demostración y crea el usuario administrador si no existe. Si ya existe y necesitas cambiar su contraseña, usa `ADMIN_RESET_PASSWORD=true` durante una ejecución y luego vuelve a dejarlo en `false`.

## 6. Verificar el despliegue

1. Abre `https://TU-DOMINIO-BACKEND.up.railway.app/api/health`; debe responder `ok: true` y `connected: true`.
2. Abre la URL pública de `Frontend`.
3. Prueba registro de cliente, inicio de sesión, catálogo, solicitud de cotización y el panel administrador.
4. Prueba recargar directamente una ruta como `/admin/dashboard`; debe cargar gracias al fallback `index.html`.
5. Comprueba los logs de `Backend` y las tablas de MySQL después de cada operación.

## 7. Dominio propio

Primero puedes usar el subdominio gratuito `*.up.railway.app`. Para usar `mecanicapro.com` o `mecanicapro.pe`, debes comprar el dominio a un registrador. En Railway, añade el dominio en la configuración del servicio `Frontend` y configura los registros DNS que Railway indique. El plan Free admite un dominio personalizado en un Website; los servicios de contenedor no admiten dominio personalizado en Free.

## 8. Antes de presentarlo como producción

- Mantén `backend/.env` fuera de GitHub y rota cualquier secreto que hayas compartido previamente.
- Revisa el consumo mensual de Railway; el crédito de USD 5 no garantiza funcionamiento permanente.
- Configura copias de seguridad de MySQL.
- Recuerda que los pagos actuales son simulados, no cobros reales.
- Ejecuta una prueba completa de registro, acceso, roles, CRUD y cotizaciones desde el dominio público.
