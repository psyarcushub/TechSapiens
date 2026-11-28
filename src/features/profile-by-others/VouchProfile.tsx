import { useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import {
  HandshakeIcon,
  LockIcon,
  QrCodeIcon,
  RotateCcwIcon,
  ScanLineIcon,
  SendIcon,
  ShieldCheckIcon,
  ThumbsUpIcon,
  Trash2Icon,
  UserXIcon,
} from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { countLabel, plural } from '../../lib/format'
import { createRandom } from '../../data'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { DEMO_REVIEWS, MAX_LEN, SCANNERS, SKILLS, type Review } from './data'

const PEOPLE_FORMS: [string, string, string] = ['человек', 'человека', 'человек']

function say(text: string) {
  toast(text, { toasterId: 'profile-by-others' })
}

/** Что ответят о тебе соседи после скана (понарошку). */
const PARTNER_ANSWERS = [
  'Провёл переговоры с поставщиком кофе, теперь у нас скидка',
  'Продал идею нашего стенда трём прохожим за кофе-брейк',
  'Помог переписать питч за 10 минут, стало понятно даже маме',
  'Починил прототип прямо на коленке между докладами',
  'Собрал команду на хакатон и договорился о столе у розетки',
]

function cleanReviews(list: unknown): Review[] {
  if (!Array.isArray(list)) return []
  return list.filter(
    (r): r is Review => !!r && typeof r === 'object' && typeof (r as Review).text === 'string' && typeof (r as Review).author === 'string',
  )
}

function skillsFrom(reviews: Review[]) {
  return SKILLS.map(({ skill, words }) => {
    const people = new Set<string>()
    for (const r of reviews) {
      const t = r.text.toLowerCase()
      if (words.some((w) => t.includes(w))) people.add(r.author)
    }
    return { skill, count: people.size }
  })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
}

/* ---------- QR сеткой квадратиков, без библиотек ---------- */

const QR_N = 21

function inFinder(x: number, y: number): 'dark' | 'light' | null {
  const corners = [
    [0, 0],
    [QR_N - 7, 0],
    [0, QR_N - 7],
  ]
  for (const [cx, cy] of corners) {
    const dx = x - cx
    const dy = y - cy
    if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return 'light'
      const ring = Math.min(dx, dy, 6 - dx, 6 - dy)
      return ring === 1 ? 'light' : 'dark'
    }
  }
  return null
}

function QrGrid({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const rnd = createRandom(`qr:${seed}`)
    const out: boolean[] = []
    for (let y = 0; y < QR_N; y++) {
      for (let x = 0; x < QR_N; x++) {
        const f = inFinder(x, y)
        if (f) out.push(f === 'dark')
        else if (y === 6 || x === 6) out.push((x + y) % 2 === 0)
        else out.push(rnd.next() > 0.5)
      }
    }
    return out
  }, [seed])

  return (
    <div
      className="mx-auto grid aspect-square w-full max-w-56 rounded-xl bg-background p-3 ring-1 ring-border"
      style={{ gridTemplateColumns: `repeat(${QR_N}, minmax(0, 1fr))` }}
      role="img"
      aria-label="QR-код «Мы работали вместе»"
    >
      {cells.map((on, i) => (
        <span key={i} className={cn('aspect-square', on ? 'bg-foreground' : 'bg-background')} />
      ))}
    </div>
  )
}

/* ---------- Главный блок: шапка, о себе, навыки, QR, отзывы ---------- */

/** Подпись шага: страница читается сверху вниз как история профиля. */
export function StepLabel({ n, label, title }: { n: number; label: string; title?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="label-caps flex items-center gap-2 text-xs text-primary">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
          {n}
        </span>
        {label}
      </p>
      {title && <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>}
    </div>
  )
}

/**
 * Профиль по поручительствам. Порядок: «нужно / могу» (needCan) → отзывы коллег (+ reviewsExtra)
 * → итоговый образ (+ imageExtra). Кнопку «попросить отзыв» страница ставит после.
 */
