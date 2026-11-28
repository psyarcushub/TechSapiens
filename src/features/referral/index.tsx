import { useState } from 'react'
import {
  AwardIcon,
  CheckIcon,
  CopyIcon,
  CrownIcon,
  DicesIcon,
  LockIcon,
  MailCheckIcon,
  RefreshCwIcon,
  SendIcon,
  UserPlusIcon,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'

export const feature: FeatureManifest = {
  id: 'referral',
  title: 'Приведи своих',
  short: 'Рефералы',
  icon: 'redeem',
  kind: 'page',
  order: 160,
  component: Referral,
  authors: [],
}

type Status = 'sent' | 'joined' | 'active'

interface Invitee {
  id: string
  name: string
  status: Status
}

const STATUS: Record<Status, { label: string; variant: 'outline' | 'secondary' | 'default' }> = {
  sent: { label: 'Письмо улетело', variant: 'outline' },
  joined: { label: 'Зарегистрировался', variant: 'secondary' },
  active: { label: 'Уже крутит слоты', variant: 'default' },
}

const DEMO_INVITEES: Invitee[] = [
  { id: 'i-vera', name: 'Вера Орлова', status: 'active' },
  { id: 'i-boris', name: 'Борис Ким', status: 'joined' },
  { id: 'i-kirill', name: 'Кирилл Волков', status: 'sent' },
  { id: 'i-dina', name: 'Дина Ахмедова', status: 'sent' },
]

const LADDER = [
  { need: 1, name: 'Лишняя прокрутка слота', desc: 'Обезьянка кидает ещё одну какашку сегодня', Icon: DicesIcon },
  { need: 3, name: 'Бейдж «Связующий»', desc: 'Висит в профиле, хотя писать о себе нельзя. Это не ты написал, это люди', Icon: AwardIcon },
  { need: 10, name: 'Месяц Pro понарошку', desc: 'Золотая обезьянка на 30 дней. Денег не было и не будет', Icon: CrownIcon },
]

const FRIEND_FORMS: [string, string, string] = ['друг', 'друга', 'друзей']

const WHY = [
  'О себе писать нельзя: без коллег твой профиль пустой, как переговорка в пятницу',
  'Каждый приглашённый может оставить отзыв о реальной совместной работе',
  'Чем больше своих, тем точнее барабаны подбирают тебе человека дня',
]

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

function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function Referral() {
  const [invitees, setInvitees] = useLocalState<Invitee[]>('referral:invitees', DEMO_INVITEES)
  const code = 'BANAN7'
  const [copied, setCopied] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [names, setNames] = useState('')
  const [sent, setSent] = useState<string[] | null>(null)

  const list = Array.isArray(invitees) ? invitees : []
  const friends = list.filter((i) => i?.status === 'joined' || i?.status === 'active').length
  const link = `linkedout.example/r/${code || 'MONKEY'}`
  const next = LADDER.find((l) => friends < l.need)
  const progress = Math.min(100, (friends / 10) * 100)

  const copy = () => {
    try {
      const done = () => {
        setCopied(true)
        toast('Скопировано')
        window.setTimeout(() => setCopied(false), 2000)
      }
      const fallback = () => {
        setCopied(true)
        toast('Скопировано (понарошку: браузер не дал доступ к буферу)')
        window.setTimeout(() => setCopied(false), 2000)
      }
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(`https://${link}`).then(done, fallback)
      } else {
        fallback()
      }
    } catch {
      setCopied(true)
      toast('Скопировано (понарошку: браузер не дал доступ к буферу)')
    }
  }

  const sendInvites = () => {
    const parsed = names
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10)
    if (!parsed.length) return
    setInvitees((prev) => [
      ...parsed.map((n, i) => ({ id: `i-${Date.now()}-${i}`, name: n, status: 'sent' as Status })),
      ...(Array.isArray(prev) ? prev : []),
    ])
    setSent(parsed)
    setNames('')
  }

  const checkMail = () => {
    const arr = Array.isArray(invitees) ? invitees : []
    const s = arr.find((i) => i?.status === 'sent')
    const j = arr.find((i) => i?.status === 'joined')
    if (s) toast(`${s.name ?? 'Кто-то'} зарегистрировался по твоей ссылке (понарошку)`)
    else if (j) toast(`${j.name ?? 'Кто-то'} уже крутит слоты!`)
    else toast('Все уже здесь. Позови кого-нибудь ещё')
    setInvitees((prev) => {
      const arr = Array.isArray(prev) ? [...prev] : []
      const idx = arr.findIndex((i) => i?.status === 'sent')
      if (idx >= 0) {
        const item = arr[idx]
        if (item) arr[idx] = { ...item, status: 'joined' }
      } else {
        const j = arr.findIndex((i) => i?.status === 'joined')
        const item = arr[j]
        if (j >= 0 && item) arr[j] = { ...item, status: 'active' }
      }
      return arr
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <StepHeading n={1} caps="Зачем приводить своих" title="Профиль здесь пишут другие" />
        <div className="poster flex flex-col gap-3 rounded-xl p-5">
          <p className="label-caps text-xs">Зачем</p>
          <h2 className="text-2xl leading-tight lg:text-4xl">Приведи тех, с кем реально работал. Они и напишут тебе профиль</h2>
          <ul className="flex flex-col gap-1.5 text-sm opacity-90">
            {WHY.map((w) => (
              <li key={w} className="flex gap-2">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                {w}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <StepHeading n={2} caps="Твоя ссылка" title="Скопируй и отправь" />
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="min-w-0 flex-1 truncate rounded-lg border border-input px-3 py-2.5 font-mono text-sm">
                {link}
              </div>
              <Button onClick={copy}>
                {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
                {copied ? 'Скопировано' : 'Скопировать'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Ссылка-заглушка: по ней пока никто никуда не попадёт, но выглядит солидно.</p>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StepHeading n={3} caps="Кого ты позвал" title="Приглашённые" />
          <Button size="lg" onClick={() => setInviteOpen(true)}>
            <UserPlusIcon data-icon="inline-start" /> Пригласить
          </Button>
        </div>
        {list.length === 0 && <p className="text-sm text-muted-foreground">Пока никого. Обезьянка скучает.</p>}
        <div className="flex flex-col gap-2">
          {list.map((i) => {
            const st = STATUS[i?.status] ?? STATUS.sent
            return (
              <Card key={i.id} size="sm">
                <CardHeader>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar>
                      <AvatarFallback>{initials(i?.name ?? '?')}</AvatarFallback>
                    </Avatar>
                    <CardTitle className="truncate text-base">{i?.name ?? 'Без имени'}</CardTitle>
                  </div>
                  <CardAction>
                    <Badge variant={st.variant}>{st.label}</Badge>
                  </CardAction>
                </CardHeader>
              </Card>
            )
          })}
        </div>
        <Button variant="outline" onClick={checkMail} className="self-start">
          <RefreshCwIcon data-icon="inline-start" /> Проверить, кто откликнулся
        </Button>
        <p className="text-xs text-muted-foreground">
          Демо: приглашённые «откликаются» по кнопке, прогресс хранится только в этом браузере.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <StepHeading n={4} caps="Бонусы" title="Лестница наград" />
        <Card>
          <CardHeader>
            <CardTitle>
              Пришло {countLabel(friends, FRIEND_FORMS)} из 10
            </CardTitle>
            <CardDescription>
              {next ? `До награды «${next.name}» ещё ${countLabel(next.need - friends, FRIEND_FORMS)}` : 'Все награды собраны. Ты легенда нетворкинга'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={progress} />
          </CardContent>
        </Card>
        {LADDER.map((l) => {
          const got = friends >= l.need
          return (
            <Card key={l.need} size="sm" className={cn(got && 'border-primary ring-2 ring-primary')}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <l.Icon className={cn('size-5', got ? 'text-primary' : 'text-muted-foreground')} />
                  {l.name}
                </CardTitle>
                <CardDescription>
                  {countLabel(l.need, FRIEND_FORMS)} · {l.desc}
                </CardDescription>
                <CardAction>
                  {got ? (
                    <Badge>
                      <CheckIcon /> Твоё
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      <LockIcon /> {l.need}
                    </Badge>
                  )}
                </CardAction>
              </CardHeader>
            </Card>
          )
        })}
      </section>

      <Dialog
        open={inviteOpen}
        onOpenChange={(o) => {
          setInviteOpen(o)
          if (!o) setSent(null)
        }}
      >
        <DialogContent>
          {sent ? (
            <>
              <DialogHeader>
                <MailCheckIcon className="size-12 text-primary" />
                <DialogTitle>Письма улетели!</DialogTitle>
                <DialogDescription>
                  {countLabel(sent.length, ['письмо', 'письма', 'писем'])} отправлено понарошку: {sent.join(', ')}. На самом деле
                  никто ничего не получил, рассылки у нас нет, но уточка уже крякает в их сторону.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  onClick={() => {
                    setInviteOpen(false)
                    setSent(null)
                  }}
                >
                  Ура
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Кого зовём?</DialogTitle>
                <DialogDescription>Имена или почты через запятую. Лучше тех, кто напишет про тебя честный отзыв.</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="ref-names">Друзья и коллеги</Label>
                <Input
                  id="ref-names"
                  value={names}
                  onChange={(e) => setNames(e.target.value)}
                  placeholder="Глеб, ira@example.com"
                />
              </div>
              <DialogFooter>
                <Button disabled={!names.trim()} onClick={sendInvites}>
                  <SendIcon data-icon="inline-start" /> Отправить
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Toaster position="top-center" />
    </div>
  )
}
