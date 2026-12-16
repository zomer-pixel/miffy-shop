import * as model from '../modelos/productos.js';
// PUNTO 6 — VALIDACIONES DEL CRUD: el servidor valida antes de insertar o actualizar.
const checked=req=>{
 const {nombre,categoria,precio,stock,detalle,imagen}=req.body;
 const named=typeof nombre==='string'&&nombre.trim().length>=2&&nombre.trim().length<=80;
 const price=String(precio??'');
 const numericInput=value=>typeof value==='string'||typeof value==='number';
 if(!named||!['ropa','maquillaje'].includes(categoria)||!numericInput(precio)||!/^\d{1,8}(\.\d{1,2})?$/.test(price)||Number(price)<=0||!numericInput(stock)||!/^\d{1,6}$/.test(String(stock??''))||typeof detalle!=='string'||detalle.trim().length<3||detalle.trim().length>240||!['gloss','cardigan','blush','tee','balm','hoodie','lipstick','tote','palette','leggings','brush'].includes(imagen))return null;
 return [nombre.trim(),categoria,Number(precio),Number(stock),detalle.trim(),imagen];
};
export async function list(req,res){res.json(await model.listar(false));}
export async function listAdmin(req,res){res.json(await model.listar(true));}
export async function create(req,res){const v=checked(req);if(!v)return res.status(400).json({error:'Revisa nombre, categoría, precio, stock, descripción e imagen.'});res.status(201).json({id:await model.crear(v)});}
export async function update(req,res){const v=checked(req);if(!v)return res.status(400).json({error:'Hay campos inválidos.'});const changed=await model.actualizar(req.params.id,v);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto no disponible.'});}
export async function archive(req,res){const changed=await model.archivar(req.params.id);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto no disponible.'});}
export async function restore(req,res){const changed=await model.restaurar(req.params.id);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto archivado no encontrado.'});}
