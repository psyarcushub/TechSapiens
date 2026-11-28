import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Toaster, toast } from 'sonner'
import { MusicIcon, SparklesIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import './panda-mascot.css'

export const feature: FeatureManifest = {
  id: 'panda-mascot',
  title: 'Панда ЛинкедАута',
  short: 'Панда',
  icon: 'music_note',
  kind: 'widget',
  order: 40,
  component: PandaMascot,
  authors: ['Ivan'],
}

const TIPS = [
  'Напиши отзыв коллеге — это как полить бамбук',
  'Слот ждёт, обезьянка заскучала',
  'Батарейка на нуле? Сыграю тебе колыбельную',
]

const FIRST_DELAY_MS = 8000
const SHOW_MS = 9000
const BOW_MS = 900

type Phase = 'hidden' | 'shown' | 'bowing'

function nextDelay() {
  return 30000 + Math.floor(Math.random() * 30000)
}

function PandaMascot() {
  const [enabled, setEnabled] = useLocalState<boolean>('panda-mascot:enabled', true)
  const [bows, setBows] = useLocalState<number>('panda-mascot:bows', 0)
  const [phase, setPhase] = useState<Phase>('hidden')
  const [tipIndex, setTipIndex] = useState(0)
  const [mounted, setMounted] = useState(false)
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const appear = () => {
    clearTimers()
    setTipIndex((i) => (i + 1) % TIPS.length)
    setPhase('shown')
    later(() => {
      setPhase('hidden')
      later(appear, nextDelay())
    }, SHOW_MS)
  }

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!enabled) {
      clearTimers()
      setPhase('hidden')
      return
    }
    later(appear, FIRST_DELAY_MS)
    return clearTimers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  const bow = () => {
    if (phase !== 'shown') return
    clearTimers()
    setPhase('bowing')
    setBows((n) => n + 1)
    later(() => {
      setPhase('hidden')
      later(appear, nextDelay())
    }, BOW_MS)
  }

  const callNow = () => {
    if (!enabled) {
      setEnabled(true)
      toast('Панда вернулась с бамбуком и уже играет в правом нижнем углу', { toasterId: 'panda-mascot' })
    } else {
      toast('Панда выглянула в правом нижнем углу. Нажми на неё, и она поклонится', { toasterId: 'panda-mascot' })
    }
    appear()
  }

  const overlay =
    enabled && mounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={cn(
              'panda-mascot-pop pointer-events-none fixed right-2 bottom-24 z-40 flex max-w-[260px] items-end gap-1 lg:bottom-6',
              phase !== 'hidden' && 'panda-mascot-pop-in',
            )}
            aria-hidden={phase === 'hidden'}
          >
            <div
              className={cn(
                'mb-16 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground shadow-lg transition-opacity',
                phase === 'bowing' ? 'opacity-0' : 'opacity-100',
              )}
              role="status"
            >
              <p className="label-caps text-xs text-primary">Панда советует</p>
              <p>{TIPS[tipIndex] ?? TIPS[0]}</p>
            </div>
            <button
              type="button"
              onClick={bow}
              tabIndex={phase === 'shown' ? 0 : -1}
              className="pointer-events-auto size-28 shrink-0 rounded-full"
              aria-label="Панда: нажми, и она поклонится"
            >
              <PandaSvg bowing={phase === 'bowing'} />
            </button>
          </div>,
          document.body,
        )
      : null

  return (
    <div className="flex flex-col gap-3">
      <Toaster id="panda-mascot" position="top-center" />
      <div className="flex items-center gap-3">
        <div className="size-20 shrink-0 rounded-xl bg-secondary p-1">
          <PandaSvg />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="label-caps text-xs text-muted-foreground">Наш символ — панда</p>
          <p className="text-sm">
            Дует в бамбук и не пишет о себе ни строчки. Настоящий житель ЛинкедАута.
          </p>
        </div>
      </div>

      <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2">
        <Label htmlFor="panda-mascot-switch" className="text-sm">
          Показывать панду
        </Label>
        <Switch
          id="panda-mascot-switch"
          checked={enabled}
          onCheckedChange={(v) => {
            setEnabled(v === true)
            toast(v === true ? 'Панда снова с нами' : 'Панда ушла есть бамбук', { toasterId: 'panda-mascot' })
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={callNow} className="min-h-11">
          <MusicIcon data-icon="inline-start" />
          Позвать панду
        </Button>
        <Badge variant="outline">
          <SparklesIcon />
          Поклонов: {bows}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {enabled
          ? 'Появляется в углу раз в 30–60 секунд. Нажми на неё — поклонится и спрячется.'
          : 'Панда ушла есть бамбук. Включи тумблер, и она вернётся.'}
      </p>
      {overlay}
    </div>
  )
}

function PandaSvg({ bowing = false }: { bowing?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className="size-full overflow-visible" role="img" aria-label="Панда с бамбуковой флейтой">
      <g className={bowing ? 'panda-mascot-bow' : 'panda-mascot-body'} style={{ transformOrigin: '50% 95%' }}>
        {/* тело */}
        <ellipse cx="50" cy="88" rx="30" ry="26" className="fill-background stroke-foreground" strokeWidth="2" />
        <ellipse cx="50" cy="84" rx="30" ry="9" className="fill-foreground" />
        {/* ноги */}
        <ellipse cx="34" cy="110" rx="11" ry="7" className="fill-foreground" />
        <ellipse cx="66" cy="110" rx="11" ry="7" className="fill-foreground" />
        {/* уши */}
        <circle cx="28" cy="20" r="10" className="fill-foreground" />
        <circle cx="70" cy="20" r="10" className="fill-foreground" />
        {/* голова */}
        <circle cx="49" cy="42" r="28" className="fill-background stroke-foreground" strokeWidth="2" />
        {/* пятна у глаз */}
        <ellipse cx="38" cy="38" rx="7" ry="9" transform="rotate(-25 38 38)" className="fill-foreground" />
        <ellipse cx="60" cy="38" rx="7" ry="9" transform="rotate(25 60 38)" className="fill-foreground" />
        {/* глаза: прикрыты от удовольствия */}
        <path d="M35 39 q3 -3 6 0" className="stroke-background" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M57 39 q3 -3 6 0" className="stroke-background" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* нос */}
        <ellipse cx="49" cy="50" rx="4" ry="2.8" className="fill-foreground" />
        {/* щёки надуты */}
        <g className="panda-mascot-cheeks">
          <circle cx="62" cy="57" r="5" className="fill-secondary" />
          <circle cx="36" cy="57" r="3.5" className="fill-secondary" />
        </g>
        {/* флейта из бамбука */}
        <g>
          <rect x="52" y="56" width="62" height="7" rx="3.5" fill="#7cb342" stroke="#33691e" strokeWidth="1.2" />
          <line x1="74" y1="56" x2="74" y2="63" stroke="#33691e" strokeWidth="1.5" />
          <line x1="96" y1="56" x2="96" y2="63" stroke="#33691e" strokeWidth="1.5" />
          <circle cx="82" cy="59.5" r="1.4" fill="#33691e" />
          <circle cx="88" cy="59.5" r="1.4" fill="#33691e" />
          <circle cx="104" cy="59.5" r="1.4" fill="#33691e" />
          <path d="M96 56 q6 -10 12 -8 q-4 3 -12 8" fill="#9ccc65" />
        </g>
        {/* лапы держат флейту */}
        <ellipse cx="72" cy="64" rx="7" ry="6" className="fill-foreground" />
        <ellipse cx="92" cy="64" rx="7" ry="6" className="fill-foreground" />
      </g>
      {/* ноты */}
      {!bowing && (
        <g className="fill-primary">
          <g className="panda-mascot-note" style={{ transformOrigin: '112px 52px' }}>
            <Note x={108} y={48} />
          </g>
          <g className="panda-mascot-note panda-mascot-note-2" style={{ transformOrigin: '112px 52px' }}>
            <Note x={112} y={44} />
          </g>
          <g className="panda-mascot-note panda-mascot-note-3" style={{ transformOrigin: '112px 52px' }}>
            <Note x={104} y={46} />
          </g>
        </g>
      )}
    </svg>
  )
}

function Note({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="3.4" ry="2.6" transform="rotate(-20)" />
      <rect x="2.4" y="-12" width="1.4" height="12" />
      <path d="M3.8 -12 q5 2 4 7 q-1 -3 -4 -4 z" />
    </g>
  )
}
