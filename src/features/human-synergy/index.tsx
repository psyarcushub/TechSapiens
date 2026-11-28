import { useMemo, useState } from 'react'
import { BotIcon, PuzzleIcon, RotateCcwIcon, SendIcon, SparklesIcon, FlaskConicalIcon, UsersIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { askFakeAi } from '../../lib/fake-ai'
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
import { Input } from '@/components/ui/input'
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
      <StepTitle n={1} caps="Зачем это нужно" title="Команда из недостающих кусочков" />
      <section className="poster flex flex-col gap-3 rounded-xl p-6">
        <p className="label-caps text-xs">Connect less. Create more.</p>
        <h2 className="text-3xl leading-tight">Ищем не похожих, а недостающих</h2>
        <p className="text-base">
          Пять вопросов, и мы соберём команду, где каждый закрывает чужую дыру. Клоны тебя нам не нужны: один ты у нас уже есть.
        </p>
      </section>

      <StepTitle n={2} caps="Ввод данных" title="Пять вопросов о тебе" />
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

      <StepTitle n={3} caps="Ответ «ИИ» на заготовках" title="Что сказал Synergy AI" fake />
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
      )}

      <AskSynergyAi />

      <StepTitle n={4} caps="Следующий шаг" title="Кому написать первым" />
      {!ready ? (
        <p className="text-sm text-muted-foreground">
          Ответь на все 5 вопросов выше, и здесь появятся люди, которые тебя дополняют. Им можно написать уже сегодня.
        </p>
      ) : (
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
      )}
    </div>
  )
}

function StepTitle({ n, caps, title, fake }: { n: number; caps: string; title: string; fake?: boolean }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="label-caps text-xs text-muted-foreground">{caps}</p>
        <h2 className="flex flex-wrap items-center gap-2 text-2xl leading-tight lg:text-3xl">
          {title}
          {fake && <Badge variant="outline">понарошку</Badge>}
        </h2>
      </div>
    </div>
  )
}

const AI_QUESTIONS = ['Кого мне не хватает?', 'С кем я точно поругаюсь?', 'Какой продукт нам запустить?', 'Я стратег?']

const AI_REPLIES = [
  'Тебе не хватает человека, который скажет «нет» твоей пятой идее за неделю. Ищи тестировщика с опытом в продажах.',
  'Проанализировал 0 гигабайт твоих переписок: поругаешься с тем, кто пишет «давайте созвонимся» без повестки. Это нормально.',
  'Запускайте сервис, который находит потерянные носки по фото. Шучу. Но рынок носков огромен, проверьте.',
  'Синергия 146%. Математика так не работает, но мне нравится ваш настрой.',
  'Мои нейроны посовещались: тебе нужен дизайнер, который не боится таблиц. Такие существуют, говорят.',
  'Ты не стратег. Ты человек, который доводит до конца. Это реже и ценнее.',
  'Совет: встреча на 10 минут с человеком, совсем на тебя не похожим. Самые ценные связи начинаются с «а ты чем вообще занимаешься?».',
]

function AskSynergyAi() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useLocalState<{ q: string; a: string } | null>('human-synergy:ai', null)
  const [thinking, setThinking] = useState(false)

  const ask = (q: string) => {
    const text = q.trim()
    if (!text || thinking) return
    setThinking(true)
    askFakeAi(text, { delayMs: 700, replies: AI_REPLIES })
      .then((a) => setAnswer({ q: text, a }))
      .catch(() => setAnswer({ q: text, a: 'Я задумался. Спроси ещё раз чуть позже.' }))
      .finally(() => {
        setThinking(false)
        setQuestion('')
      })
  }

  const saved = answer && typeof answer === 'object' && typeof answer.a === 'string' ? answer : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BotIcon className="size-5 text-primary" aria-hidden />
          Спросить Synergy AI
        </CardTitle>
        <CardDescription>Задай вопрос про команду или выбери готовый</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {AI_QUESTIONS.map((q) => (
            <Button key={q} size="sm" variant="outline" className="min-h-11" disabled={thinking} onClick={() => ask(q)}>
              {q}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            className="h-11"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') ask(question)
            }}
            placeholder="Свой вопрос"
            aria-label="Свой вопрос для ИИ"
          />
          <Button size="icon-lg" aria-label="Спросить" disabled={!question.trim() || thinking} onClick={() => ask(question)}>
            <SendIcon />
          </Button>
        </div>
        {thinking && <p className="animate-pulse text-sm text-muted-foreground">ИИ делает умное лицо…</p>}
        {!thinking && saved && (
          <div className="anim-pop flex flex-col gap-1 rounded-xl bg-secondary p-3 text-secondary-foreground">
            <p className="label-caps text-xs">Вопрос: {saved.q}</p>
            <p className="text-sm">{saved.a}</p>
          </div>
        )}
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <SparklesIcon className="size-4 shrink-0" aria-hidden />
          ИИ понарошку: отвечает заготовленными фразами, нейросети нет
        </p>
      </CardContent>
    </Card>
  )
}
