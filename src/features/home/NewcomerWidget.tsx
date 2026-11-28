import { Link } from 'react-router'
import { CheckIcon, DicesIcon, GraduationCapIcon, PencilLineIcon, UsersIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { Button } from '@/components/ui/button'

// «Впервые тут?»: виджет для новичков. После онбординга сворачивается в значок.
// Флаг 'onboarding:done' ставит страница онбординга.

const STEPS = [
  { label: 'Напиши нужно/могу', Icon: PencilLineIcon },
  { label: 'Позови коллег', Icon: UsersIcon },
  { label: 'Крути слот', Icon: DicesIcon },
]

function MonkeyArt() {
  return (
    <svg viewBox="0 0 320 120" className="h-auto w-full" role="img" aria-label="Обезьянка кидает какашку в яблоко, барабаны крутятся">
      <text x="34" y="62" fontSize="46" textAnchor="middle" dominantBaseline="central" className="home-mascot">
        🐒
      </text>
      <path d="M58 46 Q120 -4 170 40" fill="none" className="stroke-primary" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" />
      <text x="112" y="16" fontSize="20" textAnchor="middle" dominantBaseline="central">
        💩
      </text>
      <text x="186" y="56" fontSize="38" textAnchor="middle" dominantBaseline="central">
        🍎
      </text>
      <rect x="222" y="22" width="92" height="76" rx="14" className="fill-ink" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={230 + i * 28} y="34" width="22" height="52" rx="6" className="fill-card" />
          <text x={241 + i * 28} y="60" fontSize="16" textAnchor="middle" dominantBaseline="central">
            {['🐹', '☕', '🐹'][i]}
          </text>
        </g>
      ))}
    </svg>
  )
}

export function NewcomerWidget() {
  const [done] = useLocalState<boolean>('onboarding:done', false)

  if (done === true) {
    return (
      <Link
        to="/f/onboarding"
        className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full bg-secondary px-4 text-sm font-semibold text-secondary-foreground"
        aria-label="Онбординг пройден, открыть снова"
      >
        <CheckIcon className="size-4" aria-hidden />
        освоился
      </Link>
    )
  }

  return (
    <section className="flex flex-col gap-4 rounded-sheet bg-card p-5 ring-1 ring-border" aria-label="Впервые тут?">
      <div className="flex flex-col gap-1">
        <p className="label-caps text-xs text-muted-foreground">Новичкам</p>
        <h2 className="text-2xl leading-tight">Впервые тут?</h2>
        <p className="text-base">Тут не пишут о себе и не спамят. Всё за три шага и одну обезьянку.</p>
      </div>
      <div className="rounded-xl bg-muted p-3">
        <div className="home-monkey-art">
          <MonkeyArt />
        </div>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((s, i) => (
          <li key={s.label} className="flex flex-col items-center gap-2 text-center">
            <span className="relative flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <s.Icon className="size-6" aria-hidden />
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {i + 1}
              </span>
            </span>
            <span className="text-sm leading-tight">{s.label}</span>
          </li>
        ))}
      </ol>
      <Button size="lg" asChild>
        <Link to="/f/onboarding">
          <GraduationCapIcon data-icon="inline-start" />
          Пройти онбординг
        </Link>
      </Button>
    </section>
  )
}
