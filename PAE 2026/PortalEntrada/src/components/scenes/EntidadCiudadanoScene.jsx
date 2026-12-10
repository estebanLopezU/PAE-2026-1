import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import manoAbierta from '../../assets/escena/mano-abierta.webp'
import manoAgarra from '../../assets/escena/mano-agarra.webp'
import imgEntidad from '../../assets/escena/entidad.webp'
import imgCiudadano from '../../assets/escena/ciudadano.webp'

gsap.registerPlugin(ScrollTrigger)

/*
 * La otra mirada: una caja rotulada "ENTIDAD" que dos manos abren al bajar.
 * De adentro salen la entidad y el ciudadano, que quedan unidos por un puente
 * por el que viajan las evaluaciones (estrellas) y las respuestas.
 *
 * Todo el recorrido va atado al scroll. Las manos y las solapas se calculan
 * desde un mismo estado (entrada, apertura, salida) para que al subir y bajar
 * siempre coincidan.
 */

const APERTURA_MAX = 200 // grados que gira cada solapa al abrirse
const INCLINA_X = 24 // vista desde arriba para que se vea la tapa
const GIRO_Y = 18

const suave = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t

function Mano() {
  // Mano robótica modelada en 3D: abierta y cerrando sobre la solapa.
  return (
    <>
      <img className="ec-mano-img ec-mano-abierta" src={manoAbierta} alt="" draggable="false" />
      <img className="ec-mano-img ec-mano-agarre" src={manoAgarra} alt="" draggable="false" />
    </>
  )
}

function IlustracionEntidad() {
  return <img className="ec-ilus" src={imgEntidad} alt="" draggable="false" />
}

function IlustracionCiudadano() {
  return <img className="ec-ilus ec-ilus-ciu" src={imgCiudadano} alt="" draggable="false" />
}

