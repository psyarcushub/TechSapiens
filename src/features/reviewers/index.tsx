import { useState } from 'react'
import { Toaster, toast } from 'sonner'
import {
  AwardIcon,
  BellRingIcon,
  CheckIcon,
  CoinsIcon,
  CrownIcon,
  FlameIcon,
  MegaphoneIcon,
  PenLineIcon,
  ShieldCheckIcon,
  Trash2Icon,
  TrendingUpIcon,
  UserPlusIcon,
} from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export const feature: FeatureManifest = {
  id: 'reviewers',
  title: 'Те, кто тебя продаёт',
  short: 'Хвалители',
  icon: 'campaign',
  kind: 'page',
  order: 120,
  component: Reviewers,
  authors: [],
}

interface Waiting {
  id: string
  name: string
  role: string
  project: string
  days: number
}

interface SavedReview {
  text: string
  tags: string[]
  at: number
}

const WAITING: Waiting[] = [
  { id: 'vasya', name: 'Вася Пчёлкин', role: 'Фронтенд', project: 'вместе тушили прод в пятницу', days: 3 },
  { id: 'nino', name: 'Нино Бериташвили', role: 'Продакт', project: 'запускали лендинг за выходные', days: 2 },
  { id: 'oleg', name: 'Олег Тарасов', role: 'Дизайнер', project: 'спорили про отступы и оба были правы', days: 5 },
  { id: 'sveta', name: 'Света Григорьева', role: 'Аналитик', project: 'считали юнит-экономику на салфетке', days: 1 },
  { id: 'timur', name: 'Тимур Алиев', role: 'Девопс', project: 'он поднял сервер в 3 ночи', days: 4 },
]

const TAGS = ['Держит слово', 'Спасает дедлайны', 'Объясняет просто', 'Не стратег']

const KARMA_PER_REVIEW = 10
const KARMA: [string, string, string] = ['карма', 'кармы', 'кармы']
const REVIEWS: [string, string, string] = ['отзыв', 'отзыва', 'отзывов']
const DAYS: [string, string, string] = ['день', 'дня', 'дней']

const DEMO_PROMOTED = [
  { who: 'Аня Смирнова', what: 'получила знакомство с CTO финтеха', when: 'в понедельник' },
  { who: 'Глеб Соколов', what: 'попал в слот к инвестору из Уфы', when: 'в среду' },
]

const MOTIVATION = [
  { Icon: CoinsIcon, title: `+${KARMA_PER_REVIEW} кармы за отзыв`, text: 'Карма — демо-валюта биржи кармы. Трать её на интро, которые не купишь деньгами.' },
  { Icon: ShieldCheckIcon, title: 'Бейдж «Честный свидетель»', text: 'За первый отзыв. Значит, ты видел человека в деле, а не только в сторис.' },
  { Icon: CrownIcon, title: 'Бейдж «Кингмейкер»', text: 'За три отзыва. Ты официально делаешь людям карьеру, не вставая с дивана.' },
  { Icon: BellRingIcon, title: '«Твой отзыв сработал»', text: 'Придёт уведомление, когда твои слова помогут кому-то получить знакомство.' },
]

function dayKey(ts: number) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

function initials(name: string) {
  return name
    .split(' ')
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
}

function say(text: string) {
  toast(text, { toasterId: 'reviewers' })
}

function cleanCustom(list: unknown): Waiting[] {
  if (!Array.isArray(list)) return []
  return list.filter(
    (w): w is Waiting =>
      !!w && typeof w === 'object' && typeof (w as Waiting).id === 'string' && typeof (w as Waiting).name === 'string',
  )
}

