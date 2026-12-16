import {readFile} from 'node:fs/promises';
import mysql from 'mysql2/promise';
import {pool} from './config/bd.js';

// Aiven entrega una base existente (defaultdb). Se omiten las dos
// instrucciones de selección de base de la instalación XAMPP.
const sql=(await readFile(new URL('./bd.sql',import.meta.url),'utf8'))
 .replace(/^CREATE DATABASE[^;]+;\s*USE[^;]+;/i,'');
const connection=await mysql.createConnection({
 host:process.env.DB_HOST||'127.0.0.1',
 port:Number(process.env.DB_PORT||3306),
 user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',
 database:process.env.DB_NAME||'miffy-shop',multipleStatements:true,
 ...(process.env.DB_TLS==='1'?{ssl:{rejectUnauthorized:true,verifyIdentity:true,...(process.env.DB_CA_PEM?{ca:process.env.DB_CA_PEM.replace(/\\n/g,'\n')}:{})}}:{})
});
try{
 await connection.query(sql);
 const [[result]]=await pool.query('SELECT COUNT(*) AS productos FROM productos WHERE eliminado_en IS NULL');
 console.log('Esquema preparado. Productos activos:',result.productos);
}finally{
 await connection.end();
 await pool.end();
}
