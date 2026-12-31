import { CANCIONES, FOTOS, FONDO_PORTADA, FONDO_CANCIONES, FONDO_CARTA } from './contenido.js';
import { crearMusica } from './musica.js';

const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (v, a, b) => clamp((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = FOTOS.length;

/* ---------------------------------------------------------------- piezas */

const TRI = '<svg class="tri" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';

const chip = (i) => {
  const c = CANCIONES[i];
  return `<button class="chip" type="button" data-cancion="${i}"><span class="bola">${TRI}${EQ}</span><span><strong>${c.t}</strong><small>${c.a}</small></span></button>`;
};
const fila = (i, enlace) => {
  const c = CANCIONES[i];
  return `<li class="fila"><button type="button" data-cancion="${i}"><span class="num"><span class="tri">${i + 1}</span>${EQ}</span><span><strong>${c.t}</strong><small>${c.a}</small></span></button>${
    enlace ? `<a href="https://music.youtube.com/watch?v=${c.yt}" target="_blank" rel="noopener" aria-label="${c.t} en YouTube Music">YT Music</a>` : ''}</li>`;
};

$('#fotos').innerHTML = FOTOS.map((f, i) => `
  <li>
    <div class="foto" style="z-index:${N - i}"><img src="fotos/${String(i + 1).padStart(2, '0')}.webp" width="${f.w}" height="${f.h}" alt="${f.alt}" decoding="async" ${i ? '' : 'fetchpriority="high"'}><div class="niebla"></div></div>
    <div class="pie"><h2${f.t.length > 40 ? ' class="largo"' : ''}>${f.t}</h2>${chip(i)}</div>
  </li>`).join('');
$('#lado-a').innerHTML = CANCIONES.slice(0, 7).map((_, i) => fila(i, true)).join('');
$('#lado-b').innerHTML = CANCIONES.slice(7).map((_, i) => fila(i + 7, true)).join('');
$('#hoja-lista').innerHTML = CANCIONES.map((_, i) => fila(i)).join('');
$('#chip-final').innerHTML = chip(CANCIONES.length - 1);

/* ---------------------------------------------------------------- scroll */

const viaje = $('#viaje'), portada = $('#portada'), cuenta = $('#cuenta'), dock = $('#dock');
const arco = $('#arco'), carta = $('#carta'), canciones = $('#canciones'), candado = $('#candado');
const fotos = [...document.querySelectorAll('.foto')];
const pies = [...document.querySelectorAll('.pie')];
const nieblas = [...document.querySelectorAll('.niebla')];
const temaMeta = $('meta[name="theme-color"]');

// Cada foto ocupa un tramo de scroll. La portada es el paso -1 y las fotos los pasos 0…N-1.
const TRAMO = 88;               // svh por foto
const COLA = 0.45;              // lo que se queda la última antes de soltar
const FOCAL = 1.6;              // qué tan rápido se achica lo lejano
viaje.style.height = `${(N + COLA) * TRAMO + 100}svh`;

let V = {};                     // medidas de la pantalla
function medir() {
  const w = innerWidth, h = $('.viaje-pin').clientHeight;
  const acostado = h <= 520 && w >= 600;
  const ancho = w >= 860 || acostado;
  V = ancho
    ? { w, h, ancho, cx: w * 0.65, cy: h * (acostado ? 0.42 : 0.47), dx: w * 0.66, dy: -h * 0.16, cajaW: w * 0.47, cajaH: h * 0.74 }
    : { w, h, ancho, cx: w * 0.5, cy: h * 0.375, dx: w * 0.62, dy: -h * 0.42, cajaW: w - 40, cajaH: Math.min(h * 0.555, h - 315) };
  FOTOS.forEach((f, i) => {
    const k = Math.min(V.cajaW / f.w, V.cajaH / f.h);
    f.pw = f.w * k; f.ph = f.h * k;
    fotos[i].style.width = `${f.pw}px`;
    fotos[i].style.height = `${f.ph}px`;
    // En el celular el texto va pegado a su foto; en pantalla ancha va al lado y lo ubica el CSS.
    pies[i].style.top = ancho ? '' : `${V.cy + f.ph / 2 + h * 0.04}px`;
  });
  // Portada: las primeras fotos esperan regadas en el aire. [centro x, centro y, ancho], en fracciones de pantalla.
  V.abanico = ancho
    ? [[0.71, 0.38, 0.23], [0.905, 0.3, 0.115], [0.865, 0.7, 0.1], [0.62, 0.77, 0.11], [0.755, 0.8, 0.07]]
    : [[0.34, 0.535, 0.56], [0.81, 0.5, 0.27], [0.62, 0.73, 0.19], [0.24, 0.735, 0.27], [0.88, 0.735, 0.15]];
  ultimo = null;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PASOS = [FONDO_PORTADA, ...FOTOS.map((f) => f.fondo)].map(rgb);
const C_CANCIONES = rgb(FONDO_CANCIONES), C_CARTA = rgb(FONDO_CARTA);
const mezcla = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));

let ultimo = null, paso = null, colorPrevio = '';

function cuadro() {
  const y = scrollY;
  if (y === ultimo) return;
  // leer primero
  const rv = viaje.getBoundingClientRect();
  const topCanciones = canciones.getBoundingClientRect().top;
  const topCarta = carta.getBoundingClientRect().top;
  const rc = candado.getBoundingClientRect();
  ultimo = y;

  const bruto = clamp(-rv.top / (rv.height - V.h)) * (N + COLA) - 1;
  const base = Math.min(Math.floor(bruto), N - 1);
  const t = base >= N - 1 ? 0 : bruto - base;
  // La cámara frena en cada foto: casi todo el avance ocurre en el medio del tramo.
  const u = base + 0.14 * t + 0.86 * smooth(range(t, 0.2, 0.8));

  // color del aire
  const a = clamp(Math.floor(u) + 1, 0, N), b = Math.min(a + 1, N);
  let c = mezcla(PASOS[a], PASOS[b], clamp(u + 1 - a));
  c = mezcla(c, C_CANCIONES, smooth(range(topCanciones, V.h, V.h * 0.35)));
  c = mezcla(c, C_CARTA, smooth(range(topCarta, V.h, V.h * 0.35)));
  const color = `rgb(${c.join(' ')})`;
  if (color !== colorPrevio) { document.documentElement.style.setProperty('--g', color); colorPrevio = color; }

  if (rv.bottom > 0) {
    for (let i = 0; i < N; i++) {
      const d = i - u;          // distancia a la cámara, en fotos
      const el = fotos[i];
      let s, o, x, yy, n;
      if (quieto) {             // sin vuelo: una foto se funde con la siguiente
        s = 1; o = 1 - range(Math.abs(d), 0.35, 0.6); x = V.cx; yy = V.cy; n = 0;
        if (u < -0.5) o = 0;
      } else {
        const lejos = 1 + d * FOCAL;
        o = lejos <= 0.2 ? 0 : 1 - range(d, -0.14, -0.4);
        if (d > 4.6) o = 0;
        s = 1 / Math.max(0.2, lejos);
        x = V.cx + d * V.dx * s;
        // Un vaivén para que el pasillo no sea una fila recta; vale 0 cuando la foto está al frente.
        yy = V.cy + (d * V.dy + Math.sin(i * 2.4) * V.h * 0.16 * clamp(d)) * s;
        n = clamp(0.2 * Math.max(0, d - 0.15) + (d > 3.4 ? (d - 3.4) * 0.5 : 0));
        const p = smooth(clamp(-u)), q = V.abanico[i];
        if (p > 0 && q) {       // de la portada al pasillo
          x = lerp(x, q[0] * V.w, p); yy = lerp(yy, q[1] * V.h, p);
          s = lerp(s, (q[2] * V.w) / FOTOS[i].pw, p); n = lerp(n, i * 0.13, p);
        } else if (p > 0) o *= 1 - p;
      }
      if (o <= 0) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; }
      else {
        el.style.visibility = 'visible';
        el.style.opacity = o;
        el.style.transform = `translate3d(${x - FOTOS[i].pw / 2}px, ${yy - FOTOS[i].ph / 2}px, 0) scale(${s})`;
        nieblas[i].style.opacity = n;
      }
      const op = d < 0 ? 1 - range(-d, 0.05, 0.15) : 1 - range(d, 0.08, 0.24);
      const pie = pies[i];
      pie.style.visibility = op > 0 ? 'visible' : 'hidden';
      if (op > 0) { pie.style.opacity = op; pie.style.transform = quieto ? '' : `translate3d(0, ${d * 90}px, 0)`; }
    }
    const e = u + 1;            // cuánto se ha alejado la portada
    const op = 1 - range(e, 0.06, 0.34);
    portada.style.visibility = op > 0 ? 'visible' : 'hidden';
    portada.style.opacity = op;
    portada.style.transform = quieto ? '' : `scale(${1 / Math.max(0.3, 1 - e * 1.3)})`;
    cuenta.style.opacity = range(u, -0.3, 0);
  }

  const k = Math.round(u);
  if (k !== paso) {
    paso = k;
    if (k >= 0) cuenta.textContent = `${FOTOS[k].n} de 12+1`;
  }
  temaMeta.content = `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  dock.classList.toggle('visible', y > V.h * 0.35);

  // El candado se cierra cuando la carta llega a la pantalla.
  const cierre = quieto ? 1 : smooth(range(rc.top, V.h * 0.78, V.h * 0.32));
  arco.setAttribute('transform', `translate(0 ${lerp(-46, 0, cierre)})`);
}

const lenis = quieto || !window.Lenis ? null : new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.9, prevent: (n) => n.closest?.('.hoja') });
function bucle(ms) { lenis?.raf(ms); cuadro(); requestAnimationFrame(bucle); }
function irA(yy, dur = 2) { lenis ? lenis.scrollTo(yy, { duration: dur }) : scrollTo({ top: yy, behavior: quieto ? 'auto' : 'smooth' }); }

medir();
addEventListener('resize', medir);
new ResizeObserver(() => { ultimo = null; }).observe(document.body);
requestAnimationFrame(bucle);

/* ---------------------------------------------------------------- música */

const hoja = $('#hoja'), video = $('#video');
let abierto = false;

// El video es siempre el mismo elemento: chiquito en la barra, grande con la lista abierta.
function ponerVideo() {
  const alto = abierto ? Math.min(innerHeight * 0.74, 640) : 0;
  const w = dock.clientWidth;
  video.style.transform = abierto ? `translate(10px, 10px) scale(${(w - 20) / 320})` : `translate(6px, ${alto + 6}px) scale(${88 / 320})`;
}
function abrir(si) {
  abierto = si;
  dock.classList.add('mueve');
  dock.classList.toggle('abierto', si);
  hoja.inert = !si;
  for (const b of [$('#ahora'), $('#b-lista')]) b.setAttribute('aria-expanded', si);
  ponerVideo();
  if (si) hoja.querySelector('.es-actual')?.scrollIntoView({ block: 'nearest' });
  setTimeout(() => dock.classList.remove('mueve'), 520);
}
ponerVideo();
addEventListener('resize', ponerVideo);

const musica = crearMusica(CANCIONES, {
  cambio(i) {
    $('#ahora-t').textContent = CANCIONES[i].t;
    $('#ahora-a').textContent = CANCIONES[i].a;
    $('#ahora').classList.remove('con-aviso');
    document.querySelectorAll('[data-cancion]').forEach((b) => {
      const si = Number(b.dataset.cancion) === i;
      b.classList.toggle('es-actual', si);
      si ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    });
  },
  estado(sonando) {
    document.body.classList.toggle('sonando', sonando);
    $('#b-play').setAttribute('aria-label', sonando ? 'Pausar' : 'Reproducir');
  },
  aviso(texto) { $('#ahora-a').textContent = texto; $('#ahora').classList.add('con-aviso'); },
});

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-cancion]');
  if (b) return musica.elegir(Number(b.dataset.cancion));
  if (ev.target.closest('#b-play')) return musica.alternar();
  if (ev.target.closest('#b-sig')) return musica.siguiente();
  if (ev.target.closest('#entrar')) { musica.primerToque(); return irA(TRAMO / 100 * V.h, quieto ? 0 : 3.2); }
  if (ev.target.closest('#volver')) return irA(0, 3);
  if (ev.target.closest('#ahora, #b-lista')) abrir(!abierto);
  else if (abierto && !ev.target.closest('#dock')) abrir(false);
  if (!ev.target.closest('a')) musica.primerToque(); // el primer toque en cualquier parte prende la música
});
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && abierto) { abrir(false); $('#b-lista').focus(); } });
