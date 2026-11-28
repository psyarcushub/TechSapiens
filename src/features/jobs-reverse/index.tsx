import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { Toaster, toast } from 'sonner'
import {
  CheckIcon,
  ClipboardCopyIcon,
  HeartIcon,
  PhoneCallIcon,
  PlayIcon,
  RotateCcwIcon,
  FastForwardIcon,
  SlidersHorizontalIcon,
  XIcon,
} from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { formatNumber } from '../../lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Progress } from '@/components/ui/progress'
import { COMPANIES, DEFAULT_TERMS, MODE_LABELS } from './data'
import type { Company, Terms, WorkMode } from './data'
import './confetti.css'

export const feature: FeatureManifest = {
  id: 'jobs-reverse',
  title: 'Работа наоборот',
  short: 'Работа',
  icon: 'work',
  kind: 'page',
  order: 130,
  component: JobsReverse,
  authors: ['Sema S.'],
}

const SALARY_MIN = 1000
const SALARY_MAX = 10000
const SALARY_STEP = 250
const SHOW_MS = 1100
const SWIPE_MS = 650

interface Verdict {
  company: Company
  yes: boolean
  reason: string
}

function cleanTerms(t: Partial<Terms> | null | undefined): Terms {
  const d = DEFAULT_TERMS
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
  const mode: WorkMode = t?.mode === 'remote' || t?.mode === 'office' || t?.mode === 'hybrid' ? t.mode : d.mode
  const salaryMin = num(t?.salaryMin, d.salaryMin)
  const salaryMax = Math.max(salaryMin, num(t?.salaryMax, d.salaryMax))
  return {
    salaryMin,
    salaryMax,
    mode,
    hours: num(t?.hours, d.hours),
    noCallsBefore11: !!t?.noCallsBefore11,
    noLongTests: !!t?.noLongTests,
  }
}

/** Строгость условий: чем больше, тем меньше компаний согласится. */
function strictness(t: Terms) {
  const mid = (t.salaryMin + t.salaryMax) / 2
  let s = Math.max(0, (mid - 1500) / 600)
  if (t.mode === 'remote') s += 2
  if (t.mode === 'hybrid') s += 1
  if (t.hours < 40) s += (40 - t.hours) / 5
  if (t.noCallsBefore11) s += 1.5
  if (t.noLongTests) s += 1.5
  return Math.round(s * 10) / 10
}

function decide(c: Company, t: Terms, s: number): Verdict {
  if (c.hatesRemote && t.mode === 'remote') return { company: c, yes: false, reason: c.no }
  if (c.needsEarlyCalls && t.noCallsBefore11) return { company: c, yes: false, reason: c.no }
  if (c.needsLongTests && t.noLongTests) return { company: c, yes: false, reason: c.no }
  const bonus = c.lovesRemote && t.mode === 'remote' ? 2 : 0
  const yes = s <= c.tolerance + bonus
  return { company: c, yes, reason: yes ? c.yes : c.no }
}

function money(n: number) {
  return `${formatNumber(n)} $`
}

function offerText(c: Company, t: Terms) {
  const lines = [
    `${c.emoji} Оффер от компании «${c.name}»`,
    '',
    'Здравствуйте! Мы посмотрели вашу карточку условий и согласны на всё:',
    `• зарплата: от ${money(t.salaryMin)} до ${money(t.salaryMax)} в месяц, выбираем верхнюю границу (почти);`,
    `• формат: ${MODE_LABELS[t.mode].toLowerCase()};`,
    `• ${t.hours} часов в неделю, переработки только по вашему желанию и с пиццей;`,
  ]
  if (t.noCallsBefore11) lines.push('• ни одного созвона до 11:00, даже если горит прод;')
  if (t.noLongTests) lines.push('• никаких тестовых дольше 2 часов, честное слово;')
  lines.push('', c.yes, '', 'Когда вам удобно выйти? Можно не в понедельник.')
  return lines.join('\n')
}

