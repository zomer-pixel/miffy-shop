
USE `miffy-shop`;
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
