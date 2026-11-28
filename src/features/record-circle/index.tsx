import { useEffect, useState } from 'react'
import { ClapperboardIcon, SaveIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import type { ScreenBlock } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { countLabel, timeAgo } from '../../lib/format'

export const feature: FeatureManifest = {
  id: 'record-circle',
  title: 'Мой кружок',
  short: 'Записать',
  icon: 'photo_camera',
  kind: 'page',
  order: 30,
  component: RecordCircle,
  authors: ['Кольцо С.'],
}

interface SavedCircle {
  id: string
  name: string
  mood: string
  seconds: number
  noir: boolean
  emoji: string
  tone: number
  photo: string
  createdAt: number
}

const DEMO_CIRCLES: SavedCircle[] = [
  { id: 'demo-1', name: 'Доброе утро, кружководы', mood: 'Утренний', seconds: 23, noir: false, emoji: '☕', tone: 1, photo: '', createdAt: 0 },
  { id: 'demo-2', name: 'Стою в пробке, всё сложно', mood: 'Из пробки', seconds: 47, noir: true, emoji: '🚗', tone: 3, photo: '', createdAt: 0 },
  { id: 'demo-3', name: 'Кот против пылесоса', mood: 'С котом', seconds: 31, noir: false, emoji: '🐈', tone: 2, photo: '', createdAt: 0 },
]

const NOIR_PHRASES = [
  'Классика кино, Чаплин одобряет.',
  'Не хватает только тапёра за пианино и титра «Тем временем…».',
  'Ч/б скрывает недосып. Гениально.',
  'Снято так, будто на дворе 1927-й, а ты звезда немого кино.',
  'Нуар-детектив: «Она записала кружок. Шёл дождь».',
]

const TONES = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5']
const EMOJIS = ['😎', '🍩', '🌝', '🎡', '🍕', '🫧']
const GRAY = { filter: 'grayscale(1)' }
const SEC_FORMS: [string, string, string] = ['кружок', 'кружка', 'кружков']

function RecordCircle() {
  const screen = product.screens.find((s) => s.id === 'record-circle')
  const blocks = screen?.blocks ?? []
  const intro = blocks.filter((b) => b.kind === 'intro')
  const upload = blocks.find((b) => b.kind === 'upload')
  const chips = blocks.find((b) => b.kind === 'chips')
  const rest = blocks.filter((b) => b.kind !== 'intro' && b.kind !== 'upload' && b.kind !== 'chips')

  const [noir, setNoir] = useLocalState<boolean>('record-circle:noir', false)
  const [circles, setCircles] = useLocalState<SavedCircle[]>('record-circle:circles', DEMO_CIRCLES)
  const [mood, setMood] = useLocalState<string>('record-circle:mood', '')

  return (
    <div className="flex flex-col gap-8">
      {intro.length > 0 && <ScreenBlocks blocks={intro} screenId="record-circle" />}

      <NoirSwitch noir={noir} setNoir={setNoir} />

      <Recorder
        block={upload}
        noir={noir}
        mood={mood}
        onSave={(c) => setCircles((list) => [c, ...(Array.isArray(list) ? list : [])].slice(0, 20))}
      />

      {chips && <MoodPicker block={chips} mood={mood} setMood={setMood} />}

      <MyCircles
        circles={Array.isArray(circles) ? circles : []}
        noir={noir}
        onDelete={(id) => setCircles((list) => list.filter((c) => c?.id !== id))}
        onReset={() => setCircles(DEMO_CIRCLES)}
      />

      {rest.length > 0 && <ScreenBlocks blocks={rest} screenId="record-circle-rest" />}
    </div>
  )
}

function NoirSwitch({ noir, setNoir }: { noir: boolean; setNoir: (v: boolean) => void }) {
  return (
    <Card size="sm" className={cn(noir && 'dark bg-background text-foreground')}>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <Label htmlFor="record-circle-noir" className="cursor-pointer text-base font-semibold">
            Только ч/б
          </Label>
          {noir && (
            <Badge className="anim-pop">
              <ClapperboardIcon />
              Нуар-режим
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          {noir
            ? 'Все кружки уходят в оттенках серого. Цвет для слабаков.'
            : 'Включи, и кружки будут только чёрно-белыми, как в старом кино.'}
        </CardDescription>
        <CardAction>
          <div className="flex min-h-11 items-center px-2">
            <Switch id="record-circle-noir" checked={noir} onCheckedChange={(v) => setNoir(v === true)} />
          </div>
        </CardAction>
      </CardHeader>
    </Card>
  )
}

/** Кружок: фото или цветная заглушка с эмодзи. */
function CircleView({ circle, gray, size = 'size-20' }: { circle: Pick<SavedCircle, 'photo' | 'emoji' | 'tone'>; gray: boolean; size?: string }) {
  return (
    <div
      className={cn('relative shrink-0 overflow-hidden rounded-full ring-2 ring-primary', size)}
      style={gray ? GRAY : undefined}
    >
      {circle.photo ? (
        <img src={circle.photo} alt="" className="size-full object-cover" />
      ) : (
        <div className={cn('flex size-full items-center justify-center text-3xl', TONES[circle.tone % TONES.length] ?? 'bg-chart-1')}>
          <span aria-hidden>{circle.emoji || '⭕'}</span>
        </div>
      )}
    </div>
  )
}

/** Уменьшенная копия фото, чтобы кружок пережил перезагрузку и не раздул хранилище. */
function shrinkPhoto(url: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      const img = new Image()
      img.onload = () => {
        try {
          const side = 160
          const canvas = document.createElement('canvas')
          canvas.width = side
          canvas.height = side
          const ctx = canvas.getContext('2d')
          if (!ctx) return resolve('')
          const s = Math.min(img.width, img.height)
          ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, side, side)
          resolve(canvas.toDataURL('image/jpeg', 0.7))
        } catch {
          resolve('')
        }
      }
      img.onerror = () => resolve('')
      img.src = url
    } catch {
      resolve('')
    }
  })
}