function JobsReverse() {
  const screen = product.screens.find((s) => s.id === 'jobs-reverse')
  const blocks = screen?.blocks ?? []
  const introBlocks = blocks.filter((b) => b.kind === 'intro')
  const canBlocks = blocks.filter((b) => b.kind === 'upload')
  const companyBlocks = blocks.filter((b) => b.kind === 'cards')
  const actionBlocks = blocks.filter((b) => b.kind !== 'intro' && b.kind !== 'upload' && b.kind !== 'cards')

  const [rawTerms, setRawTerms] = useLocalState<Terms>('jobs-reverse:terms', DEFAULT_TERMS)
  const terms = cleanTerms(rawTerms)
  const update = (patch: Partial<Terms>) => setRawTerms((prev) => cleanTerms({ ...cleanTerms(prev), ...patch }))
  const strict = strictness(terms)
  const verdicts = useMemo(() => COMPANIES.map((c) => decide(c, terms, strict)), [terms, strict])
  const swipe = useSwipeArena(verdicts)

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <StepHeading n={1} caps="Что это значит" title="Работа наоборот: не ты ищешь, тебя ищут" />
        {introBlocks.length > 0 && <ScreenBlocks blocks={introBlocks} screenId="jobs-reverse" />}
        <ReverseExplainer />
      </section>

      <section className="flex flex-col gap-4">
        <StepHeading n={2} caps="Что я могу" title="Твои условия и ты сам, без резюме" />
        <TermsBuilder terms={terms} update={update} strict={strict} />
        {canBlocks.length > 0 && <ScreenBlocks blocks={canBlocks} screenId="jobs-reverse" />}
      </section>

      <section className="flex flex-col gap-4">
        <StepHeading n={3} caps="Найденные компании" title="Кто готов на твои условия" />
        <SwipeArena terms={terms} s={swipe} />
        {companyBlocks.length > 0 && <ScreenBlocks blocks={companyBlocks} screenId="jobs-reverse" />}
      </section>

      <section className="flex flex-col gap-4">
        <StepHeading n={4} caps="Действие" title="Ответь на оффер или иди на общее собеседование" />
        <OffersAction terms={terms} s={swipe} />
        {actionBlocks.length > 0 && <ScreenBlocks blocks={actionBlocks} screenId="jobs-reverse" />}
      </section>
      <Toaster position="top-center" />
    </div>
  )
}

function StepHeading({ n, caps, title }: { n: number; caps: string; title: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="label-caps text-xs text-muted-foreground">{caps}</p>
        <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>
      </div>
    </div>
  )
}

const EXPLAIN_POINTS = [
  { t: 'Ты не откликаешься', d: 'Ты один раз пишешь свои условия: деньги, формат, часы и капризы вроде «без созвонов до 11».' },
  { t: 'Компании свайпают тебя', d: 'Вправо — «берём», влево — «не тянем». Робота-фильтра нет, отказ всегда с объяснением.' },
  { t: 'Оффер на твоих условиях', d: 'Каждый мэтч присылает готовый оффер. Тебе остаётся принять, отказать или поторговаться.' },
]

