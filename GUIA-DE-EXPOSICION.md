# Miffy Shop · Guía de exposición

## Antes de presentar

Abre **Mi cuenta** (ícono de persona arriba a la derecha), inicia sesión como administradora y selecciona **Administrar tienda**. Después de entrar aparece también el botón **Panel**. El panel tiene las pestañas **Inventario, Estadísticas, Accesos y Conexión**. Para una cuenta nueva de administración, inicia el proyecto con `./Iniciar-Miffy.ps1 -CrearAdmin`. El registro público solo crea cuentas de cliente.

En **Conexión**, se muestran el nombre y puerto que devuelve MariaDB. Para usar la base principal, inicia **MySQL** en XAMPP y usa el iniciador. El archivo `Backend/bd.sql` instala las tablas y los cinco productos iniciales en **miffy-shop**. El puerto habitual de XAMPP es **3306**.

## 1. Objetivo

**Administrar una tienda académica de ropa y maquillaje**. Un cliente puede explorar productos, agregar artículos a la bolsa y registrar pedidos. Un administrador puede manejar el inventario, descargar reportes y consultar accesos. El pedido descuenta existencias en MariaDB. La demostración no realiza cobros bancarios. El objetivo está en `README.md`.

## 2. Menú

La cabecera contiene **Tienda, Ropa y Maquillaje**. En pantallas estrechas, el ícono de tres líneas abre esas opciones. A la derecha están **Buscar, Mi cuenta y Bolsa**. El panel de administración añade su menú de cuatro pestañas. Código: `Frontend/src/main.jsx` y `Frontend/src/panel.jsx`.

## 3. CRUD y eliminación lógica

Ve a **Panel → Inventario**. **Nuevo producto** corresponde a crear; la tabla muestra los registros; **Editar** actualiza; **Archivar** realiza la baja lógica. **Restaurar** vuelve a publicar un producto archivado.

- Crear: `POST /api/admin/productos`
- Leer: `GET /api/productos` para el catálogo y `GET /api/admin/productos` para el inventario completo
- Editar: `PUT /api/admin/productos/:id`
- Archivar: `DELETE /api/admin/productos/:id`
- Restaurar: `PATCH /api/admin/productos/:id/restaurar`

Las rutas están en `Backend/rutas/api.js`, los controles en `Backend/controladores/productos.js` y las consultas parametrizadas en `Backend/modelos/productos.js`. La baja registra una fecha en `productos.eliminado_en`. Así el catálogo omite el producto y los pedidos antiguos conservan su referencia.

## 4. Frontend en React

`Frontend/src/main.jsx` contiene la tienda y la bolsa. `Frontend/src/panel.jsx` contiene cuenta, acceso y administración. `Frontend/src/api.js` hace las llamadas HTTP con `fetch`. `Frontend/src/style.css` controla la presentación. Vite compila React con `npm run build` dentro de `Frontend`.

## 5. Backend en Node.js y conexión a la base

`Backend/index.js` ejecuta Express. Las carpetas siguen este flujo:

```text
React → Frontend/src/api.js → /api
       → Backend/rutas/api.js
       → Backend/controladores/  sesión, permisos y validaciones
       → Backend/modelos/        consultas de productos
       → Backend/config/bd.js    pool mysql2/promise
       → MariaDB de XAMPP        base miffy-shop
```

**Panel → Conexión** muestra la base, el puerto y la versión consultados en vivo. `Backend/bd.sql` define las tablas, claves foráneas y datos iniciales.

## 6. Validaciones

Hay validaciones del formulario y reglas obligatorias en el backend. Si se envía una petición directa, Node.js vuelve a verificar los datos.

| Entrada | Qué comprueba el backend | Archivo |
| --- | --- | --- |
| Producto | Nombre de 2–80 caracteres; categoría e imagen admitidas; precio positivo con hasta dos decimales; stock entero de 0 a 999999; descripción de 3–240 caracteres. | `controladores/productos.js`, función `checked` |
| Identificador | Entero positivo de hasta nueve dígitos. | `rutas/api.js`, `api.param('id', ...)` |
| Registro | Nombre de 2–80 caracteres, formato y longitud del correo, correo único, contraseña de nivel intermedio o fuerte. | `controladores/auth.js`, función `register` |
| Acceso | Formato del correo, longitud de contraseña, CAPTCHA vigente y de un solo uso, credenciales y bloqueo. | `controladores/auth.js`, función `login` |
| Pedido | Productos únicos, cantidades enteras de 1 a 20, existencia, stock suficiente, producto activo y sesión autenticada. El servidor recalcula el precio y el total con datos de la base. | `controladores/tienda.js`, función `order` |
| Recuperación | Correo válido, token con formato correcto, vigencia, uso único y fortaleza de la nueva clave. | `controladores/auth.js`, funciones `forgot` y `reset` |

Prueba un precio negativo, luego repite con precio válido. Para demostrar la segunda capa, envía desde Swagger un stock negativo: la API debe responder **400**.

## 7. Reporte PDF

Ve a **Panel → Inventario → Descargar PDF**. La biblioteca es **PDFKit**, declarada en `Backend/package.json` e importada como `PDFDocument` en `Backend/controladores/tienda.js`. La función `report` consulta productos activos, suma unidades y genera **Miffy-inventario.pdf**. La ruta es **GET /api/admin/inventario.pdf** y exige permiso de administración.

## 8. Gráfico estadístico

