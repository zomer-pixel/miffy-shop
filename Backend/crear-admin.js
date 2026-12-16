import {pool} from './config/bd.js';
import {hashPassword,strength} from './controladores/auth.js';
const correo=process.env.MIFFY_ADMIN_EMAIL, password=process.env.MIFFY_ADMIN_PASSWORD;
try{
 if(!correo||!/^\S+@\S+\.\S+$/.test(correo)||correo.length>160||!password||password.length>120||strength(password)!=='fuerte')throw Error('Define MIFFY_ADMIN_EMAIL y MIFFY_ADMIN_PASSWORD (fuerte) en tu sesión de terminal.');
 await pool.execute("INSERT INTO usuarios(nombre,email,clave,rol) VALUES('Administración',?,?,'admin')",[correo.trim().toLowerCase(),await hashPassword(password)]);
 console.log('Cuenta administradora creada.');
}catch(err){console.error(err.code==='ER_DUP_ENTRY'?'Ese correo ya está registrado.':err.message);process.exitCode=1;}
finally{await pool.end();}
