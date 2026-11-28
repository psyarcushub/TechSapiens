import { useEffect } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ArrowRightIcon, BotIcon, GiftIcon, HandshakeIcon, PuzzleIcon, TimerIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { createRandom } from '../../data'
import { EMPTY_QUIZ, rankPeople, synergyPeople, synergyWeekKey, type SynergyQuiz } from '../../data/synergy'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

// «Неожиданное знакомство недели»: 1–2 человека в неделю из демо-данных Human Synergy.

const PER_WEEK = 2

interface WeekState {
  week: string
  weekNo: number
  picks: string[]
  revealed: number
  history: string[]
}

const EMPTY_WEEK: WeekState = { week: '', weekNo: 0, picks: [], revealed: 0, history: [] }

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function pickForWeek(week: string, quiz: SynergyQuiz, history: string[]): string[] {
  const ranked = rankPeople(quiz).map((m) => m.person.id)
  let pool = ranked.filter((id) => !history.includes(id))
  if (pool.length < PER_WEEK) pool = ranked
  // «неожиданно»: случай недели выбирает из первой восьмёрки дополняющих
  return createRandom(`unexpected:${week}`).shuffle(pool.slice(0, 8)).slice(0, PER_WEEK)
}

export function UnexpectedWeek() {
  const week = synergyWeekKey()
  const [quiz] = useLocalState<SynergyQuiz>('human-synergy:quiz', EMPTY_QUIZ)
  const [state, setState] = useLocalState<WeekState>('home:unexpected-week', EMPTY_WEEK)
  const s: WeekState = {
    week: typeof state?.week === 'string' ? state.week : '',
    weekNo: typeof state?.weekNo === 'number' ? state.weekNo : 0,
    picks: Array.isArray(state?.picks) ? state.picks : [],
    revealed: typeof state?.revealed === 'number' ? state.revealed : 0,
    history: Array.isArray(state?.history) ? state.history : [],
  }
  const fresh = s.week !== week || s.picks.length === 0

  useEffect(() => {
    if (!fresh) return
    try {
      const history = s.history.length >= synergyPeople.length - PER_WEEK ? [] : s.history
      setState({ week, weekNo: s.weekNo + 1, picks: pickForWeek(week, quiz ?? EMPTY_QUIZ, history), revealed: 0, history })
    } catch {
      // не страшно: виджет просто покажет кнопку ещё раз
    }
  }, [fresh, week]) // eslint-disable-line react-hooks/exhaustive-deps

  const reveal = () => {
    if (fresh) {
      toast('Обезьянка ещё тасует людей недели, нажми через секунду', { toasterId: 'home' })
      return
    }
    const id = s.picks[s.revealed]
    if (!id) {
      toast('Знакомства недели кончились. Новые в понедельник', { toasterId: 'home' })
      return
    }
    setState({ ...s, revealed: s.revealed + 1, history: s.history.includes(id) ? s.history : [...s.history, id] })
  }

  const shown = s.picks
    .slice(0, fresh ? 0 : s.revealed)
    .map((id) => synergyPeople.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p)
  const left = fresh ? PER_WEEK : Math.max(0, Math.min(PER_WEEK, s.picks.length) - s.revealed)

  return (
    <section className="flex flex-col gap-4 rounded-sheet bg-card p-5 ring-1 ring-border" aria-label="Неожиданное знакомство недели">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="label-caps text-xs text-muted-foreground">Неделя №{Math.max(1, s.weekNo)}</p>
          <h2 className="text-2xl leading-tight">Неожиданное знакомство недели</h2>
        </div>
        <Badge variant="outline">
          {shown.length}/{PER_WEEK}
        </Badge>
      </div>

      {shown.length === 0 && (
        <p className="text-base">
          Не похожий на тебя человек, а тот, кого тебе не хватает. Одно-два в неделю, чтобы не превратиться в LinkedIn.
        </p>
      )}

      {shown.map((p) => (
        <div key={p.id} className="anim-pop flex flex-col gap-3 rounded-xl bg-muted p-4">
          <div className="flex items-center gap-3">
            <Avatar size="lg" className="ring-2 ring-primary">
              <AvatarFallback>{initialsOf(p.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm text-muted-foreground">
                {p.role} · {p.city}
              </p>
            </div>
          </div>
          <div className="flex gap-2 text-sm">
            <HandshakeIcon className="size-4 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-semibold">Чем вы полезны друг другу.</span> {p.useful}
            </p>
          </div>
          <div className="flex gap-2 text-sm">
            <PuzzleIcon className="size-4 shrink-0 text-primary" aria-hidden />
            <p>
              <span className="font-semibold">Чего вам вместе не хватает.</span> {p.missing}
            </p>
          </div>
          <div className="flex gap-2 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
            <TimerIcon className="size-4 shrink-0" aria-hidden />
            <p>
              <span className="font-semibold">Первый шаг на 10 минут:</span> {p.step}
            </p>
          </div>
        </div>
      ))}

      {left > 0 ? (
        <Button size="lg" onClick={reveal}>
          <GiftIcon data-icon="inline-start" />
          {shown.length === 0 ? 'Открыть знакомство недели' : 'Ещё одно, последнее на неделе'}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">Лимит неожиданностей на неделю исчерпан. Новые в понедельник.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <BotIcon className="size-4" aria-hidden />
          ИИ — заготовленные ответы
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/f/human-synergy">
            Синергия
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      </div>
    </section>
  )
}
