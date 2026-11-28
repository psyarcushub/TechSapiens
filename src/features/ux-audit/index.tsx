import { useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import { ClipboardCheckIcon, PartyPopperIcon, RefreshCwIcon, RotateCcwIcon, UsersIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useFeatures } from '../../app/features-context'
import { hashString } from '../../data/random'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

export const feature: FeatureManifest = {
  id: 'ux-audit',
  title: 'UX-аудит',
  short: 'Аудит',
  icon: 'fact_check',
  kind: 'page',
  order: 900,
  component: UxAudit,
  authors: ['Daniel'],
}

const METRICS = [
  { name: 'Ясность', fix: 'один заголовок и одно главное действие' },
  { name: 'Скорость', fix: 'убрали лишний шаг до результата' },
  { name: 'Контраст', fix: 'акцент мягче, текст темнее' },
  { name: 'Доступность', fix: 'подписи для экранного диктора' },
  { name: 'Радость', fix: 'добавили шутку и зверя' },
  { name: 'Простота', fix: 'спрятали второстепенное ниже' },
  { name: 'Нажатие', fix: 'зоны нажатия не меньше 44 px' },
  { name: 'Тексты', fix: 'короче и без слова «синергия»' },
  { name: 'Доверие', fix: 'подписали, что работает понарошку' },
  { name: 'Логика', fix: 'порядок блоков как в жизни' },
]

const FIRST = ['Нино', 'Максим', 'Аня', 'Гиорги', 'Дэн', 'Лейла', 'Тамар', 'Илья', 'Сандро', 'Вера']
const ROLES = ['фаундер', 'продакт', 'рекрутер', 'бэкендер', 'дизайнер']
const PAINS = [
  'Не понял, куда жать первым делом',
  'Долго грузится смысл',
  'Розовый режет глаза в метро',
  'Мелкий текст, очки остались дома',
  'Не смешно, а я пришёл за обезьянкой',
  'Слишком много кнопок',
  'Промахиваюсь пальцем',
  'Тексты длиннее моего резюме',
  'Не понял, это настоящее или демо',
  'Блоки в странном порядке',
]

interface LogItem {
  id: string
  text: string
}

type Scores = Record<string, number[]>

function initialFor(screenId: string): number[] {
  return METRICS.map((m) => 4 + (hashString(`${screenId}:${m.name}`) % 5))
}

function UxAudit() {
  const { pages } = useFeatures()
  const screens = pages.map((p) => ({ id: p.id, title: p.title }))
  const [saved, setSaved] = useLocalState<Scores>('ux-audit:scores', {})
  const [log, setLog] = useLocalState<LogItem[]>('ux-audit:log', [])
  const [round, setRound] = useLocalState<number>('ux-audit:round', 0)
  const [lastRaw, setLast] = useLocalState<{ round: number; before: number; after: number; fixes: number; top: string } | null>(
    'ux-audit:last',
    null,
  )
  const [celebrate, setCelebrate] = useState(false)
  const last = lastRaw && typeof lastRaw === 'object' && typeof lastRaw.after === 'number' ? lastRaw : null

  const scoreOf = (id: string): number[] => {
    const s = saved?.[id]
    return Array.isArray(s) && s.length === METRICS.length ? s : initialFor(id)
  }

  const all = screens.flatMap((s) => scoreOf(s.id))
  const avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0
  const allDone = all.length > 0 && all.every((v) => v >= 10)
  const logList = Array.isArray(log) ? log : []
  // Важность проблемы: чем ниже средняя оценка метрики, тем она важнее.
  const metricAvg = METRICS.map((_, i) => {
    const vals = screens.map((s) => scoreOf(s.id)[i] ?? 0)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 10
  })
  const rowAvg = (id: string) => {
    const r = scoreOf(id)
    return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 10
  }
  const screensByImportance = [...screens].sort((a, b) => rowAvg(a.id) - rowAvg(b.id))
  const weakLeft = all.filter((v) => v < 10).length

  const personas = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => {
        const h = hashString(`persona-${i}`)
        return {
          id: i,
          name: FIRST[i % FIRST.length] ?? 'Гость',
          role: ROLES[Math.floor(i / FIRST.length) % ROLES.length] ?? 'человек',
          age: 22 + (h % 25),
          pain: PAINS[h % PAINS.length] ?? '',
          metric: h % METRICS.length,
        }
      }),
    [],
  )
  const personasByImportance = [...personas].sort((a, b) => (metricAvg[a.metric] ?? 10) - (metricAvg[b.metric] ?? 10))

  const iterate = () => {
    try {
      const next: Scores = {}
      const lines: string[] = []
      for (const s of screens) {
        const cur = [...scoreOf(s.id)]
        const weak = cur
          .map((v, i) => ({ v, i }))
          .filter((x) => x.v < 10)
          .sort((a, b) => a.v - b.v)
          .slice(0, 3)
        for (const w of weak) {
          const nv = Math.min(10, w.v + 2)
          cur[w.i] = nv
          lines.push(`${s.title}: ${METRICS[w.i]?.name} ${w.v}→${nv}, ${METRICS[w.i]?.fix}`)
        }
        next[s.id] = cur
      }
      const r = (typeof round === 'number' ? round : 0) + 1
      setSaved((prev) => ({ ...(prev ?? {}), ...next }))
      setRound(r)
      const entries = lines.length
        ? lines.map((t, k) => ({ id: `${r}-${k}`, text: `Итерация ${r}. ${t}` }))
        : [{ id: `${r}-0`, text: `Итерация ${r}. Улучшать нечего, пользователи плачут от счастья` }]
      setLog((l) => [...entries, ...(Array.isArray(l) ? l : [])].slice(0, 60))
      const nextAll = screens.flatMap((s) => next[s.id] ?? scoreOf(s.id))
      const after = nextAll.length ? nextAll.reduce((a, b) => a + b, 0) / nextAll.length : 0
      setLast({ round: r, before: avg, after, fixes: lines.length, top: lines[0] ?? 'Улучшать нечего' })
      const done = screens.length > 0 && screens.every((s) => (next[s.id] ?? []).every((v) => v >= 10))
      if (done) {
        setCelebrate(true)
        confetti({ particleCount: 160, spread: 90, origin: { y: 0.7 } })
      }
    } catch (e) {
      console.warn(e)
    }
  }

  const reset = () => {
    setSaved({})
    setLog([])
    setRound(0)
    setLast(null)
    setCelebrate(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <StepTitle
        n={1}
        caps="Цель аудита"
        title="Довести каждый экран до 10 из 10"
        text="50 вымышленных людей из ЦА оценивают все экраны по 10 метрикам. Ищем, где больнее всего, чиним и смотрим итог."
      />

      <StepTitle
        n={2}
        caps="Найденные проблемы"
        title="Сначала самое важное"
        text="Экраны и жалобы отсортированы по важности: выше те, где оценки ниже."
      />
      <section className="flex flex-col gap-3">
        <h3 className="text-xl leading-tight">Оценки по экранам</h3>
        <p className="text-sm text-muted-foreground">Шкала 0–10. Таблицу можно листать вбок.</p>
        <div className="overflow-x-auto rounded-xl ring-1 ring-border">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="bg-muted">
                <th className="sticky left-0 bg-muted p-2 text-left font-semibold">Экран</th>
                {METRICS.map((m) => (
                  <th key={m.name} className="p-2 text-center text-xs font-semibold">{m.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {screensByImportance.map((s) => {
                const row = scoreOf(s.id)
                return (
                  <tr key={s.id} className="border-t border-border">
                    <th scope="row" className="sticky left-0 max-w-32 bg-card p-2 text-left font-semibold">{s.title}</th>
                    {row.map((v, i) => (
                      <td key={i} className="p-1 text-center">
                        <span
                          className={cn(
                            'inline-flex size-8 items-center justify-center rounded-full tabular-nums',
                            v >= 10 ? 'bg-primary text-primary-foreground' : v >= 7 ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-foreground',
                          )}
                        >
                          {v}
                        </span>
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 text-xl leading-tight">
          <UsersIcon className="size-6 text-primary" />
          50 тестировщиков
        </h3>
        <p className="text-sm text-muted-foreground">Вымышленные персоны из ЦА: фаундеры, продакты, рекрутеры, разработчики и дизайнеры.</p>
        <ScrollArea className="h-80 rounded-xl ring-1 ring-border">
          <ul className="grid gap-2 p-3 sm:grid-cols-2">
            {personasByImportance.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 rounded-xl bg-muted p-3">
                <span className="text-sm font-semibold">
                  {p.name}, {p.role}, {p.age}
                </span>
                <span className="text-sm">«{p.pain}»</span>
                <Badge variant="outline" className="self-start">{METRICS[p.metric]?.name}</Badge>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </section>

      <StepTitle
        n={3}
        caps="Исправления"
        title="Чиним по три слабые метрики за раз"
        text="Каждая итерация поднимает самые низкие оценки на каждом экране и пишет, что именно поправили."
      />
      <section className="poster flex flex-col gap-3 rounded-sheet p-6">
        <p className="label-caps text-xs">50 человек из ЦА · оценки понарошку</p>
        <p className="text-5xl font-semibold">{avg.toFixed(1)}<span className="text-2xl text-white/70"> / 10</span></p>
        <Progress value={avg * 10} />
        <p className="text-white/85">
          {countLabel(screens.length, ['экран', 'экрана', 'экранов'])} × 10 метрик · {countLabel(typeof round === 'number' ? round : 0, ['итерация', 'итерации', 'итераций'])}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" onClick={iterate} disabled={allDone}>
            <RefreshCwIcon data-icon="inline-start" />
            Итерация
          </Button>
          <Button size="lg" variant="outline" onClick={reset}>
            <RotateCcwIcon data-icon="inline-start" />
            Сначала
          </Button>
        </div>
      </section>

      {last && (
        <Alert key={last.round} className="anim-pop">
          <ClipboardCheckIcon />
          <AlertTitle>
            Итерация {last.round}: {last.before.toFixed(1)} → {last.after.toFixed(1)}
          </AlertTitle>
          <AlertDescription>
            {last.fixes > 0
              ? `Исправлено ${countLabel(last.fixes, ['метрика', 'метрики', 'метрик'])}. Например: ${last.top}.`
              : 'Улучшать нечего, пользователи плачут от счастья.'}{' '}
            Аудит понарошку: оценки ставят вымышленные персоны.
          </AlertDescription>
        </Alert>
      )}

      {logList.length > 0 && (
        <section className="flex flex-col gap-2">
          <p className="label-caps text-xs text-muted-foreground">Лог улучшений</p>
          <ScrollArea className="h-56 rounded-xl ring-1 ring-border">
            <ul className="flex flex-col divide-y divide-border p-3 text-sm">
              {logList.map((l) => (
                <li key={l.id} className="py-2">{l.text}</li>
              ))}
            </ul>
          </ScrollArea>
        </section>
      )}

      <StepTitle
        n={4}
        caps="Итог"
        title={allDone ? 'Все экраны на 10 из 10' : `Сейчас ${avg.toFixed(1)} из 10`}
        text={
          allDone
            ? 'Аудит закрыт. Оценки понарошку, но порядок блоков теперь как в жизни.'
            : `Ещё ${countLabel(weakLeft, ['оценка', 'оценки', 'оценок'])} ниже 10. Жми «Итерация» в шаге 3.`
        }
      />
      {allDone && (
        <Card className={cn('border-primary text-center', celebrate && 'anim-pop')}>
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2 text-xl">
              <PartyPopperIcon className="size-6 text-primary" />
              Салют! Все метрики 10 из 10
            </CardTitle>
            <CardDescription>🎆 🎇 🎆 Все 50 человек довольны. Даже тот, кто пришёл ругаться.</CardDescription>
          </CardHeader>
          <CardContent className="items-center">
            <Button variant="secondary" onClick={() => confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } })}>
              Ещё салют
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function StepTitle({ n, caps, title, text }: { n: number; caps: string; title: string; text: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="label-caps text-xs text-muted-foreground">{caps}</p>
        <h2 className="text-2xl leading-tight lg:text-3xl">{title}</h2>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  )
}
