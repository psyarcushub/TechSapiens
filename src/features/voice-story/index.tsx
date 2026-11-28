import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Toaster, toast } from 'sonner'
import { del as idbDel, get as idbGet, set as idbSet } from 'idb-keyval'
import { BotIcon, CheckIcon, MicIcon, PauseIcon, PlayIcon, SquareIcon, Trash2Icon, UsersIcon, WandSparklesIcon } from 'lucide-react'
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

const WHY_VOICE = [
  'Голосом не получится написать «стратег-визионер» с серьёзным лицом.',
  'Слышно, как ты говоришь о деле: спокойно, с огнём или с шутками. Это и есть вайб.',
  '30 секунд быстрее любой анкеты, а подбор людей становится точнее.',
]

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
const AUDIO_KEY = 'voice-story:audio'
const TOASTER = 'voice-story'

function say(text: string) {
  toast(text, { toasterId: TOASTER })
}

interface RecordingMeta {
  kind: 'none' | 'real' | 'demo'
  sec: number
  at: number
}

const NO_RECORDING: RecordingMeta = { kind: 'none', sec: 0, at: 0 }

/** Демо-звук без файлов: три коротких «кряка», если браузер не умеет читать текст вслух. */
function playDemoBeeps(): number {
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
    const Ctx = w.AudioContext ?? w.webkitAudioContext
    if (!Ctx) return 0
    const ctx = new Ctx()
    const t = ctx.currentTime
    ;[0, 0.35, 0.7].forEach((at, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(520 - i * 60, t + at)
      gain.gain.setValueAtTime(0.0001, t + at)
      gain.gain.exponentialRampToValueAtTime(0.12, t + at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.25)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t + at)
      osc.stop(t + at + 0.3)
    })
    window.setTimeout(() => {
      try {
        ctx.close().catch(() => undefined)
      } catch {
        // уже закрыт
      }
    }, 1400)
    return 1200
  } catch {
    return 0
  }
}

