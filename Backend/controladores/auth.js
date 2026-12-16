import {createHash,randomBytes,randomInt,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdir,writeFile} from 'node:fs/promises';
import nodemailer from 'nodemailer';
import {pool,transaction} from '../config/bd.js';
const derive=promisify(scrypt), options={N:131072,r:8,p:1,maxmem:160*1024*1024};
const digest=x=>createHash('sha256').update(x).digest('hex');
const token=()=>randomBytes(32).toString('hex');
const fake='00000000000000000000000000000000:'+ '0'.repeat(128);
// PUNTO 9 — CONTRASEÑAS: scrypt de node:crypto y sal aleatoria. Se guarda el hash, no la clave.
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return salt+':'+(await derive(password,salt,64,options)).toString('hex');}
async function verify(password,saved){const [salt,key]=saved.split(':');return timingSafeEqual(await derive(password,salt,64,options),Buffer.from(key,'hex'));}
export const strength=p=>p.length>=14&&[ /[A-Z]/, /[a-z]/, /\d/, /[^a-zA-Z0-9]/ ].every(r=>r.test(p))?'fuerte':p.length>=10&&/[a-z]/i.test(p)&&/\d/.test(p)?'intermedia':'débil';
// PUNTO 6 — VALIDACIONES DE CUENTA: los tipos se comprueban antes de normalizar.
const email=x=>typeof x==='string'?x.trim().toLowerCase():'';
const validEmail=x=>x.length<=160&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const validPassword=p=>typeof p==='string'&&p.length<=120&&strength(p)!=='débil';
const challenges=new Map(), limits=new Map();
export function quickLimit(req,res,next){const key=req.ip,now=Date.now();for(const [k,v] of limits)if(v.end<now)limits.delete(k);const entry=limits.get(key)||{count:0,end:now+60000};if(entry.count>=30)return res.status(429).json({error:'Espera un minuto antes de volver a intentar.'});entry.count++;limits.set(key,entry);next();}
// PUNTO 10 — CAPTCHA: node:crypto genera el reto de un solo uso, válido durante tres minutos.
export function captcha(req,res){const now=Date.now();for(const [key,value] of challenges)if(value.until<now)challenges.delete(key);if(challenges.size>=1000)return res.status(503).json({error:'Intenta nuevamente en unos minutos.'});const a=randomInt(2,30),b=randomInt(2,30),id=token();challenges.set(id,{answer:String(a+b),until:now+180000,ip:req.ip});res.json({id,pregunta:a+' + '+b});}
function checkCaptcha(req){
 const {captchaId,respuesta}=req.body;
 if(typeof captchaId!=='string'||!/^[a-f0-9]{64}$/.test(captchaId))return false;
 const c=challenges.get(captchaId);
 challenges.delete(captchaId);
 return c&&c.until>Date.now()&&c.ip===req.ip&&['string','number'].includes(typeof respuesta)&&/^\d{1,3}$/.test(String(respuesta).trim())&&c.answer===String(respuesta).trim();
}
const cookieOpts={httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='1',path:'/'};
// PUNTO 13 — BITÁCORA XAMPP: accesos registra usuario, IP, navegador, evento y fecha/hora.
const audit=(db,req,id,event)=>db.execute('INSERT INTO accesos(usuario,ip,navegador,evento) VALUES(?,?,?,?)',[id,req.ip,String(req.get('user-agent')||'').slice(0,500),event]);
export async function session(req,res,next){
 const match=/(?:^|;\s*)miffy=([a-f0-9]{64})(?:;|$)/.exec(req.get('cookie')||'');
 if(match){req.sessionKey=digest(match[1]);const [[user]]=await pool.execute('SELECT u.id,u.nombre,u.email,u.rol FROM sesiones s JOIN usuarios u ON u.id=s.usuario WHERE s.token=? AND s.vence>UTC_TIMESTAMP()',[req.sessionKey]);req.user=user;}
 next();
}
// PUNTO 10 — PERMISOS: las rutas protegidas comprueban sesión y rol en el servidor.
export const signed=(req,res,next)=>req.user?next():res.status(401).json({error:'Inicia sesión para continuar.'});
export const admin=(req,res,next)=>req.user?.rol==='admin'?next():res.status(403).json({error:'Se requiere permiso de administración.'});
export async function register(req,res){
 const correo=email(req.body.email),nombre=typeof req.body.nombre==='string'?req.body.nombre.trim():'',password=req.body.password;
 if(!validEmail(correo)||nombre.length<2||nombre.length>80||!validPassword(password))return res.status(400).json({error:'Revisa tu nombre, correo y contraseña. Usa al menos 10 caracteres, letras y números.'});
 try{await pool.execute('INSERT INTO usuarios(nombre,email,clave) VALUES(?,?,?)',[nombre,correo,await hashPassword(password)]);}
 catch(e){if(e.code==='ER_DUP_ENTRY')return res.status(409).json({error:'Este correo ya está registrado.'});throw e;}
 res.status(201).json({ok:true});
}
// PUNTOS 10 Y 11 — LOGIN: verifica CAPTCHA y hash. Tres fallos bloquean la cuenta por cinco minutos.
const MAX_LOGIN_FAILURES=3, LOGIN_LOCK_MS=5*60*1000;
export async function login(req,res){
 const correo=email(req.body.email),password=req.body.password;
 if(!validEmail(correo)||typeof password!=='string'||!password.length||password.length>120)return res.status(400).json({error:'Revisa el correo y la contraseña.'});
 if(!checkCaptcha(req))return res.status(400).json({error:'El CAPTCHA es incorrecto o venció.'});
 const key=digest(correo),raw=token();
 const result=await transaction(async db=>{
  await db.execute('INSERT IGNORE INTO intentos(llave) VALUES(?)',[key]);
  const [[attempt]]=await db.execute('SELECT fallos,bloqueado_hasta FROM intentos WHERE llave=? FOR UPDATE',[key]);
  const now=Date.now();
  if(attempt.bloqueado_hasta>now)return {wait:Math.ceil((attempt.bloqueado_hasta-now)/1000)};
  const [[u]]=await db.execute('SELECT id,nombre,email,clave,rol FROM usuarios WHERE email=?',[correo]);
  const valid=await verify(password,u?.clave||fake);
  if(!u||!valid){
   const failures=(attempt.bloqueado_hasta?0:attempt.fallos)+1;
   await db.execute('UPDATE intentos SET fallos=?,bloqueado_hasta=? WHERE llave=?',[failures,failures>=MAX_LOGIN_FAILURES?now+LOGIN_LOCK_MS:0,key]);
   return failures>=MAX_LOGIN_FAILURES?{wait:LOGIN_LOCK_MS/1000}:{failures};
  }
  await db.execute('DELETE FROM intentos WHERE llave=?',[key]);
  await db.execute('INSERT INTO sesiones VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))',[digest(raw),u.id]);
  await audit(db,req,u.id,'ingreso');
  return {user:{id:u.id,nombre:u.nombre,email:u.email,rol:u.rol}};
 });
 if(result.wait)return res.set('Retry-After',String(result.wait)).status(429).json({error:'Cuenta bloqueada temporalmente. Intenta en '+result.wait+' s.'});
 if(result.failures)return res.status(401).json({error:'Credenciales incorrectas. Intentos restantes: '+(MAX_LOGIN_FAILURES-result.failures)+'.'});
 res.cookie('miffy',raw,{...cookieOpts,maxAge:43200000}).json(result);
}
export async function logout(req,res){
 if(req.user)await transaction(async db=>{const [gone]=await db.execute('DELETE FROM sesiones WHERE token=?',[req.sessionKey]);if(gone.affectedRows)await audit(db,req,req.user.id,'salida');});
 res.clearCookie('miffy',cookieOpts).json({ok:true});
}
// PUNTO 12 — RECUPERACIÓN: usa el correo de registro y un token válido por 15 minutos.
export async function forgot(req,res){
 const correo=email(req.body.email);
 const smtpReady=Boolean(process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS);
 if(!validEmail(correo))return res.status(400).json({error:'Escribe un correo válido.'});
 if((process.env.SMTP_HOST&&!smtpReady)||(!smtpReady&&process.env.LOCAL_RECOVERY!=='1'))return res.status(503).json({error:'La recuperación por correo aún no está configurada.'});
 const [[user]]=await pool.execute('SELECT id FROM usuarios WHERE email=?',[correo]);
 if(user){
  const raw=token(),link=(process.env.APP_ORIGIN||'http://127.0.0.1:5173')+'/?recuperar='+raw;
  await transaction(async db=>{await db.execute('SELECT id FROM usuarios WHERE id=? FOR UPDATE',[user.id]);await db.execute('DELETE FROM recuperaciones WHERE usuario=?',[user.id]);await db.execute('INSERT INTO recuperaciones VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))',[digest(raw),user.id]);});
  if(smtpReady){
   const port=Number(process.env.SMTP_PORT||587);
   const mail=nodemailer.createTransport({host:process.env.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,connectionTimeout:10000,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});
   mail.sendMail({
    from:{name:'Miffy Shop',address:process.env.SMTP_FROM||process.env.SMTP_USER},
    to:correo,subject:'Restablece tu contraseña de Miffy Shop',
    text:'Abre este enlace para crear una nueva contraseña. Vence en 15 minutos y se puede usar una sola vez. '+link+' Si no solicitaste el cambio, ignora este mensaje.',
    html:'<div style="font:16px Arial;color:#382541"><p style="color:#992c59;font-weight:bold">MIFFY SHOP</p><h1>Nueva contraseña</h1><p>Tu enlace vence en 15 minutos y se puede usar una sola vez.</p><p><a href="'+encodeURI(link).replaceAll('&','&amp;').replaceAll('"','&quot;')+'" style="background:#992c59;color:white;padding:12px 18px;border-radius:8px;display:inline-block">Restablecer contraseña</a></p><p>Si no solicitaste el cambio, ignora este mensaje.</p></div>'
   }).catch(()=>console.error('No se pudo enviar el correo de recuperación.'));
  }else{
   await mkdir('.recuperacion',{recursive:true});
   await writeFile('.recuperacion/'+digest(correo).slice(0,16)+'.txt',link,{mode:0o600});
  }
 }
 res.json({mensaje:smtpReady?'Si el correo está registrado, recibirás un enlace válido por 15 minutos. Revisa Recibidos y Spam.':'Si el correo está registrado, se generará un enlace válido por 15 minutos en el modo local.'});
}
export async function reset(req,res){
 const {token:raw,password,confirmacion}=req.body;
 if(typeof raw!=='string'||!/^[a-f0-9]{64}$/.test(raw)||!validPassword(password))return res.status(400).json({error:'Enlace o contraseña inválidos.'});
 if(confirmacion!==undefined&&confirmacion!==password)return res.status(400).json({error:'Las contraseñas deben coincidir.'});
 const key=digest(raw);
 const [[found]]=await pool.execute('SELECT usuario FROM recuperaciones WHERE token=? AND vence>UTC_TIMESTAMP()',[key]);
 if(!found)return res.status(400).json({error:'El enlace venció o ya se utilizó.'});
 const hashed=await hashPassword(password);
 const changed=await transaction(async db=>{
  const [[u]]=await db.execute('SELECT email FROM usuarios WHERE id=? FOR UPDATE',[found.usuario]);
  const [[current]]=await db.execute('SELECT usuario FROM recuperaciones WHERE token=? AND vence>UTC_TIMESTAMP() FOR UPDATE',[key]);
  if(!current)return false;
  await db.execute('UPDATE usuarios SET clave=? WHERE id=?',[hashed,current.usuario]);
  await db.execute('DELETE FROM recuperaciones WHERE usuario=?',[current.usuario]);
  await db.execute('DELETE FROM sesiones WHERE usuario=?',[current.usuario]);
  await db.execute('DELETE FROM intentos WHERE llave=?',[digest(u.email)]);
  return true;
 });
 if(!changed)return res.status(400).json({error:'El enlace venció o ya se utilizó.'});
 res.clearCookie('miffy',cookieOpts).json({ok:true});
}
