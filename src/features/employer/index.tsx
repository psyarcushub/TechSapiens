import { useState } from 'react'
import {
  BriefcaseIcon,
  CheckIcon,
  HandshakeIcon,
  LogOutIcon,
  MessageSquareQuoteIcon,
  PhoneCallIcon,
  PlusIcon,
  TimerIcon,
  Trash2Icon,
} from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DEMO_CANDIDATES, DEMO_VACANCIES, TAG_OPTIONS } from './data'
import type { Candidate, Vacancy } from './data'

export const feature: FeatureManifest = {
  id: 'employer',
  title: 'Кабинет работодателя',
  short: 'Работодатель',
  icon: 'business_center',
  kind: 'page',
  order: 140,
  component: Employer,
  authors: [],
}

const SLOTS = ['Сегодня 16:00', 'Сегодня 18:30', 'Завтра 11:00', 'Завтра 15:10']

function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function matchWeight(v: Vacancy | undefined, c: Candidate): { weight: number; common: string[] } {
  const vt = v?.tags ?? []
  const ct = c?.tags ?? []
  const common = vt.filter((t) => ct.includes(t))
  if (!vt.length) return { weight: 30, common }
  const reviewsBonus = Math.min((c?.reviews?.length ?? 0) * 4, 10)
  const weight = Math.min(99, Math.round(25 + (common.length / vt.length) * 64 + reviewsBonus))
  return { weight, common }
}

