import { BotIcon, CalendarIcon, CodeIcon, FolderKanbanIcon, MessageSquareTextIcon, ShieldCheckIcon } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { ScreenBlocks } from '../../app/ScreenBlocks'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { StepLabel, VouchProfile } from './VouchProfile'
import { SelfAboutBlock } from './SelfAbout'
import { AskReview, PBO_TOASTER } from './AskReview'

export const feature: FeatureManifest = {
  id: 'profile-by-others',
  title: 'Профиль от других',
  short: 'Профиль',
  icon: 'reviews',
  kind: 'page',
  order: 110,
  component: ProfileByOthers,
  authors: ['Alexey B.'],
}

type SourceId = 'projects' | 'code' | 'posts' | 'calendar'

const SOURCES: { id: SourceId; label: string; hint: string; Icon: typeof CodeIcon }[] = [
  { id: 'projects', label: 'Проекты', hint: 'Портфолио и трекеры задач', Icon: FolderKanbanIcon },
  { id: 'code', label: 'Код', hint: 'Публичные репозитории', Icon: CodeIcon },
  { id: 'posts', label: 'Посты', hint: 'Что ты писал, кроме «я стратег»', Icon: MessageSquareTextIcon },
  { id: 'calendar', label: 'Календарь', hint: 'Только факт встреч, без названий', Icon: CalendarIcon },
]

const FACTS: { source: SourceId; text: string }[] = [
  { source: 'projects', text: 'Довёл до релиза 3 проекта из 5 начатых. Для индустрии это почти чудо.' },
  { source: 'projects', text: 'В двух проектах был единственным, кто закрывал задачи в пятницу вечером.' },
  { source: 'code', text: '412 коммитов за год, из них 37 с сообщением «фикс фикса».' },
  { source: 'code', text: 'Чаще всего чинит оплату и формы. Видимо, это судьба.' },
  { source: 'posts', text: 'Ни разу не назвал себя визионером. Агент проверил дважды.' },
  { source: 'posts', text: 'Пишет отчёты о прогрессе, а не мотивационные цитаты: 14 из 15 постов.' },
  { source: 'calendar', text: 'В среднем 6 встреч в неделю, 2 из них можно было заменить письмом.' },
  { source: 'calendar', text: 'Свободные окна для кофе: вторник и четверг после 16:00.' },
]

const DEFAULT_PERMS: Record<SourceId, boolean> = { projects: true, code: false, posts: false, calendar: false }

function ProfileByOthers() {
  const screen = product.screens.find((s) => s.id === 'profile-by-others')
  const blocks = screen?.blocks ?? []
  const needCanBlocks = blocks.filter((b) => b.kind === 'form')
  const reviewBlocks = blocks.filter((b) => b.kind === 'cards')
  const imageBlocks = blocks.filter((b) => b.kind !== 'form' && b.kind !== 'cards')
  const screenId = screen?.id ?? 'profile-by-others'

  return (
    <div className="flex flex-col gap-8">
      <Toaster id={PBO_TOASTER} position="top-center" />
      <VouchProfile
        needCan={
          <section className="flex flex-col gap-3">
            <StepLabel n={1} label="Что мне нужно / что я могу" title="Единственное, что ты пишешь сам" />
            {needCanBlocks.length > 0 && <ScreenBlocks blocks={needCanBlocks} screenId={screenId} />}
          </section>
        }
        reviewsExtra={reviewBlocks.length > 0 ? <ScreenBlocks blocks={reviewBlocks} screenId={screenId} /> : null}
        imageExtra={
          <>
            {imageBlocks.length > 0 && <ScreenBlocks blocks={imageBlocks} screenId={screenId} />}
            <SelfAboutBlock />
            <AgentFacts />
          </>
        }
      />

      <section className="flex flex-col gap-3">
        <StepLabel n={4} label="Мало отзывов?" title="Попроси того, с кем делал дело" />
        <AskReview />
      </section>
    </div>
  )
}

function AgentFacts() {
  const [perms, setPerms] = useLocalState<Record<SourceId, boolean>>('profile-by-others:perms', DEFAULT_PERMS)
  const facts = FACTS.filter((f) => perms?.[f.source])
  const labelOf = (id: SourceId) => SOURCES.find((s) => s.id === id)?.label ?? id

  return (
      <section className="flex flex-col gap-3">
        <p className="label-caps text-xs text-muted-foreground">Цифровой след</p>
        <h2 className="text-2xl leading-tight">Агент-привратник</h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          Сам о себе ты писать не можешь, но можешь пустить агента посмотреть на твои дела. Ты решаешь, куда ему можно.
        </p>
        <Card size="sm">
          <CardContent className="flex flex-col divide-y divide-border">
            {SOURCES.map((s) => (
              <div key={s.id} className="flex min-h-14 items-center gap-3 py-2">
                <s.Icon className="size-5 shrink-0 text-primary" />
                <Label htmlFor={`pbo-${s.id}`} className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="text-base font-semibold">{s.label}</span>
                  <span className="text-sm font-light text-muted-foreground">{s.hint}</span>
                </Label>
                <Switch
                  id={`pbo-${s.id}`}
                  checked={!!perms?.[s.id]}
                  onCheckedChange={(v) => {
                    setPerms((p) => ({ ...DEFAULT_PERMS, ...p, [s.id]: v === true }))
                    toast(v === true ? `Агент заглянет в «${s.label}» понарошку` : `«${s.label}» закрыто для агента`, {
                      toasterId: PBO_TOASTER,
                    })
                  }}
                  aria-label={s.label}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card size="sm" className="bg-muted">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BotIcon className="size-5 text-primary" />
              Что нашёл агент
            </CardTitle>
            <CardDescription>
              Это не отзывы людей: отзывы выше пишут только коллеги. Здесь {countLabel(facts.length, ['факт', 'факта', 'фактов'])} из открытых тобой источников.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {facts.length === 0 && (
              <p className="text-sm text-muted-foreground">Все двери закрыты. Агент грустно сидит у входа и ничего не знает.</p>
            )}
            {facts.map((f) => (
              <div key={f.text} className="flex flex-col gap-1.5 rounded-xl bg-card p-3 ring-1 ring-border">
                <p className="text-[15px] leading-snug">{f.text}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">{labelOf(f.source)}</Badge>
                  <Badge variant="secondary">
                    <ShieldCheckIcon data-icon="inline-start" />
                    собрал агент, понарошку
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
  )
}
