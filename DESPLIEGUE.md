# Despliegue de Miffy Shop

## Aiven MySQL

Aiven retiró MySQL Free. Su plan Developer cuesta US$5 al mes. Para un despliegue gratuito con MySQL, usa un proveedor compatible con MySQL y configura el nombre de base asignado. Si usas una instancia MySQL de Aiven, la base predeterminada es `defaultdb`. En una terminal del backend configura `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=defaultdb`, `DB_TLS=1` y el certificado CA del servicio en `DB_CA_PEM`. Ejecuta `node --env-file-if-exists=.env inicializar-db.js` para crear el esquema y cargar el catálogo inicial. Para una cuenta de administración nueva ejecuta `npm run admin` con `MIFFY_ADMIN_EMAIL` y `MIFFY_ADMIN_PASSWORD` definidos en la terminal.

## Render

Conecta el repositorio a un Web Service Free. El archivo `render.yaml` define `Backend` como directorio raíz, `npm ci` como compilación, `npm start` como arranque y `/health` como comprobación de conexión. Introduce las variables de Aiven en el entorno privado de Render. En `APP_ORIGIN`, pon la URL HTTPS exacta del frontend, sin barra final. Swagger queda disponible en `/docs/` del backend y el JSON en `/api/openapi.json`.

## Vercel

Importa el mismo repositorio como proyecto Vite en plan Hobby. Selecciona `Frontend` como directorio raíz. Comprueba que el destino de `/api/:path*` en `Frontend/vercel.json` coincida con el dominio asignado por Render. La reescritura mantiene las peticiones y la cookie de sesión en el origen de Vercel.

Verifica en el enlace público el catálogo, el inicio de sesión, el panel y la descarga del PDF. Para una recuperación enviada por correo, configura un transporte de correo accesible desde el servicio de backend. Guarda las credenciales en las variables del proveedor.

## Recuperación por Gmail en la instalación local

En **Mi cuenta → Olvidé mi contraseña**, escribe el correo registrado. El enlace que recibe esa dirección dura 15 minutos y permite un solo cambio.

Para enviar por Gmail con Nodemailer, activa la verificación en dos pasos en la cuenta remitente y genera una contraseña de aplicación de Google. Guarda el correo y esa contraseña exclusivamente en `Backend/.env` de tu equipo. Copia la configuración de `.env.example` y usa `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS` y `APP_ORIGIN` con la dirección donde abres Miffy Shop. Si no indicas `SMTP_FROM`, se usará `SMTP_USER`. Reinicia Node después de guardar.

[Contraseñas de aplicación de Google](https://support.google.com/accounts/answer/185833)
