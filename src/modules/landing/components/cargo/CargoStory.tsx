import { useEffect, useRef, useState } from 'react'
import { cargoTime, chapter, clamp, end, follow, mix, ramp, stops } from './timeline'
import type { createScene } from './scene'
import './story.css'

const stages = [
  {
    short: 'O baú',
    tag: 'Fortaleza, Ceará',
    title: 'Refrigeração\npara baús de',
    accent: 'caminhão.',
    body: 'Manutenção preventiva e corretiva de equipamentos frigoríficos para caminhões e frotas.',
  },
  {
    short: 'Isolamento',
    tag: 'Estrutura do baú',
    title: 'O isolamento',
    accent: 'retém o frio.',
    body: 'O piso, o teto e os painéis laterais se encaixam para reduzir a entrada de calor no baú.',
  },
  {
    short: 'Equipamento',
    tag: 'Unidade frigorífica',
    title: 'Thermo King',
    accent: 'T-800.',
    body: 'O ventilador puxa o ar pela serpentina do condensador para liberar o calor retirado do baú.',
  },
  {
    short: 'Interior',
    tag: 'Por dentro do baú',
    title: 'Por dentro, o',
    accent: 'ar circula.',
    body: 'O evaporador resfria o ar. Os ventiladores espalham o ar frio pelo compartimento de carga.',
  },
]

type View = ReturnType<typeof createScene>
type Action = { jump: (index: number) => void; play: () => void }

