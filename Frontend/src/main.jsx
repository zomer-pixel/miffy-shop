import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight,ArrowUpRight,Heart,Search,ShoppingBag,UserRound,X,Instagram,Plus,Minus,Sparkles,Menu} from 'lucide-react';
import {api,money} from './api';
import {Account,Admin} from './panel';
import './style.css';
const categories=[['todos','Todo'],['ropa','Ropa'],['maquillaje','Maquillaje']];
function App(){
 const [products,setProducts]=useState([]),[user,setUser]=useState(null),[filter,setFilter]=useState('todos'),[search,setSearch]=useState(''),[searchOpen,setSearchOpen]=useState(false),[menu,setMenu]=useState(false),[drawer,setDrawer]=useState(''),[cart,setCart]=useState({}),[favorite,setFavorite]=useState([]),[onlyFavorites,setOnlyFavorites]=useState(false),[notice,setNotice]=useState(''),[failure,setFailure]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [reset,setReset]=useState(new URLSearchParams(location.search).get('recuperar')||'');
 const refresh=()=>api('/productos').then(setProducts);
 useEffect(()=>{refresh().catch(e=>setFailure(e.message)).finally(()=>setLoading(false));api('/sesion').then(d=>setUser(d.user)).catch(()=>{});if(reset)setDrawer('cuenta');},[]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(timer);},[notice]);
 useEffect(()=>{if(!drawer)return;const listener=e=>{if(e.key==='Escape')setDrawer('');};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener);},[drawer]);
 const visible=products.filter(p=>(filter==='todos'||p.categoria===filter)&&(!onlyFavorites||favorite.includes(p.id))&&p.nombre.toLowerCase().includes(search.toLowerCase()));
 const totalCount=Object.values(cart).reduce((n,x)=>n+x,0);
 const lines=products.filter(p=>cart[p.id]);
 const subtotal=lines.reduce((n,p)=>n+p.precio*cart[p.id],0);
 function go(category='todos'){setFilter(category);setOnlyFavorites(false);setMenu(false);document.getElementById('catalogo')?.scrollIntoView({behavior:'smooth'});}
 function change(p,d){setCart(old=>{const next={...old};const n=Math.max(0,Math.min(20,p.stock,(old[p.id]||0)+d));if(n)next[p.id]=n;else delete next[p.id];return next;});}
 const add=p=>{change(p,1);setNotice(p.nombre+' se añadió a tu bolsa.');};
 async function order(){
  if(!user){setNotice('Inicia sesión para confirmar tu pedido.');setDrawer('cuenta');return;}
  setBusy(true);
  try{const o=await api('/pedidos',{items:lines.map(p=>({id:p.id,cantidad:cart[p.id]}))});setCart({});setDrawer('');setNotice('Pedido #'+o.id+' registrado.');await refresh();}
  catch(e){setNotice(e.message);}finally{setBusy(false);}
 }
 return <>
  <div className="topline"><Sparkles size={12}/> ROPA Y MAQUILLAJE <span>·</span> PRECIOS EN BOLIVIANOS <Sparkles size={12}/></div>
  <header className="header"><div className="frame nav">
   <button className="icon mobile" aria-label="Abrir menú" onClick={()=>setMenu(!menu)}><Menu/></button>
   <nav className={menu?'links open':'links'} aria-label="Principal"><button onClick={()=>go()}>Tienda</button><button onClick={()=>go('ropa')}>Ropa</button><button onClick={()=>go('maquillaje')}>Maquillaje</button></nav>
   <a href="#" className="wordmark" aria-label="Miffy Shop, inicio">miffy<span>shop</span><sup>✦</sup></a>
   <div className="navtools"><button className="icon" aria-label="Buscar" onClick={()=>{setSearchOpen(!searchOpen);go();}}><Search/></button><button className="icon" aria-label="Favoritos" onClick={()=>{setOnlyFavorites(!onlyFavorites);setFilter('todos');document.getElementById('catalogo').scrollIntoView();}}><Heart fill={onlyFavorites?'currentColor':'none'}/></button>{user?.rol==='admin'&&<button className="plain" onClick={()=>setDrawer('admin')}>Panel</button>}<button className="icon" title="Mi cuenta" aria-label="Mi cuenta" onClick={()=>setDrawer('cuenta')}><UserRound/></button><button className="icon bag" aria-label={'Bolsa, '+totalCount+' productos'} onClick={()=>setDrawer('bolsa')}><ShoppingBag/><span>{totalCount}</span></button></div>
  </div></header>
  <main className="frame">
   <section className="hero"><div className="hero-copy">
    <div className="smallcap"><span></span> ROPA Y MAQUILLAJE</div>
    <h1>Viste a tu<br/><em>manera.</em></h1>
    <p>Ropa suave, maquillaje luminoso y pequeños favoritos para hacer tuyo cada día.</p>
    <div className="hero-actions"><button className="primary" onClick={()=>go()}>Explorar colección <ArrowUpRight size={17}/></button></div>
   </div><div className="hero-photo"><img src="/img/hero.jpg" alt="Modelo con cárdigan rosa y brillo labial frambuesa"/><span aria-hidden="true">✦</span></div></section>
   <section className="colecciones" aria-label="Comprar por colección">
    <button className="coleccion" onClick={()=>go('ropa')}><img src="/img/hoodie.jpg" alt=""/><span><small>COLECCIÓN</small><strong>Ropa</strong> <ArrowUpRight size={22}/></span></button>
    <button className="coleccion" onClick={()=>go('maquillaje')}><img src="/img/palette.jpg" alt=""/><span><small>COLECCIÓN</small><strong>Maquillaje</strong> <ArrowUpRight size={22}/></span></button>
   </section>
   <section id="catalogo" className="catalog">
    <div className="catalog-head"><div><div className="smallcap"><span></span> {loading?'LA TIENDA MIFFY':visible.length+' PRODUCTOS'}</div><h2>{onlyFavorites?'Tus favoritos':filter==='ropa'?'Ropa':filter==='maquillaje'?'Maquillaje':'Los más deseados'}</h2></div>
     <div className="tabs" aria-label="Categorías">{categories.map(([id,label])=><button key={id} className={filter===id?'active':''} aria-pressed={filter===id} onClick={()=>{setFilter(id);setOnlyFavorites(false);}}>{label}</button>)}</div>
    </div>
    {searchOpen&&<label className="search">Buscar un producto<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ej. gloss o cardigan" maxLength={80} aria-describedby="search-hint" autoFocus/><small className="field-hint" id="search-hint">Escribe parte del nombre para filtrar el catálogo.</small></label>}
    {loading?<p>Cargando catálogo…</p>:failure?<p role="alert">{failure}</p>:!visible.length?<p className="empty">No hay productos para esta selección.</p>:<div className="cards">{visible.map((p,i)=><article className="product" key={p.id}>
     <div className="product-img"><img src={'/img/'+p.imagen+'.jpg'} alt={p.nombre}/>{i===0&&filter==='todos'&&<span className="product-tag">FAVORITO</span>}<button className="icon heart" aria-label={'Favorito: '+p.nombre} aria-pressed={favorite.includes(p.id)} onClick={()=>setFavorite(old=>old.includes(p.id)?old.filter(x=>x!==p.id):[...old,p.id])}><Heart size={17} fill={favorite.includes(p.id)?'currentColor':'none'}/></button></div>
     <div className="product-info"><small>{p.categoria}</small><div><h3>{p.nombre}</h3><b>{money(p.precio)}</b></div><p>{p.detalle}</p><button className="outline" disabled={!p.stock||cart[p.id]>=Math.min(p.stock,20)} onClick={()=>add(p)}>{p.stock?'Añadir a la bolsa':'Agotado'} <Plus size={15}/></button></div>
    </article>)}</div>}
   </section>
   <section className="shop-block"><div><div className="smallcap"><span></span> FAVORITOS DE MAQUILLAJE</div><h2>Color a tu manera.</h2></div><button className="outline" onClick={()=>go('maquillaje')}>Ver maquillaje <ArrowRight size={17}/></button></section>
  </main>
  <footer><div className="frame footer"><a href="#" className="wordmark">miffy<span>shop</span><sup>✦</sup></a><span>Ropa y maquillaje</span><button className="plain" onClick={()=>setDrawer('cuenta')}>Mi cuenta</button></div></footer>
  {notice&&<div className="toast" role="status">{notice}</div>}
  {drawer&&<div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer('');}}><section role="dialog" aria-modal="true" aria-label={drawer} className={'drawer '+(drawer==='admin'?'wide':'')}>
   <button autoFocus className="icon exit" aria-label="Cerrar" onClick={()=>setDrawer('')}><X/></button>
   {drawer==='cuenta'&&<Account user={user} setUser={setUser} reset={reset} clearReset={()=>{setReset('');history.replaceState({},'',location.pathname);}} openAdmin={()=>setDrawer('admin')} notify={setNotice}/>}
   {drawer==='admin'&&user?.rol==='admin'&&<Admin changed={refresh} notify={setNotice}/>}
   {drawer==='bolsa'&&<><h2>Tu bolsa</h2><p>{totalCount} artículos</p>{!lines.length?<p className="empty">Tu bolsa está vacía.</p>:lines.map(p=><div className="bag-row" key={p.id}><img src={'/img/'+p.imagen+'.jpg'} alt=""/><div><strong>{p.nombre}</strong><p>{money(p.precio)}</p><div className="quantity"><button aria-label="Quitar una unidad" onClick={()=>change(p,-1)}><Minus size={15}/></button>{cart[p.id]}<button aria-label="Añadir una unidad" onClick={()=>change(p,1)}><Plus size={15}/></button></div></div></div>)}{lines.length>0&&<><h3>Total {money(subtotal)}</h3><button className="primary" disabled={busy} onClick={order}>Confirmar pedido <ArrowRight size={16}/></button><p className="muted">Pedido de demostración, sin cobro en línea.</p></>}</>}
  </section></div>}
 </>;
}
createRoot(document.getElementById('root')).render(<App/>);
