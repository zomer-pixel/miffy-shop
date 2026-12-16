# Miffy Shop

**Objetivo.** Administrar una tienda académica de ropa y maquillaje, publicar un catálogo, registrar pedidos sin cobro en línea y consultar el inventario y los accesos.

## Abrir en Windows

1. Extrae el proyecto. Abre la carpeta **Miffy-Shop** en Visual Studio Code.
2. Inicia **MySQL** en el panel de XAMPP. Desde PowerShell en esta carpeta, ejecuta `./Iniciar-Miffy.ps1 -CrearAdmin` si necesitas una primera cuenta administradora. Para arranques posteriores usa `./Iniciar-Miffy.ps1`.
3. Visita **http://127.0.0.1:3030**. Desde **Mi cuenta** puedes entrar al panel de administración con esa cuenta o registrarte como cliente.

El iniciador importa `Backend/bd.sql` en `miffy-shop` y comprueba las dependencias. Si el MySQL de XAMPP usa otra configuración, define `DB_HOST`, `DB_PORT`, `DB_USER` y `DB_PASSWORD` en la terminal antes de iniciar. También puedes usar `-Aislado` para levantar un directorio MariaDB separado en el puerto 3317 con los binarios de XAMPP. Esa modalidad es para demostraciones locales en un equipo de confianza.

## Dónde se conectan las capas

| Capa | Archivo y responsabilidad |
| --- | --- |
| React | `Frontend/src/api.js` centraliza las llamadas a `/api`. |
| Rutas Node.js | `Backend/rutas/api.js` valida la sesión y el permiso de administración antes de habilitar el CRUD. |
| Controladores | `Backend/controladores/productos.js` valida nombre, categoría, precio, stock, descripción e imagen en el servidor. |
| Modelos y base | `Backend/modelos/productos.js` ejecuta consultas parametrizadas mediante el pool de `Backend/config/bd.js`. `Backend/bd.sql` crea la base compatible con XAMPP. |

**Ejemplo.** Al guardar un producto, React envía `POST /api/admin/productos`. Node.js valida permisos y campos, y el modelo inserta el registro en MariaDB. Para archivarlo, el modelo fija `eliminado_en`. El catálogo lo omite y el panel puede restaurarlo. La pestaña **Conexión** del panel muestra este recorrido.

## Demostración

- El cliente puede filtrar ropa y maquillaje, marcar favoritos, armar una bolsa y registrar pedidos. El backend valida cantidades, calcula el total y actualiza el stock en una sola transacción.
- El administrador puede crear, editar, archivar y restaurar productos, descargar el PDF de inventario, ver el gráfico de unidades por categoría y consultar la bitácora.
- El login usa un CAPTCHA aritmético de un solo uso. Tres contraseñas incorrectas bloquean la cuenta durante cinco minutos. El registro muestra la fortaleza de la contraseña. MariaDB guarda un hash scrypt con sal individual.
- El log anota usuario, IP, agente del navegador, evento y fecha y hora. La salida se registra al pulsar **Cerrar sesión**.
- La recuperación usa un enlace de un solo uso que vence en 15 minutos. La respuesta pública no revela si existe el correo. Para entregarlo por correo, configura **SMTP** en `Backend/.env` usando `.env.example`. Para una demostración local, configura `LOCAL_RECOVERY=1` en ese archivo. El enlace aparecerá en un archivo privado de `Backend/.recuperacion/` y no se devuelve al navegador. El directorio está excluido de Git y del ZIP.

Consulta [la guía de exposición](GUIA-DE-EXPOSICION.md) para ubicar los 17 requisitos. La interfaz responde a pantallas estrechas y la documentación interactiva de la API está en `/docs/`. El catálogo, los usuarios, los pedidos y los logs se guardan en MariaDB. La publicación en GitHub y el alojamiento público quedan pendientes.
