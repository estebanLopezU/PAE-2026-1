import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function WipeTransition({ tag, words, height = '120vh' }) {
  const zoneRef = useRef(null)
  const panelRef = useRef(null)
  const tagRef = useRef(null)
  const fillRef = useRef(null)
  const wordsRef = useRef([])

  useLayoutEffect(() => {
    let mm
    const ctx = gsap.context(() => {
      mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const panel = panelRef.current
        const tagEl = tagRef.current
        const fillEl = fillRef.current
        const wordEls = wordsRef.current

        gsap.set(panel, {
          clipPath: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)',
        })
        gsap.set(wordEls, {
          yPercent: 130,
          rotationX: 84,
          transformPerspective: 500,
          transformOrigin: '50% 120%',
        })
        gsap.set(tagEl, { opacity: 0 })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: zoneRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
          defaults: { ease: 'none' },
        })

        tl.to(
          panel,
          { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.24 },
          0.04,
        )
          // Las palabras entran pronto y se quedan casi la mitad del recorrido.
          .to(wordEls, { yPercent: 0, rotationX: 0, duration: 0.1, stagger: 0.03 }, 0.22)
          .to(tagEl, { opacity: 1, duration: 0.08 }, 0.24)
          .to(fillEl, { scaleX: 1, duration: 0.4 }, 0.26)
          .to(wordEls, { yPercent: -130, rotationX: -60, duration: 0.09, stagger: 0.025 }, 0.7)
          .to(tagEl, { opacity: 0, duration: 0.06 }, 0.72)
          .to(fillEl, { scaleX: 0, duration: 0.14 }, 0.72)
          .to(
            panel,
            { clipPath: 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)', duration: 0.19 },
            0.8,
          )
      })
    }, zoneRef)

    return () => {
      if (mm) mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <div className="wt-zone" style={{ height }} ref={zoneRef} aria-hidden="true">
      <div className="wt-overlay">
        <div className="wt-panel" ref={panelRef}>
          <span className="wt-tag" ref={tagRef}>
            {tag}
          </span>
          <div className="wt-words">
            {words.map((w, i) => (
              <span className="wt-mask" key={`${w}-${i}`}>
                <span
                  className="wt-word"
                  ref={(el) => {
                    if (el) wordsRef.current[i] = el
                  }}
                >
                  {w}
                </span>
              </span>
            ))}
          </div>
          <span className="wt-track">
            <span className="wt-track-fill" ref={fillRef} />
          </span>
        </div>
      </div>
    </div>
  )
}