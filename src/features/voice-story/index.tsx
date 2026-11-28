import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { BotIcon, CheckIcon, MicIcon, SquareIcon, UsersIcon, WandSparklesIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

export const feature: FeatureManifest = {
  id: 'voice-story',
  title: 'Расскажи голосом',
  short: 'Голос',
  icon: 'record_voice_over',
  kind: 'page',
  order: 12,
  component: VoiceStoryPage,
  authors: ['Syuzana'],
}

// Слова «ИИ-сегментатора»: заготовленные правила по ключевым словам.
// Вайбы и умения те же, что в «Сети с весами» (данные скопированы, чтобы не зависеть от её папки).

type Goal = 'work' | 'leisure' | 'dating'

const GOALS: { id: Goal; label: string; words: string[] }[] = [
  { id: 'work', label: 'Работа', words: ['работ', 'проект', 'стартап', 'клиент', 'команд', 'бизнес', 'карьер', 'кофаундер', 'заказ'] },
  { id: 'leisure', label: 'Досуг', words: ['досуг', 'хобби', 'выходн', 'поход', 'настолк', 'бег', 'музык', 'кино', 'путешеств', 'гулять'] },
  { id: 'dating', label: 'Дейтинг', words: ['свидан', 'отношен', 'пару', 'романт', 'любов', 'вторую половин', 'одинок'] },
]

const VIBES: { id: string; words: string[] }[] = [
  { id: 'спокойный builder', words: ['спокой', 'тихо', 'делаю', 'строю', 'собираю', 'код', 'руками'] },
  { id: 'энергичный продавец', words: ['продаю', 'продаж', 'энерг', 'люблю людей', 'договари', 'быстро'] },
  { id: 'вдумчивый аналитик', words: ['анализ', 'данн', 'цифр', 'дума', 'логик', 'исслед'] },
  { id: 'творческий хаос', words: ['рисую', 'творч', 'иде', 'хаос', 'креатив', 'музык', 'фото'] },
  { id: 'душа компании', words: ['вечерин', 'друз', 'тусов', 'компани', 'шучу', 'общаться'] },
]

const SKILL_WORDS: Record<string, string[]> = {
  Дизайн: ['дизайн', 'интерфейс', 'макет', 'figma', 'рисую'],
  Продажи: ['прода', 'клиент', 'воронк', 'сделк'],
  React: ['react', 'фронт', 'сайт', 'прилож'],
  Python: ['python', 'питон', 'бэкенд', 'бот', 'данн'],
  Юристика: ['юрист', 'договор', 'прав', 'юрид'],
  Питчи: ['питч', 'инвест', 'презентац', 'выступ'],
  Маркетинг: ['маркет', 'реклам', 'смм', 'продвиж', 'текст'],
  Финансы: ['финанс', 'деньг', 'бюджет', 'юнит', 'бухгалт'],
  Найм: ['найм', 'нанима', 'нанять', 'рекрут', 'собес'],
  Фотография: ['фото', 'съёмк', 'съемк', 'камер'],
  Готовка: ['готов', 'кухн', 'хинкали', 'печь'],
  Бег: ['бег', 'пробеж', 'марафон'],
  Настолки: ['настолк', 'игр'],
  Музыка: ['музык', 'гитар', 'концерт', 'пою'],
  Йога: ['йог', 'медитац'],
}

const SKILLS = Object.keys(SKILL_WORDS)

const EXAMPLE =
  'Я делаю бэкенд на Python и спокойно собираю ботов. Ищу проект или стартап, где нужен человек, который доводит до прода. На выходных бегаю и играю в настолки.'

interface VoiceProfile {
  text: string
  goal: string
  vibe: string
  skills: string[]
}

const EMPTY: VoiceProfile = { text: '', goal: '', vibe: '', skills: [] }

function countHits(text: string, words: string[]): number {
  return words.reduce((n, w) => (text.includes(w) ? n + 1 : n), 0)
}

/** «ИИ-сегментатор»: никакой нейросети, только правила по ключевым словам. */
function segment(raw: string): Omit<VoiceProfile, 'text'> {
  const t = raw.toLowerCase()
  let goal: Goal = 'work'
  let best = 0
  for (const g of GOALS) {
    const n = countHits(t, g.words)
    if (n > best) {
      best = n
      goal = g.id
    }
  }
  let vibe = VIBES[0]?.id ?? ''
  let bestV = 0
  for (const v of VIBES) {
    const n = countHits(t, v.words)
    if (n > bestV) {
      bestV = n
      vibe = v.id
    }
  }
  const skills = SKILLS.filter((s) => countHits(t, SKILL_WORDS[s] ?? []) > 0).slice(0, 4)
  return { goal, vibe, skills }
}

// Минимальное описание встроенного распознавания речи браузера
interface SpeechResultList {
  length: number
  [i: number]: { 0: { transcript: string }; isFinal: boolean }
}
interface SpeechEventLike {
  resultIndex: number
  results: SpeechResultList
}
interface Recognizer {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SpeechEventLike) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start: () => void
  stop: () => void
}
type RecognizerCtor = new () => Recognizer

