import {pool,transaction} from '../config/bd.js';
import PDFDocument from 'pdfkit';
export async function order(req,res){
 const items=req.body.items;
 if(!Array.isArray(items)||!items.length||items.length>30||items.some(x=>!x||!Number.isSafeInteger(x.id)||x.id<1||!Number.isSafeInteger(x.cantidad)||x.cantidad<1||x.cantidad>20)||new Set(items.map(x=>x.id)).size!==items.length)return res.status(400).json({error:'Revisa los productos y sus cantidades.'});
 try{
 const result=await transaction(async db=>{
  let cents=0;const lines=[];
  for(const item of [...items].sort((a,b)=>a.id-b.id)){
   const [[p]]=await db.execute('SELECT id,nombre,precio,stock FROM productos WHERE id=? AND eliminado_en IS NULL FOR UPDATE',[item.id]);
   if(!p||p.stock<item.cantidad)throw Object.assign(Error('Un producto ya no tiene el stock solicitado.'),{status:409});
   cents+=Math.round(p.precio*100)*item.cantidad;lines.push([p.id,item.cantidad,p.precio]);
   await db.execute('UPDATE productos SET stock=stock-? WHERE id=?',[item.cantidad,p.id]);
  }
  const total=cents/100;
  const [o]=await db.execute('INSERT INTO pedidos(usuario,total) VALUES(?,?)',[req.user.id,total]);
  for(const line of lines)await db.execute('INSERT INTO pedido_detalle VALUES(?,?,?,?)',[o.insertId,...line]);
  return {id:o.insertId,total};
 });
 res.status(201).json(result);
 }catch(e){if(e.status===409)return res.status(409).json({error:e.message});throw e;}
}
export async function myOrders(req,res){const [rows]=await pool.execute('SELECT id,total,fecha FROM pedidos WHERE usuario=? ORDER BY id DESC',[req.user.id]);res.json(rows);}
// PUNTO 8 — ESTADÍSTICAS: serie real de pedidos registrados en los últimos 14 días.
export async function stats(req,res){
 const [categorias]=await pool.query("SELECT categoria,COUNT(*) AS productos,COALESCE(SUM(stock),0) AS stock FROM productos WHERE eliminado_en IS NULL GROUP BY categoria");
 const [[orders]]=await pool.query('SELECT COUNT(*) AS pedidos, COALESCE(SUM(total),0) AS ventas FROM pedidos');
 const [diarias]=await pool.query(`WITH RECURSIVE dias AS (
  SELECT CURRENT_DATE - INTERVAL 13 DAY AS dia
  UNION ALL SELECT dia + INTERVAL 1 DAY FROM dias WHERE dia < CURRENT_DATE
 )
 SELECT DATE_FORMAT(dias.dia,'%Y-%m-%d') AS fecha, COALESCE(SUM(p.total),0) AS importe
 FROM dias LEFT JOIN pedidos p ON p.fecha>=dias.dia AND p.fecha<dias.dia+INTERVAL 1 DAY
 GROUP BY dias.dia ORDER BY dias.dia`);
 res.json({categorias,...orders,diarias});
}
// PUNTO 13 — Mostrar la misma hora almacenada en XAMPP, sin conversión del navegador.
export async function logs(req,res){
 const [rows]=await pool.query(`SELECT a.id,u.nombre,u.email,a.ip,a.navegador,a.evento,
 DATE_FORMAT(a.fecha,'%d/%m/%Y %H:%i:%s') AS fecha
 FROM accesos a JOIN usuarios u ON u.id=a.usuario ORDER BY a.id DESC LIMIT 100`);
 res.json(rows);
}
// PUNTO 7 — REPORTE PDF: PDFKit genera el inventario y lo envía como descarga.
export async function report(req,res){
 const [rows]=await pool.query('SELECT nombre,categoria,precio,stock FROM productos WHERE eliminado_en IS NULL ORDER BY categoria,nombre');
 res.attachment('Miffy-inventario.pdf');res.type('pdf');
 const doc=new PDFDocument({margin:45});doc.pipe(res);
 doc.fillColor('#82394d').fontSize(27).text('Miffy Shop');
 doc.fillColor('#221418').fontSize(17).text('Inventario activo');
 doc.moveDown(.5).fontSize(10).text('Generado: '+new Intl.DateTimeFormat('es-BO',{dateStyle:'long',timeZone:'America/La_Paz'}).format(new Date()));
 doc.moveDown().text('Productos: '+rows.length+'   |   Unidades: '+rows.reduce((n,p)=>n+p.stock,0));
 doc.moveDown();
 for(const p of rows)doc.fontSize(11).text(p.nombre+' • '+p.categoria+' • Bs '+Number(p.precio).toFixed(2)+' • '+p.stock+' unidades',{paragraphGap:7});
 doc.end();
}
