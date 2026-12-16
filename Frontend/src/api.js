export async function api(route,data,method=data===undefined?'GET':'POST'){
 const response=await fetch('/api'+route,{method,credentials:'same-origin',...(method!=='GET'?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data??{})}:{})});
 const result=await response.json();
 if(!response.ok){
  const error=Error(result.error||'No se pudo completar la solicitud.');
  error.retryAfter=Number(response.headers.get('Retry-After'))||0;
  throw error;
 }
 return result;
}
export const money=value=>'Bs '+new Intl.NumberFormat('es-BO',{maximumFractionDigits:2}).format(value);