function Recorder({
  block,
  noir,
  mood,
  onSave,
}: {
  block: ScreenBlock | undefined
  noir: boolean
  mood: string
  onSave: (c: SavedCircle) => void
}) {
  const items = block?.items ?? []
  const [photo, setPhoto] = useState<string | null>(null)
  const [stage, setStage] = useState<'idle' | 'busy' | 'done'>('idle')
  const [pick, setPick] = useState(0)
  const [saved, setSaved] = useState(false)
  const [seed, setSeed] = useState(0)

  useEffect(() => {
    if (stage !== 'busy') return
    const timer = window.setTimeout(() => setStage('done'), 1600)
    return () => window.clearTimeout(timer)
  }, [stage])

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo)
    },
    [photo],
  )

  const onFile = (file: File | undefined) => {
    if (!file) return
    try {
      setPhoto(URL.createObjectURL(file))
    } catch {
      setPhoto(null)
    }
    const n = file.size + file.name.length
    setPick(n % Math.max(1, items.length))
    setSeed(n)
    setSaved(false)
    setStage('busy')
  }

  const save = async () => {
    try {
      const small = photo ? await shrinkPhoto(photo) : ''
      onSave({
        id: `c-${Date.now()}`,
        name: noir ? 'Кружок в стиле нуар' : 'Новый кружок',
        mood: mood || 'Без настроения',
        seconds: 15 + (seed % 45),
        noir,
        emoji: EMOJIS[seed % EMOJIS.length] ?? '⭕',
        tone: seed % TONES.length,
        photo: small,
        createdAt: Date.now(),
      })
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }

  const result = items[pick]
  const preview = { photo: photo ?? '', emoji: '🎥', tone: 0 }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          {block?.title || 'Разбор кружка'}
          {noir && <Badge variant="outline">Нуар-режим</Badge>}
        </CardTitle>
        {block?.text && <CardDescription>{block.text}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2">
          <CircleView circle={preview} gray={noir} size="size-48" />
          <p className="label-caps text-xs text-muted-foreground">
            {photo ? 'Превью кружка' : 'Тут будет твой кружок'}
            {noir ? ' · ч/б' : ''}
          </p>
        </div>

        {stage === 'busy' && <p className="text-base text-muted-foreground">Анализируем кружок…</p>}

        {stage === 'done' && result && (
          <div className="anim-fade flex flex-col gap-1.5 rounded-xl bg-secondary p-4">
            {result.badge && (
              <span>
                <Badge variant="secondary">{result.badge}</Badge>
              </span>
            )}
            <p className="text-base font-semibold text-foreground">{result.title}</p>
            {result.text && <p className="text-sm text-muted-foreground">{result.text}</p>}
            {noir && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <ClapperboardIcon className="size-4 shrink-0 text-primary" />
                {NOIR_PHRASES[seed % NOIR_PHRASES.length]}
              </p>
            )}
          </div>
        )}
        {stage === 'done' && block?.done && <p className="text-sm text-muted-foreground">{block.done}</p>}

        <div className="flex flex-wrap gap-2">
          <Button asChild size="lg">
            <label htmlFor="record-circle-upload">
              <UploadIcon data-icon="inline-start" />
              {stage === 'done' ? 'Загрузить другое фото' : block?.button || 'Загрузить фото'}
            </label>
          </Button>
          {stage === 'done' && (
            <Button size="lg" variant={saved ? 'secondary' : 'outline'} onClick={save} disabled={saved}>
              <SaveIcon data-icon="inline-start" />
              {saved ? 'Сохранено' : 'Сохранить кружок'}
            </Button>
          )}
        </div>
        <input
          id="record-circle-upload"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </CardContent>
    </Card>
  )
}

