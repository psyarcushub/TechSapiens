import { Link } from 'react-router'
import { toast } from 'sonner'
import { CheckIcon, DicesIcon, PencilLineIcon, SparklesIcon, TimerIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

// «Сегодняшний шаг»: одно действие наверху главной.
// Результат слота пишет страница «Слот-знакомства» в 'slot-match:result'.
// Данные людей скопированы сюда, чтобы не зависеть от папки другой функции.

interface Picked {
  name: string
  role: string
  emoji: string
  why: string
  step: string
}

const PEOPLE: Record<string, Picked> = {
  maksim: {
    name: 'Максим',
    role: 'юрист-технарь',
    emoji: '🐶',
    why: 'У Максима готовый ИИ-прототип для юристов, но он не умеет продавать.',
    step: 'Набросать вдвоём первое холодное письмо юрфирме и отправить его прямо на созвоне.',
  },
  nino: {
    name: 'Нино',
    role: 'фаундер',
    emoji: '🐱',
    why: 'Нино знает всех дизайнеров Батуми, а тебе нужен разбор питча наоборот.',
    step: 'Переписать вместе один слайд питча, а Нино скинет два контакта дизайнеров.',
  },
  giorgi: {
    name: 'Гиорги',
    role: 'девелопер',
    emoji: '🐹',
    why: 'Гиорги прошёл ровно тот факап, который ждёт тебя следующим.',
    step: 'Составить вдвоём чек-лист «5 вопросов до подписи» и сохранить себе.',
  },
  vera: {
    name: 'Вера',
    role: 'дизайнер',
    emoji: '🐹',
    why: 'Вере нужны клиенты, тебе нужен дизайн. Обмен без стратегов.',
    step: 'Открыть экран твоего MVP и за 10 минут найти три места, где пользователь потеряется.',
  },
}

export interface NeedCan {
  need: string
  can: string
}

const PRESETS: NeedCan[] = [
  { need: 'Нужен дизайнер на выходные', can: 'Могу помочь с питчем' },
  { need: 'Нужен юрист, который не пугает', can: 'Могу разобрать воронку продаж' },
  { need: 'Нужен первый клиент', can: 'Могу починить что угодно на React' },
]

export const EMPTY_NEED_CAN: NeedCan = { need: '', can: '' }

export function TodayStep() {
  const [resultId] = useLocalState<string>('slot-match:result', '')
  const [nc] = useLocalState<NeedCan>('home:need-can', EMPTY_NEED_CAN)
  const person = typeof resultId === 'string' && resultId ? PEOPLE[resultId] ?? null : null
  const spun = typeof resultId === 'string' && resultId !== ''

  return (
    <section className="poster flex flex-col gap-4 rounded-sheet p-6" aria-label="Сегодняшний шаг">
      <p className="label-caps text-xs">Сегодняшний шаг</p>

      {!spun && (
        <>
          <h2 className="text-3xl leading-tight">Крути слот и получи одного человека</h2>
          <p className="text-base opacity-90">
            Одно знакомство в день, объяснение зачем и первый шаг на 10 минут. Без ленты и стратегов.
          </p>
          {nc?.need && (
            <p className="text-sm opacity-80">
              Ищем под «{nc.need}» и «{nc.can || 'пока ничего не могу'}»
            </p>
          )}
          <Button size="lg" asChild className="w-full">
            <Link to="/f/slot-match">
              <DicesIcon data-icon="inline-start" />
              Крутить слот
            </Link>
          </Button>
        </>
      )}

      {spun && (
        <>
          <div className="flex items-center gap-3">
            <Avatar size="lg" className="ring-2 ring-primary">
              <AvatarFallback className="text-2xl">{person?.emoji ?? '🐒'}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-sm opacity-80">Сегодня выпал</p>
              <h2 className="text-3xl leading-tight">
                {person ? `${person.name}, ${person.role}` : 'Загадочный человек'}
              </h2>
            </div>
          </div>
          {person && (
            <p className="flex gap-2 text-base opacity-90">
              <SparklesIcon className="mt-1 size-4 shrink-0 text-accent" aria-hidden />
              {person.why}
            </p>
          )}
          <div className="flex gap-2 rounded-xl bg-primary p-4 text-primary-foreground">
            <TimerIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <p className="text-base">
              <span className="font-semibold">Первый шаг на 10 минут:</span>{' '}
              {person?.step ?? 'Написать одно сообщение: «Привет, нас свела обезьянка. Кофе на 10 минут?»'}
            </p>
          </div>
          <Button size="lg" variant="outline" asChild className="w-full">
            <Link to="/f/slot-match">
              <CheckIcon data-icon="inline-start" />
              Открыть знакомство
            </Link>
          </Button>
        </>
      )}
    </section>
  )
}

/** Заготовки «нужно / могу» против чистого листа. Выбор одним тапом, потом можно поправить. */
export function NeedCanStarter() {
  const [nc, setNc] = useLocalState<NeedCan>('home:need-can', EMPTY_NEED_CAN)
  const need = typeof nc?.need === 'string' ? nc.need : ''
  const can = typeof nc?.can === 'string' ? nc.can : ''
  const picked = need !== '' || can !== ''

  return (
    <section className="flex flex-col gap-3 rounded-sheet bg-card p-5 ring-1 ring-border" aria-label="Что мне нужно и что я могу">
      <div className="flex flex-col gap-1">
        <p className="label-caps text-xs text-muted-foreground">{picked ? 'Твои нужно и могу' : 'Начни с заготовки'}</p>
        <p className="text-base">
          {picked
            ? 'По этому слот ищет людей. О себе писать нельзя, а это можно.'
            : 'Чистый лист — зло. Выбери одну, потом поправишь.'}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {PRESETS.map((p) => {
          const active = p.need === need && p.can === can
          return (
            <button
              key={p.need}
              type="button"
              onClick={() => {
                setNc({ ...p })
                toast('Заготовка выбрана: слот будет искать людей под неё', { toasterId: 'home' })
              }}
              className={cn(
                'flex min-h-11 flex-col items-start gap-0.5 rounded-xl border px-4 py-2 text-left text-sm transition-colors',
                active ? 'border-primary bg-secondary text-secondary-foreground' : 'border-border bg-background',
              )}
              aria-pressed={active}
            >
              <span className="font-semibold">{p.need}</span>
              <span>{p.can}</span>
            </button>
          )
        })}
      </div>

      {picked && (
        <div className="flex flex-col gap-3 anim-fade">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="home-need" className="flex items-center gap-1.5">
              <PencilLineIcon className="size-4 text-primary" aria-hidden />
              Мне нужно
            </Label>
            <Input
              id="home-need"
              value={need}
              maxLength={80}
              onChange={(e) => setNc({ need: e.target.value, can })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="home-can" className="flex items-center gap-1.5">
              <PencilLineIcon className="size-4 text-primary" aria-hidden />Я могу
            </Label>
            <Input id="home-can" value={can} maxLength={80} onChange={(e) => setNc({ need, can: e.target.value })} />
          </div>
          <p className="text-xs text-muted-foreground">Сохраняется само, в этом браузере.</p>
        </div>
      )}
    </section>
  )
}
