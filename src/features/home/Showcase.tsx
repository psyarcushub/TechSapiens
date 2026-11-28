import { Link } from 'react-router'
import { ArrowRightIcon, QuoteIcon, SearchIcon } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

// Идея одной фразой и витрина людей. Демо-люди совпадают с людьми страницы «Сеть с весами».

type Goal = 'work' | 'leisure' | 'dating'

interface ShowPerson {
  id: string
  emoji: string
  name: string
  vibe: string
  skills: [string, string]
  quote: string
  goal: Goal
}

const GOAL_LABEL: Record<Goal, string> = { work: 'работа', leisure: 'досуг', dating: 'дейтинг' }

const SHOWCASE: ShowPerson[] = [
  { id: 'nino', emoji: '🦊', name: 'Нино', vibe: 'спокойный builder', skills: ['Дизайн', 'Питчи'], quote: 'Переделала наш онбординг за выходные, и конверсия перестала плакать', goal: 'work' },
  { id: 'maksim', emoji: '🐶', name: 'Максим', vibe: 'вдумчивый аналитик', skills: ['Юристика', 'Python'], quote: 'Прочитал договор быстрее, чем я нашёл в нём подвох', goal: 'work' },
  { id: 'vera', emoji: '🐼', name: 'Вера', vibe: 'творческий хаос', skills: ['Фотография', 'Дизайн'], quote: 'Сфоткала нашу команду так, что инвестор спросил, где мы взяли моделей', goal: 'leisure' },
  { id: 'giorgi', emoji: '🐻', name: 'Гиорги', vibe: 'душа компании', skills: ['Продажи', 'Готовка'], quote: 'Закрыл сделку за хинкали и ещё научил клиента их правильно есть', goal: 'work' },
  { id: 'lika', emoji: '🐱', name: 'Лика', vibe: 'энергичный продавец', skills: ['Маркетинг', 'Бег'], quote: 'После пробежки с ней я записался на полумарафон и на её вебинар', goal: 'dating' },
  { id: 'dan', emoji: '🐹', name: 'Дэн', vibe: 'спокойный builder', skills: ['React', 'Настолки'], quote: 'Починил прод в 3 ночи и не написал об этом пост в соцсети', goal: 'work' },
  { id: 'ana', emoji: '🦉', name: 'Ана', vibe: 'вдумчивый аналитик', skills: ['Финансы', 'Настолки'], quote: 'Обыграла всех в «Каркассон» и попутно посчитала нам юнит-экономику', goal: 'leisure' },
  { id: 'sandro', emoji: '🐯', name: 'Сандро', vibe: 'душа компании', skills: ['Музыка', 'Найм'], quote: 'Нанял нам двух сильных людей, а на корпоративе сыграл на гитаре', goal: 'dating' },
  { id: 'mariam', emoji: '🐰', name: 'Мариам', vibe: 'творческий хаос', skills: ['Йога', 'Маркетинг'], quote: 'Придумала слоган на салфетке, его до сих пор не превзошли', goal: 'leisure' },
]

export function HomeHero() {
  return (
    <section className="flex flex-col gap-4" aria-label="ЛинкедАут одной фразой">
      <h2 className="text-3xl leading-tight lg:text-5xl">
        ЛинкедАут — найди своих людей для работы, досуга и свиданий по отзывам, а не по резюме
      </h2>
      <Button size="lg" asChild className="w-full sm:w-auto sm:self-start">
        <Link to="/f/network">
          <SearchIcon data-icon="inline-start" />
          Найти людей
        </Link>
      </Button>
    </section>
  )
}

export function PeopleShowcase() {
  return (
    <section className="flex flex-col gap-3" aria-label="Витрина людей">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="label-caps text-xs text-muted-foreground">Витрина</p>
          <p className="text-lg font-semibold">Люди, о которых хорошо пишут другие</p>
        </div>
        <Link
          to="/f/network"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-primary"
        >
          Вся сеть
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
        {SHOWCASE.map((p) => (
          <Link
            key={p.id}
            to={`/f/network?p=${p.id}`}
            className="flex w-60 shrink-0 snap-start flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-transform active:scale-[0.98]"
            aria-label={`${p.name}: открыть в сети`}
          >
            <div className="flex items-center gap-3">
              <Avatar size="lg" className="ring-2 ring-primary">
                <AvatarFallback className="text-2xl">{p.emoji}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-sm text-muted-foreground">{p.vibe}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {p.skills.map((s) => (
                <Badge key={s} variant="outline">
                  {s}
                </Badge>
              ))}
            </div>
            <p className="flex flex-1 gap-1.5 text-sm leading-snug">
              <QuoteIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>«{p.quote}»</span>
            </p>
            <Badge className="self-start">{GOAL_LABEL[p.goal]}</Badge>
          </Link>
        ))}
      </div>
    </section>
  )
}