function Employer() {
  const [isHr, setIsHr] = useLocalState<boolean>('employer:hr', false)
  const [vacancies, setVacancies] = useLocalState<Vacancy[]>('employer:vacancies', DEMO_VACANCIES)
  const [calls, setCalls] = useLocalState<Record<string, string>>('employer:calls', {})
  const [selectedId, setSelectedId] = useLocalState<string>('employer:selected', 'v-front')
  const [creating, setCreating] = useState(false)
  const [calling, setCalling] = useState<Candidate | null>(null)
  const [slot, setSlot] = useState(SLOTS[0] ?? '')
  const [callDone, setCallDone] = useState(false)

  const list = Array.isArray(vacancies) ? vacancies : []
  const selected = list.find((v) => v.id === selectedId) ?? list[0]

  if (!isHr) {
    return (
      <div className="flex flex-col gap-5">
        <section className="poster flex flex-col gap-4 rounded-xl p-6">
          <p className="label-caps text-xs">Для компаний</p>
          <h2 className="text-3xl leading-tight">Нанимайте по отзывам коллег, а не по слову «стратег» в резюме</h2>
          <p className="text-sm opacity-80">
            Карточка «нужно / даём», кандидаты с отзывами тех, с кем они реально работали, и звонок на 10 минут вместо пяти
            этапов собеседования.
          </p>
          <Button size="lg" className="self-start" onClick={() => setIsHr(true)}>
            <BriefcaseIcon data-icon="inline-start" /> Я точно HR
          </Button>
          <p className="text-xs opacity-70">Вход понарошку: мы верим на слово. Пароль не нужен, честность нужна.</p>
        </section>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { n: '3', t: 'демо-вакансии уже ждут' },
            { n: '8', t: 'кандидатов с отзывами' },
            { n: '10 мин', t: 'первый звонок, не час' },
          ].map((x) => (
            <Card key={x.t} size="sm">
              <CardHeader>
                <CardTitle className="text-2xl text-primary">{x.n}</CardTitle>
                <CardDescription>{x.t}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  const ranked = DEMO_CANDIDATES.map((c) => ({ c, ...matchWeight(selected, c) })).sort((a, b) => b.weight - a.weight)
  const callKey = (c: Candidate) => `${selected?.id ?? 'none'}:${c.id}`

  const addVacancy = (v: Vacancy) => {
    setVacancies((prev) => [v, ...(Array.isArray(prev) ? prev : [])])
    setSelectedId(v.id)
    setCreating(false)
  }

  const removeVacancy = (id: string) => {
    setVacancies((prev) => (Array.isArray(prev) ? prev.filter((v) => v.id !== id) : []))
  }

  const confirmCall = () => {
    if (!calling) return
    try {
      setCalls((prev) => ({ ...prev, [callKey(calling)]: slot }))
      setCallDone(true)
    } catch {
      setCallDone(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="outline" className="h-8 px-3 text-sm">
          <CheckIcon /> HR подтверждён на честном слове
        </Badge>
        <Button variant="ghost" size="sm" onClick={() => setIsHr(false)}>
          <LogOutIcon data-icon="inline-start" /> Выйти
        </Button>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl lg:text-4xl">Вакансии</h2>
          <Button size="sm" onClick={() => setCreating(true)}>
            <PlusIcon data-icon="inline-start" /> Новая
          </Button>
        </div>
        {list.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Вакансий пока нет</CardTitle>
              <CardDescription>Создайте карточку «нужно / даём», и кандидаты подтянутся сами.</CardDescription>
            </CardHeader>
          </Card>
        )}
        {list.map((v) => {
          const active = selected?.id === v.id
          return (
            <Card
              key={v.id}
              size="sm"
              className={cn('cursor-pointer', active && 'border-primary ring-2 ring-primary')}
              onClick={() => setSelectedId(v.id)}
            >
              <CardHeader>
                <CardTitle>{v.role || 'Без названия'}</CardTitle>
                <CardAction>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Удалить вакансию"
                    onClick={(e) => {
                      e.stopPropagation()
                      removeVacancy(v.id)
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg bg-muted p-3">
                  <p className="label-caps text-xs text-muted-foreground">Нужно</p>
                  <p className="text-sm">{v.need}</p>
                </div>
                <div className="rounded-lg bg-secondary p-3 text-secondary-foreground">
                  <p className="label-caps text-xs">Даём</p>
                  <p className="text-sm">{v.give}</p>
                </div>
                <div className="flex flex-wrap gap-1 sm:col-span-2">
                  {(v.tags ?? []).map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                  {active && <Badge>Смотрим кандидатов</Badge>}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </section>

      {selected && (
        <section className="flex flex-col gap-3">
          <div>
            <p className="label-caps text-xs text-muted-foreground">Кандидаты под вакансию</p>
            <h2 className="text-2xl lg:text-4xl">{selected.role}</h2>
            <p className="text-sm text-muted-foreground">
              Вес совпадения: общие навыки из карточки плюс бонус за отзывы коллег. Самоописаний нет, их тут запрещено писать.
            </p>
          </div>
          {ranked.map(({ c, weight, common }) => {
            const booked = calls[callKey(c)]
            return (
              <Card key={c.id} size="sm">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Avatar size="lg" className="ring-2 ring-primary">
                      <AvatarFallback>{initials(c.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <CardTitle>{c.name}</CardTitle>
                      <CardDescription>
                        {c.role} · {c.city}
                      </CardDescription>
                    </div>
                  </div>
                  <CardAction>
                    <span className="text-2xl font-semibold text-primary">{weight}%</span>
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Progress value={weight} />
                  <div className="flex flex-wrap gap-1">
                    {c.tags.map((t) => (
                      <Badge key={t} variant={common.includes(t) ? 'default' : 'outline'}>
                        {t}
                      </Badge>
                    ))}
                  </div>
                  <ul className="flex flex-col gap-2">
                    {c.reviews.map((r) => (
                      <li key={r.text} className="flex gap-2 text-sm">
                        <MessageSquareQuoteIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>
                          «{r.text}» <span className="text-muted-foreground">— {r.from}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {booked ? (
                    <Badge variant="secondary" className="h-9 px-3 text-sm">
                      <PhoneCallIcon /> Звонок: {booked}
                    </Badge>
                  ) : (
                    <Button
                      className="w-full sm:w-auto"
                      onClick={() => {
                        setCalling(c)
                        setCallDone(false)
                        setSlot(SLOTS[0] ?? '')
                      }}
                    >
                      <TimerIcon data-icon="inline-start" /> Позвать на 10 минут
                    </Button>
                  )}
                </CardFooter>
              </Card>
            )
          })}
        </section>
      )}

      <Alert>
        <HandshakeIcon />
        <AlertTitle>Всё хранится в этом браузере</AlertTitle>
        <AlertDescription>
          Вакансии и звонки живут в памяти телефона, кандидаты демонстрационные, приглашения никуда не отправляются.
        </AlertDescription>
      </Alert>

      <NewVacancyDialog open={creating} onOpenChange={setCreating} onSave={addVacancy} />

      <Dialog open={!!calling} onOpenChange={(o) => !o && setCalling(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{callDone ? 'Звонок в календаре' : `Звонок с ${calling?.name ?? 'кандидатом'}`}</DialogTitle>
            <DialogDescription>
              {callDone
                ? `${slot}, ровно 10 минут. Приглашение отправлено понарошку, но уточка всё равно напомнит.`
                : 'Десять минут: вы рассказываете «нужно / даём», кандидат решает, интересно ли ему. Без «расскажите о себе».'}
            </DialogDescription>
          </DialogHeader>
          {!callDone && (
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex flex-wrap justify-start"
              value={slot}
              onValueChange={(v) => v && setSlot(v)}
            >
              {SLOTS.map((s) => (
                <ToggleGroupItem key={s} value={s} className="h-11">
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <DialogFooter>
            {callDone ? (
              <Button onClick={() => setCalling(null)}>Отлично</Button>
            ) : (
              <Button onClick={confirmCall}>
                <PhoneCallIcon data-icon="inline-start" /> Позвать
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NewVacancyDialog({
  open,
  onOpenChange,
  onSave,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onSave: (v: Vacancy) => void
}) {
  const [role, setRole] = useState('')
  const [need, setNeed] = useState('')
  const [give, setGive] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const strategist = /стратег/i.test(role)
  const ok = role.trim().length > 1 && need.trim().length > 1 && give.trim().length > 1 && !strategist

  const save = () => {
    if (!ok) return
    onSave({ id: `v-${Date.now()}`, role: role.trim(), need: need.trim(), give: give.trim(), tags })
    setRole('')
    setNeed('')
    setGive('')
    setTags([])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Новая вакансия</DialogTitle>
          <DialogDescription>Только две вещи: что нужно компании и что она даёт взамен.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="emp-role">Кого ищем</Label>
            <Input id="emp-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Бэкенд без драмы" />
            {strategist && <p className="text-sm text-destructive">Стратегов у нас и так все. Опишите, кто будет делать.</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="emp-need">Нужно</Label>
            <Textarea id="emp-need" value={need} onChange={(e) => setNeed(e.target.value)} placeholder="Что человек сделает" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="emp-give">Даём</Label>
            <Textarea id="emp-give" value={give} onChange={(e) => setGive(e.target.value)} placeholder="Деньги, свобода, печеньки" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Навыки для совпадения</Label>
            <ToggleGroup
              type="multiple"
              variant="outline"
              className="flex flex-wrap justify-start"
              value={tags}
              onValueChange={(v) => setTags(Array.isArray(v) ? v : [])}
            >
              {TAG_OPTIONS.map((t) => (
                <ToggleGroupItem key={t} value={t} className="h-11">
                  {t}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!ok} onClick={save}>
            Опубликовать карточку
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
