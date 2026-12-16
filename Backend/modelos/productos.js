import {pool} from '../config/bd.js';
export const listar=async archived=>(await pool.execute('SELECT * FROM productos '+(archived?'':'WHERE eliminado_en IS NULL ')+'ORDER BY id'))[0];
export const crear=async values=>(await pool.execute('INSERT INTO productos(nombre,categoria,precio,stock,detalle,imagen) VALUES(?,?,?,?,?,?)',values))[0].insertId;
export const actualizar=async (id,values)=>(await pool.execute('UPDATE productos SET nombre=?,categoria=?,precio=?,stock=?,detalle=?,imagen=? WHERE id=? AND eliminado_en IS NULL',[...values,id]))[0].affectedRows;
export const archivar=async id=>(await pool.execute('UPDATE productos SET eliminado_en=UTC_TIMESTAMP() WHERE id=? AND eliminado_en IS NULL',[id]))[0].affectedRows;
export const restaurar=async id=>(await pool.execute('UPDATE productos SET eliminado_en=NULL WHERE id=? AND eliminado_en IS NOT NULL',[id]))[0].affectedRows;