export default function EntidadCiudadanoScene() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    let mm
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const root = rootRef.current
        const q = (n) => root.querySelector(`[data-ec="${n}"]`)
        const cubo = q('cubo')
        const caja = q('caja')
        const luz = q('luz')
        const manoI = q('mano-i')
        const manoD = q('mano-d')
        const agarres = root.querySelectorAll('.ec-mano-agarre')
        const abiertas = root.querySelectorAll('.ec-mano-abierta')
        const ent = q('ent')
        const ciu = q('ciu')
        const msg = q('msg')
        // Las medidas calculadas van en el mismo elemento que declara los valores
        // por defecto; si se ponen en la sección, esos valores las tapan.
        const lienzo = root.querySelector('.ec-sticky')

        // Medidas que dependen del tamaño de pantalla; se recalculan al refrescar.
        let medidas = null
        const geo = () => {
          if (medidas) return medidas
          const vw = window.innerWidth
          const vh = window.innerHeight
          const movil = vw < 768
          const s = cubo.offsetWidth
          const h = cubo.offsetHeight
          const cw = ent.offsetWidth
          const cajaY = movil ? 0.6 : 0.58
          // Tarjetas y mensaje forman un bloque: el mensaje va siempre debajo de
          // las tarjetas y el conjunto se centra en la altura disponible.
          const altoTarj = Math.max(ent.offsetHeight, ciu.offsetHeight)
          const sep = movil ? 22 : 34
          const arriba = movil ? 70 : 76
          const inicio = Math.max(arriba, (vh - (altoTarj + sep + msg.offsetHeight)) / 2 + 16)
          const tarjY = (inicio + altoTarj / 2) / vh
          const gap = movil ? Math.max(vw - 2 * cw - 30, 44) : Math.min(Math.max(vw * 0.12, 110), 230)
          lienzo.style.setProperty('--caja-y', `${cajaY * 100}%`)
          lienzo.style.setProperty('--tarj-y', `${tarjY * 100}%`)
          lienzo.style.setProperty('--msg-top', `${inicio + altoTarj + sep}px`)
          lienzo.style.setProperty('--puente', `${gap + 40}px`)
          medidas = { vw, vh, s, h, cw, gap, cajaY, tarjY }
          return medidas
        }
        const olvidar = () => { medidas = null }
        ScrollTrigger.addEventListener('refreshInit', olvidar)
        // Las fuentes y las imágenes cambian la altura de los textos y las
        // tarjetas: al terminar de cargar se vuelve a medir.
        let vivo = true
        const remedir = () => { if (vivo) ScrollTrigger.refresh() }
        document.fonts?.ready.then(remedir)
        root.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', remedir, { once: true }) })

        // Punta de los dedos de la mano izquierda: sigue el borde libre de la
        // solapa izquierda mientras gira (proyección aproximada de la caja).
        const punta = (phi) => {
          const { s, h } = geo()
          const r = (phi * Math.PI) / 180
          return {
            x: (-s / 2 + (s / 2) * Math.cos(r)) * Math.cos((GIRO_Y * Math.PI) / 180) - s * 0.03,
            y: (-h / 2 - (s / 2) * Math.sin(r)) * Math.cos((INCLINA_X * Math.PI) / 180),
          }
        }

        const estado = { entra: 0, agarra: 0, abre: 0, sale: 0 }
        const aplicar = () => {
          const { vw, vh, s } = geo()
          const phi = estado.abre * APERTURA_MAX
          cubo.style.setProperty('--ang', phi.toFixed(2))
          luz.style.opacity = Math.min(1, estado.abre * 1.8) * (1 - estado.sale * 0.4)

          const fin = punta(phi)
          const ini = { x: -vw / 2 - 20, y: punta(0).y - s * 0.45 }
          const e = suave(estado.entra)
          const x = lerp(ini.x, fin.x, e) - estado.sale * vw * 0.6
          const y = lerp(ini.y, fin.y, e) - estado.sale * vh * 0.18
          const rot = -phi * 0.12 - (1 - e) * 8 - estado.sale * 12
          const op = estado.entra > 0.001 ? 1 - estado.sale : 0
          gsap.set(manoI, { x, y, rotation: rot, opacity: op })
          gsap.set(manoD, { x: -x, y, rotation: -rot, opacity: op })
          // Relevo limpio a mitad del agarre: nunca se ven las dos manos a la vez.
          const cerrada = estado.agarra >= 0.5
          gsap.set(agarres, { opacity: cerrada ? 1 : 0 })
          gsap.set(abiertas, { opacity: cerrada ? 0 : 1 })
        }
        const paso = { onUpdate: aplicar }

        gsap.set([ent, ciu], { xPercent: -50, yPercent: -50 })
        gsap.set(caja, { y: () => geo().vh * 0.32, opacity: 0, scale: 0.8 })
        gsap.set(cubo, { '--ry': '-150deg' })
        gsap.set('[data-ec="intro"] > *', { opacity: 0, y: 30 })
        gsap.set([ent, ciu], { opacity: 0, scale: 0.2, x: 0, y: () => (geo().cajaY - geo().tarjY) * geo().vh - geo().s * 0.3 })
        gsap.set(ent, { '--nota': 0 })
        gsap.set('[data-ec="puente"]', { opacity: 0, scaleX: 0.2 })
        gsap.set('[data-ec="msg"] > *', { opacity: 0, y: 34 })
        aplicar()

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1,
            invalidateOnRefresh: true,
            onRefresh: aplicar,
          },
          defaults: { ease: 'none' },
        })

        tl
          // 1. La pregunta y la caja que llega girando.
          .to('[data-ec="intro"] > *', { opacity: 1, y: 0, duration: 0.06, stagger: 0.015 }, 0)
          .to(caja, { y: 0, opacity: 1, scale: 1, duration: 0.1, ease: 'power2.out' }, 0.01)
          .to(cubo, { '--ry': `-${GIRO_Y}deg`, duration: 0.12, ease: 'power2.out' }, 0.01)
          // 2. Llegan las manos y toman las solapas.
          .to(estado, { entra: 1, duration: 0.12, ...paso }, 0.12)
          .to(estado, { agarra: 1, duration: 0.03, ...paso }, 0.23)
          // 3. Abren la caja; adentro hay luz.
          .to(estado, { abre: 1, duration: 0.16, ease: 'power1.inOut', ...paso }, 0.27)
          .to('[data-ec="intro"] > *', { opacity: 0, y: -24, duration: 0.05, stagger: 0.01 }, 0.34)
          .to(estado, { sale: 1, duration: 0.08, ...paso }, 0.45)
          // 4. Salen la entidad y el ciudadano.
          .to(ent, { opacity: 1, scale: 1, x: () => -(geo().cw / 2 + geo().gap / 2), y: 0, duration: 0.14, ease: 'power2.out' }, 0.42)
          .to(ciu, { opacity: 1, scale: 1, x: () => geo().cw / 2 + geo().gap / 2, y: 0, duration: 0.14, ease: 'power2.out' }, 0.45)
          .to(caja, { y: () => geo().vh * 0.18, opacity: 0, scale: 0.85, duration: 0.1 }, 0.52)
          .to(luz, { autoAlpha: 0, duration: 0.08 }, 0.54)
          // 5. Se conectan: el ciudadano evalúa a la entidad.
          .to('[data-ec="puente"]', { opacity: 1, scaleX: 1, duration: 0.08 }, 0.58)
          .to(ent, { '--nota': 4, duration: 0.14 }, 0.64)
          .to('[data-ec="msg"] > *', { opacity: 1, y: 0, duration: 0.08, stagger: 0.03 }, 0.7)
          // 6. Pausa para leer y salida suave hacia la siguiente escena.
          .to([ent, ciu, '[data-ec="puente"]', '[data-ec="msg"]'], { opacity: 0, y: '-=40', duration: 0.07, stagger: 0.01 }, 0.93)

        return () => {
          vivo = false
          ScrollTrigger.removeEventListener('refreshInit', olvidar)
        }
      })
    }, rootRef)

    return () => {
      if (mm) mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <section className="scene scene-entidad" ref={rootRef} aria-labelledby="ec-titulo">
      <div className="scene-sticky ec-sticky">
        <div className="ec-luz" data-ec="luz" aria-hidden="true" />

        <header className="ec-intro" data-ec="intro">
          <p className="kicker">LA OTRA MIRADA</p>
          <p className="ec-pregunta">
            ¿Quién evalúa a una <em>entidad</em>?
          </p>
        </header>

        <div className="ec-caja" data-ec="caja" aria-hidden="true">
          <div className="ec-cubo" data-ec="cubo">
            <div className="ec-cara ec-frente">
              <span className="ec-cinta-frente" />
              <span className="ec-sello">GOV.CO · PAE 2026</span>
              <span className="ec-rotulo">ENTIDAD</span>
              <span className="ec-sub">GESTIÓN PÚBLICA · ABRIR CON CUIDADO</span>
              <span className="ec-codigo" />
            </div>
            <div className="ec-cara ec-atras" />
            <div className="ec-cara ec-der">
              <span className="ec-lado">MANEJAR CON TRANSPARENCIA</span>
            </div>
            <div className="ec-cara ec-izq">
              <span className="ec-flechas">↑↑</span>
              <span className="ec-lado">ESTE LADO ARRIBA</span>
            </div>
            <div className="ec-cara ec-fondo" />
            <div className="ec-bisagra ec-bisagra-i">
              <div className="ec-solapa ec-solapa-i" />
            </div>
            <div className="ec-bisagra ec-bisagra-d">
              <div className="ec-solapa ec-solapa-d" />
            </div>
          </div>
        </div>

        <div className="ec-puente" data-ec="puente" aria-hidden="true">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none">
            <path d="M100 38Q50 -30 0 38" vectorEffect="non-scaling-stroke" />
            <path className="ec-puente-bajo" d="M0 40Q50 64 100 40" vectorEffect="non-scaling-stroke" />
          </svg>
          {[0, 1, 2].map((i) => (
            <span className="ec-viaje ec-va" style={{ animationDelay: `${-i * 0.9}s` }} key={`v${i}`}>
              <span className="ec-arco" style={{ animationDelay: `${-i * 0.9}s` }}>★</span>
            </span>
          ))}
          <span className="ec-viaje ec-vuelve">
            <span className="ec-punto" />
          </span>
          <span className="ec-etiqueta ec-etiqueta-evalua">★ evalúa</span>
          <span className="ec-etiqueta ec-etiqueta-responde">responde</span>
        </div>

        <article className="ec-tarjeta ec-ent" data-ec="ent">
          <IlustracionEntidad />
          <p className="ec-tag">ENTIDAD</p>
          <p className="ec-desc">Presta servicios y rinde cuentas.</p>
          <div className="ec-nota" role="img" aria-label="Valoración de la ciudadanía">
            <span className="ec-nota-base">★★★★★</span>
            <span className="ec-nota-llena">★★★★★</span>
          </div>
          <p className="ec-nota-txt">Valorada por la ciudadanía</p>
        </article>

        <article className="ec-tarjeta ec-ciu" data-ec="ciu">
          <IlustracionCiudadano />
          <p className="ec-tag">CIUDADANO</p>
          <p className="ec-desc">Usa los servicios y da su opinión.</p>
          <div className="ec-escribe" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p className="ec-nota-txt ec-ciu-txt">Opina desde GOVStake 360</p>
        </article>

        <div className="ec-mano ec-mano-i" data-ec="mano-i" aria-hidden="true">
          <Mano />
        </div>
        <div className="ec-mano ec-mano-d" data-ec="mano-d" aria-hidden="true">
          <Mano />
        </div>

        <div className="ec-mensaje" data-ec="msg">
          <h2 className="ec-titulo" id="ec-titulo">
            La entidad también es <em>evaluada por la ciudadanía.</em>
          </h2>
          <p className="ec-cuerpo">
            Desde GOVStake 360 la ciudadanía valora a las entidades públicas. Su percepción se suma al
            análisis de cada una para decidir cómo relacionarse con ella.
          </p>
          <p className="ec-piloto">
            <span className="chip-status gs" /> Prueba piloto con ciudadanos en preparación
          </p>
        </div>
      </div>
    </section>
  )
}
