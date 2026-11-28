import { useState } from 'react'
import { CoinsIcon, HandHeartIcon, PlusIcon, ShoppingBagIcon, CheckIcon } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const feature: FeatureManifest = {
  id: 'karma-exchange',
  title: 'Биржа кармы',
  short: 'Карма',
  icon: 'currency_exchange',
  kind: 'page',
  order: 150,
  component: KarmaExchange,
  authors: [],
}

interface Offer {
  id: string
  who: string
  text: string
  price: number
  mine?: boolean
}

interface LogItem {
  id: string
  text: string
  delta: number
}

const KARMA: [string, string, string] = ['карма', 'кармы', 'кармы']

const DEMO_OFFERS: Offer[] = [
  { id: 'o1', who: 'Нино', text: 'Познакомлю с CTO финтеха', price: 15 },
  { id: 'o2', who: 'Максим', text: 'Сведу с юристом, который читает договор до конца', price: 20 },
  { id: 'o3', who: 'Гиорги', text: 'Представлю ангелу из Тбилиси, она любит хинкали и B2B', price: 40 },
  { id: 'o4', who: 'Аня', text: 'Познакомлю с дизайнером, который не скажет «давайте добавим градиент»', price: 10 },
  { id: 'o5', who: 'Дэн', text: 'Интро к рекрутеру, который отвечает на сообщения', price: 25 },
]

const HELP_REWARD = 5

