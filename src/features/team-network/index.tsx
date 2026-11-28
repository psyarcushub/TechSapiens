import { useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import {
  BuildingIcon,
  CheckIcon,
  CoffeeIcon,
  CopyIcon,
  CreditCardIcon,
  DicesIcon,
  GlobeIcon,
  LinkIcon,
  ScaleIcon,
  SendIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { formatNumber } from '../../lib/format'
import { createRandom, demoPeople } from '../../data'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'

export const feature: FeatureManifest = {
  id: 'team-network',
  title: 'ЛинкедАут для команд',
  short: 'Для команд',
  icon: 'groups',
  kind: 'page',
  order: 150,
  component: TeamNetwork,
  authors: [],
}

type Format = 'internal' | 'external'

const FORMATS = [
  {
    id: 'internal' as Format,
    name: 'Кофе-слоты между отделами',
    desc: 'Бэкенд наконец знакомится с маркетингом. Раз в неделю барабаны сводят людей из разных отделов на 10 минут кофе.',
    Icon: CoffeeIcon,
  },
  {
    id: 'external' as Format,
    name: 'Знакомства с другими компаниями',
    desc: 'Ваши люди встречаются с коллегами по цеху из других компаний: обмен опытом без конференций за 80 тысяч.',
    Icon: GlobeIcon,
  },
]

// Условные демо-метрики, не настоящая статистика.
const METRICS: Record<Format, { links: number; weight: number; people: number; weeks: { w: string; n: number }[] }> = {
  internal: {
    links: 148,
    weight: 72,
    people: 64,
    weeks: [
      { w: '1 нед', n: 12 },
      { w: '2 нед', n: 21 },
      { w: '3 нед', n: 26 },
      { w: '4 нед', n: 31 },
      { w: '5 нед', n: 27 },
      { w: '6 нед', n: 31 },
    ],
  },
  external: {
    links: 63,
    weight: 81,
    people: 40,
    weeks: [
      { w: '1 нед', n: 4 },
      { w: '2 нед', n: 8 },
      { w: '3 нед', n: 9 },
      { w: '4 нед', n: 13 },
      { w: '5 нед', n: 14 },
      { w: '6 нед', n: 15 },
    ],
  },
}

const PAIRS: Record<Format, { a: string; b: string; why: string }[]> = {
  internal: [
    { a: 'Бэкенд', b: 'Поддержка', why: 'Поддержка знает, какие ошибки бесят клиентов. Бэкенд знает, как их чинить' },
    { a: 'Дизайн', b: 'Продажи', why: 'Продажи впервые увидели, что макет — это не «картинка»' },
    { a: 'Финансы', b: 'Маркетинг', why: 'Договорились о бюджете за кофе, а не за три созвона' },
  ],
  external: [
    { a: 'Ваш тимлид', b: 'Тимлид из финтеха', why: 'Обменялись шаблоном ретро и парой баек про релизы' },
    { a: 'Ваш аналитик', b: 'Аналитик из ритейла', why: 'Сравнили, у кого сезонность страшнее' },
    { a: 'Ваш HR', b: 'HR из геймдева', why: 'Поделились, как нанимать без слова «стратег»' },
  ],
}

const PLANS = [
  {
    id: 'team',
    name: 'Team',
    price: '9 900 ₽ в месяц',
    tagline: 'Для команды до 50 человек',
    perks: ['Кофе-слоты между отделами', 'Дашборд связей', 'Уточка для всей команды'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'от 49 900 ₽ в месяц',
    tagline: 'Для компаний, где люди не знают друг друга в лицо',
    perks: ['Всё из Team', 'Знакомства с другими компаниями', 'Отдельная золотая обезьянка'],
  },
]

const COFFEE_TOPICS = [
  'Что в работе соседа бесит больше всего и как это починить за неделю',
  'Один процесс, который можно удалить и никто не заметит',
  'Лучший и худший релиз в жизни, за 5 минут каждый',
  'Чему один может научить другого за одну кофе-паузу',
  'Какой чат можно закрыть навсегда',
]

interface CoffeePair {
  id: string
  a: string
  aRole: string
  b: string
  bRole: string
  topic: string
  sent: boolean
}

const TEAM_INVITE = 'https://linkedout.example/team/join/NE-STRATEGI'

function TeamNetwork() {
  const [format, setFormat] = useLocalState<string>('team-network:format', 'internal')
  const [plan, setPlan] = useLocalState<string>('team-network:plan', '')
  const [pairsRaw, setPairs] = useLocalState<CoffeePair[]>('team-network:pairs', [])
  const [spins, setSpins] = useLocalState<number>('team-network:spins', 0)
  const [invitedRaw, setInvited] = useLocalState<string[]>('team-network:invited', [])
  const [email, setEmail] = useState('')
  const [payingId, setPayingId] = useState<string | null>(null)
  const [company, setCompany] = useState('')
  const [done, setDone] = useState(false)
  const pairs = Array.isArray(pairsRaw) ? pairsRaw : []
  const invited = Array.isArray(invitedRaw) ? invitedRaw : []

  const makePair = () => {
    try {
      const n = (typeof spins === 'number' ? spins : 0) + 1
      const rnd = createRandom(`team-coffee-${n}`)
      const [p1, p2] = rnd.shuffle(demoPeople.filter((p) => p.role !== 'Инвестор'))
      if (!p1 || !p2) return
      const pair: CoffeePair = {
        id: `pair-${Date.now()}`,
        a: p1.name,
        aRole: p1.role,
        b: p2.name,
        bRole: p2.role,
        topic: rnd.pick(COFFEE_TOPICS) ?? 'Просто кофе',
        sent: false,
      }
      setSpins(n)
      setPairs((prev) => [pair, ...(Array.isArray(prev) ? prev : [])].slice(0, 6))
      toast(`Кофе-пара: ${p1.name} × ${p2.name}`)
    } catch {
      toast('Барабаны заело, попробуйте ещё раз')
    }
  }

  const sendPair = (id: string) => {
    setPairs((prev) => (Array.isArray(prev) ? prev.map((p) => (p.id === id ? { ...p, sent: true } : p)) : []))
    toast('Приглашение на кофе улетело понарошку. Уточка напомнит за 5 минут')
  }

  const copyInvite = () => {
    const ok = () => toast('Скопировано')
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(TEAM_INVITE).then(ok, () => toast('Скопировано (понарошку: браузер не дал доступ к буферу)'))
      } else {
        toast('Скопировано (понарошку: браузер не дал доступ к буферу)')
      }
    } catch {
      toast('Скопировано (понарошку: браузер не дал доступ к буферу)')
    }
  }

  const invite = () => {
    const v = email.trim()
    if (!v) return
    setInvited((prev) => [v, ...(Array.isArray(prev) ? prev : [])].slice(0, 20))
    setEmail('')
    toast(`Приглашение для «${v}» улетело понарошку: писем мы не рассылаем`)
  }

  const f: Format = format === 'external' ? 'external' : 'internal'
  const m = METRICS[f]
  const paying = PLANS.find((p) => p.id === payingId)
  const currentPlan = PLANS.find((p) => p.id === plan)

  const confirm = () => {
    if (!paying) return
    try {
      setPlan(paying.id)
      setDone(true)
      toast(`${paying.name} подключён понарошку. Списано 0 ₽`)
    } catch {
      setDone(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="poster flex flex-col gap-3 rounded-xl p-5">
        <p className="label-caps text-xs">Для команд · зачем это</p>
        <h2 className="text-2xl leading-tight lg:text-4xl">Сотрудники, которые знакомы не только по аватаркам в чате</h2>
        <p className="text-sm opacity-80">
          Сложно просить помощи у человека, которого знаешь только по аватарке. Барабаны сводят двух коллег на 10 минут
          кофе, и отделы перестают быть чужими.
        </p>
        {currentPlan ? (
          <Badge className="h-9 self-start px-3 text-sm">
            <CheckIcon /> Подключён {currentPlan.name}
          </Badge>
        ) : (
          <Badge variant="outline" className="h-9 self-start px-3 text-sm">
            Тариф не выбран
          </Badge>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl lg:text-4xl">Формат</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {FORMATS.map((x) => {
            const active = f === x.id
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => setFormat(x.id)}
                className="text-left"
                aria-pressed={active}
              >
                <Card className={cn('h-full', active && 'border-primary ring-2 ring-primary')}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <x.Icon className="size-5 text-primary" />
                      {x.name}
                    </CardTitle>
                    <CardDescription>{x.desc}</CardDescription>
                  </CardHeader>
                  {active && (
                    <CardContent>
                      <Badge>Выбрано</Badge>
                    </CardContent>
                  )}
                </Card>
              </button>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <p className="label-caps text-xs text-muted-foreground">Дашборд · демо-метрики</p>
          <h2 className="text-2xl lg:text-4xl">Что даёт за 6 недель</h2>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Card size="sm">
            <CardHeader>
              <LinkIcon className="size-5 text-primary" />
              <CardTitle className="text-2xl">{formatNumber(m.links)}</CardTitle>
              <CardDescription>новых связей</CardDescription>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <ScaleIcon className="size-5 text-primary" />
              <CardTitle className="text-2xl">{m.weight}%</CardTitle>
              <CardDescription>средний вес связи</CardDescription>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <UsersIcon className="size-5 text-primary" />
              <CardTitle className="text-2xl">{m.people}</CardTitle>
              <CardDescription>людей в слотах</CardDescription>
            </CardHeader>
          </Card>
        </div>
        <Card size="sm">
          <CardHeader>
            <CardTitle>Связи по неделям</CardTitle>
            <CardDescription>Средний вес: насколько людям было полезно поговорить, по их же оценкам</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={m.weeks} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="w" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Bar dataKey="n" radius={[6, 6, 0, 0]} fill="var(--primary)" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <Progress value={m.weight} />
            <p className="text-xs text-muted-foreground">Условные данные для демонстрации, не статистика реальных компаний.</p>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-2">
          {PAIRS[f].map((p) => (
            <Card key={p.why} size="sm">
              <CardHeader>
                <CardTitle className="text-base">
                  {p.a} × {p.b}
                </CardTitle>
                <CardDescription>{p.why}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <Alert>
        <UsersIcon />
        <AlertTitle>Батарейка работает и тут</AlertTitle>
        <AlertDescription>Даже по корпоративному тарифу сотрудника нельзя заспамить встречами. Социальная батарейка святое.</AlertDescription>
      </Alert>

      <section className="flex flex-col gap-3">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 1 · барабаны для команды</p>
          <h2 className="text-2xl lg:text-4xl">Кофе-пары</h2>
          <p className="text-sm text-muted-foreground">Жмите, и барабаны сведут двух коллег на 10 минут кофе с темой для разговора.</p>
        </div>
        <Button size="lg" className="self-start" onClick={makePair}>
          <DicesIcon data-icon="inline-start" /> Собрать кофе-пару
        </Button>
        {pairs.length === 0 && <p className="text-sm text-muted-foreground">Пар пока нет. Кофе стынет.</p>}
        {pairs.map((p, i) => (
          <Card key={p.id} size="sm" className={cn(i === 0 && 'anim-pop')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CoffeeIcon className="size-5 shrink-0 text-primary" />
                <span className="min-w-0">
                  {p.a} × {p.b}
                </span>
              </CardTitle>
              <CardDescription>
                {p.aRole} и {p.bRole} · тема: {p.topic}
              </CardDescription>
              <CardAction>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Убрать пару"
                  onClick={() => setPairs((prev) => (Array.isArray(prev) ? prev.filter((x) => x.id !== p.id) : []))}
                >
                  <Trash2Icon />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {p.sent ? (
                <Badge variant="secondary" className="h-9 px-3 text-sm">
                  <CheckIcon /> Кофе назначен понарошку
                </Badge>
              ) : (
                <Button className="min-h-11" onClick={() => sendPair(p.id)}>
                  <SendIcon data-icon="inline-start" /> Отправить на кофе
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        <p className="text-xs text-muted-foreground">Коллеги демонстрационные, приглашения на кофе никуда не уходят.</p>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 2 · приглашения</p>
          <h2 className="text-2xl lg:text-4xl">Позвать команду</h2>
        </div>
        <Card size="sm">
          <CardContent className="flex flex-col gap-3">
            <div className="truncate rounded-lg bg-muted px-3 py-2.5 font-mono text-sm">{TEAM_INVITE}</div>
            <Button variant="outline" className="min-h-11 self-start" onClick={copyInvite}>
              <CopyIcon data-icon="inline-start" /> Скопировать ссылку
            </Button>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tn-email">Почта или имя коллеги</Label>
              <div className="flex gap-2">
                <Input
                  id="tn-email"
                  className="h-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="gleb@example.com"
                />
                <Button className="min-h-11" disabled={!email.trim()} onClick={invite}>
                  <SendIcon data-icon="inline-start" /> Позвать
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Ссылка-заглушка, рассылки нет: приглашения хранятся только в этом браузере.</p>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 3 · управление</p>
          <h2 className="text-2xl lg:text-4xl">Управление коллегами</h2>
        </div>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UsersIcon className="size-5 text-primary" />
              Приглашённые коллеги
            </CardTitle>
            <CardDescription>
              {invited.length > 0
                ? `Позвано: ${invited.length}. Убрать можно в один тап.`
                : 'Пока никого. Позовите коллег выше, и они появятся здесь.'}
            </CardDescription>
          </CardHeader>
          {invited.length > 0 && (
            <CardContent>
              <ul className="flex flex-col divide-y divide-border">
                {invited.map((x, i) => (
                  <li key={`${x}-${i}`} className="flex min-h-12 items-center gap-2 py-1">
                    <Badge variant="outline" className="max-w-full min-w-0 flex-1 justify-start truncate">
                      {x} · письмо понарошку
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-11 shrink-0"
                      aria-label={`Убрать ${x}`}
                      onClick={() => {
                        setInvited((prev) => (Array.isArray(prev) ? prev.filter((_, j) => j !== i) : []))
                        toast(`«${x}» убран(а) из команды`)
                      }}
                    >
                      <Trash2Icon />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
        <h3 className="pt-2 text-xl">Тарифы</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {PLANS.map((p) => {
            const active = plan === p.id
            return (
              <Card key={p.id} className={cn(active && 'border-primary ring-2 ring-primary')}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <BuildingIcon className="size-5 text-primary" /> {p.name}
                    {active && <Badge>Подключён</Badge>}
                  </CardTitle>
                  <CardDescription>{p.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <p className="text-2xl font-semibold">{p.price}</p>
                  <ul className="flex flex-col gap-1.5">
                    {p.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2 text-sm">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full"
                    variant={active ? 'outline' : 'default'}
                    disabled={active}
                    onClick={() => {
                      setPayingId(p.id)
                      setDone(false)
                    }}
                  >
                    {active ? 'Уже подключён' : 'Подключить понарошку'}
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">Демо-оплата: деньги не списываются, карта не нужна.</p>
      </section>

      <Dialog open={!!paying} onOpenChange={(o) => !o && setPayingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{done ? `${paying?.name ?? 'Тариф'} подключён` : `Подключить ${paying?.name ?? ''}`}</DialogTitle>
            <DialogDescription>
              {done
                ? 'Готово! Это демо-оплата понарошку: ни рубля не списано, а обезьянка уже разминает руку.'
                : `${paying?.price ?? ''}. Оплата понарошку: деньги не спишутся, данные никуда не отправятся.`}
            </DialogDescription>
          </DialogHeader>
          {!done && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tn-company">Название компании</Label>
              <Input
                id="tn-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="ООО «Не стратеги»"
              />
            </div>
          )}
          <DialogFooter>
            {done ? (
              <Button onClick={() => setPayingId(null)}>Отлично</Button>
            ) : (
              <Button onClick={confirm}>
                <CreditCardIcon data-icon="inline-start" /> Оплатить понарошку
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toaster position="top-center" />
    </div>
  )
}