export function VouchProfile({
  needCan,
  reviewsExtra,
  imageExtra,
}: {
  needCan?: ReactNode
  reviewsExtra?: ReactNode
  imageExtra?: ReactNode
} = {}) {
  const [rawReviews, setReviews] = useLocalState<Review[]>('profile-by-others:reviews', DEMO_REVIEWS)
  const [rawGiven, setGiven] = useLocalState<Review[]>('profile-by-others:given', [])
  const reviews = cleanReviews(rawReviews)
  const given = cleanReviews(rawGiven)

  const [qrOpen, setQrOpen] = useState(false)
  const [partner, setPartner] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [again, setAgain] = useState(true)
  const [sent, setSent] = useState<string | null>(null)

  const skills = skillsFrom(reviews)
  const yes = reviews.filter((r) => r.again).length

  const openQr = () => {
    setSent(null)
    setQrOpen(true)
  }

  const scan = () => {
    try {
      const rnd = createRandom(`scan:${Date.now()}`)
      setPartner(rnd.pick(SCANNERS) ?? 'Сосед по кофе')
    } catch {
      setPartner('Сосед по кофе')
    }
    setText('')
    setAgain(true)
    setQrOpen(false)
    say('Скан понарошку прошёл: напиши, в чём человек тебе помог')
  }

  const submit = () => {
    const t = text.trim().slice(0, MAX_LEN)
    if (!partner || !t) return
    const now = Date.now()
    let answer = PARTNER_ANSWERS[0]
    try {
      answer = createRandom(`answer:${now}`).pick(PARTNER_ANSWERS) ?? answer
    } catch {
      // остаётся первый ответ
    }
    setGiven((g) => [{ id: `g${now}`, author: partner, text: t, again, at: now }, ...cleanReviews(g)])
    setReviews((r) => [{ id: `r${now}`, author: partner, text: answer, again: true, at: now }, ...cleanReviews(r)])
    setSent(partner)
    setPartner(null)
    setText('')
    say('Отзывы обменялись понарошку, в этом браузере')
  }

  const removeGiven = (id: string) => {
    setGiven((g) => cleanReviews(g).filter((x) => x.id !== id))
    say('Твой отзыв о человеке удалён')
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Что мне нужно / что я могу */}
      {needCan}

      {/* 2. Отзывы коллег */}
      <section className="flex flex-col gap-3">
        <StepLabel n={2} label="Отзывы коллег" title="Что говорят после общего дела" />
        {reviews.length === 0 && (
          <Card size="sm" className="text-center">
            <CardContent className="flex flex-col items-center gap-3">
              <UserXIcon className="size-8 text-muted-foreground" aria-hidden />
              <p className="text-base">Пока никто не поручился. Найди, с кем поработать</p>
              <Button onClick={openQr}>
                <QrCodeIcon data-icon="inline-start" />
                Показать QR
              </Button>
            </CardContent>
          </Card>
        )}
        {reviews.map((r) => (
          <Card key={r.id} size="sm">
            <CardContent className="flex flex-col gap-2">
              <p className="text-base">«{r.text}»</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{r.author}</span>
                {r.again ? (
                  <Badge>
                    <ThumbsUpIcon data-icon="inline-start" />
                    Стал бы работать снова
                  </Badge>
                ) : (
                  <Badge variant="outline">Подумал бы</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {given.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl bg-muted p-3">
            <p className="label-caps text-xs text-muted-foreground">Ты поручился за других</p>
            {given.map((g) => (
              <div key={g.id} className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-sm break-words">
                  <span className="font-semibold">{g.author}:</span> «{g.text}» {g.again ? '· снова да' : '· подумал бы'}
                </p>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-11 shrink-0"
                  onClick={() => removeGiven(g.id)}
                  aria-label={`Удалить отзыв о человеке: ${g.author}`}
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {reviews.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setReviews([])
                say('Так выглядит профиль без отзывов. Демо-отзывы можно вернуть')
              }}
            >
              <UserXIcon data-icon="inline-start" />
              Показать пустой профиль
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setReviews(DEMO_REVIEWS)
                say('Демо-отзывы вернулись')
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Вернуть демо-отзывы
            </Button>
          )}
        </div>
      </section>

      {/* Форма отзыва: заблокирована без скана */}
      <Card className={cn(!partner && 'opacity-90')}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            {partner ? <HandshakeIcon className="size-5 text-primary" /> : <LockIcon className="size-5 text-muted-foreground" />}
            {partner ? `Отзыв о человеке: ${partner}` : 'Отзыв закрыт'}
          </CardTitle>
          <CardDescription>
            {partner
              ? `QR отсканирован. ${partner} сейчас отвечает на тот же вопрос о тебе.`
              : 'Без скана QR отзыв оставить нельзя. Нажми «Мы работали вместе» и дай соседу отсканировать.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!partner && (
            <Button variant="outline" className="min-h-11 self-start" onClick={openQr}>
              <QrCodeIcon data-icon="inline-start" />
              Мы работали вместе
            </Button>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pbo-help">В чём он тебе помог?</Label>
            <Textarea
              id="pbo-help"
              value={text}
              disabled={!partner}
              maxLength={MAX_LEN}
              rows={3}
              placeholder={partner ? 'Например: провёл переговоры с поставщиком' : 'Сначала скан'}
              onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
            />
            <p className={cn('self-end text-xs tabular-nums', text.length >= MAX_LEN ? 'text-primary' : 'text-muted-foreground')}>
              {text.length}/{MAX_LEN}
            </p>
          </div>
          <div className="flex min-h-11 items-center justify-between gap-3">
            <Label htmlFor="pbo-again" className="text-base">
              Стал бы работать снова
            </Label>
            <Switch id="pbo-again" checked={again} disabled={!partner} onCheckedChange={(v) => setAgain(v === true)} />
          </div>
          <Button size="lg" disabled={!partner || text.trim() === ''} onClick={submit}>
            <SendIcon data-icon="inline-start" />
            Отправить отзыв
          </Button>
          {sent && (
            <p className="anim-pop rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
              Готово: у обоих появился честный отзыв. Твой ушёл к человеку по имени {sent}, а его ответ о тебе уже в профиле
              выше. Обмен понарошку, в этом браузере.
            </p>
          )}
        </CardContent>
      </Card>

      {reviewsExtra}

      {/* 3. Итоговый образ */}
      <StepLabel n={3} label="Итоговый образ" title="Каким тебя видят другие" />
      {/* Шапка */}
      <section className="poster flex flex-col gap-3 rounded-sheet p-6">
        <p className="label-caps text-xs">Вместо должности</p>
        {reviews.length > 0 ? (
          <>
            <h2 className="text-3xl leading-tight">
              С ним стали бы работать снова: {yes} из {reviews.length}
            </h2>
            <p className="text-sm opacity-80">
              {countLabel(reviews.length, ['отзыв', 'отзыва', 'отзывов'])}, и каждый после общего дела и скана QR
            </p>
          </>
        ) : (
          <>
            <h2 className="text-3xl leading-tight">Пока никто не поручился. Найди, с кем поработать</h2>
            <p className="text-sm opacity-80">Профиль пустой, и это честно. Первый отзыв — после первого общего дела.</p>
          </>
        )}
        <Button size="lg" className="w-full" onClick={openQr}>
          <QrCodeIcon data-icon="inline-start" />
          Мы работали вместе
        </Button>
      </section>

      {/* О себе и навыки: только чтение */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl leading-tight">О себе</h2>
          <Badge variant="outline">
            <LockIcon data-icon="inline-start" />
            пишут другие
          </Badge>
        </div>
        <Textarea
          readOnly
          aria-readonly
          aria-label="О себе, только для чтения"
          rows={3}
          className="cursor-default bg-muted"
          value={
            reviews.length > 0
              ? reviews
                  .slice(0, 3)
                  .map((r) => `«${r.text}» — ${r.author}`)
                  .join('\n')
              : 'Тут будет то, что скажут люди после общего дела. Сам ты сюда не пишешь.'
          }
        />
        <p className="text-xs text-muted-foreground">Поле нельзя редактировать: самохвальство у нас не принимается.</p>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl leading-tight">Навыки</h2>
          <Badge variant="outline">
            <LockIcon data-icon="inline-start" />
            из отзывов
          </Badge>
        </div>
        {skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">Навыков пока нет: их собирают из ответов коллег по ключевым словам.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {skills.map((s) => (
              <li key={s.skill} className="flex items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-border">
                <ShieldCheckIcon className="size-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold">{s.skill}</p>
                  <p className="text-sm text-muted-foreground">
                    {s.skill} — {plural(s.count, ['подтвердил', 'подтвердили', 'подтвердили'])}{' '}
                    {countLabel(s.count, PEOPLE_FORMS)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {imageExtra}

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Мы работали вместе</DialogTitle>
            <DialogDescription>Покажи код тому, с кем было общее дело. Скан откроет вопрос у вас обоих.</DialogDescription>
          </DialogHeader>
          <QrGrid seed="linkedout-me" />
          <Button size="lg" onClick={scan}>
            <ScanLineIcon data-icon="inline-start" />
            Сканировать (понарошку)
          </Button>
          <p className="text-center text-xs text-muted-foreground">Камера не нужна: скан понарошку, соседа выберет случай.</p>
        </DialogContent>
      </Dialog>
    </div>
  )
}