function KarmaExchange() {
  const [balance, setBalance] = useLocalState<number>('karma-exchange:balance', 100)
  const [mine, setMine] = useLocalState<Offer[]>('karma-exchange:mine', [])
  const [bought, setBought] = useLocalState<string[]>('karma-exchange:bought', [])
  const [log, setLog] = useLocalState<LogItem[]>('karma-exchange:log', [])
  const [soldRaw, setSold] = useLocalState<string[]>('karma-exchange:sold', [])
  const [text, setText] = useState('')
  const [price, setPrice] = useState('15')
  const [helped, setHelped] = useState('')

  const safeBalance = typeof balance === 'number' && Number.isFinite(balance) ? balance : 100
  const offers = [...(Array.isArray(mine) ? mine : []), ...DEMO_OFFERS]
  const boughtList = Array.isArray(bought) ? bought : []
  const logList = Array.isArray(log) ? log : []
  const sold = Array.isArray(soldRaw) ? soldRaw : []

  const addLog = (t: string, delta: number) =>
    setLog((l) => [{ id: `${Date.now()}-${Math.random()}`, text: t, delta }, ...(Array.isArray(l) ? l : [])].slice(0, 8))

  const buy = (o: Offer) => {
    if (boughtList.includes(o.id)) return
    if (safeBalance < o.price) {
      toast(`Не хватает ${o.price - safeBalance} кармы. Помоги кому-нибудь`)
      return
    }
    setBalance(safeBalance - o.price)
    setBought((b) => [...(Array.isArray(b) ? b : []), o.id])
    addLog(`Купил: ${o.text}`, -o.price)
    toast(`−${o.price} кармы. ${o.who} уже пишет интро (понарошку)`)
  }

  const sell = (o: Offer) => {
    if (sold.includes(o.id)) return
    const buyer = ['Нино', 'Максим', 'Аня', 'Гиорги', 'Дэн'][o.text.length % 5] ?? 'Кто-то'
    setBalance(safeBalance + o.price)
    setSold((s) => [...(Array.isArray(s) ? s : []), o.id])
    addLog(`${buyer} купил твоё: ${o.text}`, o.price)
    toast(`+${o.price} кармы! ${buyer} купил твоё предложение (покупатель понарошку)`)
  }

  const withdraw = (o: Offer) => {
    setMine((m) => (Array.isArray(m) ? m.filter((x) => x.id !== o.id) : []))
    toast('Предложение снято с биржи')
  }

  const publish = () => {
    const t = text.trim()
    const p = Math.max(1, Math.min(999, Math.round(Number(price) || 0)))
    if (!t) return
    setMine((m) => [{ id: `my-${Date.now()}`, who: 'Ты', text: t, price: p, mine: true }, ...(Array.isArray(m) ? m : [])])
    setText('')
    addLog(`Выставил: ${t}`, 0)
    toast('Выставлено на биржу. Ждём покупателя')
  }

  const markHelped = () => {
    const name = helped.trim() || 'незнакомцу'
    setBalance(safeBalance + HELP_REWARD)
    addLog(`Помог человеку: ${name}`, HELP_REWARD)
    setHelped('')
    toast(`+${HELP_REWARD} кармы за помощь`)
  }

  const myOffers = offers.filter((o) => o.mine)
  const marketOffers = offers.filter((o) => !o.mine)

  const renderOffer = (o: Offer) => {
    const isBought = boughtList.includes(o.id)
    const cant = safeBalance < o.price
    return (
      <Card key={o.id} size="sm">
        <CardHeader>
          <p className="label-caps text-xs text-muted-foreground">{o.who}</p>
          <CardTitle className="text-base">
            {o.text} — {countLabel(o.price, KARMA)}
          </CardTitle>
          {o.mine && (
            <CardDescription>
              {sold.includes(o.id) ? 'Продано! Карма уже на балансе.' : 'Твоё предложение. Ждём покупателя, понарошку.'}
            </CardDescription>
          )}
          {!o.mine && (
            <CardAction>
              <Button
                variant={isBought ? 'secondary' : cant ? 'outline' : 'default'}
                disabled={isBought}
                onClick={() => buy(o)}
                aria-label={`Купить за ${o.price}`}
              >
                {isBought ? <CheckIcon data-icon="inline-start" /> : <ShoppingBagIcon data-icon="inline-start" />}
                {isBought ? 'Куплено' : o.price}
              </Button>
            </CardAction>
          )}
        </CardHeader>
        {o.mine && !sold.includes(o.id) && (
          <CardContent className="flex flex-wrap gap-2">
            <Button size="sm" className="min-h-11" onClick={() => sell(o)}>
              <CoinsIcon data-icon="inline-start" /> Найти покупателя
            </Button>
            <Button size="sm" variant="ghost" className="min-h-11" onClick={() => withdraw(o)}>
              Снять
            </Button>
          </CardContent>
        )}
        {!o.mine && !isBought && cant && (
          <CardContent>
            <p className="text-sm text-muted-foreground">Не хватает кармы. Помоги кому-нибудь.</p>
          </CardContent>
        )}
        {isBought && (
          <CardContent>
            <p className="text-sm text-muted-foreground">{o.who} уже пишет интро. Это демо, письмо никуда не ушло.</p>
          </CardContent>
        )}
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <StepHeading n={1} caps="Что такое карма" title="Карма — валюта помощи" />
        <Card size="sm">
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              Помог человеку — получил карму. Нужно знакомство — потратил карму. Деньги здесь не ходят: карму нельзя купить,
              только заработать делом.
            </p>
            <ul className="flex flex-col gap-1 text-muted-foreground">
              <li>• +{HELP_REWARD} за каждую помощь</li>
              <li>• + цена своего предложения, когда его купят</li>
              <li>• − цена чужого интро, когда покупаешь</li>
            </ul>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <StepHeading n={2} caps="Твой баланс" title="Сколько у тебя кармы" />
        <div className="poster flex flex-col gap-2 rounded-sheet p-6">
          <p className="label-caps text-xs">Твой баланс</p>
          <p className="flex items-center gap-2 text-5xl font-semibold">
            <CoinsIcon className="size-10 text-primary" />
            {safeBalance}
          </p>
          <p className="text-white/85">{countLabel(safeBalance, KARMA)} · демо-валюта без денег</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <StepHeading n={3} caps="Как заработать" title="Помоги или предложи своё" />
        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HandHeartIcon className="size-5 text-primary" />
              Помог человеку
            </CardTitle>
            <CardDescription>Каждая помощь даёт +{HELP_REWARD} кармы. Проверяем на честном слове, понарошку.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor="karma-helped">Кому помог</Label>
            <Input id="karma-helped" className="h-11" value={helped} onChange={(e) => setHelped(e.target.value)} placeholder="Например, Нино с питчем" />
            <Button onClick={markHelped}>
              <CheckIcon data-icon="inline-start" />
              Отметить «помог человеку»
            </Button>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PlusIcon className="size-5 text-primary" />
              Выставить своё
            </CardTitle>
            <CardDescription>Что ты можешь дать: интро, совет, ревью питча.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor="karma-offer">Предложение</Label>
            <Input id="karma-offer" className="h-11" value={text} onChange={(e) => setText(e.target.value)} placeholder="Познакомлю с продактом из Батуми" />
            <Label htmlFor="karma-price">Цена в карме</Label>
            <Input id="karma-price" className="h-11" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
            <Button variant="outline" onClick={publish} disabled={!text.trim()}>
              Выставить на биржу
            </Button>
          </CardContent>
        </Card>

        {myOffers.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="label-caps text-xs text-muted-foreground">Твои предложения на бирже</p>
            {myOffers.map(renderOffer)}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <StepHeading n={4} caps="На что потратить" title="Предложения" />
        {marketOffers.map(renderOffer)}
      </section>

      <section className="flex flex-col gap-2">
        <StepHeading n={5} caps="История" title="Куда ушла и откуда пришла карма" />
        {logList.length === 0 ? (
          <p className="text-sm text-muted-foreground">Пока пусто. Помоги кому-нибудь или купи интро, и здесь появится запись.</p>
        ) : (
          logList.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm">
              <span className="min-w-0">{l.text}</span>
              {l.delta !== 0 && (
                <Badge variant={l.delta > 0 ? 'default' : 'outline'}>
                  {l.delta > 0 ? '+' : ''}
                  {l.delta}
                </Badge>
              )}
            </div>
          ))
        )}
      </section>

      <p className="text-center text-xs text-muted-foreground">Демо-валюта без денег. Карму нельзя купить, вывести или обменять на лари.</p>
      <Toaster position="top-center" />
    </div>
  )
}

function StepHeading({ n, caps, title }: { n: number; caps: string; title: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="label-caps text-xs text-muted-foreground">{caps}</p>
        <h2 className="text-2xl leading-tight lg:text-3xl">{title}</h2>
      </div>
    </div>
  )
}
