CREATE DATABASE IF NOT EXISTS `miffy-shop` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `miffy-shop`;
CREATE TABLE IF NOT EXISTS usuarios(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,nombre VARCHAR(80) NOT NULL,email VARCHAR(160) NOT NULL UNIQUE,clave VARCHAR(220) NOT NULL,rol ENUM('cliente','admin') NOT NULL DEFAULT 'cliente');
CREATE TABLE IF NOT EXISTS sesiones(token CHAR(64) PRIMARY KEY,usuario INT UNSIGNED NOT NULL,vence DATETIME NOT NULL, FOREIGN KEY(usuario) REFERENCES usuarios(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS recuperaciones(token CHAR(64) PRIMARY KEY,usuario INT UNSIGNED NOT NULL,vence DATETIME NOT NULL, FOREIGN KEY(usuario) REFERENCES usuarios(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS intentos(llave CHAR(64) PRIMARY KEY,fallos INT NOT NULL DEFAULT 0,bloqueado_hasta BIGINT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS productos(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,nombre VARCHAR(80) NOT NULL,categoria ENUM('ropa','maquillaje') NOT NULL,precio DECIMAL(10,2) NOT NULL CHECK(precio>0),stock INT NOT NULL CHECK(stock>=0),detalle VARCHAR(240) NOT NULL,imagen ENUM('gloss','cardigan','blush','tee','balm') NOT NULL,eliminado_en DATETIME NULL);
CREATE TABLE IF NOT EXISTS pedidos(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,usuario INT UNSIGNED NOT NULL,total DECIMAL(12,2) NOT NULL,fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(usuario) REFERENCES usuarios(id));
CREATE TABLE IF NOT EXISTS pedido_detalle(pedido INT UNSIGNED NOT NULL,producto INT UNSIGNED NOT NULL,cantidad INT NOT NULL CHECK(cantidad>0),precio DECIMAL(10,2) NOT NULL,PRIMARY KEY(pedido,producto),FOREIGN KEY(pedido) REFERENCES pedidos(id),FOREIGN KEY(producto) REFERENCES productos(id));
-- PUNTO 13 — Bitácora de ingreso y salida en MariaDB de XAMPP.
CREATE TABLE IF NOT EXISTS accesos(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,usuario INT UNSIGNED NOT NULL,ip VARCHAR(45) NOT NULL,navegador VARCHAR(500) NOT NULL,evento ENUM('ingreso','salida') NOT NULL,fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(usuario) REFERENCES usuarios(id));
INSERT IGNORE INTO productos(id,nombre,categoria,precio,stock,detalle,imagen) VALUES
(1,'Cherry Kiss Gloss','maquillaje',48,20,'Brillo labial frambuesa con acabado luminoso.','gloss'),
(2,'Cardigan Rosé','ropa',159,12,'Tejido suave rosa empolvado. Talla única.','cardigan'),
(3,'Peach Cloud Blush','maquillaje',65,16,'Rubor compacto en un tono durazno suave.','blush'),
(4,'Cloud Tee','ropa',89,18,'Camiseta de algodón en celeste pastel. Talla única.','tee'),
(5,'Honey Lip Balm','maquillaje',39,22,'Bálsamo con un toque de color miel.','balm');

ALTER TABLE productos MODIFY imagen ENUM('gloss','cardigan','blush','tee','balm','hoodie','lipstick','tote','palette','leggings','brush') NOT NULL;
INSERT INTO productos (nombre,categoria,precio,stock,detalle,imagen)
SELECT nuevo.nombre,nuevo.categoria,nuevo.precio,nuevo.stock,nuevo.detalle,nuevo.imagen
FROM (
 SELECT 'Vanilla Cloud Hoodie' nombre,'ropa' categoria,189 precio,14 stock,'Sudadera marfil de tacto suave, corte holgado.' detalle,'hoodie' imagen
 UNION ALL SELECT 'Velvet Berry Lipstick','maquillaje',59,24,'Labial cereza oscuro de acabado aterciopelado.','lipstick'
 UNION ALL SELECT 'Rosé Everyday Tote','ropa',75,17,'Bolsa de lona beige con asas rosa frambuesa.','tote'
 UNION ALL SELECT 'Petal Glow Palette','maquillaje',115,13,'Cuatro tonos rosados, entre mates y luminosos.','palette'
 UNION ALL SELECT 'Lavender Move Leggings','ropa',129,16,'Leggings lavanda de tejido elástico y cintura alta.','leggings'
 UNION ALL SELECT 'Soft Petal Brush','maquillaje',45,21,'Brocha suave para difuminar rubor y polvos.','brush'
) nuevo
WHERE NOT EXISTS (SELECT 1 FROM productos p WHERE p.nombre=nuevo.nombre);