function Reviewers() {
  const [reviews, setReviews] = useLocalState<Record<string, SavedReview>>('reviewers:reviews', {})
  const [karma, setKarma] = useLocalState<number>('reviewers:karma', 0)
  const [, setExchangeBalance] = useLocalState<number>('karma-exchange:balance', 100)
  const [customRaw, setCustom] = useLocalState<Waiting[]>('reviewers:custom', [])
  const custom = cleanCustom(customRaw)
  const [newName, setNewName] = useState('')
  const [newProject, setNewProject] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [error, setError] = useState('')
  const [lastWorked, setLastWorked] = useState<string | null>(null)

  const saved = reviews && typeof reviews === 'object' ? reviews : {}
  const all: Waiting[] = [...custom, ...WAITING]
  const doneIds = Object.keys(saved).filter((id) => all.some((w) => w.id === id))
  const count = doneIds.length
  const safeKarma = typeof karma === 'number' && Number.isFinite(karma) ? karma : 0
  const pending = all.filter((w) => !saved[w.id])
  const longest = [...pending].sort((a, b) => b.days - a.days)[0]
  const vasya = pending.find((w) => w.id === 'vasya')
  const duckTarget = vasya ?? longest
  const current = all.find((w) => w.id === openId)

  // серия: сколько дней подряд (по сегодня или вчера) были отзывы
  const days = new Set(Object.values(saved).map((r) => dayKey(r?.at ?? 0)))
  let streak = 0
  const now = Date.now()
  const startOffset = days.has(dayKey(now)) ? 0 : 1
  for (let i = startOffset; i < 60; i++) {
    if (days.has(dayKey(now - i * 86400000))) streak++
    else break
  }

  const open = (id: string) => {
    setOpenId(id)
    setText('')
    setTags([])
    setError('')
  }

  const submit = () => {
    if (!current) return
    const t = text.trim()
    if (t.length < 10) {
      setError('Хотя бы 10 знаков: что человек реально сделал?')
      return
    }
    try {
      setReviews((r) => ({ ...(r && typeof r === 'object' ? r : {}), [current.id]: { text: t, tags, at: Date.now() } }))
      setKarma((k) => (typeof k === 'number' && Number.isFinite(k) ? k : 0) + KARMA_PER_REVIEW)
      setExchangeBalance((b) => (typeof b === 'number' && Number.isFinite(b) ? b : 100) + KARMA_PER_REVIEW)
      setLastWorked(current.name)
    } catch {
      setError('Не сохранилось, попробуй ещё раз')
      return
    }
    setOpenId(null)
    say(`Отзыв о человеке ${current.name} сохранён, +${KARMA_PER_REVIEW} кармы`)
  }

  const addColleague = () => {
    const name = newName.trim().slice(0, 40)
    if (name.length < 2) {
      say('Впиши имя коллеги, хотя бы две буквы')
      return
    }
    if (all.some((w) => w.name.toLowerCase() === name.toLowerCase())) {
      say(`${name} уже в списке`)
      return
    }
    const project = newProject.trim().slice(0, 80) || 'делали что-то вместе'
    setCustom((prev) => [{ id: `c${Date.now()}`, name, role: 'Коллега', project, days: 0 }, ...cleanCustom(prev)])
    setNewName('')
    setNewProject('')
    say(`${name} добавлен(а): теперь можно написать отзыв`)
  }

  const removeReview = (w: Waiting) => {
    setReviews((r) => {
      const next = { ...(r && typeof r === 'object' ? r : {}) }
      delete next[w.id]
      return next
    })
    setKarma((k) => Math.max(0, (typeof k === 'number' && Number.isFinite(k) ? k : 0) - KARMA_PER_REVIEW))
    setExchangeBalance((b) => Math.max(0, (typeof b === 'number' && Number.isFinite(b) ? b : 100) - KARMA_PER_REVIEW))
    if (lastWorked === w.name) setLastWorked(null)
    say(`Отзыв о человеке ${w.name} удалён, карма вернулась на биржу`)
  }

  const removeColleague = (w: Waiting) => {
    if (saved[w.id]) removeReview(w)
    setCustom((prev) => cleanCustom(prev).filter((x) => x.id !== w.id))
    say(`${w.name} убран(а) из списка`)
  }

  const badges = [
    { id: 'witness', label: 'Честный свидетель', Icon: ShieldCheckIcon, got: count >= 1, need: 1 },
    { id: 'kingmaker', label: 'Кингмейкер', Icon: CrownIcon, got: count >= 3, need: 3 },
  ]

  return (
    <div className="flex flex-col gap-6">
      <Toaster id="reviewers" position="top-center" />
      <section className="poster flex flex-col gap-4 rounded-xl p-5">
        <HeroSvg />
        <p className="label-caps text-xs">Хвалители</p>
        <h2 className="text-2xl leading-tight lg:text-4xl">О тебе пишут другие. А ты пишешь о них.</h2>
        <p className="text-sm opacity-80">
          Профиль здесь собирают отзывы. Хороший отзыв о коллеге — это мегафон с его именем, а не с твоим.
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge>
            <CoinsIcon /> {countLabel(safeKarma, KARMA)}
          </Badge>
          <Badge variant="outline">{countLabel(count, REVIEWS)}</Badge>
          <Badge variant="outline">
            <FlameIcon /> серия {countLabel(streak, DAYS)}
          </Badge>
        </div>
      </section>

      {/* 1. Те, кто тебя продаёт */}
      <section className="flex flex-col gap-3">
        <StepHead n={1} label="Те, кто тебя продаёт" title="Коллеги, которые за тебя ручаются" />
        <p className="text-sm text-muted-foreground">Они пишут о тебе. Ответь тем же: честный отзыв о каждом.</p>
        {all.map((w) => {
          const done = saved[w.id]
          const isCustom = custom.some((c) => c.id === w.id)
          return (
            <Card key={w.id} size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Avatar className="ring-2 ring-primary">
                    <AvatarFallback>{initials(w.name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0">
                    <span className="block truncate">{w.name}</span>
                    <span className="block text-xs font-light text-muted-foreground">{w.role}</span>
                  </span>
                </CardTitle>
                <CardAction>
                  {done ? (
                    <Badge variant="secondary">
                      <CheckIcon /> Готово
                    </Badge>
                  ) : (
                    <Button size="sm" onClick={() => open(w.id)}>
                      <PenLineIcon data-icon="inline-start" />
                      Написать
                    </Button>
                  )}
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  {done
                    ? `«${done.text}»`
                    : w.days > 0
                      ? `Вы ${w.project}. Ждёт ${countLabel(w.days, DAYS)}.`
                      : `Вы ${w.project}. Добавлен(а) сегодня.`}
                </p>
                {(done || isCustom) && (
                  <div className="flex flex-wrap gap-2">
                    {done && (
                      <Button size="sm" variant="ghost" className="min-h-11" onClick={() => removeReview(w)}>
                        <Trash2Icon data-icon="inline-start" />
                        Удалить отзыв
                      </Button>
                    )}
                    {isCustom && (
                      <Button size="sm" variant="ghost" className="min-h-11" onClick={() => removeColleague(w)}>
                        <Trash2Icon data-icon="inline-start" />
                        Убрать из списка
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
        {pending.length === 0 && (
          <p className="text-sm text-muted-foreground">Все отзывы написаны. Ты легенда, уточка спокойна.</p>
        )}
      </section>

      {/* 2. Просьбы об отзыве */}
      <StepHead n={2} label="Просьбы об отзыве" title="Кто ждёт твоих слов" />

      {duckTarget && (
        <Alert>
          <span className="home-mascot text-xl leading-none" aria-hidden>
            🦆
          </span>
          <AlertTitle>Кря! Напоминание от уточки</AlertTitle>
          <AlertDescription>
            <span>
              {duckTarget.name.split(' ')[0]} ждёт твой отзыв уже {countLabel(duckTarget.days, DAYS)}.
            </span>
            <Button size="sm" className="mt-2" onClick={() => open(duckTarget.id)}>
              Написать сейчас
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {lastWorked && (
        <Alert className="anim-pop border-primary">
          <BellRingIcon className="text-primary" />
          <AlertTitle>Твой отзыв сработал!</AlertTitle>
          <AlertDescription>
            {lastWorked.split(' ')[0]} получил знакомство в слотах — отчасти благодаря тебе. +{KARMA_PER_REVIEW} кармы
            уже на бирже. (Уведомление понарошку.)
          </AlertDescription>
        </Alert>
      )}

      <section className="flex flex-col gap-3">
        <p className="label-caps text-sm text-muted-foreground">Зачем писать о других</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {MOTIVATION.map((m) => (
            <Card key={m.title} size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <m.Icon className="size-5" />
                  </span>
                  {m.title}
                </CardTitle>
                <CardDescription>{m.text}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="label-caps text-sm text-muted-foreground">Твои бейджи</p>
        <div className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <Badge key={b.id} variant={b.got ? 'default' : 'outline'} className="h-9 px-3 text-sm">
              <b.Icon /> {b.label}
              {!b.got && ` · ${Math.min(count, b.need)}/${b.need}`}
            </Badge>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUpIcon className="size-5 text-primary" />
            Кого ты продвинул за неделю
          </CardTitle>
          <CardDescription>Еженедельная лента: куда долетел твой мегафон</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y divide-border">
            {all.filter((w) => saved[w.id]).map((w) => (
              <li key={w.id} className="flex items-start gap-2 py-2 text-sm">
                <MegaphoneIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="font-semibold">{w.name}</span> — твой отзыв в профиле, его уже читают в слотах
                </span>
              </li>
            ))}
            {DEMO_PROMOTED.map((p) => (
              <li key={p.who} className="flex items-start gap-2 py-2 text-sm">
                <AwardIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="font-semibold">{p.who}</span> {p.what} {p.when}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Лента собрана из демо-данных.</p>
        </CardContent>
      </Card>

      {/* 3. Управление коллегами */}
      <section className="flex flex-col gap-3">
        <StepHead n={3} label="Управление коллегами" title="Кто в твоём списке" />
        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlusIcon className="size-5 text-primary" />
              Добавить коллегу
            </CardTitle>
            <CardDescription>С кем было общее дело, но его нет в списке. Хранится в этом браузере.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reviewers-new-name">Имя</Label>
              <Input
                id="reviewers-new-name"
                value={newName}
                maxLength={40}
                placeholder="Например: Дато Кобахидзе"
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reviewers-new-project">Что делали вместе</Label>
              <Input
                id="reviewers-new-project"
                value={newProject}
                maxLength={80}
                placeholder="Например: чинили оплату в ночь перед демо"
                onChange={(e) => setNewProject(e.target.value)}
              />
            </div>
            <Button className="min-h-11 self-start" onClick={addColleague}>
              <UserPlusIcon data-icon="inline-start" />
              Добавить
            </Button>
          </CardContent>
        </Card>
        {custom.length > 0 && (
          <ul className="flex flex-col divide-y divide-border rounded-xl border border-border px-3">
            {custom.map((w) => (
              <li key={w.id} className="flex min-h-12 items-center gap-2 py-1">
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-semibold">{w.name}</span> · {w.project}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-11 shrink-0"
                  onClick={() => removeColleague(w)}
                  aria-label={`Убрать из списка: ${w.name}`}
                >
                  <Trash2Icon />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Добавленных тобой коллег можно убрать отсюда или из карточки выше. Демо-коллег убрать нельзя: они слишком хорошо
          о тебе пишут.
        </p>
      </section>

      <Dialog open={!!current} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Отзыв: {current?.name ?? 'коллега'}</DialogTitle>
            <DialogDescription>Только то, что видел сам. Без «стратегического визионера».</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Label htmlFor="reviewers-text">Что человек реально сделал?</Label>
            <Textarea
              id="reviewers-text"
              value={text}
              maxLength={280}
              placeholder="Например: за ночь переписал оплату и ничего не сломал"
              onChange={(e) => {
                setText(e.target.value)
                setError('')
              }}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Label>Коротко</Label>
            <ToggleGroup
              type="multiple"
              variant="outline"
              value={tags}
              onValueChange={(v) => setTags(Array.isArray(v) ? v : [])}
              className="flex flex-wrap"
            >
              {TAGS.map((t) => (
                <ToggleGroupItem key={t} value={t}>
                  {t}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <DialogFooter>
            <Button size="lg" onClick={submit}>
              Отправить и получить +{KARMA_PER_REVIEW} кармы
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Подпись шага страницы. */
function StepHead({ n, label, title }: { n: number; label: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="label-caps flex items-center gap-2 text-xs text-primary">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
          {n}
        </span>
        {label}
      </p>
      <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>
    </div>
  )
}

function HeroSvg() {
  return (
    <svg viewBox="0 0 320 170" className="h-auto w-full" role="img" aria-label="Человечек кричит в мегафон чужое имя">
      {/* облачко с именем */}
      <rect x="150" y="14" width="160" height="56" rx="28" className="fill-primary" />
      <path d="M170 66 L160 84 L188 68 Z" className="fill-primary" />
      <text x="230" y="40" textAnchor="middle" fontSize="18" fontWeight="600" fill="#fff">
        ВАСЯ — ТОП!
      </text>
      <text x="230" y="59" textAnchor="middle" fontSize="11" fill="#fff" opacity="0.85">
        проверено лично
      </text>
      {/* звуковые волны */}
      <path d="M146 104 q10 -12 0 -24" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M156 112 q18 -20 0 -40" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.45" />
      {/* человечек */}
      <circle cx="58" cy="62" r="16" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="64" cy="60" r="2" fill="currentColor" />
      <path d="M58 78 L58 124" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 124 L42 158 M58 124 L74 158" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 92 L92 96" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 92 L40 110" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      {/* мегафон */}
      <path d="M88 86 L136 68 L136 124 L88 106 Z" className="fill-chart-2" />
      <rect x="80" y="86" width="12" height="20" rx="3" className="fill-primary" />
      <path d="M96 106 L100 122" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
