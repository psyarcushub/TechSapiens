import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { BotIcon, HeartIcon, MapPinIcon, RotateCcwIcon, SearchIcon, UsersIcon, XIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { MATCH_PEOPLE } from './data'
import type { MatchPerson } from './data'

export const feature: FeatureManifest = {
  id: 'agent-matches',
  title: 'С кем дружить',
  short: 'Знакомства',
  icon: 'group_add',
  kind: 'page',
  order: 50,
  component: AgentMatches,
  authors: ['Dima E.'],
}

type Choice = 'friend' | 'skip'

const MATCH_FORMS: [string, string, string] = ['мэтч', 'мэтча', 'мэтчей']
const FRIEND_FORMS: [string, string, string] = ['общий знакомый', 'общих знакомых', 'общих знакомых']
const SWIPE_LIMIT = 90

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function AgentMatches() {
  const screen = product.screens.find((s) => s.id === 'agent-matches')
  const blocks = screen?.blocks ?? []
  const introBlocks = blocks.filter((b) => b.kind === 'intro')
  const restBlocks = blocks.filter((b) => b.kind !== 'intro')

  return (
    <div className="flex flex-col gap-8">
      {introBlocks.length > 0 && <ScreenBlocks blocks={introBlocks} screenId="agent-matches" />}
      <MatchDeck />
      {restBlocks.length > 0 && <ScreenBlocks blocks={restBlocks} screenId="agent-matches-rest" />}
    </div>
  )
}

function MatchDeck() {
  const [choices, setChoices, resetChoices] = useLocalState<Record<string, Choice>>('agent-matches:choices', {})
  const [dx, setDx] = useState(0)
  const [leaving, setLeaving] = useState<Choice | null>(null)
  const start = useRef<{ x: number; id: number } | null>(null)

  const people = MATCH_PEOPLE
  const queue = people.filter((p) => !choices[p.id])
  const current: MatchPerson | undefined = queue[0]
  const next: MatchPerson | undefined = queue[1]
  const friends = people.filter((p) => choices[p.id] === 'friend')
  const done = people.length - queue.length

  const decide = (choice: Choice) => {
    if (!current || leaving) return
    const id = current.id
    setLeaving(choice)
    setDx(choice === 'friend' ? 420 : -420)
    window.setTimeout(() => {
      setChoices((c) => ({ ...c, [id]: choice }))
      setLeaving(null)
      setDx(0)
    }, 220)
  }

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leaving) return
    start.current = { x: e.clientX, id: e.pointerId }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // захват указателя не обязателен
    }
  }
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!start.current || start.current.id !== e.pointerId) return
    setDx(e.clientX - start.current.x)
  }
  const onUp = () => {
    if (!start.current) return
    start.current = null
    if (dx > SWIPE_LIMIT) decide('friend')
    else if (dx < -SWIPE_LIMIT) decide('skip')
    else setDx(0)
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="label-caps text-xs text-muted-foreground">Свайп-мэтчи</p>
        <h2 className="text-2xl lg:text-4xl">Листай людей, которых нашли агенты</h2>
        <p className="text-sm text-muted-foreground">
          Вправо — дружить, влево — пропустить. Агенты не обидятся, они железные.
        </p>
      </div>

      <Progress value={(done / Math.max(people.length, 1)) * 100} />

      {current ? (
        <div className="relative mx-auto h-[500px] w-full max-w-sm">
          {next && (
            <Card className="absolute inset-0 scale-95 opacity-60" aria-hidden>
              <CardContent className="flex h-full items-center justify-center">
                <Avatar size="lg" className="ring-2 ring-primary">
                  <AvatarFallback>{initials(next.name)}</AvatarFallback>
                </Avatar>
              </CardContent>
            </Card>
          )}
          <div
            className={cn(
              'absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing',
              (leaving || dx === 0) && 'transition-transform duration-200',
            )}
            style={{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)`, opacity: leaving ? 0 : 1 }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <PersonCard person={current} dx={dx} />
          </div>
        </div>
      ) : (
        <Card className="anim-pop text-center">
          <CardContent className="flex flex-col items-center gap-3 py-6">
            <SearchIcon className="size-10 animate-pulse text-primary" />
            <h3 className="text-xl">Агенты ищут ещё людей</h3>
            <p className="text-sm text-muted-foreground">
              Карточки закончились. Агенты ушли на кофе-брейк с другими агентами и вернутся с новыми людьми
              (понарошку: это демо, никто никому ничего не отправил).
            </p>
            <Button size="lg" onClick={resetChoices}>
              <RotateCcwIcon data-icon="inline-start" />
              Начать заново
            </Button>
          </CardContent>
        </Card>
      )}

      {current && (
        <div className="flex justify-center gap-3">
          <Button variant="outline" size="lg" className="min-h-11 flex-1" onClick={() => decide('skip')}>
            <XIcon data-icon="inline-start" />
            Пропустить
          </Button>
          <Button size="lg" className="min-h-11 flex-1" onClick={() => decide('friend')}>
            <HeartIcon data-icon="inline-start" />
            Дружить
          </Button>
        </div>
      )}

      <div className="dark flex flex-col gap-3 rounded-xl bg-background p-4 text-foreground">
        <div className="flex items-center justify-between gap-2">
          <p className="label-caps text-xs text-muted-foreground">Твои мэтчи</p>
          <Badge>{countLabel(friends.length, MATCH_FORMS)}</Badge>
        </div>
        {friends.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {friends.map((p) => (
              <Badge key={p.id} variant="outline">
                {p.name} · {p.percent}%
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Пока никого. Смахни кого-нибудь вправо — агент уже волнуется.</p>
        )}
        <p className="text-xs text-muted-foreground">
          Просмотрено {done} из {people.length}
        </p>
      </div>
    </section>
  )
}

function PersonCard({ person, dx }: { person: MatchPerson; dx: number }) {
  const mutual = person.mutual ?? []
  return (
    <Card className="h-full shadow-lg">
      <CardContent className="relative flex h-full flex-col gap-3">
        {dx > 30 && (
          <Badge className="absolute top-0 left-4 -rotate-12 text-sm">Дружить!</Badge>
        )}
        {dx < -30 && (
          <Badge variant="outline" className="absolute top-0 right-4 rotate-12 text-sm">
            Мимо
          </Badge>
        )}
        <div className="flex flex-col items-center gap-2 pt-4 text-center">
          <Avatar size="lg" className="size-20 ring-2 ring-primary">
            <AvatarFallback className="text-2xl">{initials(person.name)}</AvatarFallback>
          </Avatar>
          <h3 className="text-xl">{person.name}</h3>
          <p className="text-sm text-muted-foreground">{person.role}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPinIcon className="size-3.5" />
            {person.city}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-3xl font-semibold text-primary">{person.percent}%</span>
          <span className="text-sm text-muted-foreground">совпадение интересов</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {person.tags.map((t) => (
            <Badge key={t} variant="secondary">
              {t}
            </Badge>
          ))}
        </div>

        <p className="flex items-start gap-2 text-sm">
          <UsersIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>
            {countLabel(mutual.length, FRIEND_FORMS)}: {mutual.slice(0, 3).join(', ')}
            {mutual.length > 3 ? ' и ещё ' + (mutual.length - 3) : ''}
          </span>
        </p>

        <div className="mt-auto flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
          <BotIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            <span className="font-semibold">Агент: </span>
            {person.why}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
