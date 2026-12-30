import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ArrowDown } from 'lucide-react'
import HeroScene from './scenes/HeroScene'
import StatementScene from './scenes/StatementScene'
import FeaturesScene from './scenes/FeaturesScene'
import EntidadCiudadanoScene from './scenes/EntidadCiudadanoScene'
import MapScene from './scenes/MapScene'
import ShowcaseScene from './scenes/ShowcaseScene'
import CtaScene from './scenes/CtaScene'
import logoPortal from '../assets/logo-portal.png'
import WipeTransition from './WipeTransition'
import { palabras, recargarEnIdioma } from '../i18n/traductor'
import SelectorIdioma from './SelectorIdioma'

gsap.registerPlugin(ScrollTrigger)

const BG_STOPS = [
  { at: 0.0, color: '#090711' },
  { at: 0.14, color: '#141024' },
  { at: 0.36, color: '#1a0c22' },
  { at: 0.6, color: '#070510' },
  { at: 0.84, color: '#0e0924' },
  { at: 1.0, color: '#120a28' },
]

const WIPES = [
  { tag: '01 · COLOMBIA', words: palabras('Un Estado conectado') },
  { tag: '03 · LAS ENTIDADES', words: palabras('Entidades que se hablan') },
  { tag: '04 · EL DIAGNÓSTICO', words: palabras('Medir la madurez') },
  { tag: '05 · EL ACCESO', words: palabras('Entrar al ecosistema') },
]

export default function Experience() {
  const rootRef = useRef(null)
  const bgRef = useRef(null)
  const spotRef = useRef(null)
  const lenisRef = useRef(null)

  // "Entrar" lleva al final del recorrido, donde las tarjetas de acceso ya
  // estan completas; el ancla #acceso apunta al inicio de esa escena, cuando
  // todavia no han aparecido.
  const irAlAcceso = (e) => {
    e.preventDefault()
    const fin = document.documentElement.scrollHeight - window.innerHeight
    if (lenisRef.current) {
      lenisRef.current.scrollTo(fin, {
        duration: 2.6,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      })
    } else {
      window.scrollTo(0, fin)
    }
  }

  useLayoutEffect(() => {
    let mm
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const lenis = new Lenis({
          lerp: 0.075,
          smoothWheel: true,
          // Menos avance por cada giro de la rueda: las escenas no pasan de largo.
          wheelMultiplier: 0.7,
          touchMultiplier: 1.6,
        })
        lenis.on('scroll', ScrollTrigger.update)
        lenisRef.current = lenis
        const ticker = (time) => lenis.raf(time * 1000)
        gsap.ticker.add(ticker)
        gsap.ticker.lagSmoothing(0)

        const bgTl = gsap.timeline({
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1,
          },
          defaults: { ease: 'none' },
        })
        BG_STOPS.forEach((stop, i) => {
          if (i === 0) return
          bgTl.to(bgRef.current, { backgroundColor: stop.color }, stop.at)
        })

        gsap.to('.progress-bar', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.4,
          },
        })

        return () => {
          gsap.ticker.remove(ticker)
          lenisRef.current = null
          lenis.destroy()
        }
      })

      mm.add(
        '(prefers-reduced-motion: no-preference) and (pointer: fine)',
        () => {
          const spot = spotRef.current

          const spotX = gsap.quickTo(spot, 'x', {
            duration: 0.9,
            ease: 'power3.out',
          })
          const spotY = gsap.quickTo(spot, 'y', {
            duration: 0.9,
            ease: 'power3.out',
          })

          const parallax = gsap.utils.toArray('[data-parallax]').map((el) => ({
            x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }),
            y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }),
            strength: parseFloat(el.dataset.parallax) || 12,
          }))

          const onMove = (e) => {
            const nx = e.clientX / window.innerWidth - 0.5
            const ny = e.clientY / window.innerHeight - 0.5
            spotX(nx * 120)
            spotY(ny * 120)
            for (const p of parallax) {
              p.x(nx * p.strength)
              p.y(ny * p.strength)
            }
          }

          window.addEventListener('mousemove', onMove, { passive: true })
          return () => window.removeEventListener('mousemove', onMove)
        },
      )
    }, rootRef)

    return () => {
      if (mm) mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <div id="experience" ref={rootRef}>
      <div className="bg-fx" ref={bgRef} aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="aurora" aria-hidden="true">
        <div className="aurora-blob aurora-a" />
        <div className="aurora-blob aurora-b" />
      </div>
      <div className="m-spot" ref={spotRef} aria-hidden="true" />

      <div className="progress" aria-hidden="true">
        <div className="progress-bar" />
      </div>

      <header className="topbar">
        <a className="brand" href="#hero">
          <img src={logoPortal} alt="" aria-hidden="true" className="brand-logo" width="28" height="28" />
          <span className="brand-texto">GOBIERNO DIGITAL <span className="brand-dot">·</span> PAE 2026</span>
        </a>
        <div className="topbar-acciones">
        <SelectorIdioma compacto alCambiar={recargarEnIdioma} />
        <a className="topbar-cta" href="#acceso" onClick={irAlAcceso}>
          Entrar
          <ArrowDown size={14} strokeWidth={2} />
        </a>
        </div>
      </header>

      <main>
        <HeroScene />
        <WipeTransition tag={WIPES[0].tag} words={WIPES[0].words} />
        <StatementScene />
        <WipeTransition tag="02 · EL TERRITORIO" words={palabras('De La Guajira al Amazonas')} />
        <MapScene />
        <WipeTransition tag={WIPES[1].tag} words={WIPES[1].words} />
        <EntidadCiudadanoScene />
        <FeaturesScene />
        <WipeTransition tag={WIPES[2].tag} words={WIPES[2].words} />
        <ShowcaseScene />
        <WipeTransition tag={WIPES[3].tag} words={WIPES[3].words} />
        <CtaScene />
      </main>
    </div>
  )
}