function MoodPicker({ block, mood, setMood }: { block: ScreenBlock; mood: string; setMood: (v: string) => void }) {
  return (
    <section className="flex flex-col gap-3">
      {block.title && <h3 className="text-lg leading-snug">{block.title}</h3>}
      <ToggleGroup
        type="single"
        variant="outline"
        value={mood}
        onValueChange={(v) => setMood(v)}
        className="flex flex-wrap justify-start gap-2"
      >
        {block.items.map((item, i) => (
          <ToggleGroupItem key={`${item.title}-${i}`} value={item.title} className="min-h-11 rounded-full px-4">
            {item.title}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </section>
  )
}

function MyCircles({
  circles,
  noir,
  onDelete,
  onReset,
}: {
  circles: SavedCircle[]
  noir: boolean
  onDelete: (id: string) => void
  onReset: () => void
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg leading-snug">Мои кружки</h3>
        <span className="label-caps text-xs text-muted-foreground">{countLabel(circles.length, SEC_FORMS)}</span>
      </div>
      {circles.length === 0 ? (
        <Card size="sm" className="text-center">
          <CardHeader>
            <CardTitle className="text-base">Кружков пока нет</CardTitle>
            <CardDescription>Загрузи кадр выше или верни заготовки.</CardDescription>
          </CardHeader>
          <CardContent className="items-center">
            <Button variant="outline" onClick={onReset}>
              Вернуть заготовки
            </Button>
          </CardContent>
        </Card>
      ) : (
        circles.map((c, i) => {
          const gray = noir || c?.noir === true
          return (
            <Card key={c?.id ?? i} size="sm">
              <CardContent className="flex items-center gap-3">
                <CircleView
                  circle={{ photo: c?.photo ?? '', emoji: c?.emoji ?? '⭕', tone: Number(c?.tone) || 0 }}
                  gray={gray}
                  size="size-16"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-base font-semibold">{c?.name ?? 'Кружок'}</p>
                  <p className="text-sm text-muted-foreground">
                    0:{String(Number(c?.seconds) || 0).padStart(2, '0')} · {c?.mood ?? 'Без настроения'}
                    {c?.createdAt ? ` · ${timeAgo(c.createdAt)}` : ''}
                  </p>
                  {gray && (
                    <span>
                      <Badge variant="outline">Нуар-режим</Badge>
                    </span>
                  )}
                </div>
                <Button size="icon" variant="ghost" aria-label="Удалить кружок" onClick={() => c?.id && onDelete(c.id)}>
                  <Trash2Icon />
                </Button>
              </CardContent>
            </Card>
          )
        })
      )}
      <p className="text-xs text-muted-foreground">Кружки хранятся только в этом браузере, в ленту они уходят понарошку.</p>
    </section>
  )
}
