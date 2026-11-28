import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Toaster, toast } from 'sonner'
import { CheckIcon, MicIcon, SendIcon, SparklesIcon, UserPlusIcon, XIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { GOALS, NET_PEOPLE, SKILLS, VIBES, explain, weightOf, type Goal, type Me, type NetPerson, type Weight } from './data'

export const feature: FeatureManifest = {
  id: 'network',
  title: 'Сеть с весами',
  short: 'Сеть',
  icon: 'hub',
  kind: 'page',
  order: 11,
  component: NetworkPage,
  authors: ['Syuzana', 'Eugene U.'],
}

interface VoiceProfile {
  text: string
  goal: string
  vibe: string
  skills: string[]
}

interface NeedCan {
  need: string
  can: string
}

const EMPTY_VOICE: VoiceProfile = { text: '', goal: '', vibe: '', skills: [] }
const EMPTY_NC: NeedCan = { need: '', can: '' }

const WEIGHT_PARTS = [
  { max: 40, title: 'Общие отзывы', text: 'Люди, с которыми вы оба реально работали, написали о каждом из вас.' },
  { max: 35, title: 'Нужно и могу', text: 'Он умеет то, что тебе нужно, а ты то, что нужно ему.' },
  { max: 25, title: 'Вайб', text: 'Тот же вайб или дополняющий: из рассказа голосом или фильтра.' },
]
const ALL = 'all'
const TOASTER = 'network'

function say(text: string) {
  toast(text, { toasterId: TOASTER })
}

function isGoal(v: unknown): v is Goal {
  return v === 'work' || v === 'leisure' || v === 'dating'
}

interface Scored {
  person: NetPerson
  w: Weight
}

function NetworkPage() {
  const [voiceRaw] = useLocalState<VoiceProfile>('voice-story:profile', EMPTY_VOICE)
  const [ncRaw] = useLocalState<NeedCan>('home:need-can', EMPTY_NC)
  const [goalRaw, setGoal] = useLocalState<string>('network:goal', '')
  const [linksRaw, setLinks] = useLocalState<string[]>('network:links', [])
  const [vibeRaw, setVibe] = useLocalState<string>('network:vibe', ALL)
  const [skillsRaw, setSkills] = useLocalState<string[]>('network:skills', [])
  // Открытая карточка живёт до перезагрузки: шторка не должна сама выпрыгивать при входе
  const [openRaw, setOpen] = useState<string>('')
  const [params, setParams] = useSearchParams()
  const vibe = typeof vibeRaw === 'string' && (vibeRaw === ALL || VIBES.includes(vibeRaw)) ? vibeRaw : ALL
  const skills = Array.isArray(skillsRaw) ? skillsRaw.filter((s): s is string => typeof s === 'string' && SKILLS.includes(s)) : []
  const openPerson = NET_PEOPLE.find((p) => p.id === openRaw) ?? null

  // Переход с витрины главной: /f/network?p=nino сразу открывает карточку человека
  const fromLink = params.get('p') ?? ''
  useEffect(() => {
    if (!fromLink) return
    if (NET_PEOPLE.some((p) => p.id === fromLink)) setOpen(fromLink)
    try {
      const next = new URLSearchParams(params)
      next.delete('p')
      setParams(next, { replace: true })
    } catch {
      // адрес не обязательно чистить
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromLink])

  const voice: VoiceProfile = {
    text: typeof voiceRaw?.text === 'string' ? voiceRaw.text : '',
    goal: typeof voiceRaw?.goal === 'string' ? voiceRaw.goal : '',
    vibe: typeof voiceRaw?.vibe === 'string' ? voiceRaw.vibe : '',
    skills: Array.isArray(voiceRaw?.skills) ? voiceRaw.skills.filter((s): s is string => typeof s === 'string') : [],
  }
  const hasVoice = voice.vibe !== '' || voice.skills.length > 0
  const goal: Goal = isGoal(goalRaw) ? goalRaw : isGoal(voice.goal) ? voice.goal : 'work'
  const links = Array.isArray(linksRaw) ? linksRaw.filter((x): x is string => typeof x === 'string') : []

  const me: Me = {
    need: typeof ncRaw?.need === 'string' ? ncRaw.need : '',
    can: typeof ncRaw?.can === 'string' ? ncRaw.can : '',
    vibe: voice.vibe || (vibe !== ALL ? vibe : ''),
    skills: voice.skills,
  }

  const scored: Scored[] = useMemo(
    () =>
      NET_PEOPLE.filter((p) => p.goals.includes(goal))
        .map((person) => ({ person, w: weightOf(person, me) }))
        .sort((a, b) => b.w.total - a.w.total),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goal, me.need, me.can, me.vibe, me.skills.join('|')],
  )

  const top = scored.slice(0, 3)
  const filtered = scored.filter(
    (s) => (vibe === ALL || s.person.vibe === vibe) && skills.every((sk) => s.person.skills.includes(sk)),
  )

  const toggleLink = (id: string) => {
    const name = NET_PEOPLE.find((p) => p.id === id)?.name ?? 'Человек'
    const was = links.includes(id)
    setLinks((prev) => {
      const list = Array.isArray(prev) ? prev : []
      return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    })
    say(was ? `${name} больше не в связях` : `${name} в связях. Хранится в этом браузере`)
  }

  const pickGoal = (v: string) => {
    if (!isGoal(v)) return
    setGoal(v)
    say(`Ищем: ${GOALS.find((g) => g.id === v)?.label.toLowerCase() ?? v}`)
  }

  const openScored = openPerson ? { person: openPerson, w: weightOf(openPerson, me) } : null

  return (
    <div className="flex flex-col gap-6">
      <Toaster id={TOASTER} position="top-center" />
      <section className="flex flex-col gap-2" aria-label="Цель">
        <p className="label-caps text-xs text-primary">Шаг 1 · кого ищем</p>
        <ToggleGroup
          type="single"
          variant="outline"
          value={goal}
          onValueChange={pickGoal}
          className="w-full"
        >
          {GOALS.map((g) => (
            <ToggleGroupItem key={g.id} value={g.id} className="min-h-11 flex-1">
              {g.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>

      <section className="flex flex-col gap-3" aria-label="Фильтры">
        <div className="flex flex-col gap-1.5">
          <p className="label-caps text-xs text-muted-foreground">Вайб</p>
          <Select value={vibe} onValueChange={(v) => setVibe(v)}>
            <SelectTrigger className="min-h-11 w-full">
              <SelectValue placeholder="Любой вайб" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Любой вайб</SelectItem>
              {VIBES.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="label-caps text-xs text-muted-foreground">Умения</p>
          <ToggleGroup
            type="multiple"
            variant="outline"
            value={skills}
            onValueChange={(v) => setSkills(Array.isArray(v) ? v : [])}
            className="flex w-full flex-wrap justify-start gap-2"
          >
            {SKILLS.map((s) => (
              <ToggleGroupItem key={s} value={s} className="min-h-11 rounded-full px-3">
                {s}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {(vibe !== ALL || skills.length > 0) && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              setVibe(ALL)
              setSkills([])
            }}
          >
            <XIcon data-icon="inline-start" />
            Сбросить фильтры
          </Button>
        )}
      </section>

      {hasVoice ? (
        <p className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
          Подбор учитывает твой рассказ голосом: вайб «{voice.vibe || 'не понят'}»
          {voice.skills.length > 0 ? `, умения: ${voice.skills.join(', ')}` : ''}.
        </p>
      ) : (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-base">Подбор пока вслепую</CardTitle>
            <CardDescription>Расскажи о себе голосом 30 секунд, и веса станут точнее. Анкет не будет.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="self-start">
              <Link to="/f/voice-story">
                <MicIcon data-icon="inline-start" />
                Расскажи голосом
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {top.length > 0 && (
        <section className="poster flex flex-col gap-4 rounded-sheet p-5" aria-label="Рекомендуем">
          <p className="label-caps text-xs">Шаг 2 · рекомендуем</p>
          <h2 className="text-2xl leading-tight">Топ-3 под твою цель</h2>
          {top.map(({ person, w }, i) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setOpen(person.id)}
              className="flex flex-col gap-2 rounded-xl bg-ink-2 p-4 text-left text-on-ink transition-transform active:scale-[0.99]"
              aria-label={`${person.name}: открыть карточку`}
            >
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold opacity-70">#{i + 1}</span>
                <Avatar className="ring-2 ring-primary">
                  <AvatarFallback className="text-xl">{person.emoji}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{person.name}</p>
                  <p className="truncate text-sm opacity-80">{person.vibe}</p>
                </div>
                <span className="text-2xl font-semibold tabular-nums">{w.total}</span>
              </div>
              <p className="flex gap-2 text-sm opacity-90">
                <SparklesIcon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {explain(person, w, me)}
              </p>
            </button>
          ))}
        </section>
      )}

      <NodeMap
        people={filtered.slice(0, 8)}
        links={links}
        selected={openPerson?.id ?? ''}
        onPick={(id) => setOpen(id)}
      />

      <section className="flex flex-col gap-3" aria-label="Люди">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-lg font-semibold">{countLabel(filtered.length, ['человек', 'человека', 'человек'])}</p>
          <p className="text-sm text-muted-foreground">в связях: {links.length}</p>
        </div>
        {filtered.length === 0 && (
          <p className="rounded-xl bg-muted p-4 text-base">
            Таких пока нет. Ослабь фильтры: идеальных людей не бывает, бывают хорошие отзывы.
          </p>
        )}
        {filtered.map(({ person, w }) => {
          const linked = links.includes(person.id)
          return (
            <Card key={person.id} size="sm">
              <CardContent className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(person.id)}
                  className="flex min-h-11 items-center gap-3 text-left"
                  aria-label={`${person.name}: открыть карточку`}
                >
                  <Avatar size="lg" className="ring-2 ring-primary">
                    <AvatarFallback className="text-2xl">{person.emoji}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {person.name}, {person.role}
                    </p>
                    <p className="text-sm text-muted-foreground">{person.vibe}</p>
                  </div>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {person.skills.map((s) => (
                    <Badge key={s} variant="outline">
                      {s}
                    </Badge>
                  ))}
                  <Badge variant="secondary">нужно: {person.needs.join(', ').toLowerCase()}</Badge>
                </div>
                <p className="text-sm">«{person.quote}»</p>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Вес связи</span>
                    <span className="font-semibold tabular-nums">{w.total} / 100</span>
                  </div>
                  <Progress value={w.total} aria-label={`Вес связи ${w.total} из 100`} />
                  <p className="text-xs text-muted-foreground">
                    отзывы {w.reviews}/40 · нужно-могу {w.needCan}/35 · вайб {w.vibe}/25
                  </p>
                </div>
                <Button
                  variant={linked ? 'secondary' : 'default'}
                  className="min-h-11"
                  onClick={() => toggleLink(person.id)}
                  aria-pressed={linked}
                >
                  {linked ? <CheckIcon data-icon="inline-start" /> : <UserPlusIcon data-icon="inline-start" />}
                  {linked ? 'В связях' : 'Добавить связь'}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </section>

      <section className="flex flex-col gap-3" aria-label="Как считается вес">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 4 · откуда цифры</p>
          <h2 className="text-2xl leading-tight">Как считается вес связи</h2>
        </div>
        <ul className="flex flex-col gap-2">
          {WEIGHT_PARTS.map((w) => (
            <li key={w.title} className="flex items-start gap-3 rounded-xl bg-muted p-3">
              <span className="min-w-14 shrink-0 text-xl font-semibold tabular-nums text-primary">до {w.max}</span>
              <span className="text-sm">
                <span className="font-semibold">{w.title}.</span> {w.text}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Люди вымышленные, связи хранятся только в этом браузере. Вес: общие отзывы до 40, совпадение «нужно / могу» до
          35, вайб до 25.
        </p>
      </section>

      <Sheet open={!!openScored} onOpenChange={(o) => !o && setOpen('')}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-sheet">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-3 text-xl">
              <span className="text-3xl" aria-hidden>
                {openScored?.person.emoji}
              </span>
              {openScored ? `${openScored.person.name}, ${openScored.person.role}` : 'Человек'}
            </SheetTitle>
            <SheetDescription>{openScored?.person.vibe}</SheetDescription>
          </SheetHeader>
          {openScored && (
            <div className="flex flex-col gap-3 px-4 pb-6">
              <p className="text-base">«{openScored.person.quote}»</p>
              <div className="flex flex-wrap gap-1.5">
                {openScored.person.skills.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
                <Badge variant="secondary">нужно: {openScored.person.needs.join(', ').toLowerCase()}</Badge>
              </div>
              <p className="flex gap-2 rounded-xl bg-muted p-3 text-sm">
                <SparklesIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {explain(openScored.person, openScored.w, me)}
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Вес связи</span>
                <span className="font-semibold tabular-nums">{openScored.w.total} / 100</span>
              </div>
              <Progress value={openScored.w.total} aria-label={`Вес связи ${openScored.w.total} из 100`} />
              <Button
                size="lg"
                variant={links.includes(openScored.person.id) ? 'secondary' : 'default'}
                onClick={() => toggleLink(openScored.person.id)}
                aria-pressed={links.includes(openScored.person.id)}
              >
                {links.includes(openScored.person.id) ? <CheckIcon data-icon="inline-start" /> : <UserPlusIcon data-icon="inline-start" />}
                {links.includes(openScored.person.id) ? 'В связях' : 'Добавить связь'}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => say(`Один смысл для ${openScored.person.name} отправлен понарошку. Настоящих сообщений нет`)}
              >
                <SendIcon data-icon="inline-start" />
                Написать один смысл
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

/** Карта связей: ты в центре, вокруг люди под цель. Узел нажимается и открывает карточку. */
function NodeMap({
  people,
  links,
  selected,
  onPick,
}: {
  people: Scored[]
  links: string[]
  selected: string
  onPick: (id: string) => void
}) {
  const W = 320
  const H = 240
  const cx = W / 2
  const cy = H / 2
  const R = 92
  const nodes = people.map((s, i) => {
    const a = (i / Math.max(1, people.length)) * Math.PI * 2 - Math.PI / 2
    return { ...s, x: cx + Math.cos(a) * R * 1.35, y: cy + Math.sin(a) * R }
  })
  return (
    <section className="flex flex-col gap-2" aria-label="Карта связей">
      <p className="label-caps text-xs text-primary">Шаг 3 · карта связей с весами · нажми на узел</p>
      <div className="rounded-xl bg-muted p-2">
        {nodes.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">Под эти фильтры узлов нет. Ослабь фильтры.</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group" aria-label="Ты и люди вокруг">
            {nodes.map((n) => {
              const linked = links.includes(n.person.id)
              return (
                <line
                  key={`l-${n.person.id}`}
                  x1={cx}
                  y1={cy}
                  x2={n.x}
                  y2={n.y}
                  className={linked ? 'stroke-primary' : 'stroke-muted-foreground'}
                  strokeWidth={linked ? 1 + n.w.total / 25 : 1}
                  strokeDasharray={linked ? undefined : '4 5'}
                  opacity={linked ? 0.9 : 0.5}
                />
              )
            })}
            <circle cx={cx} cy={cy} r={22} className="fill-primary" />
            <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="600" className="fill-primary-foreground">
              Ты
            </text>
            {nodes.map((n) => {
              const linked = links.includes(n.person.id)
              const on = selected === n.person.id
              return (
                <g
                  key={n.person.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${n.person.name}, вес ${n.w.total}: открыть карточку`}
                  className="cursor-pointer outline-none"
                  onClick={() => onPick(n.person.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onPick(n.person.id)
                    }
                  }}
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={21}
                    className={cn('fill-card', linked || on ? 'stroke-primary' : 'stroke-border')}
                    strokeWidth={on ? 4 : linked ? 3 : 1.5}
                  />
                  <text x={n.x} y={n.y - 2} textAnchor="middle" dominantBaseline="central" fontSize="18">
                    {n.person.emoji}
                  </text>
                  <text x={n.x} y={n.y + 15} textAnchor="middle" fontSize="9" fontWeight="600" className="fill-foreground">
                    {n.w.total}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Сплошная розовая линия — уже в связях, толщина — вес связи.</p>
    </section>
  )
}
