const json=(schema)=>({'application/json':{schema}});
const schema=(name)=>({$ref:'#/components/schemas/'+name});
const response=(description,model)=>({description,...(model?{content:json(model)}:{})});
const field=(type,examples)=>({type,...(examples?{examples}: {})});
const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required});
const str=field('string'), int=field('integer'), bool=field('boolean'), num=field('number');
const array=(items)=>({type:'array',items});
const rows=array({type:'object',additionalProperties:true});
const msg=obj({ok:bool});
const credentials={email:{type:'string',format:'email',maxLength:160},password:{type:'string',maxLength:120,format:'password'}};
const id={name:'id',in:'path',required:true,schema:{type:'integer',minimum:1,maximum:999999999}};
function op(tag,summary,{input,output,code=200,secure=false,needsId=false,errors=[],pdf=false}={}){
 const status={400:'Datos inválidos o CAPTCHA incorrecto',401:'Sesión requerida o credenciales incorrectas',403:'Se requiere permiso de administración',404:'Registro inexistente',409:'Conflicto de datos o stock',429:'Temporalmente bloqueado'};
 return {tags:[tag],summary,...(secure?{security:[{sesion:[]}]}:{}),...(needsId?{parameters:[id]}:{}),
 ...(input?{requestBody:{required:true,content:json(input)}}:{}),
 responses:{[code]:pdf?{description:'PDF de inventario',content:{'application/pdf':{schema:{type:'string',format:'binary'}}}}:response('Operación realizada',output||msg),...Object.fromEntries(errors.map(n=>[n,response(status[n],schema('Error'))]))}};
}
const auth='Cuenta y sesión', catalog='Catálogo y pedidos', admin='Administración';
const product=obj({nombre:{type:'string',minLength:2,maxLength:80},categoria:{type:'string',enum:['ropa','maquillaje']},precio:{type:'number',minimum:0.01,maximum:99999999.99,multipleOf:0.01},stock:{type:'integer',minimum:0,maximum:999999},detalle:{type:'string',minLength:3,maxLength:240},imagen:{type:'string',enum:['gloss','cardigan','blush','tee','balm','hoodie','lipstick','tote','palette','leggings','brush']}});
const productRow=obj({...product.properties,id:int,eliminado_en:{type:['string','null'],format:'date-time'}});
const user=obj({id:int,nombre:str,email:str,rol:{type:'string',enum:['cliente','admin']}});
export const openapi={
 openapi:'3.1.0',info:{title:'Miffy Shop API',version:'1.0.0',description:'Catálogo, inventario, pedidos, sesiones y auditoría de Miffy Shop.'},servers:[{url:'/api'}],
 components:{securitySchemes:{sesion:{type:'apiKey',in:'cookie',name:'miffy',description:'Inicia sesión en la tienda o usa POST /login desde esta página. El navegador guarda la cookie HttpOnly.'}},schemas:{Error:obj({error:str}),Producto:product,ProductoRegistro:productRow,Usuario:user}},
 paths:{
  '/captcha':{get:op(auth,'Generar un CAPTCHA aritmético de un solo uso',{output:obj({id:str,pregunta:str}),errors:[429]})},
  '/sesion':{get:op(auth,'Consultar el usuario de la sesión actual',{output:obj({user:{anyOf:[schema('Usuario'),{type:'null'}]}})})},
  '/registro':{post:op(auth,'Crear una cuenta de cliente',{input:obj({nombre:{type:'string',minLength:2,maxLength:80},...credentials}),code:201,errors:[400,409,429]})},
  '/login':{post:op(auth,'Validar credenciales y abrir sesión',{input:obj({...credentials,captchaId:str,respuesta:{type:'string',pattern:'^\\d{1,3}$'}}),output:obj({user:schema('Usuario')}),errors:[400,401,429]})},
  '/logout':{post:op(auth,'Cerrar la sesión y registrar la salida',{input:obj({})})},
  '/recuperar':{post:op(auth,'Solicitar un enlace de recuperación',{input:obj({email:credentials.email}),output:obj({mensaje:str}),errors:[400,429]})},
  '/restablecer':{post:op(auth,'Cambiar contraseña con un enlace válido',{input:obj({token:str,password:credentials.password}),errors:[400,429]})},
  '/productos':{get:op(catalog,'Listar productos activos',{output:array(schema('ProductoRegistro'))})},
  '/pedidos':{
   get:op(catalog,'Consultar mis pedidos',{secure:true,output:rows,errors:[401]}),
   post:op(catalog,'Crear un pedido y descontar stock',{secure:true,input:obj({items:{...array(obj({id:{type:'integer',minimum:1},cantidad:{type:'integer',minimum:1,maximum:20}})),minItems:1,maxItems:30}}),output:obj({id:int,total:num}),code:201,errors:[400,401,409]})
  },
  '/admin/conexion':{get:op(admin,'Comprobar la base y el puerto MariaDB activos',{secure:true,output:obj({base:str,puerto:int,version:str}),errors:[403]})},
  '/admin/productos':{
   get:op(admin,'Listar productos activos y archivados',{secure:true,output:array(schema('ProductoRegistro')),errors:[403]}),
   post:op(admin,'Crear un producto',{secure:true,input:schema('Producto'),output:obj({id:int}),code:201,errors:[400,403]})
  },
  '/admin/productos/{id}':{
   put:op(admin,'Actualizar un producto activo',{secure:true,needsId:true,input:schema('Producto'),errors:[400,403,404]}),
   delete:op(admin,'Archivar un producto por eliminación lógica',{secure:true,needsId:true,input:obj({}),errors:[400,403,404]})
  },
  '/admin/productos/{id}/restaurar':{patch:op(admin,'Restaurar un producto archivado',{secure:true,needsId:true,input:obj({}),errors:[400,403,404]})},
  '/admin/estadisticas':{get:op(admin,'Consultar inventario y la serie de importes diarios',{secure:true,output:obj({categorias:rows,pedidos:int,ventas:num,diarias:array(obj({fecha:{type:'string',format:'date'},importe:num}))}),errors:[403]})},
  '/admin/accesos':{get:op(admin,'Consultar hasta 100 eventos de acceso',{secure:true,output:rows,errors:[403]})},
  '/admin/inventario.pdf':{get:op(admin,'Descargar el inventario activo en PDF',{secure:true,pdf:true,errors:[403]})}
 }
};