function ReverseExplainer() {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-3">
        {EXPLAIN_POINTS.map((p, i) => (
          <div key={p.t} className="flex gap-3">
            <span className="mt-0.5 font-semibold text-primary">{i + 1}.</span>
            <div>
              <p className="font-semibold">{p.t}</p>
              <p className="text-sm text-muted-foreground">{p.d}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function TermsBuilder({
  terms,
  update,
  strict,
}: {
  terms: Terms
  update: (p: Partial<Terms>) => void
  strict: number
}) {
  const mood =
    strict < 4 ? 'Скромно. Компании выстроятся в очередь.' : strict < 8 ? 'Уверенно. Многие согласятся.' : strict < 12 ? 'Дерзко. Половина компаний вспотеет.' : 'Режим «я уже миллионер». Удачи!'

  return (
    <Card>
      <CardHeader>
        <p className="label-caps text-xs text-muted-foreground">Обратный оффер</p>
        <CardTitle className="flex items-center gap-2 text-xl">
          <SlidersHorizontalIcon className="size-5 text-primary" />
          Карточка твоих условий
        </CardTitle>
        <CardDescription>Не ты откликаешься на вакансию, а компании на тебя. Карточка сохраняется в браузере.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="jr-min">Вилка в месяц</Label>
            <span className="font-semibold">
              {money(terms.salaryMin)} – {money(terms.salaryMax)}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">От</span>
          <input
            id="jr-min"
            type="range"
            min={SALARY_MIN}
            max={SALARY_MAX}
            step={SALARY_STEP}
            value={terms.salaryMin}
            onChange={(e) => {
              const v = Number(e.target.value)
              update({ salaryMin: v, salaryMax: Math.max(v, terms.salaryMax) })
            }}
            className="h-8 w-full cursor-pointer accent-primary"
            aria-label="Нижняя граница вилки"
          />
          <span className="text-xs text-muted-foreground">До</span>
          <input
            type="range"
            min={SALARY_MIN}
            max={SALARY_MAX}
            step={SALARY_STEP}
            value={terms.salaryMax}
            onChange={(e) => {
              const v = Number(e.target.value)
              update({ salaryMax: v, salaryMin: Math.min(v, terms.salaryMin) })
            }}
            className="h-8 w-full cursor-pointer accent-primary"
            aria-label="Верхняя граница вилки"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>Где работать</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            value={terms.mode}
            onValueChange={(v) => {
              if (v === 'remote' || v === 'office' || v === 'hybrid') update({ mode: v })
            }}
            className="w-full"
          >
            {(['remote', 'office', 'hybrid'] as WorkMode[]).map((m) => (
              <ToggleGroupItem key={m} value={m} className="h-11 flex-1">
                {MODE_LABELS[m]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="jr-hours">Часов в неделю</Label>
            <span className="font-semibold">{terms.hours} ч</span>
          </div>
          <input
            id="jr-hours"
            type="range"
            min={20}
            max={50}
            step={1}
            value={terms.hours}
            onChange={(e) => update({ hours: Number(e.target.value) })}
            className="h-8 w-full cursor-pointer accent-primary"
          />
        </div>

        <div className="flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="jr-calls">Без созвонов до 11</Label>
          <Switch id="jr-calls" checked={terms.noCallsBefore11} onCheckedChange={(v) => update({ noCallsBefore11: v })} />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <Label htmlFor="jr-tests">Без тестовых больше 2 часов</Label>
          <Switch id="jr-tests" checked={terms.noLongTests} onCheckedChange={(v) => update({ noLongTests: v })} />
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="label-caps text-xs">Строгость условий</span>
            <span className="font-semibold">{strict}</span>
          </div>
          <Progress value={Math.min(100, (strict / 18) * 100)} />
          <p className="text-sm text-muted-foreground">{mood}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function CandidateCard({ terms }: { terms: Terms }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="label-caps text-xs text-muted-foreground">Карточка кандидата</p>
      <p className="text-2xl font-semibold">
        {money(terms.salaryMin)} – {money(terms.salaryMax)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{MODE_LABELS[terms.mode]}</Badge>
        <Badge variant="outline">{terms.hours} ч/нед</Badge>
        {terms.noCallsBefore11 && <Badge variant="outline">Созвоны после 11</Badge>}
        {terms.noLongTests && <Badge variant="outline">Тестовое ≤ 2 ч</Badge>}
      </div>
    </div>
  )
}

type Phase = 'idle' | 'show' | 'swipe' | 'done'

type SwipeState = ReturnType<typeof useSwipeArena>

function useSwipeArena(verdicts: Verdict[]) {
  const [savedRaw, setSaved] = useLocalState<{ id: string; yes: boolean }[]>('jobs-reverse:results', [])
  const restore = (): Verdict[] => {
    const arr = Array.isArray(savedRaw) ? savedRaw : []
    const out: Verdict[] = []
    for (const s of arr) {
      const c = COMPANIES.find((x) => x.id === s?.id)
      if (c) out.push({ company: c, yes: !!s.yes, reason: s.yes ? c.yes : c.no })
    }
    return out
  }
  const [phase, setPhase] = useState<Phase>(() => (restore().length ? 'done' : 'idle'))
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Verdict[]>(restore)
  const [burst, setBurst] = useState(0)
  const [snapshot, setSnapshot] = useState<Verdict[]>(restore)

  const current = snapshot[index]

  useEffect(() => {
    if (phase !== 'done') return
    setSaved(results.map((r) => ({ id: r.company.id, yes: r.yes })))
  }, [phase, results, setSaved])

  useEffect(() => {
    if (phase === 'show') {
      const id = window.setTimeout(() => setPhase('swipe'), SHOW_MS)
      return () => window.clearTimeout(id)
    }
    if (phase === 'swipe') {
      const v = snapshot[index]
      const id = window.setTimeout(() => {
        if (v) {
          setResults((r) => [...r, v])
          if (v.yes) setBurst((b) => b + 1)
        }
        if (index + 1 >= snapshot.length) {
          setPhase('done')
        } else {
          setIndex(index + 1)
          setPhase('show')
        }
      }, SWIPE_MS)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [phase, index, snapshot])

  const start = () => {
    setSnapshot(verdicts)
    setResults([])
    setIndex(0)
    setPhase('show')
  }

  const skip = () => {
    const list = snapshot.length ? snapshot : verdicts
    setSnapshot(list)
    setResults(list)
    if (list.some((v) => v.yes)) setBurst((b) => b + 1)
    setPhase('done')
  }

  const yesCount = results.filter((r) => r.yes).length
  const matches = results.filter((r) => r.yes)
  const lastMatch = matches[matches.length - 1]
  return { phase, index, results, burst, snapshot, current, start, skip, yesCount, matches, lastMatch }
}

function SwipeArena({ terms, s }: { terms: Terms; s: SwipeState }) {
  const { phase, index, results, burst, snapshot, current, start, skip, yesCount } = s
  const dir = current?.yes ? 1 : -1

  return (
    <section className="flex flex-col gap-4">
      {burst > 0 && <Confetti key={burst} />}
      <div className="flex flex-col gap-1">
        <p className="label-caps text-xs text-muted-foreground">Тиндер наоборот</p>
        <h3 className="text-xl lg:text-2xl">Компании свайпают тебя</h3>
        <p className="text-muted-foreground">Влево — «не тянем», вправо — «берём». На каждый мэтч компания присылает оффер на твоих условиях.</p>
      </div>

      <div className="relative overflow-hidden rounded-sheet bg-ink-2 p-4 text-on-ink">
        {phase === 'idle' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-card p-4 text-card-foreground">
              <CandidateCard terms={terms} />
            </div>
            <p className="text-sm opacity-80">10 компаний ждут твою карточку. Покажем?</p>
            <Button size="lg" onClick={start} className="self-start">
              <PlayIcon data-icon="inline-start" />
              Отдать на свайп
            </Button>
          </div>
        )}

        {(phase === 'show' || phase === 'swipe') && current && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-3xl" aria-hidden>
                  {current.company.emoji}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{current.company.name}</p>
                  <p className="truncate text-xs opacity-70">{current.company.vibe}</p>
                </div>
              </div>
              <span className="shrink-0 text-sm opacity-70">
                {index + 1} / {snapshot.length}
              </span>
            </div>
            <motion.div
              key={current.company.id}
              initial={{ opacity: 0, scale: 0.9, x: 0, rotate: 0 }}
              animate={
                phase === 'swipe'
                  ? { opacity: 0, x: dir * 420, rotate: dir * 18, scale: 1 }
                  : { opacity: 1, x: 0, rotate: 0, scale: 1 }
              }
              transition={{ duration: phase === 'swipe' ? SWIPE_MS / 1000 : 0.3, ease: 'easeOut' }}
              className="relative rounded-xl bg-card p-4 text-card-foreground"
            >
              <CandidateCard terms={terms} />
              {phase === 'swipe' && (
                <span
                  className={cn(
                    'absolute top-3 rounded-lg border-2 px-3 py-1 text-lg font-semibold',
                    current.yes ? 'left-3 -rotate-12 border-primary text-primary' : 'right-3 rotate-12 border-foreground text-foreground',
                  )}
                >
                  {current.yes ? 'БЕРЁМ' : 'НЕ ТЯНЕМ'}
                </span>
              )}
            </motion.div>
            <p className="min-h-10 text-sm opacity-80">{phase === 'swipe' ? current.reason : 'Компания внимательно читает твою карточку…'}</p>
            <Button variant="outline" onClick={skip} className="self-start">
              <FastForwardIcon data-icon="inline-start" />
              Показать все решения
            </Button>
          </div>
        )}

        {phase === 'done' && (
          <div className="flex flex-col gap-3">
            <p className="text-3xl font-semibold">{yesCount === 0 ? '😬' : yesCount >= 8 ? '🎉' : '🤝'}</p>
            <p className="text-lg">
              {yesCount === 0
                ? 'Никто не потянул. Возможно, мир ещё не готов к созвонам после 11.'
                : yesCount === snapshot.length
                  ? 'Все согласны! Может, ты продешевил?'
                  : 'Свайпы закончились. Офферы ниже, в шаге 4.'}
            </p>
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="flex flex-col gap-2">
          {results.map((r) => (
            <div key={r.company.id} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
              <span className="text-xl" aria-hidden>
                {r.company.emoji}
              </span>
              <span className="min-w-0 flex-1 truncate">{r.company.name}</span>
              {r.yes ? (
                <Badge>
                  <HeartIcon /> берём
                </Badge>
              ) : (
                <Badge variant="outline">
                  <XIcon /> не тянем
                </Badge>
              )}
            </div>
          ))}
        </div>
      )}

      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <p className="text-lg">
            Компаний, согласных на твои условия: <span className="font-semibold text-primary">{yesCount}</span> из {COMPANIES.length}
          </p>
          <Button variant="outline" onClick={start} disabled={phase === 'show' || phase === 'swipe'} className="self-start">
            <RotateCcwIcon data-icon="inline-start" />
            Пересвайпать
          </Button>
          <p className="text-xs text-muted-foreground">
            Компании и их решения ненастоящие: всё придумано и заготовлено, офферы понарошку. Поменяй условия и пересвайпай — ответы изменятся.
          </p>
        </CardContent>
      </Card>
    </section>
  )
}

function OffersAction({ terms, s }: { terms: Terms; s: SwipeState }) {
  const { matches, lastMatch, phase } = s
  if (matches.length === 0) {
    return (
      <Card size="sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Офферов пока нет. Отдай карточку на свайп в шаге 3, и здесь появятся предложения на твоих условиях.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="label-caps text-xs text-muted-foreground">Офферы на твоих условиях</p>
      {[...matches].reverse().map((m) => (
        <OfferCard key={m.company.id} company={m.company} terms={terms} fresh={m === lastMatch && phase !== 'done'} />
      ))}
    </div>
  )
}

function OfferCard({ company, terms, fresh }: { company: Company; terms: Terms; fresh: boolean }) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const [replies, setReplies] = useLocalState<Record<string, 'accepted' | 'declined'>>('jobs-reverse:replies', {})
  const reply = replies && typeof replies === 'object' ? replies[company.id] : undefined
  const text = offerText(company, terms)

  const answer = (status: 'accepted' | 'declined') => {
    setReplies((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), [company.id]: status }))
    toast(
      status === 'accepted'
        ? `«${company.name}» ждёт тебя на звонок на 10 минут. Звонок понарошку`
        : `«${company.name}» получила вежливый отказ. Понарошку, никто не обиделся`,
    )
  }

  useEffect(() => {
    if (!copied) return undefined
    const id = window.setTimeout(() => setCopied(null), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
      setCopied('ok')
      toast('Скопировано')
    } catch {
      setCopied('fail')
      toast('Браузер не дал скопировать, выдели текст вручную')
    }
  }

  return (
    <Card size="sm" className={cn(fresh && 'anim-pop ring-2 ring-primary')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span aria-hidden>{company.emoji}</span>
          <span className="min-w-0">{company.name}</span>
        </CardTitle>
        <CardDescription>Оффер понарошку</CardDescription>
        <CardAction>
          <Button size="sm" variant={copied === 'ok' ? 'secondary' : 'default'} onClick={copy} className="min-h-11">
            {copied === 'ok' ? <CheckIcon data-icon="inline-start" /> : <ClipboardCopyIcon data-icon="inline-start" />}
            {copied === 'ok' ? 'Готово' : 'Скопировать'}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="whitespace-pre-line rounded-xl bg-muted p-3 text-sm">{text}</p>
        {copied === 'fail' && <p className="text-xs text-destructive">Браузер не дал скопировать. Выдели текст и скопируй вручную.</p>}
        {reply === 'accepted' && (
          <Badge className="h-9 self-start px-3 text-sm">
            <PhoneCallIcon /> Принят · звонок понарошку
          </Badge>
        )}
        {reply === 'declined' && (
          <Badge variant="outline" className="h-9 self-start px-3 text-sm">
            Отказано вежливо
          </Badge>
        )}
        <div className="flex flex-wrap gap-2">
          {reply !== 'accepted' && (
            <Button size="sm" className="min-h-11" onClick={() => answer('accepted')}>
              <HeartIcon data-icon="inline-start" /> Принять оффер
            </Button>
          )}
          {reply !== 'declined' && (
            <Button size="sm" variant="outline" className="min-h-11" onClick={() => answer('declined')}>
              <XIcon data-icon="inline-start" /> Отказать
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const CONFETTI_COLORS = ['bg-primary', 'bg-accent', 'bg-chart-3', 'bg-chart-4', 'bg-ink']

function Confetti() {
  const [visible, setVisible] = useState(true)
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: (i * 37 + Math.random() * 20) % 100,
        delay: Math.random() * 0.35,
        duration: 1.3 + Math.random() * 0.9,
        drift: Math.round((Math.random() - 0.5) * 160),
        spin: Math.round(360 + Math.random() * 540) * (i % 2 ? 1 : -1),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    [],
  )

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(false), 2600)
    return () => window.clearTimeout(id)
  }, [])

  if (!visible) return null
  return (
    <div className="jobs-reverse-confetti" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className={cn('jobs-reverse-confetti-piece', p.color)}
          style={
            {
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--jobs-reverse-drift': `${p.drift}px`,
              '--jobs-reverse-spin': `${p.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
