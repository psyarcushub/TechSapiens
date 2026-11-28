import { Link, useNavigate } from 'react-router'
import { Toaster } from 'sonner'
import { BatteryFullIcon, BatteryLowIcon, BatteryMediumIcon, BatteryWarningIcon, BirdIcon, DicesIcon, GaugeIcon, TreesIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { pathFor, useFeatures } from '../../app/features-context'
import { WidgetGrid } from '../../app/FeatureView'
import { ProductHero } from '../../app/ProductHero'
import { product } from '../../lib/product'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { EmptyState, Icon, Section } from '../../ui'
import { Button } from '@/components/ui/button'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { UnexpectedWeek } from './UnexpectedWeek'
import { NewcomerWidget } from './NewcomerWidget'
import { NeedCanStarter, TodayStep } from './TodayStep'
import { KittyMode } from './KittyMode'
import { HomeHero, PeopleShowcase } from './Showcase'

export const feature: FeatureManifest = {
  id: 'home',
  title: 'Главная',
  icon: 'home',
  kind: 'page',
  order: 0,
  component: HomePage,
  authors: ['Daniel', 'Sofia', 'Syuzana', 'Eugene U.'],
}

const BATTERY_MAX = 3

interface Battery {
  week: string
  left: number
}

/** Понедельник текущей недели: батарейка заряжается каждый понедельник. */
function weekKey(): string {
  const d = new Date()
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function BatteryCta() {
  const navigate = useNavigate()
  const week = weekKey()
  const [battery] = useLocalState<Battery>('home:battery', { week, left: BATTERY_MAX })
  const left =
    battery?.week === week && typeof battery.left === 'number' ? Math.max(0, Math.min(BATTERY_MAX, battery.left)) : BATTERY_MAX
  const percent = Math.round((left / BATTERY_MAX) * 100)
  const BatteryIcon = left === 0 ? BatteryWarningIcon : left === 1 ? BatteryLowIcon : left === 2 ? BatteryMediumIcon : BatteryFullIcon

  const spin = () => {
    if (left <= 0) {
      navigate(pathFor('touch-grass'))
      return
    }
    // Заряд списывает сама слот-машина, когда выпадает человек: так он не тратится дважды
    navigate(pathFor('slot-match'))
  }

  return (
    <section className="flex flex-col items-center gap-4 rounded-sheet bg-card p-6 text-center ring-1 ring-border" aria-label="Соцбатарейка и слот">
      <p className="label-caps text-xs text-muted-foreground">Соцбатарейка</p>
      <div className="flex items-center gap-3">
        <BatteryIcon className={cn('size-14', left === 0 ? 'text-muted-foreground' : 'text-primary')} aria-hidden />
        <span className="text-6xl leading-none font-semibold tabular-nums">{percent}%</span>
      </div>
      <div className="flex w-full max-w-xs gap-2" aria-hidden>
        {Array.from({ length: BATTERY_MAX }, (_, i) => (
          <span key={i} className={cn('h-3 flex-1 rounded-full', i < left ? 'bg-primary' : 'bg-muted')} />
        ))}
      </div>
      <p className="text-base text-foreground">
        {left > 0
          ? `${countLabel(left, ['знакомство', 'знакомства', 'знакомств'])} до понедельника`
          : 'Заряд кончился. Новые знакомства в понедельник, а пока трава ждёт.'}
      </p>
      <Button size="lg" className="w-full max-w-xs" onClick={spin}>
        {left > 0 ? <DicesIcon data-icon="inline-start" /> : <TreesIcon data-icon="inline-start" />}
        {left > 0 ? 'Крутить слот' : 'Иди потрогай траву'}
      </Button>
    </section>
  )
}

/** Связующий подзаголовок между смысловыми блоками главной. */
function StepTitle({ n, label, title, text }: { n: number; label: string; title?: string; text?: string }) {
  return (
    <div className="-mb-3 flex flex-col gap-1 pt-2">
      <p className="label-caps flex items-center gap-2 text-xs text-primary">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
          {n}
        </span>
        {label}
      </p>
      {title && <h2 className="text-2xl leading-tight lg:text-4xl">{title}</h2>}
      {text && <p className="text-[17px] leading-relaxed text-muted-foreground">{text}</p>}
    </div>
  )
}

const HOW = [
  { Icon: DicesIcon, title: 'Слот', text: 'Раз в день обезьянка кидает какашку в яблоко, и выпадает один человек' },
  { Icon: BatteryMediumIcon, title: 'Батарейка', text: 'Три знакомства в неделю, дальше тебя не заспамить' },
  { Icon: BirdIcon, title: 'Уточка', text: 'Крякает только о важном вместо сотни уведомлений' },
  { Icon: TreesIcon, title: 'Трава', text: 'День закрывается фотографией с улицы' },
]

function HowItWorks() {
  return (
    <ol className="grid grid-cols-2 gap-2" aria-label="Как это работает">
      {HOW.map((h) => (
        <li key={h.title} className="flex flex-col gap-1.5 rounded-xl bg-muted p-3">
          <h.Icon className="size-5 text-primary" aria-hidden />
          <span className="font-semibold">{h.title}</span>
          <span className="text-sm leading-snug">{h.text}</span>
        </li>
      ))}
    </ol>
  )
}

function HomePage() {
  const { widgets, pages } = useFeatures()
  const sections = pages.filter((p) => p.id !== 'home')
  const purposeOf = new Map(product.screens.map((s) => [s.id, s.purpose]))
  const hasAudit = pages.some((p) => p.id === 'ux-audit')

  return (
    <div className="flex flex-col gap-7">
      <Toaster id="home" position="top-center" />
      {/* 1. Идея одной фразой */}
      <StepTitle n={1} label="Идея одной фразой" />
      <HomeHero />

      {/* 2. Чем отличается: о тебе пишут другие, ты пишешь только «нужно» и «могу» */}
      <StepTitle
        n={2}
        label="Чем ЛинкедАут отличается"
        title="О тебе пишут другие. Сам ты пишешь только «нужно» и «могу»"
        text={product.screens.length > 0 && product.problem ? product.problem : undefined}
      />
      <NeedCanStarter />

      {/* 3. Как это работает: слот, батарейка, уточка, трава */}
      <StepTitle n={3} label="Как это работает" title="Один человек в день, и никакого спама" />
      <HowItWorks />
      <NewcomerWidget />
      <BatteryCta />

      {/* 4. Витрина людей */}
      <StepTitle n={4} label="Кто уже здесь" />
      <PeopleShowcase />

      {/* 5. Главный призыв */}
      <StepTitle n={5} label="Твой ход" title="Осталось нажать две кнопки" />
      <TodayStep />

      <KittyMode />

      <Accordion type="single" collapsible className="rounded-sheet border border-border px-4">
        <AccordionItem value="more" className="border-none">
          <AccordionTrigger className="min-h-12 text-lg font-semibold">Ещё</AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-7 pt-2">
      <ProductHero />

      <UnexpectedWeek />

      {widgets.length > 0 && <WidgetGrid widgets={widgets} />}

      {sections.length > 0 && (
        <Section title="Разделы">
          <div className="grid gap-3 sm:grid-cols-2">
            {sections.map((page) => {
              const purpose = purposeOf.get(page.id)
              return (
                <Link
                  key={page.id}
                  to={pathFor(page.id)}
                  className="group flex min-h-16 items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-line/70 transition-transform duration-150 active:scale-[0.99]"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand">
                    <Icon name={page.icon} size={22} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[17px] leading-snug font-semibold text-fg">{page.title}</span>
                    {purpose && <span className="text-[15px] leading-snug text-muted">{purpose}</span>}
                  </span>
                  <Icon
                    name="arrow_forward"
                    size={18}
                    className="shrink-0 text-subtle transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                </Link>
              )
            })}
          </div>
        </Section>
      )}

      {widgets.length === 0 && sections.length === 0 && (
        <EmptyState
          icon="wand_stars"
          title="Скоро здесь появятся функции"
          text="Сначала Гермес выберет стартап, потом соберёт функции по промптам участников."
        />
      )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {hasAudit && (
        <Link
          to={pathFor('ux-audit')}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 self-center rounded-full px-4 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <GaugeIcon className="size-4" aria-hidden />
          UX-оценка
        </Link>
      )}
    </div>
  )
}
