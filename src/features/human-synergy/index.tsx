import { useMemo } from 'react'
import { BotIcon, PuzzleIcon, RotateCcwIcon, SparklesIcon, FlaskConicalIcon, UsersIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import {
  EMPTY_QUIZ,
  RISK_LABELS,
  SKILL_LABELS,
  TALK_LABELS,
  THINKING_LABELS,
  VALUE_LABELS,
  buildDreamTeam,
  rankPeople,
  type Risk,
  type SkillArea,
  type SynergyQuiz,
  type Talk,
  type Thinking,
  type Value,
} from '../../data/synergy'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export const feature: FeatureManifest = {
  id: 'human-synergy',
  title: 'Human Synergy AI',
  short: 'Синергия',
  icon: 'join_inner',
  kind: 'page',
  order: 40,
  component: HumanSynergy,
  authors: ['🦋Kseniya'],
}

const EXAMPLE_TEAM = [
  { role: 'QA Engineer', hole: 'ловит баги и не даёт выпустить сырое' },
  { role: 'Fashion Designer', hole: 'делает так, что продукт хочется трогать' },
  { role: 'Entrepreneur', hole: 'находит, кто за это заплатит' },
]

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function entries<K extends string>(rec: Record<K, string>): [K, string][] {
  return Object.entries(rec) as [K, string][]
}

function FakeAiNote() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <BotIcon className="size-4 shrink-0" aria-hidden />
      ИИ — заготовленные ответы: подбор идёт по простым правилам, без нейросети
    </p>
  )
}