function VoiceStoryPage() {
  const [saved, setSaved] = useLocalState<VoiceProfile>('voice-story:profile', EMPTY)
  const [text, setText] = useState<string>(() => (typeof saved?.text === 'string' ? saved.text : ''))
  const [supported, setSupported] = useState(false)
  const [recording, setRecording] = useState(false)
  const [starting, setStarting] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [micError, setMicError] = useState('')
  const [draft, setDraft] = useState<Omit<VoiceProfile, 'text'> | null>(null)
  const [metaRaw, setMeta] = useLocalState<RecordingMeta>('voice-story:recording', NO_RECORDING)
  const meta: RecordingMeta =
    metaRaw && (metaRaw.kind === 'real' || metaRaw.kind === 'demo')
      ? { kind: metaRaw.kind, sec: typeof metaRaw.sec === 'number' ? metaRaw.sec : 0, at: typeof metaRaw.at === 'number' ? metaRaw.at : 0 }
      : NO_RECORDING
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const recRef = useRef<Recognizer | null>(null)
  const baseRef = useRef('')
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const secondsRef = useRef(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string | null>(null)
  const playTimer = useRef<number | null>(null)

  const setUrl = (url: string | null) => {
    if (urlRef.current) {
      try {
        URL.revokeObjectURL(urlRef.current)
      } catch {
        // уже освобождён
      }
    }
    urlRef.current = url
    setAudioUrl(url)
  }

  useEffect(() => {
    setSupported(getRecognizer() !== null)
    return () => {
      try {
        recRef.current?.stop()
      } catch {
        // уже остановлено
      }
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop()
        streamRef.current?.getTracks().forEach((t) => t.stop())
        audioRef.current?.pause()
        window.speechSynthesis?.cancel()
        if (playTimer.current) window.clearTimeout(playTimer.current)
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      } catch {
        // всё уже выключено
      }
    }
  }, [])

  // Настоящая запись лежит в хранилище браузера и переживает перезагрузку
  useEffect(() => {
    if (meta.kind !== 'real' || audioUrl) return
    let alive = true
    idbGet(AUDIO_KEY)
      .then((blob: unknown) => {
        if (!alive) return
        if (blob instanceof Blob && blob.size > 0) setUrl(URL.createObjectURL(blob))
        else setMeta(NO_RECORDING)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.kind])

  useEffect(() => {
    if (!recording) return
    const id = setInterval(
      () =>
        setSeconds((s) => {
          secondsRef.current = s + 1
          return s + 1
        }),
      1000,
    )
    return () => clearInterval(id)
  }, [recording])

  useEffect(() => {
    if (recording && seconds >= LIMIT_SEC) stop()
  }, [recording, seconds]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Микрофона нет или он запрещён: вместо ошибки подписанная демо-запись. */
  const fallbackDemo = (reason: string) => {
    stopPlay()
    setUrl(null)
    idbDel(AUDIO_KEY).catch(() => undefined)
    if (!text.trim()) setText(EXAMPLE)
    setMeta({ kind: 'demo', sec: 12, at: Date.now() })
    setRecording(false)
    setMicError('')
    say(`${reason} Вот демо-запись: её можно прослушать и разобрать.`)
  }

  /** Распознавание текста браузером: необязательный бонус к записи. */
  const startRecognizer = () => {
    const Ctor = getRecognizer()
    if (!Ctor) return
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
      rec.onerror = () => setMicError('Голос записывается, но текст браузер не разобрал. Допиши рассказ руками ниже.')
      rec.onend = () => undefined
      recRef.current = rec
      rec.start()
    } catch {
      // без распознавания запись всё равно идёт
    }
  }

  const start = async () => {
    if (recording || starting) return
    setMicError('')
    stopPlay()
    let md: MediaDevices | undefined
    try {
      md = navigator.mediaDevices
    } catch {
      md = undefined
    }
    if (!md?.getUserMedia || typeof MediaRecorder === 'undefined') {
      fallbackDemo('Микрофон в этом браузере недоступен.')
      return
    }
    setStarting(true)
    try {
      const stream = await md.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        try {
          stream.getTracks().forEach((t) => t.stop())
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
          if (blob.size === 0) {
            fallbackDemo('Запись получилась пустой.')
            return
          }
          setUrl(URL.createObjectURL(blob))
          idbSet(AUDIO_KEY, blob).catch(() => undefined)
          setMeta({ kind: 'real', sec: Math.max(1, secondsRef.current), at: Date.now() })
          say('Запись готова: можно прослушать')
        } catch {
          fallbackDemo('Запись не сохранилась.')
        }
      }
      streamRef.current = stream
      recorderRef.current = recorder
      recorder.start()
      secondsRef.current = 0
      setSeconds(0)
      setRecording(true)
      startRecognizer()
    } catch {
      fallbackDemo('Микрофон не дался.')
    } finally {
      setStarting(false)
    }
  }

  function stop() {
    try {
      recRef.current?.stop()
    } catch {
      // уже остановлено
    }
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop()
      else streamRef.current?.getTracks().forEach((t) => t.stop())
    } catch {
      // уже остановлено
    }
    setRecording(false)
  }

  function stopPlay() {
    try {
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
    } catch {
      // нечего останавливать
    }
    if (playTimer.current) window.clearTimeout(playTimer.current)
    playTimer.current = null
    setPlaying(false)
  }

  const play = () => {
    if (playing) {
      stopPlay()
      return
    }
    if (meta.kind === 'real' && audioUrl) {
      try {
        const audio = new Audio(audioUrl)
        audioRef.current = audio
        audio.onended = () => setPlaying(false)
        setPlaying(true)
        audio.play().catch(() => {
          setPlaying(false)
          say('Браузер не дал включить звук. Попробуй ещё раз')
        })
      } catch {
        setPlaying(false)
        say('Не получилось включить запись')
      }
      return
    }
    if (meta.kind === 'real' && !audioUrl) {
      say('Запись ещё достаётся из памяти браузера, секунду')
      return
    }
    // Демо-запись: читает текст голосом браузера, а если не умеет — крякает
    try {
      const synth = window.speechSynthesis
      if (synth && typeof SpeechSynthesisUtterance !== 'undefined') {
        const u = new SpeechSynthesisUtterance((text.trim() || EXAMPLE).slice(0, 400))
        u.lang = 'ru-RU'
        u.onend = () => setPlaying(false)
        u.onerror = () => setPlaying(false)
        synth.cancel()
        synth.speak(u)
        setPlaying(true)
        say('Демо-запись: текст читает голос браузера')
        return
      }
    } catch {
      // падаем на кряки
    }
    const ms = playDemoBeeps()
    setPlaying(true)
    playTimer.current = window.setTimeout(() => setPlaying(false), ms || 1200)
    say('Демо-запись понарошку: вместо голоса кряки уточки')
  }

  const removeRecording = () => {
    stopPlay()
    setUrl(null)
    idbDel(AUDIO_KEY).catch(() => undefined)
    setMeta(NO_RECORDING)
    say('Запись удалена. Рассказ текстом остался')
  }

  const analyze = () => {
    if (recording) stop()
    if (text.trim().length < 5) {
      say('Расскажи хотя бы пару слов или нажми «Пример»')
      return
    }
    setDraft(segment(text))
  }

  const save = () => {
    if (!draft) return
    setSaved({ text: text.trim(), goal: draft.goal, vibe: draft.vibe, skills: draft.skills })
    say('Сохранено: «Сеть с весами» учтёт рассказ')
  }

  const savedOk =
    typeof saved?.vibe === 'string' && saved.vibe !== '' && draft !== null && saved.vibe === draft.vibe &&
    saved.goal === draft.goal && Array.isArray(saved.skills) && saved.skills.join('|') === draft.skills.join('|')

  return (
    <div className="flex flex-col gap-6">
      <Toaster id={TOASTER} position="top-center" />
      {/* 1. Зачем рассказывать голосом */}
      <section className="poster flex flex-col gap-3 rounded-sheet p-5" aria-label="Зачем голосом">
        <p className="label-caps text-xs">Шаг 1 · зачем голосом</p>
        <h2 className="text-2xl leading-tight">Анкету пишут для робота, рассказ — для людей</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {WHY_VOICE.map((w) => (
            <li key={w} className="flex gap-2">
              <CheckIcon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Запись на 30 секунд */}
      <section className="flex flex-col items-center gap-4 rounded-sheet bg-card p-6 text-center ring-1 ring-border">
        <p className="label-caps text-xs text-primary">Шаг 2 · 30 секунд вместо длинной анкеты</p>
        <p className="text-base">Расскажи, чем занимаешься, кого ищешь и что любишь. Как другу в лифте.</p>
        <button
          type="button"
          onClick={recording ? stop : () => void start()}
          disabled={starting}
          className={cn(
            'flex size-32 items-center justify-center rounded-full text-primary-foreground shadow-lg transition-transform active:scale-95',
            recording ? 'animate-pulse bg-destructive' : 'bg-primary',
            starting && 'opacity-70',
          )}
          aria-label={recording ? 'Остановить запись' : 'Начать запись'}
        >
          {recording ? <SquareIcon className="size-12" aria-hidden /> : <MicIcon className="size-14" aria-hidden />}
        </button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {starting
            ? 'Спрашиваем у браузера микрофон…'
            : recording
              ? `Записываю… ${Math.max(0, LIMIT_SEC - seconds)} с. Нажми квадрат, чтобы остановить`
              : supported
                ? 'Нажми и говори. Текст распознаёт сам браузер.'
                : 'Нажми и говори. Текст этот браузер не распознаёт, его можно дописать ниже.'}
        </p>
        {micError && <p className="text-sm text-muted-foreground">{micError}</p>}

        {meta.kind !== 'none' && !recording && (
          <div className="flex w-full flex-col gap-3 rounded-xl bg-muted p-4 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{meta.kind === 'demo' ? 'Демо-запись' : 'Твоя запись'}</span>
              <Badge variant={meta.kind === 'demo' ? 'outline' : 'secondary'}>
                {meta.kind === 'demo' ? 'понарошку, без микрофона' : `${meta.sec} с`}
              </Badge>
            </div>
            {meta.kind === 'demo' && (
              <p className="text-xs text-muted-foreground">
                Микрофон недоступен, поэтому записали пример. Прослушать — значит, браузер прочитает текст рассказа вслух.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11" onClick={play}>
                {playing ? <PauseIcon data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
                {playing ? 'Остановить' : 'Прослушать'}
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => void start()}>
                <MicIcon data-icon="inline-start" />
                Записать заново
              </Button>
              <Button variant="ghost" className="min-h-11" onClick={removeRecording}>
                <Trash2Icon data-icon="inline-start" />
                Удалить
              </Button>
            </div>
          </div>
        )}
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
          <Button size="lg" className="flex-1" onClick={analyze}>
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

      {/* 3. Результат */}
      {draft && (
        <Card className="anim-fade">
          <CardHeader>
            <p className="label-caps text-xs text-primary">Шаг 3 · результат</p>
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
          </CardContent>
        </Card>
      )}

      {/* 4. Что с ним дальше */}
      <section className="flex flex-col gap-3" aria-label="Что дальше">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 4 · что дальше</p>
          <h2 className="text-2xl leading-tight">Рассказ превращается в подбор людей</h2>
          <p className="text-sm text-muted-foreground">
            Цель, вайб и умения уходят в веса «Сети»: там видно, почему тебе советуют именно этих людей. Сам рассказ
            никто, кроме тебя, не видит.
          </p>
        </div>
        {draft ? (
          <>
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
          </>
        ) : (
          !(typeof saved?.vibe === 'string' && saved.vibe !== '') && (
            <p className="rounded-xl bg-muted p-3 text-sm">Сначала запиши рассказ и нажми «Разобрать рассказ» — результат появится выше.</p>
          )
        )}
      </section>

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