function getRecognizer(): RecognizerCtor | null {
  try {
    const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor }
    return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
  } catch {
    return null
  }
}

const LIMIT_SEC = 30

function VoiceStoryPage() {
  const [saved, setSaved] = useLocalState<VoiceProfile>('voice-story:profile', EMPTY)
  const [text, setText] = useState<string>(() => (typeof saved?.text === 'string' ? saved.text : ''))
  const [supported, setSupported] = useState(false)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [micError, setMicError] = useState('')
  const [draft, setDraft] = useState<Omit<VoiceProfile, 'text'> | null>(null)
  const recRef = useRef<Recognizer | null>(null)
  const baseRef = useRef('')

  useEffect(() => {
    setSupported(getRecognizer() !== null)
    return () => {
      try {
        recRef.current?.stop()
      } catch {
        // уже остановлено
      }
    }
  }, [])

  useEffect(() => {
    if (!recording) return
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [recording])

  useEffect(() => {
    if (recording && seconds >= LIMIT_SEC) stop()
  }, [recording, seconds]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    setMicError('')
    const Ctor = getRecognizer()
    if (!Ctor) {
      setSupported(false)
      return
    }
    try {
      const rec = new Ctor()
      rec.lang = 'ru-RU'
      rec.continuous = true
      rec.interimResults = true
      baseRef.current = text ? text.trim() + ' ' : ''
      rec.onresult = (e) => {
        try {
          let all = ''
          for (let i = 0; i < e.results.length; i++) all += e.results[i]?.[0]?.transcript ?? ''
          setText(baseRef.current + all)
        } catch {
          // кусок речи не разобрался, едем дальше
        }
      }
      rec.onerror = () => setMicError('Микрофон не дался. Можно просто написать текстом ниже.')
      rec.onend = () => setRecording(false)
      recRef.current = rec
      rec.start()
      setSeconds(0)
      setRecording(true)
    } catch {
      setMicError('Не получилось включить запись. Напиши рассказ текстом, это тоже 30 секунд.')
      setRecording(false)
    }
  }

  function stop() {
    try {
      recRef.current?.stop()
    } catch {
      // уже остановлено
    }
    setRecording(false)
  }

  const analyze = () => {
    if (recording) stop()
    setDraft(segment(text))
  }

  const save = () => {
    if (!draft) return
    setSaved({ text: text.trim(), goal: draft.goal, vibe: draft.vibe, skills: draft.skills })
  }

  const savedOk =
    typeof saved?.vibe === 'string' && saved.vibe !== '' && draft !== null && saved.vibe === draft.vibe &&
    saved.goal === draft.goal && Array.isArray(saved.skills) && saved.skills.join('|') === draft.skills.join('|')

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col items-center gap-4 rounded-sheet bg-card p-6 text-center ring-1 ring-border">
        <p className="label-caps text-xs text-muted-foreground">Никаких длинных анкет: 30 секунд рассказа</p>
        <p className="text-base">Расскажи, чем занимаешься, кого ищешь и что любишь. Как другу в лифте.</p>
        {supported ? (
          <>
            <button
              type="button"
              onClick={recording ? stop : start}
              className={cn(
                'flex size-32 items-center justify-center rounded-full text-primary-foreground shadow-lg transition-transform active:scale-95',
                recording ? 'animate-pulse bg-destructive' : 'bg-primary',
              )}
              aria-label={recording ? 'Остановить запись' : 'Начать запись'}
            >
              {recording ? <SquareIcon className="size-12" aria-hidden /> : <MicIcon className="size-14" aria-hidden />}
            </button>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {recording ? `Слушаю… ${Math.max(0, LIMIT_SEC - seconds)} с` : 'Нажми и говори. Распознаёт сам браузер.'}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span className="flex size-24 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MicIcon className="size-10" aria-hidden />
            </span>
            <p className="text-sm text-muted-foreground">
              Этот браузер не умеет распознавать речь. Напиши рассказ свободным текстом ниже.
            </p>
          </div>
        )}
        {micError && <p className="text-sm text-destructive">{micError}</p>}
      </section>

      <div className="flex flex-col gap-2">
        <Label htmlFor="voice-story-text">Твой рассказ</Label>
        <Textarea
          id="voice-story-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={1500}
          placeholder="Например: я делаю бэкенд, ищу стартап, по выходным бегаю…"
        />
        <div className="flex flex-wrap gap-2">
          <Button size="lg" className="flex-1" onClick={analyze} disabled={text.trim().length < 5}>
            <WandSparklesIcon data-icon="inline-start" />
            Разобрать рассказ
          </Button>
          {!text && (
            <Button size="lg" variant="outline" onClick={() => setText(EXAMPLE)}>
              Пример
            </Button>
          )}
        </div>
      </div>

      {draft && (
        <Card className="anim-fade">
          <CardHeader>
            <p className="label-caps flex items-center gap-1.5 text-xs text-primary">
              <BotIcon className="size-4" aria-hidden />
              ИИ-сегментатор
            </p>
            <CardTitle className="text-xl">Вот что я понял</CardTitle>
            <CardDescription>
              Это не нейросеть, а заготовленные правила по ключевым словам. Ошибся — поправь одним тапом.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <p className="label-caps text-xs text-muted-foreground">Цель</p>
              <ToggleGroup
                type="single"
                variant="outline"
                value={draft.goal}
                onValueChange={(v) => v && setDraft({ ...draft, goal: v })}
                className="w-full"
              >
                {GOALS.map((g) => (
                  <ToggleGroupItem key={g.id} value={g.id} className="min-h-11 flex-1">
                    {g.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="label-caps text-xs text-muted-foreground">Вайб</p>
              <ToggleGroup
                type="single"
                variant="outline"
                value={draft.vibe}
                onValueChange={(v) => v && setDraft({ ...draft, vibe: v })}
                className="flex w-full flex-wrap justify-start gap-2"
              >
                {VIBES.map((v) => (
                  <ToggleGroupItem key={v.id} value={v.id} className="min-h-11 rounded-full px-3">
                    {v.id}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="label-caps text-xs text-muted-foreground">Умения</p>
              <ToggleGroup
                type="multiple"
                variant="outline"
                value={draft.skills}
                onValueChange={(v) => setDraft({ ...draft, skills: Array.isArray(v) ? v : [] })}
                className="flex w-full flex-wrap justify-start gap-2"
              >
                {SKILLS.map((s) => (
                  <ToggleGroupItem key={s} value={s} className="min-h-11 rounded-full px-3">
                    {s}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {draft.skills.length === 0 && (
                <p className="text-xs text-muted-foreground">Умений не услышал. Отметь сам, это один тап.</p>
              )}
            </div>
            <Button size="lg" onClick={save} variant={savedOk ? 'secondary' : 'default'}>
              <CheckIcon data-icon="inline-start" />
              {savedOk ? 'Сохранено, сеть учтёт' : 'Сохранить для подбора'}
            </Button>
            {savedOk && (
              <Button asChild variant="outline" size="lg">
                <Link to="/f/network">
                  <UsersIcon data-icon="inline-start" />
                  Смотреть людей в сети
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {!draft && typeof saved?.vibe === 'string' && saved.vibe !== '' && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-base">Сохранённый профиль для подбора</CardTitle>
            <CardDescription>Хранится только в этом браузере.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            <Badge>{GOALS.find((g) => g.id === saved.goal)?.label ?? 'Работа'}</Badge>
            <Badge variant="secondary">{saved.vibe}</Badge>
            {(Array.isArray(saved.skills) ? saved.skills : []).map((s) => (
              <Badge key={String(s)} variant="outline">
                {String(s)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
