import express from 'express';
import helmet from 'helmet';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {pool} from './config/bd.js';
import {api} from './rutas/api.js';
import {openapi} from './rutas/openapi.js';
import swagger from 'swagger-ui-dist';
const app=express(),port=Number(process.env.PORT||3030);
app.disable('x-powered-by');
app.use(helmet({strictTransportSecurity:false,contentSecurityPolicy:{directives:{upgradeInsecureRequests:null}}}));
app.use(express.json({limit:'20kb'}));
app.get('/api/openapi.json',(req,res)=>res.json(openapi));
app.get('/health',async (req,res)=>{
 await pool.query('SELECT 1');
 res.json({ok:true,database:'connected'});
});
app.get(/^\/docs$/,(req,res)=>res.redirect('/docs/'));
app.get('/docs/',(req,res)=>res.type('html').send('<!doctype html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Miffy Shop API</title><link rel="stylesheet" href="/docs/assets/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="/docs/assets/swagger-ui-bundle.js"></script><script src="/docs/miffy.js"></script></body></html>'));
app.get('/docs/miffy.js',(req,res)=>res.type('js').send("SwaggerUIBundle({url:'/api/openapi.json',dom_id:'#swagger-ui',validatorUrl:null,layout:'BaseLayout'});"));
app.use('/docs/assets',express.static(swagger.getAbsoluteFSPath(),{index:false}));
app.use('/api',(req,res,next)=>{
 res.set('Cache-Control','no-store');
 if(!['GET','HEAD','OPTIONS'].includes(req.method)){
  const allowed=[process.env.APP_ORIGIN||'http://127.0.0.1:5173',process.env.RENDER_EXTERNAL_URL,'http://127.0.0.1:'+port];
  if(req.get('Origin')&&!allowed.includes(req.get('Origin')))return res.status(403).json({error:'Origen no autorizado.'});
  if(!req.is('application/json'))return res.status(415).json({error:'Se requiere contenido JSON.'});
  if(!req.body||typeof req.body!=='object'||Array.isArray(req.body))return res.status(400).json({error:'Se requiere un objeto JSON.'});
 }next();
},api);
app.use('/api',(req,res)=>res.status(404).json({error:'Ruta inexistente.'}));
const dist=resolve(import.meta.dirname,'../Frontend/dist');
if(existsSync(dist))app.use(express.static(dist));
app.use((err,req,res,next)=>{
 if(res.headersSent)return next(err);
 if(err.type==='entity.parse.failed')return res.status(400).json({error:'JSON inválido.'});
 if(err.type==='entity.too.large')return res.status(413).json({error:'Solicitud demasiado grande.'});
 console.error(err.code||err.name);res.status(500).json({error:'No se pudo completar la operación.'});
});
await pool.query('SELECT 1');
const host=process.env.HOST||'127.0.0.1';
app.listen(port,host,()=>console.log('Miffy Shop escuchando en '+host+':'+port));
