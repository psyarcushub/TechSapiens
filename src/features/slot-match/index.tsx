import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Toaster, toast } from 'sonner'
import {
  BatteryFullIcon,
  BatteryLowIcon,
  BatteryMediumIcon,
  BatteryWarningIcon,
  BotIcon,
  CheckIcon,
  ClockIcon,
  CoinsIcon,
  DicesIcon,
  FastForwardIcon,
  HandshakeIcon,
  MessageCircleQuestionIcon,
  PlayIcon,
  RotateCcwIcon,
  SendIcon,
  SparklesIcon,
  SnowflakeIcon,
  UserPlusIcon,
  XIcon,
} from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { countLabel, formatDate } from '../../lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { CANDIDATES, DAY, LIFE_DAYS, ME, demoConnections } from './data'
import type { Candidate, Connection } from './data'

export const feature: FeatureManifest = {
  id: 'slot-match',
  title: 'Слот-знакомства',
  short: 'Слоты',
  icon: 'casino',
  kind: 'page',
  order: 10,
  component: SlotMatch,
  authors: ['Nikita'],
}

const DAY_FORMS: [string, string, string] = ['день', 'дня', 'дней']
const BATTERY_MAX = 3
const COINS_START = 3
const COINS_KEY = 'slot-match:coins'
const COIN_FORMS: [string, string, string] = ['монетка', 'монетки', 'монеток']
const CONNECTIONS_ANCHOR = 'slot-match-connections'
const TOASTER = 'slot-match'

function say(text: string) {
  toast(text, { toasterId: TOASTER })
}

/** Монетки из хранилища: битое значение считаем стартовым запасом, отрицательных не бывает. */
function safeCoins(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : COINS_START
}

/** «Дзынь» монетки в прорези: короткий звук через Web Audio, без файлов. Тихо молчит, если звук недоступен. */
function playCoinSound() {
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
    const Ctx = w.AudioContext ?? w.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const t = ctx.currentTime
    const notes: [number, number][] = [
      [1568, 0],
      [2093, 0.09],
      [1319, 0.32],
    ]
    for (const [freq, at] of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t + at)
      gain.gain.setValueAtTime(0.0001, t + at)
      gain.gain.exponentialRampToValueAtTime(0.18, t + at + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t + at)
      osc.stop(t + at + 0.25)
    }
    window.setTimeout(() => {
      try {
        ctx.close().catch(() => undefined)
      } catch {
        // уже закрыт
      }
    }, 900)
  } catch {
    // без звука тоже работает: монетка падает анимацией
  }
}

function scrollToConnections() {
  try {
    document.getElementById(CONNECTIONS_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } catch {
    // прокрутка не обязательна
  }
}

interface Battery {
  week: string
  left: number
}

/** Дата в виде 2026-11-28 по местному времени: лимит одной крутки в день. */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

/** Понедельник текущей недели, тот же ключ, что у соцбатарейки на главной. */
function weekKey(now: number): string {
  const d = new Date(now)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return dayKey(d)
}

function nextMidnight(now: number): Date {
  const d = new Date(now)
  d.setHours(24, 0, 0, 0)
  return d
}

function nextMonday(now: number): Date {
  const d = new Date(now)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() + (7 - day))
  d.setHours(0, 0, 0, 0)
  return d
}

function waitLabel(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000))
  const days = Math.floor(totalMin / (60 * 24))
  const hours = Math.floor((totalMin % (60 * 24)) / 60)
  const mins = totalMin % 60
  const parts: string[] = []
  if (days > 0) parts.push(countLabel(days, DAY_FORMS))
  if (hours > 0) parts.push(`${hours} ч`)
  if (mins > 0 && days === 0) parts.push(`${mins} мин`)
  return parts.join(' ')
}

