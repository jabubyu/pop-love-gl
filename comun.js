/* Funciones que usan la página pública y el panel privado */
const LS_DATOS = 'tiendaFunkos_datos_v1';
const LS_CARRITO = 'tiendaFunkos_carrito_v1';
const LS_PENDIENTE = 'tiendaFunkos_pendiente_v1';

function clonar(o){ return JSON.parse(JSON.stringify(o)); }

function normalizar(d){
  d = d || {};
  d.config = Object.assign({
    nombreTienda:'Pop Love GL', eslogan:'', whatsapp:'56971062257',
    avisoPago:'Solo acepto pagos por transferencia bancaria.', votacion:{}
  }, d.config || {});
  d.productos = (d.productos || []).map(p => Object.assign({imagenes:[], detalles:[], specs:[], visible:true, estado:'disponible', categoria:'Funko Pop'}, p));
  d.noticias = (d.noticias || []).map(n => Object.assign({imagenes:[], titulo:'', texto:''}, n));
  return d;
}
function datosBase(){ return normalizar(clonar(window.TIENDA_DATOS || {})); }
function datosGuardados(){
  try { const s = localStorage.getItem(LS_DATOS); return s ? normalizar(JSON.parse(s)) : null; }
  catch(e){ return null; }
}

function esc(s){
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fmtPrecio(n){ return '$' + Math.round(Number(n) || 0).toLocaleString('es-CL'); }
function fmtFecha(f){
  if(!f) return '';
  const [y,m,d] = f.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('es-CL', {day:'numeric', month:'long', year:'numeric'});
}
function hoyISO(){
  const d = new Date(); const z = n => String(n).padStart(2,'0');
  return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;
}
function genId(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function linkWA(numero, texto){
  const num = String(numero || '').replace(/\D/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;
}

const ESTADOS = {
  disponible:{txt:'✅ Disponible'},
  preventa:{txt:'⏳ Preventa'},
  agotado:{txt:'💔 Agotado'}
};
function badgeEstado(e){
  const x = ESTADOS[e] || ESTADOS.disponible;
  return `<span class="badge ${e in ESTADOS ? e : 'disponible'}">${x.txt}</span>`;
}

/* ---- Imágenes de muestra: un funko dibujado ----
   Formato en datos.js: "ph:fondo:pelo:piel:ropa:moño" */
function funkoSVG(bg, pelo, piel, ropa, mono){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="${bg}"/>
  <g fill="#fff" opacity=".7">
    <path d="M52 70l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="M340 300l5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/>
    <path d="M330 62c8-12 26-4 18 10l-18 18-18-18c-8-14 10-22 18-10z"/>
  </g>
  <ellipse cx="200" cy="372" rx="92" ry="14" fill="#000" opacity=".08"/>
  <rect x="148" y="250" width="104" height="112" rx="30" fill="${ropa}"/>
  <rect x="120" y="262" width="36" height="72" rx="18" fill="${ropa}"/>
  <rect x="244" y="262" width="36" height="72" rx="18" fill="${ropa}"/>
  <circle cx="138" cy="336" r="15" fill="${piel}"/><circle cx="262" cy="336" r="15" fill="${piel}"/>
  <rect x="80" y="52" width="240" height="250" rx="96" fill="${pelo}"/>
  <rect x="104" y="96" width="192" height="168" rx="76" fill="${piel}"/>
  <path d="M100 150 Q110 66 200 64 Q290 66 300 150 Q262 104 220 118 Q200 96 170 120 Q130 104 100 150z" fill="${pelo}"/>
  <circle cx="160" cy="188" r="17" fill="#2b1d2a"/><circle cx="240" cy="188" r="17" fill="#2b1d2a"/>
  <circle cx="166" cy="182" r="5" fill="#fff"/><circle cx="246" cy="182" r="5" fill="#fff"/>
  <ellipse cx="140" cy="222" rx="16" ry="9" fill="#ff9ec7" opacity=".6"/>
  <ellipse cx="260" cy="222" rx="16" ry="9" fill="#ff9ec7" opacity=".6"/>
  <g fill="${mono}"><path d="M262 70l-34-22v44z"/><path d="M262 70l34-22v44z"/><circle cx="262" cy="70" r="10"/></g>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function imgSrc(s){
  if(!s) return funkoSVG('#ffe3f0','#6b4a5e','#ffe0cc','#ffb3d1','#b9a2ff');
  if(s.startsWith('ph:')){
    const c = s.slice(3).split(':');
    return funkoSVG(c[0]||'#ffe3f0', c[1]||'#4a3040', c[2]||'#ffe0cc', c[3]||'#ffb3d1', c[4]||'#ff7eb6');
  }
  return s;
}

/* Funko Pop o "otro producto" */
function esFunko(p){ return /funko/i.test(p.categoria || 'Funko Pop'); }

/* ---- Votación de sugerencias (Google Forms + fechas) ---- */
function leerFechaHora(s){
  if(!s) return null;
  const [f, h = '00:00'] = s.split('T'); const [y, m, d] = f.split('-').map(Number); const [hh, mm] = h.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}
function estadoVotacion(v, ahora = new Date()){
  v = v || {};
  const inicio = leerFechaHora(v.inicio), fin = leerFechaHora(v.fin);
  let estado = 'abierta';
  if(!v.formulario) estado = 'sin';
  else if(inicio && ahora < inicio) estado = 'antes';
  else if(fin && ahora > fin) estado = 'terminada';
  return {estado, inicio, fin};
}
function fmtFechaHora(d){
  return d.toLocaleString('es-CL', {weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});
}
function cuantoFalta(d){
  const min = Math.max(0, Math.round((d - new Date()) / 60000));
  if(min >= 2880) return `Faltan ${Math.floor(min / 1440)} días`;
  if(min >= 1440) return 'Falta 1 día';
  if(min >= 120) return `Faltan ${Math.floor(min / 60)} horas`;
  return min > 1 ? `Faltan ${min} minutos` : '¡Falta muy poquito!';
}
function urlFormEmbebido(url){
  if(!url || !url.startsWith('https://docs.google.com/forms/')) return '';
  try { const u = new URL(url); u.searchParams.set('embedded', 'true'); return u.toString(); } catch(e){ return ''; }
}

function toast(msg){
  let t = document.getElementById('toast');
  if(!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('ver');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('ver'), 2400);
}
function abrirModal(id){ document.getElementById(id).classList.add('abierto'); document.body.style.overflow = 'hidden'; }
function cerrarModal(id){
  document.getElementById(id).classList.remove('abierto');
  if(!document.querySelector('.modal-fondo.abierto')) document.body.style.overflow = '';
}
document.addEventListener('click', e => {
  if(e.target.classList.contains('modal-fondo')) cerrarModal(e.target.id);
});
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ const m = [...document.querySelectorAll('.modal-fondo.abierto')].pop(); if(m) cerrarModal(m.id); }
});

const ICONO_WA = `<svg viewBox="0 0 32 32" fill="#fff"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.7L3 29l6.9-2.2c1.9 1 4 1.6 6.1 1.6 7 0 12.7-5.7 12.7-12.7S23 3 16 3zm0 23.1c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.3 1.3-4-.3-.4c-1.1-1.7-1.7-3.7-1.7-5.7C5.4 9.8 10.2 5.1 16 5.1s10.6 4.7 10.6 10.5S21.8 26.1 16 26.1zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1c-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.6-1.8-1.7-2.1s0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.9 5.2.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>`;