export function CargoStory({ contactLink }: { contactLink: string }) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const api = useRef<Action | null>(null)
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    const section = root.current!
    const stage = section.querySelector<HTMLElement>('.mg-stage')!
    const landing = section.closest<HTMLElement>('.mg-landing')!
    const track = section.querySelector<HTMLElement>('.mg-progress')!
    const notes = section.querySelector<HTMLElement>('.mg-unit-notes')!
    const overlay = section.querySelector<HTMLElement>('.mg-ice-overlay')!
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = matchMedia('(pointer: coarse)')
    const portrait = matchMedia('(max-aspect-ratio: 1/1)')
    const controller = new AbortController()
    const { signal } = controller
    const passive = { passive: true, signal }
    let view: View = null
    let frame = 0,
      top = 0,
      travel = 1,
      last = -1,
      current = 0,
      previous = 0,
      speed = 0,
      refineTimer = 0
    let flat = media.matches,
      needsSize = true
    let playhead: {
      start: number
      from: number
      to: number
      duration: number
      autoplay: boolean
    } | null = null

    function stop() {
      if (!playhead) return
      playhead = null
      setPlaying(false)
    }
    function request() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      needsSize = true
      request()
    }
    function paint(p: number, moving = false) {
      const index = chapter(p)
      if (index !== current) {
        current = index
        setActive(index)
      }
      const finished = stops[3] - 0.03
      if (p >= finished !== last >= finished) setAtEnd(p >= finished)
      overlay.style.opacity = String(ramp(3.09, 3.31, cargoTime(p)))
      notes.style.opacity = String(1 - ramp(0.18, 0.32, Math.abs(p - stops[2])))
      track.style.transform = 'translateX(' + (Math.min(1, p / stops[3]) - 1) * 100 + '%)'
      if (!flat) view?.render(p, portrait.matches, moving)
      last = p
    }
    function tick(now: number) {
      frame = 0
      const scroll = window.scrollY
      const resized = needsSize
      if (resized) {
        const h = stage.clientHeight
        top = section.getBoundingClientRect().top + scroll
        travel = Math.max(1, section.offsetHeight - h)
        view?.resize(stage.clientWidth, h)
        needsSize = false
      }
      let offset = scroll - top
      // Sample scrollY again on the next frame instead of replaying old input.
      if (!resized && !flat && offset <= travel && view && !view.canRender()) {
        request()
        return
      }
      const auto = playhead
      if (auto) {
        const t = clamp((now - auto.start) / auto.duration)
        const position = mix(auto.from, auto.to, ramp(0, 1, t))
        offset = (position / end) * travel
        if (Math.abs(top + offset - scroll) >= 0.5) {
          window.scrollTo({ top: top + offset, behavior: 'instant' })
        }
        if (t >= 1) stop()
      }
      landing.toggleAttribute('data-past-story', offset > travel + 1)
      const target = flat ? stops[current] : clamp(offset / travel) * end
      const dt = previous ? now - previous : 1000 / 60
      const snap = auto || resized || flat || last < 0 || offset > travel || !view
      const next = snap ? { position: target, speed: 0 } : follow(last, speed, target, dt, coarse.matches)
      speed = next.speed
      const running = !!playhead || next.position !== target
      if (next.position !== last || resized || (previous && !running)) {
        clearTimeout(refineTimer)
        const moving = !resized && !flat && offset <= travel && !!view
        paint(next.position, moving)
        // Wheel packets in the same gesture share a single drawing buffer.
        if (moving && !running) {
          refineTimer = window.setTimeout(() => {
            if (!flat && !document.hidden && !previous && !playhead)
              view?.render(last, portrait.matches, false)
          }, 160)
        }
      }
      previous = running ? now : 0
      if (running) request()
    }
    function animate(to: number, autoplay: boolean) {
      const from = last < 0 ? clamp((window.scrollY - top) / travel) * end : last
      playhead = {
        from,
        to,
        autoplay,
        start: performance.now(),
        duration: Math.max(450, Math.abs(to - from) * (autoplay ? 2980 : 590)),
      }
      setPlaying(autoplay)
      request()
    }
    function jump(index: number) {
      stop()
      if (flat) paint(stops[index])
      else animate(stops[index], false)
    }
    api.current = {
      jump,
      play() {
        if (playhead?.autoplay) {
          stop()
          return
        }
        if (flat) {
          jump((current + 1) % stops.length)
          return
        }
        if (last >= stops[3] - 0.03) {
          window.scrollTo({ top, behavior: 'instant' })
          paint(0)
        }
        animate(stops[3], true)
      },
    }
    function switchMode(pictures: boolean) {
      if (flat !== pictures && window.scrollY >= top && window.scrollY <= top + travel) {
        // Keep the active step in view if the device changes its motion preference.
        section.classList.toggle('mg-still', pictures)
        const distance = section.offsetHeight - stage.clientHeight
        window.scrollTo({ top: top + (distance * stops[current]) / end, behavior: 'instant' })
      }
      flat = pictures
      setStill(pictures)
      resize()
    }
    function usePictures() {
      stop()
      setReady(false)
      switchMode(true)
    }
    function interrupt(e: Event) {
      if (e.type === 'pointerdown' && (e.target as Element).closest?.('.mg-play')) return
      stop()
    }
    for (const name of ['wheel', 'pointerdown', 'touchmove'])
      window.addEventListener(name, interrupt, passive)
    window.addEventListener(
      'keydown',
      (event) => {
        if (
          ['Escape', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Tab', ' '].includes(
            event.key,
          ) &&
          !(event.key === ' ' && (event.target as Element).closest?.('.mg-play'))
        )
          stop()
      },
      { signal },
    )
    window.addEventListener('scroll', request, passive)
    window.addEventListener('pageshow', resize, passive)
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) {
          stop()
          cancelAnimationFrame(frame)
          frame = previous = 0
        } else resize()
      },
      { signal },
    )
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    observer.observe(section)
    const element = canvas.current!
    let contextLost = false
    element.addEventListener(
      'webglcontextlost',
      () => {
        contextLost = true
        view?.dispose()
        view = null
        usePictures()
      },
      { signal },
    )
    let version = 0
    async function mount() {
      const id = ++version
      if (media.matches || contextLost) {
        usePictures()
        return
      }
      if (view) {
        switchMode(false)
        setReady(true)
        return
      }
      try {
        const image = new Image()
        image.src = '/mg-refrigeracao.svg'
        const [module, logo] = await Promise.all([
          import('./scene'),
          image.decode().then(
            () => image,
            () => null,
          ),
        ])
        if (signal.aborted || version !== id) return
        view = module.createScene(element, logo)
        if (!view) {
          usePictures()
          return
        }
        switchMode(false)
        tickAfterLoad()
      } catch {
        if (!signal.aborted && version === id) usePictures()
      }
    }
    function tickAfterLoad() {
      cancelAnimationFrame(frame)
      tick(performance.now())
      setReady(true)
    }
    media.addEventListener('change', mount, { signal })
    resize()
    void mount()
    return () => {
      clearTimeout(refineTimer)
      controller.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      landing.removeAttribute('data-past-story')
      view?.dispose()
      api.current = null
    }
  }, [])

  return (
    <section
      ref={root}
      className={'mg-story' + (still ? ' mg-still' : '')}
      aria-label="A montagem do baú refrigerado"
    >
      <div className="mg-stage">
        <div className="mg-wind" aria-hidden="true">
          <svg viewBox="0 0 1440 900" preserveAspectRatio="none">
            {Array.from({ length: 22 }, (_, i) => (
              <path
                key={i}
                d={`M0 ${790 + i * 7} C490 ${740 + i * 7} 850 ${790 - i * 17} 1500 ${260 - i * 11}`}
              />
            ))}
          </svg>
        </div>
        <img
          className="mg-poster"
          alt=""
          data-step={active}
          src={`/bau/etapa-${ready ? 0 : active}.webp`}
          hidden={ready}
        />
        <canvas aria-hidden="true" ref={canvas} className="mg-canvas" hidden={!ready} />
        <div className="mg-unit-notes" aria-hidden="true">
          <span>Serpentina</span>
          <span>Ventilador</span>
        </div>
        <div className="mg-ice-overlay" aria-hidden="true" />
        <div className="mg-story-content">
          <div className="mg-story-slides" aria-live="polite" aria-atomic="true">
            {stages.map((item, index) => {
              const Heading = index === 0 ? 'h1' : 'h2'
              return (
                <div key={item.short} className="mg-story-copy" aria-hidden={active !== index}>
                  <span className="mg-place">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M12 1v22M2.5 6.5l19 11m0-11-19 11M8.5 3.5 12 7l3.5-3.5m-7 17L12 17l3.5 3.5M3 11l4.7-1.5L6.6 5M21 13l-4.7 1.5 1.1 4.5M3 13l4.7 1.5L6.6 19M21 11l-4.7-1.5L17.4 5" />
                    </svg>
                    {item.tag}
                  </span>
                  <Heading>
                    {item.title} <em>{item.accent}</em>
                  </Heading>
                  <p>{item.body}</p>
                </div>
              )
            })}
          </div>
          <div className="mg-actions">
            <a href={contactLink} target="_blank" rel="noopener noreferrer" className="mg-quote">
              Pedir orçamento{' '}
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M5 19 19 5M6 5h13v13" />
              </svg>
            </a>
            <button type="button" className="mg-play" onClick={() => api.current?.play()}>
              <span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    d={
                      playing
                        ? 'M6 5h4v14H6zM14 5h4v14h-4z'
                        : 'M7 4.7a1 1 0 0 1 1.5-.85l11 7.3a1 1 0 0 1 0 1.7l-11 7.3A1 1 0 0 1 7 19.3Z'
                    }
                  />
                </svg>
              </span>
              {playing ? 'Pausar' : still ? 'Próxima etapa' : atEnd ? 'Rever montagem' : 'Ver montagem'}
            </button>
          </div>
        </div>
        <div className="mg-story-controls">
          <a href="#servicos" className="mg-skip-story">
            <svg
              viewBox="0 0 20 24"
              width="18"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M10 2v19m-8-8 8 8 8-8" />
            </svg>
            Ir para serviços
          </a>
          <div className="mg-chapters" role="group" aria-label="Etapas da montagem">
            <span className="mg-track" aria-hidden="true">
              <span className="mg-progress" />
            </span>
            {stages.map((stage, index) => (
              <button
                type="button"
                key={stage.short}
                aria-current={index === active ? 'step' : undefined}
                onClick={() => api.current?.jump(index)}
              >
                <b>0{index + 1}</b>
                {stage.short}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
