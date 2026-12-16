import React,{useEffect,useState} from 'react';
import {api,money} from './api';
import {SalesChart} from './SalesChart';
const strength=p=>p.length>=14&&[/[A-Z]/,/[a-z]/,/\d/,/[^a-zA-Z0-9]/].every(r=>r.test(p))?'fuerte':p.length>=10&&/[a-z]/i.test(p)&&/\d/.test(p)?'intermedia':'débil';
export function Account({user,setUser,reset,clearReset,openAdmin,notify}){
 const [mode,setMode]=useState(reset?'restablecer':'login'),[challenge,setChallenge]=useState(null),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[orders,setOrders]=useState([]);
 const [lockedUntil,setLockedUntil]=useState(0),[clock,setClock]=useState(Date.now);
 const remaining=Math.max(0,Math.ceil((lockedUntil-clock)/1000));
 useEffect(()=>{
  if(!remaining)return;
  const interval=setInterval(()=>setClock(Date.now()),1000);
  return()=>clearInterval(interval);
 },[Boolean(remaining)]);
 const loadChallenge=()=>api('/captcha').then(setChallenge).catch(e=>setError(e.message));
 useEffect(()=>{if(!user&&mode==='login')loadChallenge();},[mode,user]);
 useEffect(()=>{
  if(!lockedUntil||mode!=='login'||user)return;
  const refresh=setTimeout(()=>{setError('');loadChallenge();},Math.max(0,lockedUntil-Date.now()));
  return()=>clearTimeout(refresh);
 },[lockedUntil,mode,user]);
 useEffect(()=>{if(user)api('/pedidos').then(setOrders).catch(e=>setError(e.message));},[user]);
 const switchMode=name=>{setMode(name);setPassword('');setError('');};
 async function submit(e){
  e.preventDefault();setError('');setBusy(true);
  const f=e.currentTarget,data=Object.fromEntries(new FormData(f));
  try{
   if(mode==='login'){const out=await api('/login',{...data,captchaId:challenge?.id});setUser(out.user);notify('¡Hola, '+out.user.nombre+'!');}
   if(mode==='registro'){await api('/registro',data);notify('Cuenta creada. Ya puedes iniciar sesión.');switchMode('login');}
   if(mode==='recuperar'){const out=await api('/recuperar',data);notify(out.mensaje);}
   if(mode==='restablecer'){await api('/restablecer',{...data,token:reset});clearReset();switchMode('login');notify('Contraseña actualizada.');}
  }catch(e){setError(e.message);if(mode==='login'){
   if(e.retryAfter){const now=Date.now();setClock(now);setLockedUntil(now+e.retryAfter*1000);}
   f.elements.respuesta.value='';loadChallenge();
  }}finally{setBusy(false);}
 }
 if(user)return <><h2>Hola, {user.nombre}</h2><p>{user.email}</p><div className="panel-controls">{user.rol==='admin'&&<button className="primary" onClick={openAdmin}>Administrar tienda</button>}<button className="outline" onClick={async()=>{try{await api('/logout',{});setUser(null);switchMode('login');notify('Sesión cerrada.');}catch(e){setError(e.message);}}}>Cerrar sesión</button></div><h3>Mis pedidos</h3>{orders.length?orders.map(o=><p key={o.id}>Pedido #{o.id} · {money(o.total)}</p>):<p className="muted">Aún no tienes pedidos.</p>}{error&&<p role="alert">{error}</p>}</>;
 const titles={login:'Hola de nuevo',registro:'Crea tu cuenta',recuperar:'Recupera tu cuenta',restablecer:'Nueva contraseña'};
 return <><div className="smallcap">MIFFY SHOP</div><h2>{titles[mode]}</h2>
 <form key={mode} className="form" onSubmit={submit}>
 {mode==='registro'&&<label>Nombre<input name="nombre" required minLength="2" maxLength="80" autoComplete="name"/></label>}
 {mode!=='restablecer'&&<label>Correo electrónico<input name="email" required maxLength="160" type="email" autoComplete="email"/></label>}
 {mode!=='recuperar'&&<label>Contraseña<input name="password" required minLength={mode==='login'?1:10} maxLength="120" value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete={mode==='login'?'current-password':'new-password'}/></label>}
 {/* PUNTO 9 — El indicador aparece al ingresar, registrar o cambiar la contraseña. */}
 {mode!=='recuperar'&&password&&<div className={'strength-meter '+strength(password)}><div aria-hidden="true"><span/><span/><span/></div><small>Fortaleza {strength(password)}</small></div>}
 {['registro','restablecer'].includes(mode)&&<p className="muted">Usa al menos 10 caracteres, letras y números.</p>}
 {mode==='restablecer'&&<label>Confirma la nueva contraseña<input name="confirmacion" type="password" required maxLength="120" autoComplete="new-password"/></label>}
 {mode==='login'&&<fieldset className="captcha-card"><legend>Verificación CAPTCHA</legend><p>Resuelve la operación.</p><output>{challenge?.pregunta??'Cargando…'} = ?</output><label>Resultado<input name="respuesta" inputMode="numeric" pattern="[0-9]{1,3}" required maxLength="3" autoComplete="off"/></label><button type="button" className="plain" onClick={loadChallenge}>Cambiar desafío</button></fieldset>}
 {mode==='recuperar'&&<p className="muted">Usa el mismo correo (Gmail u otro) con el que te registraste. El enlace vence en 15 minutos.</p>}
 {error&&<p role="alert" className="error">{error}</p>}
 {mode==='login'&&remaining>0&&<p className="muted">Puedes volver a intentar en {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}.</p>}
 <button className="primary" disabled={busy||(mode==='login'&&(!challenge||remaining>0))||(['registro','restablecer'].includes(mode)&&strength(password)==='débil')}>{mode==='login'?'Entrar':mode==='registro'?'Registrarme':mode==='recuperar'?'Solicitar enlace':'Guardar contraseña'}</button>
 </form>
 <div className="panel-controls">{mode==='login'?<><button className="plain" onClick={()=>switchMode('registro')}>Crear cuenta</button><button className="plain" onClick={()=>switchMode('recuperar')}>Olvidé mi contraseña</button></>:<button className="plain" onClick={()=>switchMode('login')}>Volver a iniciar sesión</button>}</div></>;
}
const initial={nombre:'',categoria:'ropa',precio:'',stock:'',detalle:'',imagen:'cardigan'};
export function Admin({changed,notify}){
 const [tab,setTab]=useState('inventario'),[rows,setRows]=useState([]),[stats,setStats]=useState(null),[logs,setLogs]=useState([]),[edit,setEdit]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[connection,setConnection]=useState(null);
 async function refresh(){setRows(await api('/admin/productos'));setStats(await api('/admin/estadisticas'));setLogs(await api('/admin/accesos'));}
 useEffect(()=>{refresh().catch(e=>setError(e.message));api('/admin/conexion').then(setConnection).catch(e=>setError(e.message));},[]);
 async function save(e){e.preventDefault();setBusy(true);setError('');try{await api('/admin/productos'+(edit.id?'/'+edit.id:''),Object.fromEntries(new FormData(e.currentTarget)),edit.id?'PUT':'POST');setEdit(null);await refresh();await changed();notify('Producto guardado.');}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function toggle(p){setError('');try{await api('/admin/productos/'+p.id+(p.eliminado_en?'/restaurar':''),{},p.eliminado_en?'PATCH':'DELETE');await refresh();await changed();}catch(e){setError(e.message);}}
 const max=Math.max(1,...(stats?.categorias??[]).map(x=>Number(x.stock)));
 return <><div className="smallcap">ADMINISTRACIÓN</div><h2>Panel de tienda</h2><div className="tabs">{['inventario','estadísticas','accesos','conexión'].map(t=><button className={tab===t?'active':''} onClick={()=>{setTab(t);setEdit(null);}} key={t}>{t}</button>)}</div>
 {error&&<p className="error" role="alert">{error}</p>}
 {tab==='inventario'&&<><div className="panel-controls"><button className="primary" onClick={()=>setEdit(initial)}>Nuevo producto</button><a className="outline" href="/api/admin/inventario.pdf">Descargar PDF</a></div>
 {edit&&<form className="form edit" key={edit.id||'new'} onSubmit={save}>
 <label>Nombre<input name="nombre" minLength="2" maxLength="80" defaultValue={edit.nombre} required/></label>
 <label>Categoría<select name="categoria" defaultValue={edit.categoria}><option value="ropa">Ropa</option><option value="maquillaje">Maquillaje</option></select></label>
 <label>Precio (Bs)<input name="precio" type="number" min=".01" max="99999999.99" step=".01" defaultValue={edit.precio} required/></label>
 <label>Stock<input name="stock" type="number" min="0" max="999999" step="1" defaultValue={edit.stock} required/></label>
 <label>Imagen<select name="imagen" defaultValue={edit.imagen}>{['gloss','cardigan','blush','tee','balm','hoodie','lipstick','tote','palette','leggings','brush'].map(i=><option key={i}>{i}</option>)}</select></label>
 <label>Descripción<input name="detalle" minLength="3" maxLength="240" defaultValue={edit.detalle} required/></label>
 <button className="primary" disabled={busy}>Guardar producto</button><button className="plain" type="button" onClick={()=>setEdit(null)}>Cancelar</button></form>}
 <div className="scroll"><table><thead><tr><th>Producto</th><th>Precio</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td>{p.nombre}</td><td>{money(p.precio)}</td><td>{p.stock}</td><td>{p.eliminado_en?'Archivado':'Activo'}</td><td>{!p.eliminado_en&&<button className="plain" onClick={()=>setEdit(p)}>Editar</button>} <button className="plain" onClick={()=>toggle(p)}>{p.eliminado_en?'Restaurar':'Archivar'}</button></td></tr>)}</tbody></table></div></>}
 {tab==='estadísticas'&&stats&&<>
 <div className="stats-totals"><div><span>Pedidos registrados</span><strong>{stats.pedidos}</strong></div><div><span>Importe acumulado</span><strong>{money(stats.ventas)}</strong></div></div>
 {stats.diarias?.length>0&&<SalesChart days={stats.diarias}/>}
 <h3>Unidades en inventario por categoría</h3><div className="chart" role="img" aria-label={stats.categorias.map(x=>x.categoria+': '+x.stock).join(', ')}>{stats.categorias.map(x=><div className="bar-line" key={x.categoria}><b>{x.categoria}</b><div><span style={{width:(x.stock/max*100)+'%'}}/></div><strong>{x.stock}</strong></div>)}</div></>}
 {tab==='accesos'&&<div className="scroll"><table><thead><tr>{['Usuario','IP','Evento','Navegador','Fecha y hora'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{logs.map(l=><tr key={l.id}><td>{l.email}</td><td>{l.ip}</td><td>{l.evento}</td><td>{l.navegador}</td><td>{l.fecha}</td></tr>)}</tbody></table></div>}
 {tab==='conexión'&&<div className="pipeline"><article><b>React</b><code>Frontend/src/api.js</code><p>Envía las solicitudes al prefijo /api.</p></article><ArrowMark/><article><b>Node.js</b><code>Backend/rutas/api.js</code><p>Verifica permisos y valida los datos en controladores.</p></article><ArrowMark/><article><b>MariaDB · XAMPP</b><code>Backend/config/bd.js</code>{connection?<p>Base activa <strong>{connection.base}</strong> · Puerto <strong>{connection.puerto}</strong><br/>Versión {connection.version}</p>:<p>Verificando conexión con MariaDB…</p>}</article></div>}
 </>;
}
function ArrowMark(){return <span aria-hidden="true">↓</span>;}
