import { useEffect, useState } from 'react'
import {
  BriefcaseIcon,
  CheckIcon,
  HandshakeIcon,
  InboxIcon,
  LogOutIcon,
  MessageSquareQuoteIcon,
  PhoneCallIcon,
  PhoneOffIcon,
  PlusIcon,
  TimerIcon,
  Trash2Icon,
  UserRoundIcon,
  XIcon,
} from 'lucide-react'
import { Toaster, toast } from 'sonner'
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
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

const RESPONSE_LINES = [
  'Прочитал «даём» два раза. Хочу поговорить про «нужно».',
  'Коллеги сказали, что это про меня. Сам о себе писать не буду, тут нельзя.',
  'Готов на 10 минут. Больше не надо, я сам ненавижу длинные созвоны.',
  'Печеньки решили всё. Откликаюсь.',
]

type ResponseStatus = 'new' | 'invited' | 'declined'

const CALL_SECONDS = 600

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
  return (
    <>
      <EmployerBody />
      <Toaster position="top-center" />
    </>
  )
}

function EmployerBody() {
  const [isHr, setIsHr] = useLocalState<boolean>('employer:hr', false)
  const [vacancies, setVacancies] = useLocalState<Vacancy[]>('employer:vacancies', DEMO_VACANCIES)
  const [calls, setCalls] = useLocalState<Record<string, string>>('employer:calls', {})
  const [selectedId, setSelectedId] = useLocalState<string>('employer:selected', 'v-front')
  const [creating, setCreating] = useState(false)
  const [calling, setCalling] = useState<Candidate | null>(null)
  const [slot, setSlot] = useState(SLOTS[0] ?? '')
  const [callDone, setCallDone] = useState(false)
  const [responses, setResponses] = useLocalState<Record<string, ResponseStatus>>('employer:responses', {})
  const [callsDone, setCallsDone] = useLocalState<Record<string, boolean>>('employer:calls-done', {})
  const [openCand, setOpenCand] = useState<Candidate | null>(null)
  const [liveCall, setLiveCall] = useState<Candidate | null>(null)

  const list = Array.isArray(vacancies) ? vacancies : []
  const selected = list.find((v) => v.id === selectedId) ?? list[0]
  const callsMap = calls && typeof calls === 'object' ? calls : {}
  const doneMap = callsDone && typeof callsDone === 'object' ? callsDone : {}
  const respMap = responses && typeof responses === 'object' ? responses : {}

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
          <Button
            size="lg"
            className="self-start"
            onClick={() => {
              setIsHr(true)
              toast('Добро пожаловать, HR! Проверку прошли на честном слове')
            }}
          >
            <BriefcaseIcon data-icon="inline-start" /> Я точно HR
          </Button>
          <p className="text-xs opacity-70">Вход понарошку: мы верим на слово. Пароль не нужен, честность нужна.</p>
        </section>
        <CabinetBenefits />
      </div>
    )
  }

  const ranked = DEMO_CANDIDATES.map((c) => ({ c, ...matchWeight(selected, c) })).sort((a, b) => b.weight - a.weight)
  const callKey = (c: Candidate) => `${selected?.id ?? 'none'}:${c.id}`
  const applicants = ranked.slice(0, 3).map((r, i) => ({ ...r, line: RESPONSE_LINES[(i + (selected?.role.length ?? 0)) % RESPONSE_LINES.length] ?? '' }))
  const newResponses = applicants.filter((a) => (respMap[callKey(a.c)] ?? 'new') === 'new').length
  const bookedList = DEMO_CANDIDATES.filter((c) => !!callsMap[callKey(c)]).map((c) => ({
    c,
    when: callsMap[callKey(c)] ?? '',
    talked: !!doneMap[callKey(c)],
  }))

  const openCall = (c: Candidate) => {
    setOpenCand(null)
    setCalling(c)
    setCallDone(false)
    setSlot(SLOTS[0] ?? '')
  }

  const setResponse = (c: Candidate, status: ResponseStatus) => {
    if (status === 'invited') {
      openCall(c)
      return
    }
    setResponses((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), [callKey(c)]: status }))
    if (status === 'declined') toast(`${c.name}: вежливый отказ улетел понарошку`)
  }

  const addVacancy = (v: Vacancy) => {
    setVacancies((prev) => [v, ...(Array.isArray(prev) ? prev : [])])
    setSelectedId(v.id)
    setCreating(false)
    toast(`Карточка «${v.role}» опубликована. Кандидаты уже читают «даём»`)
  }

  const removeVacancy = (id: string) => {
    setVacancies((prev) => (Array.isArray(prev) ? prev.filter((v) => v.id !== id) : []))
    toast('Вакансия удалена')
  }

  const confirmCall = () => {
    if (!calling) return
    try {
      setCalls((prev) => ({ ...prev, [callKey(calling)]: slot }))
      setResponses((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), [callKey(calling)]: 'invited' }))
      setCallDone(true)
    } catch {
      setCallDone(false)
    }
  }

  const finishCall = (c: Candidate) => {
    setCallsDone((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), [callKey(c)]: true }))
    setLiveCall(null)
    toast(`Звонок с ${c.name} завершён. Понарошку, но с пользой`)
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
        <StepHeading n={1} caps="Что даёт кабинет" title="Наём без «расскажите о себе»" />
        <p className="text-sm text-muted-foreground">
          Вы публикуете карточку «нужно / даём», получаете отклики, читаете профиль, который написали коллеги кандидата, и
          зовёте на звонок ровно на 10 минут.
        </p>
        <CabinetBenefits />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="label-caps text-xs text-muted-foreground">Ваши карточки «нужно / даём»</p>
            <h3 className="text-xl lg:text-2xl">Вакансии</h3>
          </div>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StepHeading n={2} caps={`Отклики на «${selected.role}»`} title="Отклики" />
            <Badge variant={newResponses > 0 ? 'default' : 'outline'} className="h-8 px-3 text-sm">
              <InboxIcon /> {newResponses > 0 ? `${newResponses} новых` : 'всё разобрано'}
            </Badge>
          </div>
          {applicants.map(({ c, weight, line }) => {
            const status = respMap[callKey(c)] ?? 'new'
            return (
              <Card key={c.id} size="sm" className={cn(status === 'declined' && 'opacity-60')}>
                <CardHeader>
                  <CardTitle className="text-base">{c.name}</CardTitle>
                  <CardDescription>
                    {c.role} · совпадение {weight}%
                  </CardDescription>
                  <CardAction>
                    {status === 'invited' && <Badge>Позван</Badge>}
                    {status === 'declined' && <Badge variant="outline">Не сейчас</Badge>}
                    {status === 'new' && <Badge variant="secondary">Новый</Badge>}
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="rounded-lg bg-muted p-3 text-sm">«{line}»</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" className="min-h-11" onClick={() => setOpenCand(c)}>
                      <UserRoundIcon data-icon="inline-start" /> Открыть
                    </Button>
                    {status !== 'invited' && (
                      <Button size="sm" className="min-h-11" onClick={() => setResponse(c, 'invited')}>
                        <PhoneCallIcon data-icon="inline-start" /> Позвать
                      </Button>
                    )}
                    {status === 'new' && (
                      <Button size="sm" variant="ghost" className="min-h-11" onClick={() => setResponse(c, 'declined')}>
                        <XIcon data-icon="inline-start" /> Не сейчас
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
          <p className="text-xs text-muted-foreground">Отклики демонстрационные: их пишут вымышленные кандидаты, ответы никуда не уходят.</p>
        </section>
      )}

      {selected && (
        <section className="flex flex-col gap-3">
          <div>
            <StepHeading n={3} caps={`Профиль кандидата · ${selected.role}`} title="Кого написали коллеги" />
            <p className="mt-2 text-sm text-muted-foreground">
              Вес совпадения: общие навыки из карточки плюс бонус за отзывы коллег. Самоописаний нет, их тут запрещено писать.
            </p>
          </div>
          {ranked.map(({ c, weight, common }) => {
            const booked = callsMap[callKey(c)]
            const talked = !!doneMap[callKey(c)]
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
                <CardFooter className="flex flex-wrap gap-2">
                  <Button variant="outline" className="min-h-11" onClick={() => setOpenCand(c)}>
                    <UserRoundIcon data-icon="inline-start" /> Открыть кандидата
                  </Button>
                  {booked ? (
                    <>
                      <Badge variant="secondary" className="h-9 px-3 text-sm">
                        <PhoneCallIcon /> {talked ? 'Поговорили' : `Звонок: ${booked}`}
                      </Badge>
                      <Button className="min-h-11" onClick={() => setLiveCall(c)}>
                        <TimerIcon data-icon="inline-start" /> {talked ? 'Позвонить ещё раз' : 'Начать звонок'}
                      </Button>
                    </>
                  ) : (
                    <Button className="min-h-11" onClick={() => openCall(c)}>
                      <TimerIcon data-icon="inline-start" /> Звонок на 10 минут
                    </Button>
                  )}
                </CardFooter>
              </Card>
            )
          })}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <StepHeading n={4} caps="Звонок с таймером" title="Звонок на 10 минут" />
        <Card size="sm">
          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { m: '3 мин', t: '«нужно»' },
                { m: '3 мин', t: '«даём»' },
                { m: '4 мин', t: 'вопросы' },
              ].map((p) => (
                <div key={p.t} className="rounded-lg bg-muted p-2">
                  <p className="font-semibold text-primary">{p.m}</p>
                  <p className="text-xs text-muted-foreground">{p.t}</p>
                </div>
              ))}
            </div>
            {bookedList.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Звонков пока нет. Позовите кандидата из откликов или из профиля, и он появится здесь с таймером.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {bookedList.map(({ c, when, talked }) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
                    <Avatar>
                      <AvatarFallback>{initials(c.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{talked ? 'Поговорили' : when}</p>
                    </div>
                    <Button size="sm" className="min-h-11" onClick={() => setLiveCall(c)}>
                      <TimerIcon data-icon="inline-start" /> {talked ? 'Ещё раз' : 'Старт'}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">Звонок понарошку: это таймер на 10 минут, никто никому не звонит.</p>
          </CardContent>
        </Card>
      </section>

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
              <>
                <Button variant="outline" onClick={() => setCalling(null)}>
                  Позже
                </Button>
                <Button
                  onClick={() => {
                    const c = calling
                    setCalling(null)
                    if (c) setLiveCall(c)
                  }}
                >
                  <TimerIcon data-icon="inline-start" /> Начать сейчас
                </Button>
              </>
            ) : (
              <Button onClick={confirmCall}>
                <PhoneCallIcon data-icon="inline-start" /> Позвать
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!openCand} onOpenChange={(o) => !o && setOpenCand(null)}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{openCand?.name ?? 'Кандидат'}</SheetTitle>
            <SheetDescription>
              {openCand ? `${openCand.role} · ${openCand.city}` : ''}
            </SheetDescription>
          </SheetHeader>
          {openCand && (
            <CandidateProfile
              c={openCand}
              weight={matchWeight(selected, openCand).weight}
              common={matchWeight(selected, openCand).common}
              booked={callsMap[callKey(openCand)]}
              onCall={() => openCall(openCand)}
            />
          )}
        </SheetContent>
      </Sheet>

      <FakeCallDialog candidate={liveCall} onClose={() => setLiveCall(null)} onFinish={finishCall} />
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
        <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>
      </div>
    </div>
  )
}

function CabinetBenefits() {
  return (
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
  )
}

function CandidateProfile({
  c,
  weight,
  common,
  booked,
  onCall,
}: {
  c: Candidate
  weight: number
  common: string[]
  booked?: string
  onCall: () => void
}) {
  return (
    <div className="flex flex-col gap-4 px-4 pb-6">
      <div className="flex items-center gap-3">
        <Avatar size="lg" className="ring-2 ring-primary">
          <AvatarFallback>{initials(c.name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col">
          <span className="text-3xl font-semibold text-primary">{weight}%</span>
          <span className="text-sm text-muted-foreground">совпадение с вакансией</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        {(c.tags ?? []).map((t) => (
          <Badge key={t} variant={common.includes(t) ? 'default' : 'outline'}>
            {t}
          </Badge>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <p className="label-caps text-xs text-muted-foreground">Профиль написали коллеги</p>
        {(c.reviews ?? []).map((r) => (
          <div key={r.text} className="rounded-lg bg-muted p-3 text-sm">
            «{r.text}»<span className="block text-muted-foreground">— {r.from}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Самоописания нет: о себе здесь писать нельзя. Кандидат демонстрационный.</p>
      {booked ? (
        <Badge variant="secondary" className="h-9 self-start px-3 text-sm">
          <PhoneCallIcon /> Звонок уже назначен: {booked}
        </Badge>
      ) : (
        <Button size="lg" onClick={onCall}>
          <TimerIcon data-icon="inline-start" /> Звонок на 10 минут
        </Button>
      )}
    </div>
  )
}

function FakeCallDialog({
  candidate,
  onClose,
  onFinish,
}: {
  candidate: Candidate | null
  onClose: () => void
  onFinish: (c: Candidate) => void
}) {
  const [left, setLeft] = useState(CALL_SECONDS)

  useEffect(() => {
    if (!candidate) return undefined
    setLeft(CALL_SECONDS)
    const id = window.setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => window.clearInterval(id)
  }, [candidate])

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <Dialog open={!!candidate} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Звонок с {candidate?.name ?? 'кандидатом'}</DialogTitle>
          <DialogDescription>Звонок понарошку: никто не звонит, это таймер на 10 минут, чтобы уложиться.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          <Avatar size="lg" className="animate-pulse ring-2 ring-primary">
            <AvatarFallback>{initials(candidate?.name ?? '?')}</AvatarFallback>
          </Avatar>
          <p className="text-5xl font-semibold tabular-nums">
            {mm}:{ss}
          </p>
          <Progress value={((CALL_SECONDS - left) / CALL_SECONDS) * 100} className="w-full" />
          <p className="text-center text-sm text-muted-foreground">
            {left === 0 ? 'Время вышло. Договоритесь о следующем шаге.' : 'План: 3 минуты «нужно», 3 минуты «даём», 4 минуты вопросы.'}
          </p>
          <Badge variant="outline">звонок понарошку</Badge>
        </div>
        <DialogFooter>
          <Button variant="destructive" onClick={() => candidate && onFinish(candidate)}>
            <PhoneOffIcon data-icon="inline-start" /> Завершить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