Ve a **Panel → Estadísticas**. El área turquesa muestra el importe diario de los pedidos registrados en los últimos 14 días. La línea oscura muestra el promedio móvil de hasta tres días. Puedes pasar el puntero, tocar el gráfico o mover el selector de día. Los días sin pedidos valen cero. El gráfico usa **React y la API Canvas 2D del navegador**. Las barras inferiores muestran existencias por categoría. Busca `PUNTO 8` en `Frontend/src/SalesChart.jsx` y `Backend/controladores/tienda.js`. La ruta es **GET /api/admin/estadisticas**.

## 9. Fortaleza y almacenamiento de contraseña

El indicador **débil**, **intermedia** o **fuerte** se muestra al iniciar sesión, registrar una cuenta o cambiar la clave. La intermedia pide al menos 10 caracteres, letras y números. La fuerte pide al menos 14 con mayúscula, minúscula, número y símbolo. Node.js exige un nivel intermedio o fuerte al guardar una contraseña. Guarda un **hash scrypt** con sal aleatoria en `usuarios.clave`. En el login compara el hash derivado de la clave ingresada con el almacenado. Busca `PUNTO 9` en `Frontend/src/panel.jsx` y `Backend/controladores/auth.js`.

## 10. Login, permisos y CAPTCHA

Ve a **Mi cuenta**. El CAPTCHA aritmético vence en tres minutos y se consume al enviarlo. Con credenciales correctas, el servidor crea una sesión y envía una cookie **HttpOnly**. Las rutas de pedidos requieren autenticación y las de `/api/admin` requieren rol **admin**. El registro público asigna rol **cliente**. Código: `captcha`, `login`, `session`, `signed` y `admin` en `Backend/controladores/auth.js`.

## 11. Tres intentos de acceso

Con una cuenta de prueba, introduce una contraseña incorrecta y resuelve un CAPTCHA nuevo en cada intento. El primer y segundo fallo indican cuántos quedan. El tercero bloquea la cuenta por **cinco minutos** y el formulario muestra una cuenta regresiva. El backend responde **429** durante ese tiempo. Un CAPTCHA incorrecto se rechaza antes de contar el intento de contraseña. La tabla `intentos` conserva el bloqueo y la función `login` lo comprueba. Busca `PUNTOS 10 Y 11` en `Backend/controladores/auth.js`.

## 12. Recuperación de contraseña

Ve a **Mi cuenta → Olvidé mi contraseña**. Escribe el correo registrado. El servidor genera un enlace válido durante **15 minutos**, guarda el hash del token y permite usarlo una sola vez. Al guardar la nueva contraseña, invalida sesiones anteriores y elimina el bloqueo de esa cuenta. La respuesta al público es genérica para no revelar qué correos existen.

- **Modo local.** Configura `LOCAL_RECOVERY=1` en `Backend/.env`. El enlace aparece en `Backend/.recuperacion/` y se abre manualmente para la demostración.
- **Correo real.** Configura SMTP con `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`. La biblioteca de correo es **Nodemailer**. La entrega por correo depende de las credenciales del proveedor.

Código: `forgot` y `reset` en `Backend/controladores/auth.js`; tabla `recuperaciones`.

## 13. Log de acceso

Ve a **Panel → Accesos**. El administrador puede revisar usuario, IP, evento, navegador y fecha y hora. La tabla `accesos` guarda **ingreso** al autenticar y **salida** al pulsar **Cerrar sesión**. Cerrar la pestaña o perder conexión no registra un cierre de sesión. Código: `audit` y `logout` en `Backend/controladores/auth.js`; la consulta es `GET /api/admin/accesos`.

## 14. Diseño móvil

El mismo frontend reorganiza las tarjetas en dos columnas, muestra un menú compacto y adapta los formularios y paneles al ancho disponible. Código: las reglas para 980 px y 650 px en `Frontend/src/style.css`. Para exponer, activa la vista móvil de las herramientas del navegador. El servidor de demostración escucha en la interfaz local del equipo. Un teléfono físico necesita una URL accesible desde el teléfono.

## 15. Documentación de la API

Abre **http://127.0.0.1:3030/docs/**. **Swagger UI** presenta métodos, rutas, cuerpos de ejemplo, respuestas y protección por cookie. El documento JSON está en **/api/openapi.json** y su fuente en `Backend/rutas/openapi.js`. Para probar una ruta administrativa, inicia sesión como administradora primero en el mismo origen.

## 16. GitHub y Telegram

**Pendiente de publicación.** El ZIP y las dos carpetas están preparados para subir el código. Hace falta identificar la cuenta o repositorio de entrega. Mantén fuera del repositorio `.env`, contraseñas locales, datos de MariaDB, archivos de recuperación y `node_modules`. El representante del grupo envía el enlace al Inbox de Telegram.

## 17. Alojamiento gratuito

**Pendiente de publicación.** La instalación evaluada es local. Para publicar la aplicación completa hacen falta un servicio que ejecute Node.js y una base MariaDB/MySQL accesible para ese servicio. XAMPP local sirve para desarrollo y prueba. En el despliegue, se configuran base, origen HTTPS, cookies seguras y SMTP por variables de entorno. El enlace público se añade al mensaje del representante.

## Orden para mostrarlo en clase

1. Abre la tienda, filtra **Ropa** y agrega un artículo a la bolsa.
2. Entra como administradora con CAPTCHA y abre **Conexión** para mostrar la base efectiva.
3. En **Inventario**, crea y edita un producto, luego archívalo y restáuralo.
4. Descarga el PDF y abre **Estadísticas**.
5. Cierra sesión y vuelve a entrar para mostrar ambos eventos en **Accesos**.
6. Abre **/docs/** y muestra la tienda en vista móvil.
