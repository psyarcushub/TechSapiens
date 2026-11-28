import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import useEmblaCarousel from 'embla-carousel-react'
import { Toaster, toast } from 'sonner'
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, DicesIcon, RotateCcwIcon, SendIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { NoSelfArt, ColleaguesArt, SlotArt, ShieldArt, StreetArt } from './art'

export const feature: FeatureManifest = {
  id: 'onboarding',
  title: 'Как устроен ЛинкедАут',
  short: 'Старт',
  icon: 'school',
  kind: 'page',
  order: 800,
  component: Onboarding,
  authors: ['Antonina S.'],
}

interface OnboardingState {
  step: number
  needs: string[]
  cans: string[]
  invited: boolean
  done: boolean
}

const EMPTY: OnboardingState = { step: 0, needs: [], cans: [], invited: false, done: false }

const SLIDES = [
  {
    tag: 'Правило №1',
    part: 'Чем отличается',
    text: 'О себе писать нельзя. Совсем. Только «мне нужно» и «я могу» — без слова «стратег».',
    Art: NoSelfArt,
  },
  {
    tag: 'Правило №2',
    part: 'Чем отличается',
    text: 'Профиль пишут коллеги, с которыми ты реально работал. Хвалить себя — их работа.',
    Art: ColleaguesArt,
  },
  {
    tag: 'Раз в день',
    part: 'Как это работает',
    text: 'Обезьянка кидает какашку в яблоко, крутятся барабаны — и выпадает один человек с планом на 10 минут.',
    Art: SlotArt,
  },
  {
    tag: 'Без спама',
    part: 'Как это работает',
    text: 'Соцбатарейка не даёт тебя заспамить, а уточка крякает только о важном.',
    Art: ShieldArt,
  },
  {
    tag: 'Финал дня',
    part: 'Как это работает',
    text: 'День закрывается только фотографией с улицы. Трава сама себя не потрогает.',
    Art: StreetArt,
  },
]

const NEED_CHIPS = ['Кофаундер', 'Работа', 'Ментор', 'Инвестор', 'Клиенты', 'Просто кофе']
const CAN_CHIPS = ['Код', 'Дизайн', 'Продажи', 'Юридичка', 'Советы', 'Свести с людьми']

const COLLEAGUES = ['Бывший тимлид', 'Соседка по опенспейсу', 'Тот, кто чинил с тобой прод в пятницу']

function clean(s: OnboardingState | null | undefined): OnboardingState {
  return {
    step: typeof s?.step === 'number' ? Math.max(0, Math.min(SLIDES.length - 1, s.step)) : 0,
    needs: Array.isArray(s?.needs) ? s.needs.filter((x) => typeof x === 'string') : [],
    cans: Array.isArray(s?.cans) ? s.cans.filter((x) => typeof x === 'string') : [],
    invited: s?.invited === true,
    done: s?.done === true,
  }
}

