import { useEffect, useState } from 'react'
import { SparklesIcon, XIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EXTRA_STORIES, JOB_STORIES, type JobStory } from './data'

export const feature: FeatureManifest = {
  id: 'agent-feed',
  title: 'Лента агента',
  short: 'Лента',
  icon: 'dynamic_feed',
  kind: 'page',
  order: 10,
  component: AgentFeed,
  authors: ['NataliGenia'],
}

const SLIDE_MS = 4000
const TICK_MS = 100

function AgentFeed() {
  const screen = product.screens.find((s) => s.id === 'agent-feed')
  return (
    <div className="flex flex-col gap-6">
      <JobStories />
      {screen && <ScreenBlocks blocks={screen.blocks} screenId={screen.id} />}
    </div>
  )
}

function JobStories() {
  const [seen, setSeen] = useLocalState<string[]>('agent-feed:seen', [])
  const [extraIds, setExtraIds] = useLocalState<string[]>('agent-feed:extra', [])
  const [openId, setOpenId] = useState<string | null>(null)

  const extras = EXTRA_STORIES.filter((s) => extraIds.includes(s.id))
  const stories: JobStory[] = [...JOB_STORIES, ...extras.map((s) => ({ ...s, fake: true }))]
  const open = stories.find((s) => s.id === openId) ?? null
  const left = EXTRA_STORIES.filter((s) => !extraIds.includes(s.id))

  const markSeen = (id: string) => {
    setSeen((prev) => (Array.isArray(prev) && prev.includes(id) ? prev : [...(prev ?? []), id]))
  }

  const openStory = (id: string) => {
    setOpenId(id)
    markSeen(id)
  }

  const makeStory = () => {
    try {
      const next = left[Math.floor(Math.random() * left.length)]
      if (!next) return
      setExtraIds((prev) => [...(prev ?? []), next.id])
      setSeen((prev) => (prev ?? []).filter((x) => x !== next.id))
      setOpenId(next.id)
      markSeen(next.id)
    } catch {
      // ничего страшного, сториз просто не появится
    }
  }

  const goNextStory = () => {
    const idx = stories.findIndex((s) => s.id === openId)
    const next = stories[idx + 1]
    if (idx >= 0 && next) {
      openStory(next.id)
    } else {
      setOpenId(null)
    }
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="label-caps text-xs text-muted-foreground">Сториз · поиск работы</p>
        {seen.length > 0 && (
          <button
            type="button"
            className="min-h-11 px-1 text-xs text-muted-foreground underline-offset-2 hover:underline"
            onClick={() => setSeen([])}
          >
            Сбросить просмотры
          </button>
        )}
      </div>
      <div className="overflow-x-auto pb-1">
        <ul className="flex w-max gap-3">
          {stories.map((s) => {
            const isSeen = seen.includes(s.id)
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => openStory(s.id)}
                  className="flex w-[76px] flex-col items-center gap-1.5"
                  aria-label={`Сториз «${s.label}»${isSeen ? ', просмотрено' : ''}`}
                >
                  <span
                    className={cn(
                      'flex size-[68px] items-center justify-center rounded-full p-[3px]',
                      isSeen ? 'bg-border' : 'bg-gradient-to-tr from-primary to-accent',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-full items-center justify-center rounded-full border-2 border-background bg-muted text-3xl',
                        isSeen && 'opacity-50 grayscale',
                      )}
                    >
                      {s.emoji}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'line-clamp-2 text-center text-xs leading-tight',
                      isSeen ? 'text-muted-foreground' : 'font-semibold text-foreground',
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              onClick={makeStory}
              disabled={left.length === 0}
              className="flex w-[84px] flex-col items-center gap-1.5 disabled:opacity-50"
            >
              <span className="flex size-[68px] items-center justify-center rounded-full border-2 border-dashed border-primary text-primary">
                <SparklesIcon className="size-7" />
              </span>
              <span className="text-center text-xs leading-tight text-primary">
                {left.length === 0 ? 'Идеи кончились' : 'Агент, сделай мне сториз'}
              </span>
            </button>
          </li>
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">Новые сториз агент берёт из заготовок: ИИ понарошку.</p>

      {open && <StoryViewer key={open.id} story={open} onClose={() => setOpenId(null)} onDone={goNextStory} />}
    </section>
  )
}

function StoryViewer({ story, onClose, onDone }: { story: JobStory; onClose: () => void; onDone: () => void }) {
  const [slide, setSlide] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const total = story.slides.length

  useEffect(() => {
    const id = window.setInterval(() => setElapsed((e) => e + TICK_MS), TICK_MS)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (elapsed < SLIDE_MS) return
    if (slide < total - 1) {
      setSlide((s) => s + 1)
      setElapsed(0)
    } else {
      onDone()
    }
  }, [elapsed, slide, total, onDone])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const next = () => {
    if (slide < total - 1) {
      setSlide(slide + 1)
      setElapsed(0)
    } else {
      onDone()
    }
  }
  const prev = () => {
    setSlide(Math.max(0, slide - 1))
    setElapsed(0)
  }

  const progress = Math.min(100, (elapsed / SLIDE_MS) * 100)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Сториз «${story.label}»`}
      className="dark anim-fade fixed inset-0 z-50 flex items-center justify-center bg-ink/90"
    >
      <div className="poster pt-safe pb-safe relative flex h-full w-full max-w-[440px] flex-col overflow-hidden sm:h-[min(90vh,780px)] sm:rounded-sheet">
        <div className="flex gap-1 px-3 pt-3">
          {story.slides.map((_, i) => (
            <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full bg-white"
                style={{ width: i < slide ? '100%' : i === slide ? `${progress}%` : '0%' }}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 px-3 pt-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-2xl">{story.emoji}</span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold text-white">{story.label}</span>
            <span className="text-xs text-white/70">
              от агента · {slide + 1} из {total}
            </span>
          </div>
          <Button variant="ghost" size="icon" aria-label="Закрыть сториз" className="text-white" onClick={onClose}>
            <XIcon />
          </Button>
        </div>

        <div className="relative flex flex-1 items-center px-6">
          <p key={slide} className="anim-pop text-2xl leading-snug text-white">
            {story.slides[slide] ?? ''}
          </p>
          <button type="button" aria-label="Предыдущий слайд" className="absolute inset-y-0 left-0 w-1/3" onClick={prev} />
          <button type="button" aria-label="Следующий слайд" className="absolute inset-y-0 right-0 w-2/3" onClick={next} />
        </div>

        <div className="flex flex-wrap items-center gap-2 px-6 pb-6">
          <Badge variant="outline">#ищуработу</Badge>
          {story.fake && <Badge>ИИ понарошку</Badge>}
          <span className="text-xs text-white/60">Тапни справа: дальше, слева: назад</span>
        </div>
      </div>
    </div>
  )
}
