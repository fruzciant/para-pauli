// El reproductor: YouTube incrustado, con las mismas canciones de YouTube Music.
// Primera visita: Desencuentro y sigue el orden de la lista. Después: siempre al azar, sin repetir la última.

const CLAVE = 'para-pauli:ultima';
const leer = () => { try { const v = localStorage.getItem(CLAVE); return v === null ? null : Number(v); } catch { return null; } };
const guardar = (i) => { try { localStorage.setItem(CLAVE, i); } catch {} };

const barajar = (xs) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function crearMusica(canciones, ui) {
  const todas = canciones.map((_, i) => i);
  const ultima = leer();
  let cola = ultima === null ? [...todas] : barajar(todas.filter((i) => i !== ultima));
  let actual = cola.shift();
  let yt = null, listo = false, arranco = false, quiere = true, respaldo = false, fallos = 0, reloj = 0, previo = null;

  ui.cambio(actual);

  const id = () => (respaldo ? canciones[actual].alt : canciones[actual].yt);

  function vigilar() {
    // Si el navegador no dejó sonar, se lo decimos: tocar el video siempre funciona.
    clearTimeout(reloj);
    reloj = setTimeout(() => {
      if (!yt || !quiere) return;
      const e = yt.getPlayerState?.();
      if (e === 1 || e === 3) return;
      // Con música ya andando, un -1 largo es un anuncio de YouTube; si nunca sonó, el navegador lo frenó.
      ui.aviso(e === -1 && arranco ? 'Anuncio. Toca aquí para omitirlo' : 'Toca el video');
    }, 5000);
  }
  function sonar() {
    quiere = true;
    if (!listo) return;
    yt.playVideo();
    if (arranco) vigilar();
  }
  function cargar(i) {
    actual = i; respaldo = false; quiere = true;
    ui.cambio(i);
    if (listo) { yt.loadVideoById(id()); vigilar(); }
  }
  function siguiente() {
    if (!cola.length) cola = barajar(todas.filter((i) => i !== actual));
    cargar(cola.shift());
  }

  window.onYouTubeIframeAPIReady = () => {
    yt = new YT.Player('yt', {
      width: 320, height: 180, videoId: id(),
      playerVars: { playsinline: 1, controls: 0, rel: 0, iv_load_policy: 3, disablekb: 1, fs: 0, hl: 'es' },
      events: {
        onReady() {
          listo = true;
          yt.getIframe().title = 'Video de la canción que está sonando';
          if (yt.getVideoData?.()?.video_id !== id()) yt.cueVideoById(id());
          if (quiere) yt.playVideo(); // algunos navegadores dejan; los demás esperan el primer toque
        },
        onStateChange({ data }) {
          ui.estado(data === 1 || data === 3);
          if (data === 1) { arranco = true; fallos = 0; clearTimeout(reloj); guardar(actual); ui.cambio(actual); }
          if (data === -1 && previo === 3 && arranco && quiere) ui.aviso('Anuncio. Toca aquí para omitirlo');
          previo = data;
          if (data === 0) siguiente();
        },
        onAutoplayBlocked() { if (arranco) ui.aviso('Toca el video'); },
        onError() {
          if (!respaldo) { respaldo = true; yt.loadVideoById(id()); return; }
          if (++fallos < canciones.length) siguiente();
          else ui.aviso('No cargó la música. Revisa el internet.');
        },
      },
    });
  };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => ui.aviso('No cargó la música. Revisa el internet.');
  document.head.append(s);

  return {
    primerToque() { if (!arranco) { sonar(); if (listo) vigilar(); } },
    elegir(i) {
      if (i === actual && arranco) return this.alternar();
      cola = cola.filter((x) => x !== i);
      cargar(i);
    },
    alternar() {
      if (listo && yt.getPlayerState() === 1) { quiere = false; yt.pauseVideo(); } else sonar();
    },
    siguiente,
  };
}
