import React,{useEffect,useRef,useState} from 'react';
import {money} from './api';

const shortDate=day=>day.slice(8)+'/'+day.slice(5,7);
const average=(days,index)=>{
 const window=days.slice(Math.max(0,index-2),index+1);
 return window.reduce((sum,day)=>sum+Number(day.importe),0)/window.length;
};

// PUNTO 8 — GRÁFICO: React organiza los datos y Canvas 2D dibuja área, línea y selección.
export function SalesChart({days,demo}){
 const canvas=useRef(null);
 const [selected,setSelected]=useState(null);
 const index=selected??days.length-1;
 useEffect(()=>{
  const element=canvas.current;
  const render=()=>{
   const {width,height}=element.getBoundingClientRect();
   if(!width||!height||!days.length)return;
   const scale=window.devicePixelRatio||1;
   element.width=Math.round(width*scale);
   element.height=Math.round(height*scale);
   const ctx=element.getContext('2d');
   ctx.scale(scale,scale);
   const left=49,right=15,top=12,bottom=29;
   const plotWidth=width-left-right,plotHeight=height-top-bottom;
   const maximum=Math.max(4,Math.ceil(Math.max(...days.map(day=>Number(day.importe)))/4)*4);
   const x=i=>left+i*plotWidth/Math.max(1,days.length-1);
   const y=value=>top+plotHeight*(1-value/maximum);
   ctx.font='11px system-ui';
   ctx.fillStyle='#755e69';
   ctx.textAlign='right';
   for(let step=0;step<=4;step++){
    const value=maximum*step/4,baseline=y(value);
    ctx.strokeStyle='#ebe0e8';
    ctx.beginPath();ctx.moveTo(left,baseline);ctx.lineTo(width-right,baseline);ctx.stroke();
    ctx.fillText(new Intl.NumberFormat('es-BO',{notation:'compact',maximumFractionDigits:1}).format(value),left-7,baseline+4);
   }
   ctx.textAlign='center';
   const interval=width<520?4:3;
   days.forEach((day,i)=>{if(i%interval===0||i===days.length-1)ctx.fillText(shortDate(day.fecha),x(i),height-9);});
   function trace(values){
    ctx.beginPath();ctx.moveTo(x(0),y(values[0]));
    values.slice(1).forEach((value,i)=>{
     const middle=(x(i)+x(i+1))/2;
     ctx.bezierCurveTo(middle,y(values[i]),middle,y(value),x(i+1),y(value));
    });
   }
   const sales=days.map(day=>Number(day.importe));
   const mean=days.map((_,i)=>average(days,i));
   const gradient=ctx.createLinearGradient(0,top,0,y(0));
   gradient.addColorStop(0,'#36c3d9');gradient.addColorStop(1,'#dff6fa');
   trace(sales);
   ctx.lineTo(x(days.length-1),y(0));ctx.lineTo(x(0),y(0));ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
   trace(sales);ctx.strokeStyle='#179dad';ctx.lineWidth=1.5;ctx.stroke();
   trace(mean);ctx.strokeStyle='#392747';ctx.lineWidth=2.6;ctx.stroke();
   ctx.beginPath();ctx.setLineDash([4,4]);ctx.strokeStyle='#8d758d';ctx.moveTo(x(index),top);ctx.lineTo(x(index),y(0));ctx.stroke();ctx.setLineDash([]);
   ctx.beginPath();ctx.arc(x(index),y(mean[index]),4,0,2*Math.PI);ctx.fillStyle='#392747';ctx.fill();
  };
  const observer=new ResizeObserver(render);
  observer.observe(element);render();
  return()=>observer.disconnect();
 },[days,index]);

 function point(event){
  const box=event.currentTarget.getBoundingClientRect();
  const position=(event.clientX-box.left-49)/Math.max(1,box.width-64);
  setSelected(Math.max(0,Math.min(days.length-1,Math.round(position*(days.length-1)))));
 }
 const day=days[index];
 return <section className="sales-chart">
  <header><div><h3>{demo?'Ventas simuladas por día':'Importe diario de pedidos'}</h3><p>Últimos 14 días · bolivianos</p></div>{day&&<div className="chart-reading"><b>{money(day.importe)}</b><span>{shortDate(day.fecha)}</span></div>}</header>
  <canvas ref={canvas} onPointerMove={event=>{if(event.pointerType==='mouse')point(event);}} onClick={point} role="img" aria-label="Área de importes diarios y línea de promedio móvil"/>
  {day&&<label className="chart-date">Consultar día<input type="range" min="0" max={days.length-1} value={index} onChange={event=>setSelected(Number(event.target.value))} aria-valuetext={shortDate(day.fecha)+' '+money(day.importe)}/></label>}
  <div className="chart-legend"><span>Importe diario</span><span>Promedio de hasta 3 días</span></div>
  {day&&days.every(item=>!Number(item.importe))&&<p className="muted">Aún no hay pedidos registrados en este período.</p>}
 </section>;
}
