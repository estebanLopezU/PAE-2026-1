"""Grabador de video tutoriales narrados.

Cada tutorial es una función async que recibe un objeto `T` y va llamando a
`T.di(texto, acción…)`: la narración (voz neuronal es-CO) suena mientras se
ejecuta la acción en el navegador, se muestra como subtítulo y queda marcada en
la línea de tiempo. Al final se mezclan las voces con el video de Playwright.

Auditoría: cada `di` puede exigir textos visibles en pantalla (`ver=[...]`);
si alguno no aparece, queda registrado en el informe de auditoría.
"""
import asyncio, hashlib, json, os, re, subprocess, time
from pathlib import Path

import edge_tts
import imageio_ffmpeg
from playwright.async_api import async_playwright

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
BASE = Path(__file__).parent
CACHE = BASE / "voz"
CACHE.mkdir(exist_ok=True)
VOZ = os.environ.get("TUT_VOZ", "es-CO-SalomeNeural")
ANCHO, ALTO = 1280, 720

OVERLAY_JS = r"""
(() => {
  const css = `
  #tut-cursor{position:fixed;z-index:2147483646;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;
    border:3px solid #f97316;background:rgba(249,115,22,.25);pointer-events:none;left:-50px;top:-50px;transition:transform .12s}
  #tut-cursor.click{transform:scale(.6);background:rgba(249,115,22,.7)}
  #tut-cap{position:fixed;z-index:2147483645;left:50%;bottom:22px;transform:translateX(-50%);max-width:1040px;
    background:rgba(0,0,0,.82);color:#fff;font:600 19px/1.4 Inter,Segoe UI,Arial,sans-serif;padding:10px 20px;border-radius:12px;
    text-align:center;pointer-events:none;box-shadow:0 6px 30px rgba(0,0,0,.4);letter-spacing:normal;text-transform:none}
  #tut-cap:empty{display:none}
  #tut-box{position:fixed;z-index:2147483643;border:3px solid #f97316;border-radius:12px;pointer-events:none;
    box-shadow:0 0 0 9999px rgba(0,0,0,.28),0 0 24px rgba(249,115,22,.9);transition:all .35s ease;display:none}
  #tut-card{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;flex-direction:column;
    background:radial-gradient(circle at 30% 20%,#1e293b,#020617 70%);color:#fff;font-family:Inter,Segoe UI,Arial,sans-serif;text-align:center}
  #tut-card .k{font:700 18px/1 Inter,Segoe UI,Arial;letter-spacing:.3em;text-transform:uppercase;color:#f97316}
  #tut-card .t{font:800 46px/1.15 Inter,Segoe UI,Arial;margin:22px 60px 18px;max-width:1100px}
  #tut-card .s{font:500 22px/1.4 Inter,Segoe UI,Arial;color:#cbd5e1;max-width:900px}
  #tut-piz{position:fixed;z-index:2147483644;left:50%;top:34px;transform:translateX(-50%);width:1060px;max-height:560px;overflow:hidden;
    background:rgba(2,6,23,.95);border:2px solid #f97316;border-radius:18px;padding:18px 28px 16px;color:#e2e8f0;display:none;
    font-family:Inter,Segoe UI,Arial,sans-serif;box-shadow:0 0 0 9999px rgba(0,0,0,.5),0 10px 40px rgba(0,0,0,.6);text-align:left;letter-spacing:normal;text-transform:none}
  #tut-piz .k{font:700 13px/1 Inter,Segoe UI,Arial;letter-spacing:.28em;text-transform:uppercase;color:#f97316}
  #tut-piz .h{font:800 25px/1.25 Inter,Segoe UI,Arial;color:#fff;margin:8px 0 12px}
  #tut-piz .f{font:500 17px/1.38 Inter,Segoe UI,Arial;padding:6px 14px;margin:3px 0;border-left:4px solid #334155;border-radius:8px;opacity:.5;transition:all .3s}
  #tut-piz .f.on{opacity:1;border-left-color:#f97316;background:rgba(249,115,22,.14);color:#fff}
  #tut-piz .f.ya{opacity:.85}
  #tut-piz .f.m{font-family:Consolas,'Cascadia Mono',monospace;font-size:16.5px;color:#fdba74}
  #tut-piz .f b{color:#fdba74;font-weight:700}
  `;
  function montar(){
    if (document.getElementById('tut-cap')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    for (const id of ['tut-box','tut-piz','tut-cap','tut-cursor','tut-card']) { const d=document.createElement('div'); d.id=id; document.body.appendChild(d); }
    const s = window.__tutEstado || {};
    if (s.cap) document.getElementById('tut-cap').textContent = s.cap;
    if (s.x != null) { const c=document.getElementById('tut-cursor'); c.style.left=s.x+'px'; c.style.top=s.y+'px'; }
  }
  window.__tutEstado = JSON.parse(sessionStorage.getItem('__tut') || '{}');
  const guardar = () => sessionStorage.setItem('__tut', JSON.stringify(window.__tutEstado));
  document.addEventListener('mousemove', e => { const c=document.getElementById('tut-cursor'); if(c){c.style.left=e.clientX+'px';c.style.top=e.clientY+'px';}
    window.__tutEstado.x=e.clientX; window.__tutEstado.y=e.clientY; guardar(); }, true);
  document.addEventListener('mousedown', () => { const c=document.getElementById('tut-cursor'); if(c){c.classList.add('click'); setTimeout(()=>c.classList.remove('click'),220);} }, true);
  window.__tutCap = t => { window.__tutEstado.cap = t; guardar(); const c=document.getElementById('tut-cap'); if(c) c.textContent = t; };
  window.__tutCard = (k,t,s) => { const c=document.getElementById('tut-card'); if(!c) return;
    if(!t){c.style.display='none';return;} c.innerHTML=`<div class="k">${k}</div><div class="t">${t}</div><div class="s">${s||''}</div>`; c.style.display='flex'; };
  window.__tutPiz = (k,h,filas) => { const p=document.getElementById('tut-piz'); if(!p) return; if(!h){p.style.display='none';return;}
    const esc = x => x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
    p.innerHTML = `<div class="k">${k}</div><div class="h">${esc(h)}</div>` + filas.map(f => f.startsWith('=') ? `<div class="f m">${esc(f.slice(1).trim())}</div>` : `<div class="f">${esc(f)}</div>`).join('');
    p.style.display='block'; };
  window.__tutMarca = i => { document.querySelectorAll('#tut-piz .f').forEach((f,j) => { f.classList.toggle('on', j===i); f.classList.toggle('ya', j<i); }); };
  window.__tutBox = r => { const b=document.getElementById('tut-box'); if(!b) return; if(!r){b.style.display='none';return;}
    Object.assign(b.style,{display:'block',left:(r.x-6)+'px',top:(r.y-6)+'px',width:(r.width+12)+'px',height:(r.height+12)+'px'}); };
  setInterval(() => document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause() }), 300);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  new MutationObserver(montar).observe(document.documentElement, {childList:true, subtree:false});
})();
"""


