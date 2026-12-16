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

 const doc=new PDFDocument({size:'A4',margin:40,bufferPages:true});
 doc.info.Title='Miffy Shop | Inventario activo';
 doc.pipe(res);
 const plum='#382541',berry='#992C59',muted='#625769',left=40,width=515;
 const amount=new Intl.NumberFormat('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
 const generated=new Intl.DateTimeFormat('es-BO',{dateStyle:'long',timeZone:'America/La_Paz'}).format(new Date());
 function header(){
  doc.roundedRect(left,36,width,118,14).fill(plum);
  doc.font('Helvetica-Bold').fontSize(13).fillColor('#F6C7D9').text('MIFFY SHOP',58,54);
  doc.fontSize(32).fillColor('#FFFFFF').text('Inventario activo',58,76);
  doc.font('Helvetica').fontSize(10).fillColor('#F4E9FF').text(generated,60,125);
  const cards=[['Productos activos',rows.length],['Unidades en stock',rows.reduce((total,row)=>total+Number(row.stock),0)],['Valor del inventario','Bs '+amount.format(rows.reduce((total,row)=>total+Number(row.precio)*row.stock,0))]];
  cards.forEach(([label,value],index)=>{
   const x=left+index*174;
   doc.roundedRect(x,171,166,57,9).fill(['#F4E7FA','#FDE9DE','#F9DFEB'][index]);
   doc.font('Helvetica').fontSize(9).fillColor(muted).text(label,x+11,184);
   doc.font('Helvetica-Bold').fontSize(14).fillColor(plum).text(String(value),x+11,200,{width:144,lineBreak:false});
  });
  doc.roundedRect(left,245,width,25,6).fill(berry);
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#FFFFFF');
  [['Producto',52],['Categoría',300],['Precio',408],['Stock',498]].forEach(([label,x])=>doc.text(label,x,253,{lineBreak:false}));
 }
 header();
 let y=274;
 for(const [index,p] of rows.entries()){
  if(y+36>765){doc.addPage();header();y=274;}
  doc.roundedRect(left,y,width,33,5).fill(index%2?'#FBF6F9':'#F3EEF8');
  doc.font('Helvetica-Bold').fontSize(10).fillColor(plum).text(p.nombre,52,y+7,{width:235,height:23,ellipsis:true});
  doc.font('Helvetica').fillColor(muted).text(p.categoria==='ropa'?'Ropa':'Maquillaje',300,y+11,{lineBreak:false});
  doc.text('Bs '+amount.format(p.precio),391,y+11,{width:70,align:'right',lineBreak:false});
  doc.font('Helvetica-Bold').fillColor(p.stock?plum:berry).text(String(p.stock),489,y+11,{width:45,align:'right',lineBreak:false});
  y+=37;
 }
 if(!rows.length)doc.fillColor(muted).text('El inventario todavía no tiene productos activos.',52,y+12);
 const pages=doc.bufferedPageRange();
 for(let index=0;index<pages.count;index++){
  doc.switchToPage(pages.start+index);
  doc.moveTo(left,778).lineTo(left+width,778).strokeColor('#E7DCE9').stroke();
  doc.font('Helvetica').fontSize(9).fillColor(muted).text('Miffy Shop  |  Inventario',left,784,{width:250,lineBreak:false});
  doc.text('Página '+(index+1)+' de '+pages.count,380,784,{width:175,align:'right',lineBreak:false});
 }
 doc.end();
}
