import { useEffect, useRef } from 'react'

const GLASS = '.bg-surface, .glass-dark'
const REVEAL = 'main article, main details, main [data-reveal]'

// Draws the moving liquid background and switches on the live effects:
//  1. a light sheen that follows the pointer across glass panels
//  2. a soft glow that chases the pointer
//  3. cards that float in as you scroll to them
// Nothing here is needed for the site to work, and it all switches off
// for people who ask for reduced motion.
export default function LiquidEffects() {
  const cursorRef = useRef(null)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const cleanups = []

    // ---- pointer effects ------------------------------------------------
    if (finePointer) {
      const cursor = cursorRef.current
      let pointer = { x: 0, y: 0, target: null }
      let paintFrame = 0
      let chaseFrame = 0
      let cx = window.innerWidth / 2
      let cy = window.innerHeight / 2
      let shown = false

      const paintGlass = () => {
        paintFrame = 0
        const { x, y, target } = pointer
        if (!(target instanceof Element)) return
        const glass = target.closest(GLASS)
        if (!glass) return
        const rect = glass.getBoundingClientRect()
        glass.style.setProperty('--mx', `${x - rect.left}px`)
        glass.style.setProperty('--my', `${y - rect.top}px`)
      }

      const chase = () => {
        chaseFrame = 0
        cx += (pointer.x - cx) * 0.1
        cy += (pointer.y - cy) * 0.1
        if (cursor) cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`
        if (Math.abs(pointer.x - cx) > 0.5 || Math.abs(pointer.y - cy) > 0.5) {
          chaseFrame = requestAnimationFrame(chase)
        }
      }

      const onMove = (event) => {
        pointer = { x: event.clientX, y: event.clientY, target: event.target }
        if (!paintFrame) paintFrame = requestAnimationFrame(paintGlass)
        if (cursor && !reduceMotion) {
          if (!shown) {
            shown = true
            cursor.style.opacity = '0.55'
          }
          if (!chaseFrame) chaseFrame = requestAnimationFrame(chase)
        }
      }

      document.addEventListener('pointermove', onMove, { passive: true })
      cleanups.push(() => {
        document.removeEventListener('pointermove', onMove)
        cancelAnimationFrame(paintFrame)
        cancelAnimationFrame(chaseFrame)
      })
    }

    // ---- reveal on scroll -----------------------------------------------
    if (!reduceMotion && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            const node = entry.target
            observer.unobserve(node)
            node.classList.add('reveal-in')
            // once it has arrived, hand control back to normal styles
            window.setTimeout(() => node.classList.remove('reveal', 'reveal-in'), 1100)
          })
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
      )

      const prepare = (node) => {
        if (node.dataset.rv) return
        node.dataset.rv = '1'
        const rect = node.getBoundingClientRect()
        // already on screen: leave it alone, so nothing flashes
        if (rect.top < window.innerHeight && rect.bottom > 0) return
        const siblings = node.parentElement ? Array.from(node.parentElement.children) : []
        node.style.setProperty('--rv', String(Math.min(Math.max(siblings.indexOf(node), 0), 5)))
        node.classList.add('reveal')
        observer.observe(node)
      }

      const scan = () => document.querySelectorAll(REVEAL).forEach(prepare)
      let scanFrame = 0
      const schedule = () => {
        if (scanFrame) return
        scanFrame = requestAnimationFrame(() => {
          scanFrame = 0
          scan()
        })
      }

      const mutations = new MutationObserver(schedule)
      mutations.observe(document.body, { childList: true, subtree: true })
      scan()

      cleanups.push(() => {
        mutations.disconnect()
        observer.disconnect()
        cancelAnimationFrame(scanFrame)
      })
    }

    return () => cleanups.forEach((undo) => undo())
  }, [])

  return (
    <div className="liquid-bg" aria-hidden="true">
      <span className="blob blob-1" />
      <span className="blob blob-2" />
      <span className="blob blob-3" />
      <span className="blob blob-4" />
      <span className="liquid-cursor" ref={cursorRef} />
    </div>
  )
}
