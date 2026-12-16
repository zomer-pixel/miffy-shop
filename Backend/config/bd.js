import mysql from 'mysql2/promise';
// PUNTO 5 — CONEXIÓN: este pool conecta Node.js con MariaDB de XAMPP (miffy-shop).
// Las variables DB_* permiten cambiar de servidor sin editar las consultas.
const tls=process.env.DB_TLS==='1';
const ca=process.env.DB_CA_PEM?.replace(/\\n/g,'\n');
export const pool=mysql.createPool({
 host:process.env.DB_HOST||'127.0.0.1',
 port:Number(process.env.DB_PORT||3306),
 user:process.env.DB_USER||'root',
 password:process.env.DB_PASSWORD||'',
 database:process.env.DB_NAME||'miffy-shop',
 connectionLimit:8,decimalNumbers:true,timezone:'Z',
 ...(tls?{ssl:{rejectUnauthorized:true,verifyIdentity:true,...(ca?{ca}:{})}}:{})
});
export async function transaction(fn){const db=await pool.getConnection();try{await db.beginTransaction();const result=await fn(db);await db.commit();return result;}catch(err){await db.rollback();throw err;}finally{db.release();}}
