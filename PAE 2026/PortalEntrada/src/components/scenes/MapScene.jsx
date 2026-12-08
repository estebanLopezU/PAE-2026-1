import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CONTORNO, ENLACES, NODOS, VIEWBOX } from '../colombiaMap'

gsap.registerPlugin(ScrollTrigger)

const ETIQUETAS = {
  'Bogotá D.C.': { dx: 12, dy: 4 },
  Medellín: { dx: -12, dy: -8, fin: true },
  Cali: { dx: -12, dy: 5, fin: true },
  Barranquilla: { dx: -12, dy: -6, fin: true },
  Bucaramanga: { dx: 12, dy: -6 },
  Leticia: { dx: 12, dy: 4 },
}

export default function MapScene() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    let mm
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const contorno = rootRef.current.querySelector('[data-map="contorno"]')
        const enlaces = gsap.utils.toArray('[data-map="enlace"]')
        const nodos = gsap.utils.toArray('[data-map="nodo"]')
        const largo = contorno.getTotalLength()

        gsap.set(contorno, { strokeDasharray: largo, strokeDashoffset: largo })
        gsap.set('[data-map="relleno"]', { opacity: 0 })
        enlaces.forEach((el) => {
          const l = el.getTotalLength()
          gsap.set(el, { strokeDasharray: l, strokeDashoffset: l })
        })
        gsap.set(nodos, { scale: 0, transformOrigin: '50% 50%' })
        gsap.set('[data-map="pulso"], [data-map="etiqueta"]', { opacity: 0 })
        gsap.set('[data-map="kicker"], [data-map="titulo"], [data-map="texto"], [data-map="nota"]', {
          opacity: 0,
          y: 24,
        })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1,
          },
          defaults: { ease: 'none' },
        })

        tl.to('[data-map="kicker"]', { opacity: 1, y: 0, duration: 0.05 }, 0.02)
          .to('[data-map="titulo"]', { opacity: 1, y: 0, duration: 0.07 }, 0.04)
          .to(contorno, { strokeDashoffset: 0, duration: 0.24 }, 0.05)
          .to('[data-map="relleno"]', { opacity: 1, duration: 0.1 }, 0.22)
          .to(nodos, { scale: 1, duration: 0.05, stagger: 0.006, ease: 'back.out(2.5)' }, 0.24)
          .to(enlaces, { strokeDashoffset: 0, duration: 0.1, stagger: 0.006 }, 0.34)
          .to('[data-map="etiqueta"]', { opacity: 1, duration: 0.06, stagger: 0.01 }, 0.42)
          .to('[data-map="texto"]', { opacity: 1, y: 0, duration: 0.08 }, 0.46)
          .to('[data-map="pulso"]', { opacity: 1, duration: 0.06 }, 0.6)
          .to('[data-map="nota"]', { opacity: 1, y: 0, duration: 0.06 }, 0.62)
          .to(
            '[data-map="escena"]',
            { opacity: 0, scale: 0.94, y: -40, duration: 0.1 },
            0.9,
          )
      })
    }, rootRef)

    return () => {
      if (mm) mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <section className="scene scene-map" id="territorio" ref={rootRef} data-bg="2">
      <div className="scene-sticky">
        <div className="map-inner" data-map="escena">
          <div className="map-head">
            <p className="kicker" data-map="kicker">
              EL TERRITORIO
            </p>
            <h2 className="title-map" data-map="titulo">
              Colombia, <em>conectada.</em>
            </h2>
          </div>

          <div className="map-figure" data-parallax="8">
            <svg
              className="map-svg"
              viewBox={VIEWBOX}
              role="img"
              aria-label="Mapa de Colombia con un ejemplo de conexiones entre entidades públicas de distintos departamentos"
            >
              <defs>
                <linearGradient id="mapTrazo" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#f472b6" />
                </linearGradient>
                <radialGradient id="mapRelleno" cx="45%" cy="40%" r="70%">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#f472b6" stopOpacity="0.04" />
                </radialGradient>
                <filter id="mapBrillo" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="3.2" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path d={CONTORNO} fill="url(#mapRelleno)" data-map="relleno" />
              <path
                d={CONTORNO}
                className="map-contorno"
                data-map="contorno"
                filter="url(#mapBrillo)"
              />

              <g>
                {ENLACES.map(([a, b], i) => (
                  <line
                    key={`e-${i}`}
                    className="map-enlace"
                    data-map="enlace"
                    x1={NODOS[a].x}
                    y1={NODOS[a].y}
                    x2={NODOS[b].x}
                    y2={NODOS[b].y}
                  />
                ))}
              </g>

              {/* Datos viajando por los enlaces */}
              <g data-map="pulso" aria-hidden="true">
                {ENLACES.map(([a, b], i) => (
                  <line
                    key={`p-${i}`}
                    className="map-pulso"
                    style={{ animationDelay: `${-(i % 7) * 0.55}s` }}
                    pathLength="100"
                    x1={NODOS[a].x}
                    y1={NODOS[a].y}
                    x2={NODOS[b].x}
                    y2={NODOS[b].y}
                  />
                ))}
              </g>

              <g>
                {NODOS.map((n) => (
                  <g key={n.n} data-map="nodo" className={n.hub ? 'map-nodo is-hub' : 'map-nodo'}>
                    {n.hub && <circle className="map-halo" cx={n.x} cy={n.y} r="9" />}
                    <circle className="map-punto" cx={n.x} cy={n.y} r={n.hub ? 5 : 3.2}>
                      <title>{n.n}</title>
                    </circle>
                  </g>
                ))}
              </g>

              <g aria-hidden="true">
                {NODOS.filter((n) => ETIQUETAS[n.n]).map((n) => {
                  const e = ETIQUETAS[n.n]
                  return (
                    <text
                      key={`t-${n.n}`}
                      className="map-etiqueta"
                      data-map="etiqueta"
                      x={n.x + e.dx}
                      y={n.y + e.dy}
                      textAnchor={e.fin ? 'end' : 'start'}
                    >
                      {n.n}
                    </text>
                  )
                })}
              </g>
            </svg>
          </div>

          <div className="map-copy">
            <p className="map-text" data-map="texto">
              Aquí podrás ver cómo están conectadas las entidades públicas de
              cada departamento y <em>cómo se comunican entre sí</em> para
              intercambiar información a través de X-Road.
            </p>
            <p className="map-note" data-map="nota">
              Ejemplo ilustrativo · el mapa real está dentro de la plataforma
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