function HumanSynergy() {
  const [stored, setQuiz] = useLocalState<SynergyQuiz>('human-synergy:quiz', EMPTY_QUIZ)
  const quiz: SynergyQuiz = {
    skills: Array.isArray(stored?.skills) ? stored.skills : [],
    thinking: stored?.thinking ?? '',
    values: Array.isArray(stored?.values) ? stored.values : [],
    risk: stored?.risk ?? '',
    talk: stored?.talk ?? '',
  }
  const filled = [quiz.skills.length > 0, !!quiz.thinking, quiz.values.length > 0, !!quiz.risk, !!quiz.talk].filter(Boolean).length
  const ready = filled === 5

  const quizKey = JSON.stringify(quiz)
  const team = useMemo(() => buildDreamTeam(quiz), [quizKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = useMemo(() => rankPeople(quiz), [quizKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (patch: Partial<SynergyQuiz>) => setQuiz((q) => ({ ...EMPTY_QUIZ, ...(q ?? {}), ...patch }))

  return (
    <div className="flex flex-col gap-6">
      <section className="poster flex flex-col gap-3 rounded-xl p-6">
        <p className="label-caps text-xs">Connect less. Create more.</p>
        <h2 className="text-3xl leading-tight">Ищем не похожих, а недостающих</h2>
        <p className="text-base">
          Пять вопросов, и мы соберём команду, где каждый закрывает чужую дыру. Клоны тебя нам не нужны: один ты у нас уже есть.
        </p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PuzzleIcon className="size-5 text-primary" aria-hidden />
            Мини-анкета
          </CardTitle>
          <CardDescription>Заполнено {filled} из 5. Хранится только в этом браузере.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Progress value={(filled / 5) * 100} />

          <div className="flex flex-col gap-2">
            <Label>Что ты умеешь (можно несколько)</Label>
            <ToggleGroup
              type="multiple"
              variant="outline"
              className="flex flex-wrap justify-start gap-2"
              value={quiz.skills}
              onValueChange={(v: string[]) => update({ skills: v as SkillArea[] })}
            >
              {entries(SKILL_LABELS).map(([k, label]) => (
                <ToggleGroupItem key={k} value={k} className="min-h-11 rounded-full px-3">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Стиль мышления</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex flex-wrap justify-start gap-2"
              value={quiz.thinking}
              onValueChange={(v: string) => update({ thinking: v as Thinking | '' })}
            >
              {entries(THINKING_LABELS).map(([k, label]) => (
                <ToggleGroupItem key={k} value={k} className="min-h-11 rounded-full px-3">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Ценности (можно несколько)</Label>
            <ToggleGroup
              type="multiple"
              variant="outline"
              className="flex flex-wrap justify-start gap-2"
              value={quiz.values}
              onValueChange={(v: string[]) => update({ values: v as Value[] })}
            >
              {entries(VALUE_LABELS).map(([k, label]) => (
                <ToggleGroupItem key={k} value={k} className="min-h-11 rounded-full px-3">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Отношение к риску</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex flex-col items-stretch gap-2"
              value={quiz.risk}
              onValueChange={(v: string) => update({ risk: v as Risk | '' })}
            >
              {entries(RISK_LABELS).map(([k, label]) => (
                <ToggleGroupItem key={k} value={k} className="min-h-11 justify-start rounded-full px-4">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Как ты общаешься</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex flex-wrap justify-start gap-2"
              value={quiz.talk}
              onValueChange={(v: string) => update({ talk: v as Talk | '' })}
            >
              {entries(TALK_LABELS).map(([k, label]) => (
                <ToggleGroupItem key={k} value={k} className="min-h-11 rounded-full px-3">
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          {filled > 0 && (
            <Button variant="ghost" size="sm" className="self-start" onClick={() => setQuiz(EMPTY_QUIZ)}>
              <RotateCcwIcon data-icon="inline-start" />
              Начать заново
            </Button>
          )}
        </CardContent>
      </Card>

      {!ready ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Пример команды мечты</CardTitle>
            <CardDescription>Пока анкета не заполнена, вот как это выглядит</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {EXAMPLE_TEAM.map((m, i) => (
                <span key={m.role} className="flex items-center gap-2">
                  <Badge variant="outline">{m.role}</Badge>
                  {i < EXAMPLE_TEAM.length - 1 && <span className="text-muted-foreground">+</span>}
                </span>
              ))}
              <span className="text-muted-foreground">→</span>
              <Badge>AI-продукт</Badge>
            </div>
            <ul className="flex flex-col gap-1 text-sm">
              {EXAMPLE_TEAM.map((m) => (
                <li key={m.role}>
                  <span className="font-semibold">{m.role}</span> — {m.hole}
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-1">
              <p className="label-caps text-xs text-muted-foreground">Синергия 87%</p>
              <Progress value={87} />
            </div>
            <FakeAiNote />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="ring-2 ring-primary">
            <CardHeader>
              <p className="label-caps text-xs text-primary">Команда мечты</p>
              <CardTitle className="text-2xl">
                Ты + {team.members.map((m) => m.person.role).join(' + ')}
              </CardTitle>
              <CardDescription>→ {team.product}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between">
                  <span className="label-caps text-xs text-muted-foreground">Шкала синергии</span>
                  <span className="text-3xl font-semibold tabular-nums text-primary">{team.synergy}%</span>
                </div>
                <Progress value={team.synergy} />
                <p className="text-xs text-muted-foreground">
                  {team.synergy >= 85
                    ? 'Почти полный пазл. Подозрительно хорошо.'
                    : team.synergy >= 65
                      ? 'Сильная команда, пара дыр ещё сквозит.'
                      : 'Команда есть, но без клея. Попробуй честнее ответить про навыки.'}
                </p>
              </div>

              <ul className="flex flex-col gap-3">
                {team.members.map((m) => (
                  <li key={m.person.id} className="flex gap-3 rounded-xl bg-muted p-3">
                    <Avatar className="ring-2 ring-primary">
                      <AvatarFallback>{initialsOf(m.person.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="font-semibold">
                        {m.person.name} · {m.person.role}
                      </p>
                      <p className="text-sm">
                        {m.fills.length
                          ? `Закрывает дыру: ${m.fills.map((s) => SKILL_LABELS[s].toLowerCase()).join(', ')}`
                          : 'Дыр не закрывает, но держит команду вместе'}
                      </p>
                      <p className="text-xs text-muted-foreground">{m.person.review}</p>
                    </div>
                  </li>
                ))}
              </ul>

              {team.missing.length > 0 ? (
                <p className="text-sm">
                  <span className="font-semibold">Ещё не хватает:</span>{' '}
                  {team.missing.map((s) => SKILL_LABELS[s].toLowerCase()).join(', ')}. Слоты помогут.
                </p>
              ) : (
                <p className="text-sm">
                  <span className="font-semibold">Все 6 областей закрыты.</span> Осталось только перестать откладывать.
                </p>
              )}

              <div className="flex gap-3 rounded-xl bg-secondary p-3 text-secondary-foreground">
                <FlaskConicalIcon className="size-5 shrink-0" aria-hidden />
                <div className="flex flex-col gap-0.5">
                  <p className="label-caps text-xs">Микро-эксперимент</p>
                  <p className="text-sm">{team.experiment}</p>
                </div>
              </div>
              <FakeAiNote />
            </CardContent>
          </Card>

          <section className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-2xl">
              <UsersIcon className="size-5 text-primary" aria-hidden />
              Кто тебя дополняет
            </h3>
            {ranked.map((m) => (
              <Card key={m.person.id} size="sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      {m.person.name}
                      <span className="block text-sm font-normal text-muted-foreground">
                        {m.person.role} · {m.person.city}
                      </span>
                    </span>
                    <Badge variant={m.score >= 70 ? 'default' : 'outline'}>{m.score}%</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Progress value={m.score} />
                  <ul className="flex flex-col gap-0.5 text-sm">
                    {m.reasons.map((r) => (
                      <li key={r.text} className={r.points < 0 ? 'text-muted-foreground' : ''}>
                        {r.points >= 0 ? '+ ' : '− '}
                        {r.text}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <SparklesIcon className="size-4" aria-hidden />
              Все люди вымышленные, совпадения с вашим бывшим кофаундером случайны.
            </p>
          </section>
        </>
      )}
    </div>
  )
}
