import * as model from '../modelos/productos.js';
// PUNTO 6 — VALIDACIONES DEL CRUD: el servidor valida antes de insertar o actualizar.
const checked=req=>{
 const {nombre,categoria,precio,stock,detalle,imagen}=req.body;
 const price=String(precio??'');
 const numericInput=value=>typeof value==='string'||typeof value==='number';
 const lengthBetween=(value,min,max)=>typeof value==='string'&&value.trim().length>=min&&value.trim().length<=max;
 const valid={
  nombre:[lengthBetween(nombre,2,80),'Escribe un nombre de 2 a 80 caracteres.'],
  categoria:[['ropa','maquillaje'].includes(categoria),'Selecciona Ropa o Maquillaje.'],
  precio:[numericInput(precio)&&/^\d{1,8}(\.\d{1,2})?$/.test(price)&&Number(price)>0,'Ingresa un precio mayor que cero con hasta dos decimales.'],
  stock:[numericInput(stock)&&/^\d{1,6}$/.test(String(stock??'')),'Ingresa entre 0 y 999 999 unidades enteras.'],
  detalle:[lengthBetween(detalle,3,240),'Escribe una descripción de 3 a 240 caracteres.'],
  imagen:[['gloss','cardigan','blush','tee','balm','hoodie','lipstick','tote','palette','leggings','brush'].includes(imagen),'Selecciona una imagen disponible.']
 };
 const campos=Object.fromEntries(Object.entries(valid).filter(([, [ok]])=>!ok).map(([name,[,message]])=>[name,message]));
 return Object.keys(campos).length?{campos}:{values:[nombre.trim(),categoria,Number(precio),Number(stock),detalle.trim(),imagen]};
};
export async function list(req,res){res.json(await model.listar(false));}
export async function listAdmin(req,res){res.json(await model.listar(true));}
export async function create(req,res){const {values:v,campos}=checked(req);if(campos)return res.status(400).json({error:Object.values(campos).join(' '),campos});res.status(201).json({id:await model.crear(v)});}
export async function update(req,res){const {values:v,campos}=checked(req);if(campos)return res.status(400).json({error:Object.values(campos).join(' '),campos});const changed=await model.actualizar(req.params.id,v);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto no disponible.'});}
export async function archive(req,res){const changed=await model.archivar(req.params.id);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto no disponible.'});}
export async function restore(req,res){const changed=await model.restaurar(req.params.id);res.status(changed?200:404).json(changed?{ok:true}:{error:'Producto archivado no encontrado.'});}