function SlotMatch() {
  const screen = product.screens.find((s) => s.id === 'slot-match')
  const blocks = screen?.blocks ?? []
  const intro = blocks.find((b) => b.kind === 'intro')
  const chipBlocks = blocks.filter((b) => b.kind === 'chips')
  // Карточки «Выпало сегодня» — это пример истории круток, остальное (цифры) идёт в самый конец
  const historyBlocks = blocks.filter((b) => b.kind === 'cards')
  const restBlocks = blocks.filter((b) => b.kind !== 'intro' && b.kind !== 'chips' && b.kind !== 'cards')

  const [negotiated, setNegotiated] = useLocalState<boolean>('slot-match:negotiated', false)
  const [resultId, setResultId] = useLocalState<string>('slot-match:result', '')
  const [historyRaw, setHistory] = useLocalState<SpinRecord[]>('slot-match:history', [])
  const spinHistory = Array.isArray(historyRaw)
    ? historyRaw.filter((h): h is SpinRecord => !!h && typeof h.id === 'string' && typeof h.at === 'number')
    : []
  const [spinRequest, setSpinRequest] = useState(0)
  const machineRef = useRef<HTMLDivElement>(null)
  const approved = useMemo(() => CANDIDATES.filter((c) => c.approved), [])
  const rejected = useMemo(() => CANDIDATES.filter((c) => !c.approved), [])
  const result = CANDIDATES.find((c) => c.id === resultId && c.approved) ?? null

  const onResult = (c: Candidate) => {
    setResultId(c.id)
    setHistory((prev) => [{ id: c.id, at: Date.now() }, ...(Array.isArray(prev) ? prev : [])].slice(0, 20))
  }

  // Одна кнопка: если агенты ещё не договорились, договариваются мгновенно, и барабаны сразу крутятся
  const requestSpin = () => {
    if (negotiated !== true) setNegotiated(true)
    setSpinRequest((n) => n + 1)
    try {
      machineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch {
      // прокрутка не обязательна
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <Toaster id={TOASTER} position="top-center" />
      {/* 1. Кошелёк монеток и соцбатарейка */}
      <WalletBar />

      {/* 2. Кнопки и барабаны с обезьянкой */}
      <section className="flex flex-col gap-3">
        <p className="label-caps text-xs text-primary">Шаг 2 · две кнопки</p>
        <h2 className="text-2xl leading-tight lg:text-3xl">{intro?.title ?? 'Кинь какашку в яблоко'}</h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          {intro?.text ?? 'Нажми 💩, потом 🍎. Обезьянка бросит, барабаны закрутятся, и выпадет одно знакомство на сегодня.'}
        </p>
        <div>
          <Button size="lg" onClick={requestSpin}>
            <DicesIcon data-icon="inline-start" />
            {intro?.button ?? 'Крутить барабаны'}
          </Button>
        </div>
      </section>

      {chipBlocks.length > 0 && <ScreenBlocks blocks={chipBlocks} screenId="slot-match" />}

      <div ref={machineRef}>
        <SlotMachine
          locked={negotiated !== true}
          pool={approved}
          lastResult={result}
          spinRequest={spinRequest}
          onRequestSpin={requestSpin}
          onResult={onResult}
        />
      </div>

      {/* 3–4. Выпавший человек: зачем говорить и первый шаг на 10 минут */}
      {negotiated && result && <AgentNoteCard person={result} />}

      {/* Как агенты отбирали людей в барабаны */}
      <Negotiation done={negotiated} onDone={() => setNegotiated(true)} onRestart={() => setNegotiated(false)} />

      {negotiated && <RejectedList list={rejected} />}

      {/* 5. История круток */}
      <SpinHistory history={spinHistory} />

      {historyBlocks.length > 0 && <ScreenBlocks blocks={historyBlocks} screenId="slot-match" />}

      <Connections newPerson={negotiated ? result : null} />

      {restBlocks.length > 0 && <ScreenBlocks blocks={restBlocks} screenId="slot-match" />}
    </div>
  )
}

/* ---------- Кошелёк и батарейка ---------- */

function WalletBar() {
  const [coinsRaw] = useLocalState<number>(COINS_KEY, COINS_START)
  const [battery] = useLocalState<Battery>('home:battery', () => ({ week: weekKey(Date.now()), left: BATTERY_MAX }))
  const coins = safeCoins(coinsRaw)
  const week = weekKey(Date.now())
  const left =
    battery?.week === week && typeof battery.left === 'number' && Number.isFinite(battery.left)
      ? Math.max(0, Math.min(BATTERY_MAX, battery.left))
      : BATTERY_MAX
  const BatteryIcon = left === 0 ? BatteryWarningIcon : left === 1 ? BatteryLowIcon : left === 2 ? BatteryMediumIcon : BatteryFullIcon

  return (
    <section className="flex flex-col gap-3" aria-label="Кошелёк и соцбатарейка">
      <p className="label-caps text-xs text-primary">Шаг 1 · что у тебя есть</p>
      <div className="grid grid-cols-2 gap-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <CoinsIcon className="size-4 text-primary" aria-hidden />
              Кошелёк
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">🪙 × {coins}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Крутка без обезьянки стоит 1 🪙. Обезьянка кидается бесплатно.</p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <BatteryIcon className="size-4 text-primary" aria-hidden />
              Соцбатарейка
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{Math.round((left / BATTERY_MAX) * 100)}%</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Progress value={(left / BATTERY_MAX) * 100} aria-label="Заряд соцбатарейки" />
            <p className="text-xs text-muted-foreground">
              {countLabel(left, ['знакомство', 'знакомства', 'знакомств'])} до понедельника
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

/* ---------- История круток ---------- */

interface SpinRecord {
  id: string
  at: number
}

function SpinHistory({ history }: { history: SpinRecord[] }) {
  return (
    <section className="flex flex-col gap-3" aria-label="История круток">
      <div>
        <p className="label-caps text-xs text-primary">Шаг 5 · история</p>
        <h2 className="text-2xl lg:text-4xl">История круток</h2>
        <p className="text-sm text-muted-foreground">Кого уже выкинули барабаны. Хранится в этом браузере.</p>
      </div>
      {history.length === 0 ? (
        <p className="rounded-xl bg-muted p-4 text-sm">Пока пусто: первая крутка ещё впереди. Ниже пример того, что обычно выпадает.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border px-3">
          {history.map((h, i) => {
            const c = CANDIDATES.find((x) => x.id === h.id)
            return (
              <li key={`${h.id}-${h.at}-${i}`} className="flex min-h-12 items-center gap-3 py-2">
                <span className="text-2xl" aria-hidden>
                  {c?.emoji ?? '🐒'}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold">{c?.name ?? 'Загадочный человек'}</span>
                  {c?.role ? `, ${c.role}` : ''}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDate(new Date(h.at))}</span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ---------- 1. Переговоры агентов ---------- */

interface ChatLine {
  side: 'me' | 'them'
  who: string
  text: string
}

function buildChat(): ChatLine[] {
  const lines: ChatLine[] = [
    { side: 'me', who: 'Ваш агент', text: `Мне нужно: ${ME.need}. Я могу: ${ME.can}. Кто на связи?` },
  ]
  for (const c of CANDIDATES) {
    lines.push({ side: 'me', who: `Ваш агент → ${c.name}`, text: c.mine })
    lines.push({ side: 'them', who: `Агент: ${c.name}, ${c.role}`, text: c.theirs })
  }
  const ok = CANDIDATES.filter((c) => c.approved).length
  lines.push({ side: 'me', who: 'Ваш агент', text: `Итого: ${ok} из ${CANDIDATES.length} одобрены обоими. Кладу их в барабаны.` })
  return lines
}

function Negotiation({ done, onDone, onRestart }: { done: boolean; onDone: () => void; onRestart: () => void }) {
  const chat = useMemo(buildChat, [])
  const [shown, setShown] = useState(done ? chat.length : 0)
  const [running, setRunning] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setShown((n) => Math.min(n + 1, chat.length))
    }, 450)
    return () => window.clearInterval(id)
  }, [running, chat.length])

  useEffect(() => {
    if (running && shown >= chat.length) {
      setRunning(false)
      onDone()
    }
  }, [running, shown, chat.length, onDone])

  useEffect(() => {
    const box = boxRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [shown])

  const start = () => {
    setShown(0)
    setRunning(true)
  }
  const skip = () => {
    setShown(chat.length)
    setRunning(false)
    onDone()
  }
  const restart = () => {
    onRestart()
    start()
  }

  const visible = chat.slice(0, done && !running ? chat.length : shown)
  const showVerdicts = done && !running

  return (
    <Card>
      <CardHeader>
        <p className="label-caps text-xs text-primary">За кулисами · агенты-привратники</p>
        <CardTitle className="text-xl">Агенты договариваются</CardTitle>
        <CardDescription>
          Перед прокруткой ваш агент сверяет «Мне нужно» и «Я могу» с агентами 8 кандидатов. В барабаны попадут только
          те, кого одобрили оба.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-2 rounded-xl bg-muted p-3 text-sm sm:grid-cols-2">
          <p>
            <span className="font-semibold">Мне нужно:</span> {ME.need}
          </p>
          <p>
            <span className="font-semibold">Я могу:</span> {ME.can}
          </p>
        </div>

        {visible.length > 0 && (
          <div ref={boxRef} className="flex max-h-80 flex-col gap-2 overflow-y-auto rounded-xl border border-border p-3">
            {visible.map((line, i) => (
              <div
                key={i}
                className={cn(
                  'flex max-w-[85%] flex-col gap-0.5 rounded-xl px-3 py-2 text-sm animate-in fade-in-0 slide-in-from-bottom-2',
                  line.side === 'me' ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-muted',
                )}
              >
                <span className="text-xs font-semibold opacity-80">{line.who}</span>
                <span>{line.text}</span>
              </div>
            ))}
            {running && (
              <p className="self-start text-xs text-muted-foreground animate-pulse">агенты печатают…</p>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">ИИ понарошку: заготовленные ответы</p>

        <div className="flex flex-wrap gap-2">
          {!running && !done && (
            <Button size="lg" onClick={start}>
              <BotIcon data-icon="inline-start" />
              Запустить переговоры
            </Button>
          )}
          {running && (
            <Button variant="outline" onClick={skip}>
              <FastForwardIcon data-icon="inline-start" />
              Пропустить
            </Button>
          )}
          {done && !running && (
            <Button variant="outline" onClick={restart}>
              <RotateCcwIcon data-icon="inline-start" />
              Переговорить заново
            </Button>
          )}
        </div>

        {showVerdicts && (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CANDIDATES.map((c) => (
              <li
                key={c.id}
                className={cn(
                  'flex items-center gap-3 rounded-xl border border-border p-2',
                  !c.approved && 'opacity-60',
                )}
              >
                <span className="text-2xl" aria-hidden>
                  {c.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {c.name}, {c.role}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">может: {c.can}</p>
                </div>
                {c.approved ? (
                  <Badge>
                    <CheckIcon />
                    одобрено обоими
                  </Badge>
                ) : (
                  <Badge variant="outline">
                    <XIcon />
                    отклонено
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/* ---------- Слот-машина с обезьянкой ---------- */

type Phase = 'idle' | 'armed' | 'throwing' | 'spinning' | 'done'

interface SpinBlock {
  reason: 'limit' | 'battery'
  title: string
  text: string
}

function SlotMachine({
  locked,
  pool,
  lastResult,
  spinRequest,
  onRequestSpin,
  onResult,
}: {
  locked: boolean
  pool: Candidate[]
  lastResult: Candidate | null
  spinRequest: number
  onRequestSpin: () => void
  onResult: (c: Candidate) => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [spinsRaw, setSpins] = useLocalState<number>('slot-match:spins', 0)
  const [noMonkeyRaw, setNoMonkey] = useLocalState<boolean>('slot-match:no-monkey', false)
  const noMonkey = noMonkeyRaw === true
  // После перезагрузки барабаны показывают последнее выпадение, а не случайные фрукты
  const [reels, setReels] = useState<string[]>(() =>
    lastResult ? [lastResult.emoji, lastResult.emoji, lastResult.emoji] : ['🍒', '🍋', '🔔'],
  )
  const [stopped, setStopped] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [lastDay, setLastDay] = useLocalState<string>('slot-match:last-day', '')
  const [battery, setBattery] = useLocalState<Battery>('home:battery', () => ({ week: weekKey(Date.now()), left: BATTERY_MAX }))
  const [nudge, setNudge] = useState(0)
  const [coinsRaw, setCoins] = useLocalState<number>(COINS_KEY, COINS_START)
  const coins = safeCoins(coinsRaw)
  const [noCoinsHint, setNoCoinsHint] = useState(0)
  const [coinDrops, setCoinDrops] = useState(0)
  const handledRequest = useRef(0)

  // Битое или странное значение в хранилище не должно ломать барабаны
  const spins = typeof spinsRaw === 'number' && Number.isFinite(spinsRaw) ? Math.max(0, Math.floor(spinsRaw)) : 0
  const winner = pool.length > 0 ? (pool[spins % pool.length] ?? pool[0]) : null

  const week = weekKey(now)
  const batteryLeft =
    battery?.week === week && typeof battery.left === 'number' && Number.isFinite(battery.left)
      ? Math.max(0, Math.min(BATTERY_MAX, battery.left))
      : BATTERY_MAX
  const today = dayKey(new Date(now))
  const busy = phase === 'throwing' || phase === 'spinning'

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const block: SpinBlock | null = (() => {
    if (lastDay === today) {
      const next = nextMidnight(now)
      return {
        reason: 'limit',
        title: 'Сегодняшняя крутка уже потрачена',
        text: `Одно знакомство в день, чтобы вы с ним правда поговорили. Следующая попытка завтра в 00:00, через ${waitLabel(next.getTime() - now)}.`,
      }
    }
    if (batteryLeft <= 0) {
      const next = nextMonday(now)
      return {
        reason: 'battery',
        title: 'Соцбатарейка на нуле',
        text: `На этой неделе знакомств хватит. Заряд вернётся в понедельник, ${formatDate(next)} в 00:00, через ${waitLabel(next.getTime() - now)}. А пока трава ждёт.`,
      }
    }
    return null
  })()

  /** Проверка перед стартом: если нельзя, кнопка не молчит, а объясняет почему. */
  const canStart = (): boolean => {
    setNow(Date.now())
    if (busy) return false
    if (block) {
      setNudge((n) => n + 1)
      say(block.reason === 'battery' ? 'Соцбатарейка на нуле: новые знакомства в понедельник' : 'Сегодняшняя крутка уже потрачена, следующая завтра')
      return false
    }
    if (!winner) {
      say('В барабанах пусто: агенты никого не одобрили')
      return false
    }
    return true
  }

  /**
   * Запуск барабанов. С обезьянкой бросок бесплатный. Без обезьянки нужна монетка:
   * она со звоном падает в прорезь, счётчик уменьшается на 1, и барабаны сразу крутятся.
   */
  const startSpin = () => {
    if (!canStart()) return
    if (noMonkey) {
      if (coins <= 0) {
        setNoCoinsHint((n) => n + 1)
        say('Кошелёк пуст: монетку дают за «Сделали что-то вместе» в «Моих связях». Обезьянка кидается бесплатно')
        return
      }
      setCoins((n) => Math.max(0, safeCoins(n) - 1))
      setCoinDrops((n) => n + 1)
      setNoCoinsHint(0)
      playCoinSound()
    }
    setPhase('throwing')
  }

  const arm = () => {
    if (canStart()) setPhase('armed')
  }

  // Если агенты ещё не договорились, любая кнопка запуска сначала договаривается, потом крутит
  const launch = () => {
    if (locked) onRequestSpin()
    else startSpin()
  }

  // Большая кнопка «Крутить барабаны» сверху страницы: сразу запуск, без промежуточного шага
  useEffect(() => {
    if (spinRequest <= handledRequest.current || locked) return
    handledRequest.current = spinRequest
    startSpin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinRequest, locked])

  const resetDemo = () => {
    setLastDay('')
    setBattery({ week: weekKey(Date.now()), left: BATTERY_MAX })
    setNudge(0)
    setNow(Date.now())
    if (phase === 'done') setPhase('idle')
    say('Демо-лимит сброшен: можно крутить ещё раз')
  }

  // Обезьянка бросает, потом барабаны
  useEffect(() => {
    if (phase !== 'throwing') return
    // Монетка падает быстрее, чем летит какашка
    const id = window.setTimeout(() => setPhase('spinning'), noMonkey ? 700 : 1300)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  useEffect(() => {
    if (phase !== 'spinning') return
    if (!winner || pool.length === 0) {
      // Барабаны пустые: не зависаем в вечной прокрутке
      setPhase('idle')
      return
    }
    setStopped(0)
    let tick = 0
    const spin = window.setInterval(() => {
      tick += 1
      setReels((prev) => prev.map((_, i) => pool[(tick + i * 3) % pool.length]?.emoji ?? '🐒'))
    }, 90)
    const t1 = window.setTimeout(() => setStopped(1), 1100)
    const t2 = window.setTimeout(() => setStopped(2), 1500)
    const t3 = window.setTimeout(() => {
      window.clearInterval(spin)
      setStopped(3)
      setReels([winner.emoji, winner.emoji, winner.emoji])
      setPhase('done')
      setSpins((n) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0) + 1)
      const t = Date.now()
      setLastDay(dayKey(new Date(t)))
      setBattery((b) => {
        const w = weekKey(t)
        const left = b?.week === w && typeof b.left === 'number' && Number.isFinite(b.left) ? b.left : BATTERY_MAX
        return { week: w, left: Math.max(0, Math.min(BATTERY_MAX, left) - 1) }
      })
      onResult(winner)
    }, 1900)
    return () => {
      window.clearInterval(spin)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const shownReels = reels.map((r, i) => (phase === 'spinning' && stopped > i && winner ? winner.emoji : r))

  return (
    <section className="poster flex flex-col gap-3 rounded-sheet p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label-caps text-xs">Шаг 2 · слот-машина</p>
          <h2 className="text-xl leading-tight">{noMonkey ? 'Монетка и рычаг' : 'Обезьянка, какашка, яблоко'}</h2>
        </div>
        <Badge
          variant="outline"
          className={cn('shrink-0 text-sm', coinDrops > 0 && 'anim-pop')}
          key={coinDrops}
          aria-label={`В кошельке ${countLabel(coins, COIN_FORMS)}`}
        >
          🪙 × {coins}
        </Badge>
      </div>

      <div className="flex min-h-12 items-center gap-3 rounded-xl bg-ink-2 px-3">
        <Label htmlFor="slot-match-no-monkey" className="flex flex-1 flex-col items-start gap-0.5 text-on-ink">
          <span className="text-base font-semibold">Без обезьянки</span>
          <span className="text-xs font-light opacity-80">
            {noMonkey ? 'Культурный режим: монетка и рычаг' : 'Сейчас кидается обезьянка'}
          </span>
        </Label>
        <Switch
          id="slot-match-no-monkey"
          checked={noMonkey}
          disabled={busy}
          onCheckedChange={(v) => {
            setNoMonkey(v === true)
            if (phase === 'armed') setPhase('idle')
          }}
        />
      </div>

      {noMonkey ? (
        <LeverStage phase={phase} coins={coins} drop={coinDrops} />
      ) : (
        <div className="relative h-16 overflow-hidden rounded-xl bg-ink-2">
          <span className="home-mascot absolute left-2 top-1/2 -translate-y-1/2 text-4xl" aria-hidden>
            🐒
          </span>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-4xl" aria-hidden>
            {phase === 'spinning' || phase === 'done' ? '💥' : '🍎'}
          </span>
          {phase === 'throwing' && (
            <motion.span
              className="absolute top-1/2 text-3xl"
              initial={{ left: '12%', y: '-50%', rotate: 0 }}
              animate={{ left: '80%', y: ['-50%', '-120%', '-50%'], rotate: 720 }}
              transition={{ duration: 1.2, ease: 'easeInOut' }}
              aria-hidden
            >
              💩
            </motion.span>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {shownReels.map((r, i) => (
          <div
            key={i}
            className={cn(
              'flex h-20 items-center justify-center rounded-xl border-2 border-primary bg-background text-4xl',
              phase === 'spinning' && stopped <= i && 'animate-pulse',
            )}
          >
            {r}
          </div>
        ))}
      </div>

      {/* Кнопки сразу под барабанами: на телефоне барабаны и обе кнопки видны без прокрутки */}
      <div className="flex flex-col gap-2">
        {noMonkey ? (
          <Button size="lg" disabled={busy} onClick={launch} className="w-full">
            <CoinsIcon data-icon="inline-start" />
            {coins > 0 ? `Опустить монетку (${coins})` : 'Опустить монетку'}
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="lg"
              variant={phase === 'armed' ? 'secondary' : 'default'}
              disabled={busy}
              onClick={locked ? launch : arm}
            >
              💩 Взять
            </Button>
            <Button size="lg" disabled={busy} onClick={launch}>
              🍎 Бросить
            </Button>
          </div>
        )}
        <Button size="lg" variant="outline" disabled={busy} onClick={launch} className="w-full">
          <DicesIcon data-icon="inline-start" />
          {busy ? 'Барабаны крутятся…' : 'Крутить барабан'}
        </Button>
        <p className="text-xs opacity-80">
          {noMonkey ? 'Крутка без обезьянки стоит 1 🪙 · ' : 'Обезьянка кидается бесплатно · '}
          соцбатарейка: {countLabel(batteryLeft, ['знакомство', 'знакомства', 'знакомств'])} до понедельника · одна крутка в день
        </p>
      </div>

      {locked && !busy && (
        <p className="rounded-xl bg-ink-2 p-3 text-sm">
          Агенты ещё не договорились. Жмите любую кнопку: они договорятся за секунду, и барабаны сразу закрутятся.
        </p>
      )}

      {noMonkey && coins <= 0 && !busy && (
        <div
          key={`coins-${noCoinsHint}`}
          role="status"
          className={cn('flex flex-col gap-2 rounded-xl border border-primary bg-ink-2 p-3', noCoinsHint > 0 && 'anim-pop')}
        >
          <p className="flex items-center gap-2 text-base font-semibold">
            <CoinsIcon className="size-5 shrink-0 text-primary" />
            Монетки кончились
          </p>
          <p className="text-sm">
            Монетки не покупаются, а зарабатываются: в «Моих связях» ниже нажмите «Сделали что-то вместе» у любого
            человека — созвонились, помогли, выпили кофе — и получите +1 🪙. А обезьянка кидается бесплатно.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={scrollToConnections}>
              Где взять монетку
            </Button>
            <Button size="sm" variant="outline" onClick={() => setNoMonkey(false)}>
              🐒 Позвать обезьянку
            </Button>
          </div>
        </div>
      )}

      <p className="text-sm opacity-80">
        В барабанах {countLabel(pool.length, ['кандидат', 'кандидата', 'кандидатов'])}: только одобренные обоими агентами.
      </p>

      {block && !busy && (
        <div
          key={nudge}
          role="status"
          className={cn('flex flex-col gap-2 rounded-xl border border-primary bg-ink-2 p-3', nudge > 0 && 'anim-pop')}
        >
          <p className="flex items-center gap-2 text-base font-semibold">
            {block.reason === 'battery' ? (
              <BatteryWarningIcon className="size-5 shrink-0 text-primary" />
            ) : (
              <ClockIcon className="size-5 shrink-0 text-primary" />
            )}
            {block.title}
          </p>
          <p className="text-sm">{block.text}</p>
          <button
            type="button"
            onClick={resetDemo}
            className="min-h-11 self-start text-xs underline underline-offset-4 opacity-70 hover:opacity-100"
          >
            сбросить демо-лимит
          </button>
        </div>
      )}

      {phase === 'done' && winner && (
        <p className="text-lg anim-pop">
          Выпало: <span className="font-semibold">{winner.name}</span>, {winner.role}
        </p>
      )}

      {phase !== 'done' && !busy && lastResult && lastDay === today && (
        <p className="text-base">
          Сегодня уже выпало: <span className="font-semibold">{lastResult.name}</span>, {lastResult.role}. Записка агента ниже.
        </p>
      )}
    </section>
  )
}

/** Нейтральный запуск: монетка со звоном падает в прорезь, рычаг опускается сам. */
function LeverStage({ phase, coins, drop }: { phase: Phase; coins: number; drop: number }) {
  const falling = phase === 'throwing'
  const pulled = phase === 'throwing' || phase === 'spinning'
  return (
    <div className="relative flex h-16 items-center justify-between overflow-hidden rounded-xl bg-ink-2 px-4">
      <div className="relative flex h-14 w-16 items-start justify-center" aria-hidden>
        <span className="absolute bottom-2 z-10 h-1.5 w-10 rounded-full bg-primary" />
        <span className="absolute inset-x-0 bottom-0 z-20 h-2 bg-ink-2" />
        <motion.span
          key={drop}
          className="absolute top-0 text-3xl"
          initial={falling ? { y: -10, opacity: 1, rotateY: 0 } : false}
          animate={
            falling
              ? { y: [-10, 8, 34], opacity: [1, 1, 0], rotateY: [0, 180, 360] }
              : { y: 0, opacity: phase === 'spinning' || coins <= 0 ? 0.25 : 1, rotateY: 0 }
          }
          transition={{ duration: falling ? 0.65 : 0.3, ease: 'easeIn' }}
        >
          🪙
        </motion.span>
      </div>
      <p className="flex-1 text-center text-sm opacity-80" aria-live="polite">
        {phase === 'idle' && (coins > 0 ? 'Опусти монетку' : 'Кошелёк пуст')}
        {phase === 'armed' && 'Опусти монетку'}
        {phase === 'throwing' && 'Дзынь! Монетка в прорези'}
        {phase === 'spinning' && 'Барабаны крутятся…'}
        {phase === 'done' && 'Готово ✨'}
      </p>
      <div className="relative h-14 w-8" aria-hidden>
        <motion.div
          className="absolute bottom-1 left-1/2 h-11 w-1.5 origin-bottom -translate-x-1/2 rounded-full bg-on-ink"
          initial={false}
          animate={{ rotate: pulled ? 70 : 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <span className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full bg-primary" />
        </motion.div>
      </div>
    </div>
  )
}

/* ---------- 2. Записка агента ---------- */

function AgentNoteCard({ person }: { person: Candidate }) {
  const [messaged, setMessaged] = useLocalState<string[]>('slot-match:messaged', [])
  const sent = Array.isArray(messaged) && messaged.includes(person.id)
  const note = person.note
  if (!note) return null
  const write = () => {
    setMessaged((prev) => {
      const list = Array.isArray(prev) ? prev : []
      return list.includes(person.id) ? list : [...list, person.id]
    })
    say(`Один смысл улетел к ${person.name} понарошку. Настоящих сообщений нет`)
  }
  const later = () => {
    say('Уточка напомнит про 10 минут вечером. Понарошку: уведомлений пока нет')
  }
  const points = [
    { Icon: SparklesIcon, title: 'Зачем вам говорить', text: note.why },
    { Icon: MessageCircleQuestionIcon, title: 'О чём спросить', text: note.ask },
  ]
  return (
    <>
      <Card className="anim-pop">
        <CardHeader>
          <p className="label-caps text-xs text-primary">Шаг 3 · кто выпал и зачем вам говорить</p>
          <div className="flex items-center gap-3">
            <Avatar size="lg" className="ring-2 ring-primary">
              <AvatarFallback className="text-xl">{person.emoji}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-xs text-muted-foreground">Записка от агента</p>
              <CardTitle className="text-xl">
                {person.name}, {person.role}
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ol className="flex flex-col gap-3">
            {points.map((p, i) => (
              <li key={p.title} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <p.Icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    {i + 1}. {p.title}
                  </p>
                  <p className="text-sm">{p.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">Записку написал ИИ понарошку: заготовленные ответы</p>
        </CardContent>
      </Card>

      <section className="poster anim-pop flex flex-col gap-3 rounded-sheet p-5" aria-label="Первый шаг на 10 минут">
        <p className="label-caps text-xs">Шаг 4 · первый шаг на 10 минут</p>
        <p className="flex gap-2 text-lg leading-snug">
          <ClockIcon className="mt-1 size-5 shrink-0 text-accent" aria-hidden />
          {note.together}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant={sent ? 'secondary' : 'default'} className="min-h-11" onClick={write}>
            {sent ? <CheckIcon data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
            {sent ? 'Смысл отправлен' : 'Написать один смысл'}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={later}>
            <ClockIcon data-icon="inline-start" />
            Напомнить позже
          </Button>
        </div>
      </section>
    </>
  )
}

/* ---------- 2. Кого агент отклонил ---------- */

function RejectedList({ list }: { list: Candidate[] }) {
  if (list.length === 0) return null
  return (
    <Accordion type="single" collapsible className="rounded-xl border border-border px-4">
      <AccordionItem value="rejected">
        <AccordionTrigger className="min-h-11">
          Кого агент отклонил ({list.length})
        </AccordionTrigger>
        <AccordionContent>
          <ul className="flex flex-col gap-3">
            {list.map((c) => (
              <li key={c.id} className="flex gap-3">
                <span className="text-2xl" aria-hidden>
                  {c.emoji}
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    {c.name}, {c.role}
                  </p>
                  <p className="text-sm">{c.reason ?? 'Агент постеснялся объяснить, но это не про вас.'}</p>
                </div>
              </li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

/* ---------- 3. Мои связи на 30 дней ---------- */

function Connections({ newPerson }: { newPerson: Candidate | null }) {
  const [realNow, setRealNow] = useState(() => Date.now())
  const [shift, setShift] = useLocalState<number>('slot-match:shift-days', 0)
  const [list, setList] = useLocalState<Connection[]>('slot-match:connections', () => demoConnections(Date.now()))
  const [coinsRaw, setCoins] = useLocalState<number>(COINS_KEY, COINS_START)
  const coins = safeCoins(coinsRaw)
  const [earned, setEarned] = useState('')
  const now = realNow + shift * DAY

  useEffect(() => {
    const id = window.setInterval(() => setRealNow(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const safe = Array.isArray(list) ? list.filter((c) => c && typeof c.expiresAt === 'number') : []
  const expiredCount = safe.filter((c) => c.expiresAt <= now).length

  // Растаявшие связи исчезают через несколько секунд
  useEffect(() => {
    if (expiredCount === 0) return
    const id = window.setTimeout(() => {
      setList((prev) => (Array.isArray(prev) ? prev.filter((c) => c && c.expiresAt > realNow + shift * DAY) : []))
    }, 6000)
    return () => window.clearTimeout(id)
  }, [expiredCount, realNow, shift, setList])

  const extend = (id: string) => {
    setList((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) =>
        c.id === id ? { ...c, expiresAt: now + LIFE_DAYS * DAY, deeds: (c.deeds ?? 0) + 1 } : c,
      ),
    )
    // Дело вместе — это и есть заработок: +1 монетка для слот-машины
    setCoins((n) => safeCoins(n) + 1)
    setEarned(id)
    say('Связь продлена на 30 дней, +1 🪙 в кошелёк')
  }

  const add = (p: Candidate) => {
    setList((prev) => {
      const arr = Array.isArray(prev) ? prev : []
      const rest = arr.filter((c) => c.id !== p.id)
      return [{ id: p.id, name: p.name, role: p.role, emoji: p.emoji, expiresAt: now + LIFE_DAYS * DAY, deeds: 0 }, ...rest]
    })
    say(`${p.name} теперь в связях на 30 дней`)
  }

  const hasNew = newPerson ? safe.some((c) => c.id === newPerson.id && c.expiresAt > now) : true

  return (
    <section id={CONNECTIONS_ANCHOR} className="flex scroll-mt-20 flex-col gap-3">
      <div>
        <p className="label-caps text-xs text-primary">История · связи на 30 дней</p>
        <h2 className="text-2xl lg:text-4xl">Мои связи</h2>
        <p className="text-sm text-muted-foreground">
          Каждая связь живёт 30 дней. Сделали что-то вместе — ещё 30 и +1 🪙 для слот-машины. Ничего не сделали — связь
          тает, как снеговик в Батуми.
        </p>
        <p className="mt-1 text-sm">
          В кошельке: <span className="font-semibold">{countLabel(coins, COIN_FORMS)}</span>
        </p>
      </div>

      {newPerson && !hasNew && (
        <Button size="lg" onClick={() => add(newPerson)}>
          <UserPlusIcon data-icon="inline-start" />
          Добавить {newPerson.name} в связи
        </Button>
      )}

      {safe.length === 0 && (
        <Card size="sm" className="text-center">
          <CardHeader>
            <CardTitle>Связей пока нет</CardTitle>
            <CardDescription>Крутите барабаны: первая связь выпадет сегодня.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {safe.map((c) => {
        const left = Math.max(0, Math.ceil((c.expiresAt - now) / DAY))
        const melted = c.expiresAt <= now
        const almost = !melted && left <= 3
        return (
          <Card
            key={c.id}
            size="sm"
            className={cn('transition-all duration-1000', melted && 'scale-95 opacity-40 grayscale')}
          >
            <CardHeader>
              <div className="flex items-center gap-3">
                <Avatar size="lg" className={cn(!melted && 'ring-2 ring-primary')}>
                  <AvatarFallback className="text-xl">{melted ? '💧' : c.emoji}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate">
                    {c.name}, {c.role}
                  </CardTitle>
                  <CardDescription>
                    {melted ? (
                      <span className="flex items-center gap-1">
                        <SnowflakeIcon className="size-4" /> связь растаяла
                      </span>
                    ) : (
                      <>
                        осталось {countLabel(left, DAY_FORMS)} из {LIFE_DAYS}
                        {c.deeds > 0 ? ` · вместе: ${c.deeds}` : ''}
                      </>
                    )}
                  </CardDescription>
                </div>
                {almost && <Badge variant="destructive">тает</Badge>}
              </div>
            </CardHeader>
            {!melted && (
              <CardContent className="flex flex-col gap-3">
                <Progress value={(left / LIFE_DAYS) * 100} />
                <Button variant={almost ? 'default' : 'outline'} className="min-h-11" onClick={() => extend(c.id)}>
                  <HandshakeIcon data-icon="inline-start" />
                  Сделали что-то вместе
                </Button>
                {earned === c.id && <p className="text-xs text-primary anim-pop">+1 🪙 в кошелёк. Можно крутить без обезьянки.</p>}
              </CardContent>
            )}
          </Card>
        )
      })}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => {
            setShift((s) => (typeof s === 'number' ? s : 0) + 1)
            say('Машина времени: +1 день понарошку')
          }}
        >
          <PlayIcon data-icon="inline-start" />
          Промотать день
        </Button>
        <span className="text-xs text-muted-foreground">
          Машина времени понарошку{shift > 0 ? `: +${countLabel(shift, DAY_FORMS)}` : ''}. Связи хранятся в этом браузере.
        </span>
      </div>
    </section>
  )
}
