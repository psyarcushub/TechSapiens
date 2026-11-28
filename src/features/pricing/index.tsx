import { useState } from 'react'
import { BadgeCheckIcon, CheckIcon, CreditCardIcon, ScaleIcon } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

export const feature: FeatureManifest = {
  id: 'pricing',
  title: 'Тарифы',
  short: 'Тарифы',
  icon: 'payments',
  kind: 'page',
  order: 800,
  component: Pricing,
  authors: [],
}

interface Plan {
  id: string
  name: string
  emoji: string
  price: string
  /** Цена числом, чтобы тарифы шли от бесплатного к дорогому. */
  priceNum: number
  tagline: string
  perks: string[]
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Бесплатно',
    emoji: '🐒',
    price: '0 ₽',
    priceNum: 0,
    tagline: 'Обычная обезьянка, обычная какашка, вполне рабочие знакомства',
    perks: ['1 прокрутка барабанов в день', 'Профиль из отзывов', 'Уточка напоминает о важном'],
  },
  {
    id: 'banana',
    name: 'Банан+',
    emoji: '🍌',
    price: '299 ₽ в месяц',
    priceNum: 299,
    tagline: 'Для тех, кому одного человека в день мало',
    perks: ['2 прокрутки в день', 'Золотая обезьянка 🐵✨', 'Приоритет у уточки: крякает тебе первой'],
  },
  {
    id: 'company',
    name: 'Для компаний',
    emoji: '🏢',
    price: '4 990 ₽ в месяц',
    priceNum: 4990,
    tagline: 'Нанимайте по отзывам, а не по слову «стратег» в резюме',
    perks: ['Собеседование сразу с несколькими кандидатами', 'Поиск в Работе наоборот', 'Всё из Банан+ для всей команды'],
  },
]

const COMPARE_ROWS: { label: string; values: Record<string, string> }[] = [
  { label: 'Прокрутки барабанов', values: { free: '1 в день', banana: '2 в день', company: '2 в день на каждого' } },
  { label: 'Профиль из отзывов', values: { free: 'да', banana: 'да', company: 'да' } },
  { label: 'Уточка-напоминалка', values: { free: 'да', banana: 'крякает первой', company: 'крякает первой' } },
  { label: 'Золотая обезьянка', values: { free: '—', banana: 'да', company: 'да' } },
  { label: 'Поиск в Работе наоборот', values: { free: '—', banana: '—', company: 'да' } },
  { label: 'Собеседование сразу с несколькими', values: { free: '—', banana: '—', company: 'да' } },
  { label: 'Купить отзывы', values: { free: 'нельзя', banana: 'нельзя', company: 'нельзя' } },
]

const FAQ = [
  { q: 'Деньги правда спишутся?', a: 'Нет. Оплата понарошку: карта никуда не уходит, списывается 0 ₽, даже если очень хочется заплатить.' },
  { q: 'Можно ли вернуться на бесплатный?', a: 'Да, в любой момент. Обезьянка не обидится, у неё и так полно работы.' },
  { q: 'Банан+ сделает мой профиль лучше?', a: 'Нет. Профиль собирают отзывы людей, с которыми ты работал, а их не купить ни за какие бананы.' },
  { q: 'Зачем компании платный тариф?', a: 'Чтобы искать людей в Работе наоборот и звать нескольких кандидатов на один звонок на 10 минут вместо пяти этапов.' },
  { q: 'Что будет, если не нажимать кнопки каждый день?', a: 'Ничего страшного. Уточка напомнит, а прокрутки не копятся: вчерашний человек уже нашёл, с кем поговорить.' },
]

function SectionTitle({ caps, title }: { caps: string; title: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="label-caps text-xs text-muted-foreground">{caps}</p>
      <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>
    </div>
  )
}

