import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import type { FeatureManifest } from '../../app/types'
import { pathFor, useFeatures } from '../../app/features-context'
import { WidgetGrid } from '../../app/FeatureView'
import { ProductHero } from '../../app/ProductHero'
import { product } from '../../lib/product'
import { EmptyState, Icon, Section } from '../../ui'

export const feature: FeatureManifest = {
  id: 'home',
  title: 'Главная',
  icon: 'home',
  kind: 'page',
  order: 0,
  component: HomePage,
}

function HomePage() {
  const { widgets, pages } = useFeatures()
  const sections = pages.filter((p) => p.id !== 'home')
  const purposeOf = new Map(product.screens.map((s) => [s.id, s.purpose]))

  return (
    <div className="flex flex-col gap-7">
      <GeniusBanner />

      <ProductHero />

      {product.screens.length > 0 && product.problem && (
        <p className="text-[17px] leading-relaxed text-fg">{product.problem}</p>
      )}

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
                  className="group flex items-center gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-line/70 transition-transform duration-150 active:scale-[0.99]"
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
  )
}

function GeniusBanner() {
  const reduce = useReducedMotion()
  return (
    <section
      aria-label="НАТАЛИГЕНИЯЯЯ"
      className="poster relative flex flex-col items-center gap-3 overflow-hidden rounded-sheet px-4 py-6 text-center"
    >
      <p className="label-caps text-xs text-on-ink/80">Кружок дня</p>
      <div className="relative flex size-[min(78vw,300px)] items-center justify-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-2 border-primary"
          animate={reduce ? undefined : { scale: [1, 1.12, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        />
        <motion.div
          className="relative flex size-full items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_48px_-6px] shadow-primary ring-4 ring-accent/60"
          animate={reduce ? undefined : { scale: [1, 1.05, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="px-3 text-[clamp(22px,7.4vw,30px)] leading-none font-semibold tracking-tight break-all">
            НАТАЛИГЕНИЯЯЯ
          </span>
          <span className="absolute top-[14%] right-[18%] size-3 rounded-full bg-primary-foreground" aria-hidden />
        </motion.div>
      </div>
      <p className="text-sm text-on-ink/80">Запись идёт. Круглее гениальности не бывает.</p>
    </section>
  )
}
