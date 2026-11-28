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
  tagline: string
  perks: string[]
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Бесплатно',
    emoji: '🐒',
    price: '0 ₽',
    tagline: 'Обычная обезьянка, обычная какашка, вполне рабочие знакомства',
    perks: ['1 прокрутка барабанов в день', 'Профиль из отзывов', 'Уточка напоминает о важном'],
  },
  {
    id: 'banana',
    name: 'Банан+',
    emoji: '🍌',
    price: '299 ₽ в месяц',
    tagline: 'Для тех, кому одного человека в день мало',
    perks: ['2 прокрутки в день', 'Золотая обезьянка 🐵✨', 'Приоритет у уточки: крякает тебе первой'],
  },
  {
    id: 'company',
    name: 'Для компаний',
    emoji: '🏢',
    price: '4 990 ₽ в месяц',
    tagline: 'Нанимайте по отзывам, а не по слову «стратег» в резюме',
    perks: ['Собеседование сразу с несколькими кандидатами', 'Поиск в Работе наоборот', 'Всё из Банан+ для всей команды'],
  },
]

function Pricing() {
  const [plan, setPlan] = useLocalState<string>('pricing:plan', 'free')
  const [payingId, setPayingId] = useState<string | null>(null)
  const [card, setCard] = useState('')
  const [done, setDone] = useState(false)

  const currentPlan = PLANS.find((p) => p.id === plan) ?? PLANS[0]
  const paying = PLANS.find((p) => p.id === payingId)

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

      <div className="grid gap-3 lg:grid-cols-3">
        {PLANS.map((p) => {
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

      <Alert>
        <ScaleIcon />
        <AlertTitle>Честное правило</AlertTitle>
        <AlertDescription>
          Отзывы купить нельзя ни за какие деньги. Ни за 299 ₽, ни за 4 990 ₽, ни за золотую обезьянку.
        </AlertDescription>
      </Alert>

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