function Pricing() {
  const [plan, setPlan] = useLocalState<string>('pricing:plan', 'free')
  const [payingId, setPayingId] = useState<string | null>(null)
  const [card, setCard] = useState('')
  const [done, setDone] = useState(false)

  const currentPlan = PLANS.find((p) => p.id === plan) ?? PLANS[0]
  const paying = PLANS.find((p) => p.id === payingId)
  const sortedPlans = [...PLANS].sort((a, b) => a.priceNum - b.priceNum)
  const paidPlans = sortedPlans.filter((p) => p.priceNum > 0)

  const startPay = (id: string) => {
    setPayingId(id)
    setCard('')
    setDone(false)
  }

  const confirm = () => {
    if (!paying) return
    try {
      setPlan(paying.id)
      setDone(true)
      toast(`План «${paying.name}» твой. Оплата понарошку, списано 0 ₽`)
    } catch {
      setDone(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="poster flex flex-col gap-3 rounded-xl p-5">
        <p className="label-caps text-xs">Тарифы ЛинкедАута</p>
        <h2 className="text-2xl leading-tight lg:text-4xl">Платишь за прокрутки, а не за репутацию</h2>
        {currentPlan && (
          <Badge className="h-9 self-start px-3 text-sm">
            <BadgeCheckIcon /> Твой план: {currentPlan.emoji} {currentPlan.name}
          </Badge>
        )}
      </section>

      <SectionTitle caps="От бесплатного к дорогому" title="Тарифы" />
      <div className="grid gap-3 lg:grid-cols-3">
        {sortedPlans.map((p) => {
          const active = currentPlan?.id === p.id
          return (
            <Card key={p.id} className={cn(active && 'border-primary ring-2 ring-primary')}>
              <CardHeader>
                <div className="text-5xl leading-none" aria-hidden>
                  {p.emoji}
                </div>
                <CardTitle className="flex flex-wrap items-center gap-2 text-xl">
                  {p.name}
                  {active && <Badge>Текущий</Badge>}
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
              <CardFooter className="flex flex-col items-stretch gap-1.5">
                <Button
                  className="w-full"
                  variant={active ? 'outline' : 'default'}
                  disabled={active}
                  onClick={() => startPay(p.id)}
                >
                  {active ? 'Уже твой' : p.id === 'free' ? 'Вернуться на бесплатный' : 'Оформить'}
                </Button>
                {!active && p.id !== 'free' && (
                  <p className="text-center text-xs text-muted-foreground">Демо-оплата без денег</p>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle caps="Сравнение" title="Что входит в каждый тариф" />
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[340px] text-left text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="p-2 font-semibold">Что</th>
                {sortedPlans.map((p) => (
                  <th key={p.id} className={cn('p-2 font-semibold', currentPlan?.id === p.id && 'text-primary')}>
                    {p.emoji} {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label}>
                  <td className="p-2">{row.label}</td>
                  {sortedPlans.map((p) => (
                    <td key={p.id} className="p-2 text-muted-foreground">
                      {row.values[p.id] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="p-2 font-semibold">Цена</td>
                {sortedPlans.map((p) => (
                  <td key={p.id} className="p-2 font-semibold">
                    {p.price}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle caps="Демо-оплата без денег" title="Попробуй оплатить понарошку" />
        <Card size="sm">
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Выбери тариф, введи любой номер карты и нажми «Оплатить понарошку». Списано будет 0 ₽, карта никуда не уходит.
            </p>
            <div className="flex flex-wrap gap-2">
              {paidPlans.map((p) => (
                <Button
                  key={p.id}
                  variant={currentPlan?.id === p.id ? 'outline' : 'default'}
                  disabled={currentPlan?.id === p.id}
                  className="min-h-11"
                  onClick={() => startPay(p.id)}
                >
                  <CreditCardIcon data-icon="inline-start" />
                  {p.emoji} {p.name}
                </Button>
              ))}
            </div>
            <Badge variant="outline" className="self-start">
              оплата понарошку
            </Badge>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle caps="Частые вопросы" title="FAQ" />
      <Alert>
        <ScaleIcon />
        <AlertTitle>Честное правило</AlertTitle>
        <AlertDescription>
          Отзывы купить нельзя ни за какие деньги. Ни за 299 ₽, ни за 4 990 ₽, ни за золотую обезьянку.
        </AlertDescription>
      </Alert>
        <Accordion type="single" collapsible>
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`q${i}`}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent>{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <Dialog open={!!paying} onOpenChange={(o) => !o && setPayingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {paying?.emoji} {paying?.name ?? 'Тариф'}
            </DialogTitle>
            <DialogDescription>Оплата понарошку: деньги не списываются, карта никуда не уходит.</DialogDescription>
          </DialogHeader>
          {done ? (
            <div className="anim-pop flex flex-col items-center gap-2 py-4 text-center">
              <div className="text-5xl" aria-hidden>
                🎉
              </div>
              <p className="text-lg font-semibold">Готово, план «{paying?.name}» твой</p>
              <p className="text-sm text-muted-foreground">Списано 0 ₽. Обезьянка уже разминает руку.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm">
                К оплате: <span className="font-semibold">{paying?.price}</span>{' '}
                <span className="text-muted-foreground">(на самом деле 0 ₽)</span>
              </p>
              <Label htmlFor="pricing-card">Номер карты (можно любой, это игра)</Label>
              <Input
                id="pricing-card"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0000 0000 0000 0000"
                value={card}
                maxLength={19}
                onChange={(e) => setCard(e.target.value.replace(/[^\d ]/g, ''))}
              />
              <p className="label-caps text-xs text-muted-foreground">оплата понарошку</p>
            </div>
          )}
          <DialogFooter>
            {done ? (
              <Button size="lg" onClick={() => setPayingId(null)}>
                Отлично
              </Button>
            ) : (
              <Button size="lg" onClick={confirm}>
                <CreditCardIcon data-icon="inline-start" />
                Оплатить понарошку
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toaster position="top-center" />
    </div>
  )
}