function Onboarding() {
  const [raw, setRaw] = useLocalState<OnboardingState>('onboarding:state', EMPTY)
  const [, setDone] = useLocalState<boolean>('onboarding:done', false)
  const s = clean(raw)
  const [emblaRef, emblaApi] = useEmblaCarousel({ startIndex: s.step, loop: false })
  const [current, setCurrent] = useState(s.step)

  useEffect(() => {
    if (!emblaApi) return
    const onSelect = () => {
      try {
        const i = emblaApi.selectedScrollSnap()
        setCurrent(i)
        setRaw((prev) => ({ ...clean(prev), step: i }))
      } catch {
        // не страшно
      }
    }
    emblaApi.on('select', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, setRaw])

  // Если карусель не завелась, листаем без неё: кнопки «Дальше» и точки не молчат
  const go = useCallback(
    (i: number) => {
      const target = Math.max(0, Math.min(SLIDES.length - 1, i))
      try {
        if (emblaApi) {
          emblaApi.scrollTo(target)
          return
        }
      } catch {
        // идём запасным путём
      }
      setCurrent(target)
      setRaw((prev) => ({ ...clean(prev), step: target }))
    },
    [emblaApi, setRaw],
  )

  const toggle = (field: 'needs' | 'cans', chip: string) => {
    setRaw((prev) => {
      const p = clean(prev)
      const list = p[field]
      return { ...p, [field]: list.includes(chip) ? list.filter((x) => x !== chip) : [...list, chip] }
    })
  }

  const invite = () => {
    const now = clean(raw)
    if (now.needs.length === 0 || now.cans.length === 0) {
      toast('Сначала выбери хотя бы по одному чипу в «Мне нужно» и «Я могу»', { toasterId: 'onboarding' })
      return
    }
    setRaw((prev) => ({ ...clean(prev), invited: true, done: true }))
    setDone(true)
    toast('Приглашения улетели понарошку: настоящих писем нет', { toasterId: 'onboarding' })
  }

  const restart = () => {
    setRaw((prev) => ({ ...clean(prev), step: 0, invited: false }))
    setCurrent(0)
    emblaApi?.scrollTo(0, true)
  }

  if (s.invited) {
    return (
      <>
        <Toaster id="onboarding" position="top-center" />
        <InvitesSent needs={s.needs} cans={s.cans} onRestart={restart} />
      </>
    )
  }

  const last = current === SLIDES.length - 1
  const canInvite = s.needs.length > 0 && s.cans.length > 0

  return (
    <div className="flex flex-col gap-4">
      <Toaster id="onboarding" position="top-center" />
      <div className="flex flex-col gap-1">
        <p className="label-caps text-xs text-muted-foreground">Идея одной фразой</p>
        <p className="text-lg leading-snug font-semibold">Нетворкинг, где о тебе пишут другие, а знакомства выпадают в слотах.</p>
      </div>
      <div className="flex items-center gap-3">
        <Progress value={((current + 1) / SLIDES.length) * 100} className="flex-1" />
        <span className="label-caps text-xs text-muted-foreground tabular-nums">
          {current + 1}/{SLIDES.length}
        </span>
      </div>

      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {SLIDES.map((slide, i) => (
            <div key={slide.tag} className="min-w-0 shrink-0 grow-0 basis-full px-0.5" aria-hidden={i !== current}>
              <Card className="h-full">
                <CardContent className="flex flex-col gap-4">
                  <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-muted">
                    <slide.Art />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {i + 1}. {slide.tag}
                    </Badge>
                    <span className="label-caps text-xs text-muted-foreground">{slide.part}</span>
                  </div>
                  <p className="text-xl leading-snug font-semibold">{slide.text}</p>
                  {i === SLIDES.length - 1 && (
                    <>
                      <p className="label-caps text-xs text-primary">Последний шаг: позови коллег</p>
                      <MiniForm needs={s.needs} cans={s.cans} onToggle={toggle} />
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-1" role="tablist" aria-label="Карточки">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.tag}
            type="button"
            role="tab"
            aria-selected={i === current}
            aria-label={`Карточка ${i + 1}`}
            onClick={() => go(i)}
            className="flex size-11 items-center justify-center"
          >
            <span className={cn('h-2.5 rounded-full transition-all', i === current ? 'w-6 bg-primary' : 'w-2.5 bg-muted-foreground/30')} />
          </button>
        ))}
      </div>

      {last ? (
        <div className="flex flex-col gap-2">
          <Button size="lg" onClick={invite} aria-disabled={!canInvite} className={cn(!canInvite && 'opacity-60')}>
            <SendIcon data-icon="inline-start" />
            Позвать 3 коллег написать обо мне
          </Button>
          {!canInvite && (
            <p className="text-center text-sm text-muted-foreground">Выбери хотя бы по одному чипу в «нужно» и «могу»</p>
          )}
          <Button variant="ghost" onClick={() => go(current - 1)}>
            <ArrowLeftIcon data-icon="inline-start" />
            Назад
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => go(current - 1)} disabled={current === 0}>
            <ArrowLeftIcon data-icon="inline-start" />
            Назад
          </Button>
          <Button className="flex-1" onClick={() => go(current + 1)}>
            Дальше
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      )}
      <p className="text-center text-xs text-muted-foreground">Листай карточки пальцем. Прогресс и ответы сохраняются в этом браузере.</p>
    </div>
  )
}

function ChipRow({ label, chips, picked, onToggle }: { label: string; chips: string[]; picked: string[]; onToggle: (c: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="label-caps text-xs text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => {
          const on = picked.includes(c)
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(c)}
              className={cn(
                'min-h-11 rounded-full px-4 text-sm transition-colors',
                on ? 'bg-primary font-semibold text-primary-foreground' : 'bg-card ring-1 ring-border',
              )}
            >
              {on && <CheckIcon className="mr-1 inline size-4" aria-hidden />}
              {c}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MiniForm({
  needs,
  cans,
  onToggle,
}: {
  needs: string[]
  cans: string[]
  onToggle: (field: 'needs' | 'cans', chip: string) => void
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-muted p-4">
      <p className="text-sm">Мини-анкета. Единственное, что ты пишешь о себе сам:</p>
      <ChipRow label="Мне нужно" chips={NEED_CHIPS} picked={needs} onToggle={(c) => onToggle('needs', c)} />
      <ChipRow label="Я могу" chips={CAN_CHIPS} picked={cans} onToggle={(c) => onToggle('cans', c)} />
    </div>
  )
}

function InvitesSent({ needs, cans, onRestart }: { needs: string[]; cans: string[]; onRestart: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <section className="poster anim-pop flex flex-col items-center gap-4 rounded-sheet p-6 text-center">
        <div className="text-6xl leading-none" aria-hidden>
          ✉️ 🕊️ ✉️
        </div>
        <p className="label-caps text-xs">Понарошку</p>
        <h2 className="text-3xl leading-tight">Приглашения улетели!</h2>
        <p className="text-base">
          {countLabel(3, ['коллега', 'коллеги', 'коллег'])} получат просьбу написать о тебе пару честных строк. Настоящих
          писем не было — это демо.
        </p>
      </section>

      <Card>
        <CardContent className="flex flex-col gap-3">
          {COLLEAGUES.map((c, i) => (
            <div key={c} className="anim-fade flex items-center gap-3" style={{ animationDelay: `${i * 150}ms` }}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-lg" aria-hidden>
                {['🧑‍💼', '👩‍💻', '🧯'][i]}
              </span>
              <span className="flex-1 text-sm">{c}</span>
              <Badge variant="secondary">улетело</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 rounded-xl bg-muted p-4 text-sm">
        <p>
          <span className="font-semibold">Тебе нужно:</span> {needs.length ? needs.join(', ') : '—'}
        </p>
        <p>
          <span className="font-semibold">Ты можешь:</span> {cans.length ? cans.join(', ') : '—'}
        </p>
      </div>

      <Button size="lg" asChild>
        <Link to="/f/slot-match">
          <DicesIcon data-icon="inline-start" />
          Крутить первый слот
        </Link>
      </Button>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" asChild>
          <Link to="/">На главную</Link>
        </Button>
        <Button variant="ghost" className="flex-1" onClick={onRestart}>
          <RotateCcwIcon data-icon="inline-start" />
          Ещё раз
        </Button>
      </div>
    </div>
  )
}