async def sintetizar(texto):
    h = hashlib.sha1(f"{VOZ}|{texto}".encode()).hexdigest()[:16]
    mp3 = CACHE / f"{h}.mp3"
    if not mp3.exists():
        for intento in range(4):
            try:
                await edge_tts.Communicate(texto, VOZ, rate="+4%").save(str(mp3))
                break
            except Exception:
                if intento == 3:
                    raise
                await asyncio.sleep(2)
    return mp3, duracion(mp3)


def duracion(archivo):
    out = subprocess.run([FFMPEG, "-i", str(archivo)], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", out).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


class T:
    def __init__(self, page, t0, slug):
        self.page, self.t0, self.slug = page, t0, slug
        self.clips, self.auditoria, self.inicio = [], [], None
        self.preguntas = []  # tramos «pregunta → respuesta en video» de la parte a fondo

    def ahora(self):
        return time.monotonic() - self.t0

    # ---------- narración ----------
    async def di(self, texto, *acciones, ver=(), pausa=0.35, subtitulo=None, mantener=False):
        mp3, dur = await sintetizar(texto)
        await self._cap(subtitulo or texto)
        inicio = self.ahora()
        self.clips.append((inicio, str(mp3), texto))

        async def hacer():
            for a in acciones:
                r = a() if callable(a) else a
                if asyncio.iscoroutine(r):
                    await r
        await asyncio.gather(hacer(), asyncio.sleep(dur))
        if not mantener:
            try:
                await self.quitar()
            except Exception:
                pass
        faltan = []
        for v in ver:
            try:
                await self.page.get_by_text(v, exact=False).filter(visible=True).first.wait_for(state="visible", timeout=4000)
            except Exception:
                faltan.append(v)
        self.auditoria.append({"t": round(inicio - (self.inicio or 0), 1), "texto": texto, "ver": list(ver), "faltan": faltan,
                               "url": self.page.url})
        await asyncio.sleep(pausa)

    async def _cap(self, t):
        try:
            await self.page.evaluate("t => window.__tutCap && window.__tutCap(t)", t)
        except Exception:
            pass

    async def portada(self, titulo, subtitulo, plataforma, narracion):
        await self.page.evaluate("([k,t,s]) => window.__tutCard(k,t,s)", [plataforma, titulo, subtitulo])
        await asyncio.sleep(0.3)
        self.inicio = self.ahora()
        await self.di(narracion, subtitulo="")
        await self.page.evaluate("() => window.__tutCard()")

    async def seccion(self, titulo, subtitulo, plataforma, narracion):
        """Portada intermedia (por ejemplo «Parte 2 · A fondo»): no reinicia el video."""
        await self.quitar()
        await self.page.evaluate("([k,t,s]) => window.__tutCard(k,t,s)", [plataforma, titulo, subtitulo])
        await self._cap("")
        await self.di(narracion, subtitulo="", pausa=0.6)
        await self.page.evaluate("() => window.__tutCard()")

    async def pizarra(self, titulo, pasos, etiqueta="A fondo · de dónde sale el dato"):
        """Muestra un panel con las filas y narra cada una marcándola.

        pasos: lista de (fila, narración). Una fila que empieza con «=» se muestra como fórmula;
        **texto** se resalta. La narración puede ser None (la fila se muestra sin narrarla).
        """
        filas = [f for f, _ in pasos]
        self._cerrar_pregunta()
        self.preguntas.append({"pregunta": titulo, "puntos": filas, "inicio": round(self.ahora() - (self.inicio or 0), 1)})
        await self.quitar()
        await self.page.evaluate("([k,h,f]) => window.__tutPiz(k,h,f)", [etiqueta, titulo, filas])
        for i, (fila, texto) in enumerate(pasos):
            if not texto:
                continue
            await self.page.evaluate("i => window.__tutMarca(i)", i)
            await self.di(texto, ver=[titulo[:30]], mantener=True, pausa=0.25)
        await self.page.evaluate("() => window.__tutMarca(999)")
        await asyncio.sleep(0.6)
        await self.page.evaluate("() => window.__tutPiz()")

    def _cerrar_pregunta(self):
        if self.preguntas and "fin" not in self.preguntas[-1]:
            self.preguntas[-1]["fin"] = round(self.ahora() - (self.inicio or 0), 1)

    async def cierre(self, plataforma, texto, narracion):
        self._cerrar_pregunta()
        await self.page.evaluate("([k,t]) => window.__tutCard(k,t,'')", [plataforma, texto])
        await self._cap("")
        await self.di(narracion, subtitulo="", pausa=0.8)

    # ---------- acciones ----------
    async def ir(self, ruta):
        await self.page.goto(self.base + ruta)
        await self.page.wait_for_load_state("networkidle")
        await asyncio.sleep(0.6)

    def L(self, sel):
        return self.page.locator(sel).filter(visible=True).first if isinstance(sel, str) else sel

    async def resaltar(self, sel, seg=None, mover=True):
        loc = self.L(sel)
        await self._ver(loc)
        await asyncio.sleep(0.3)
        r = await loc.bounding_box()
        if not r:
            return
        await self.page.evaluate("r => window.__tutBox(r)", r)
        if mover:
            await self.page.mouse.move(r["x"] + min(r["width"] / 2, 60), r["y"] + min(r["height"] / 2, 20), steps=18)
        if seg:
            await asyncio.sleep(seg)
            await self.quitar()

    async def _ver(self, loc):
        try:
            await loc.scroll_into_view_if_needed(timeout=4000)
        except Exception:
            try:
                await loc.evaluate("e => e.scrollIntoView({block: 'center'})")
            except Exception:
                pass

    def tarjeta(self, texto):
        """La tarjeta (contenedor redondeado más cercano) que contiene el texto."""
        return self.page.get_by_text(texto, exact=False).filter(visible=True).first.locator(
            "xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' rounded-2xl ') or contains(@class,'rounded-xl') or self::section][1]")

    async def pasar(self, sel, seg=0):
        loc = self.L(sel)
        await self._ver(loc)
        r = await loc.bounding_box()
        if r:
            await self.page.mouse.move(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2, steps=22)
        await asyncio.sleep(seg)

    async def quitar(self):
        await self.page.evaluate("() => window.__tutBox(null)")

    async def clic(self, sel, espera=0.6):
        loc = self.L(sel)
        await self._ver(loc)
        r = await loc.bounding_box()
        if r:
            await self.page.mouse.move(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2, steps=20)
            await asyncio.sleep(0.15)
        try:
            await loc.click(timeout=8000)
        except Exception:
            await loc.click(force=True, timeout=8000)
        await asyncio.sleep(espera)

    async def escribir(self, sel, texto):
        await self.clic(sel, espera=0.1)
        await self.L(sel).press_sequentially(texto, delay=45)

    async def elegir(self, sel, valor=None, etiqueta=None):
        loc = self.L(sel)
        await self.clic(loc, espera=0.2)
        if etiqueta:
            await loc.select_option(label=etiqueta)
        else:
            await loc.select_option(valor)
        await asyncio.sleep(0.4)

    async def elegir_texto(self, sel, contiene):
        """Elige la opción cuyo texto contiene `contiene` (sin importar mayúsculas)."""
        loc = self.L(sel)
        await self.clic(loc, espera=0.2)
        valor = await loc.evaluate("(s, t) => { const o = [...s.options].find(o => o.text.toLowerCase().includes(t.toLowerCase())); return o ? o.value : null }", contiene)
        if valor is None:
            raise RuntimeError(f"No hay opción con «{contiene}» en {sel}")
        await loc.select_option(valor)
        await asyncio.sleep(0.4)

    async def bajar(self, px=500, pasos=10):
        for _ in range(pasos):
            await self.page.mouse.wheel(0, px / pasos)
            await asyncio.sleep(0.04)
        await asyncio.sleep(0.3)

    async def arriba(self):
        await self.page.evaluate("() => { window.scrollTo({top:0,behavior:'smooth'}); document.querySelectorAll('main,#contenido').forEach(m=>m.scrollTo&&m.scrollTo({top:0,behavior:'smooth'})) }")
        await asyncio.sleep(0.6)

    async def esperar(self, seg):
        await asyncio.sleep(seg)


async def grabar(slug, base, sesion, guion, salida, tema="oscuro"):
    """sesion: dict de localStorage para la sesión (tokens) o None."""
    tmp = BASE / "crudo" / slug
    tmp.mkdir(parents=True, exist_ok=True)
    for f in tmp.glob("*.webm"):
        f.unlink()
    async with async_playwright() as p:
        nav = await p.chromium.launch(args=["--lang=es-CO"])
        ctx = await nav.new_context(viewport={"width": ANCHO, "height": ALTO}, record_video_dir=str(tmp),
                                    record_video_size={"width": ANCHO, "height": ALTO}, locale="es-CO",
                                    timezone_id="America/Bogota", accept_downloads=True)
        await ctx.add_init_script(OVERLAY_JS)
        if sesion:
            await ctx.add_init_script("(s => { if (location.origin === %s && !sessionStorage.getItem('__tutIni')) { for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); sessionStorage.setItem('__tutIni','1') } })(%s)" % (json.dumps(base), json.dumps(sesion)))
        page = await ctx.new_page()
        t0 = time.monotonic()
        t = T(page, t0, slug)
        t.base = base
        error = None
        try:
            await guion(t)
        except Exception as e:
            error = repr(e)
            await page.screenshot(path=str(tmp / "error.png"))
        fin = t.ahora()
        await ctx.close()
        await nav.close()
        video = next(tmp.glob("*.webm"))
    mezclar(video, t, fin, salida)
    t._cerrar_pregunta()
    informe = {"slug": slug, "duracion": round(fin - (t.inicio or 0), 1), "error": error, "pasos": t.auditoria,
               "preguntas": t.preguntas}
    (BASE / "auditoria").mkdir(exist_ok=True)
    (BASE / "auditoria" / f"{slug}.json").write_text(json.dumps(informe, ensure_ascii=False, indent=1), encoding="utf-8")
    return informe


def mezclar(video, t, fin, salida):
    ini = t.inicio or 0
    entradas, filtros = ["-ss", f"{ini:.2f}", "-i", str(video)], []
    for i, (ts, mp3, _) in enumerate(t.clips, start=1):
        entradas += ["-i", mp3]
        ms = max(0, int((ts - ini) * 1000))
        filtros.append(f"[{i}:a]adelay={ms}|{ms},aresample=48000[a{i}]")
    n = len(t.clips)
    mezcla = "".join(f"[a{i}]" for i in range(1, n + 1)) + f"amix=inputs={n}:normalize=0:duration=longest,volume=1.0[aout]"
    filtros.append(mezcla)
    salida = Path(salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    cmd = [FFMPEG, "-y", *entradas, "-filter_complex", ";".join(filtros), "-map", "0:v", "-map", "[aout]",
           "-t", f"{fin - ini:.2f}", "-r", "24", "-c:v", "libx264", "-preset", "slow", "-crf", "31", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-movflags", "+faststart", str(salida)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(r.stderr[-1500:])
