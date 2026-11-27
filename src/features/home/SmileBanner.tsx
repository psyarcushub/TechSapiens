import { useState } from 'react'
import { BookHeartIcon, HeartIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const FLOATERS = [
  { left: '8%', top: '14%', delay: '0ms', book: true },
  { left: '82%', top: '10%', delay: '80ms', book: false },
  { left: '14%', top: '62%', delay: '160ms', book: false },
  { left: '86%', top: '56%', delay: '240ms', book: true },
  { left: '46%', top: '4%', delay: '120ms', book: true },
  { left: '70%', top: '78%', delay: '200ms', book: false },
]

const SKIN = '#F6CDB0'
const HAIR = '#5A3420'

export function SmileBanner() {
  const [happy, setHappy] = useState(false)

  return (
    <figure className="-mx-4 flex flex-col gap-3 sm:mx-0">
      <button
        type="button"
        onClick={() => setHappy((h) => !h)}
        aria-label={happy ? 'Вернуть обычную улыбку' : 'Рассмешить читательницу'}
        aria-pressed={happy}
        className="relative block w-full overflow-hidden bg-secondary transition-transform duration-150 active:scale-[0.99] sm:rounded-xl"
      >
        <svg viewBox="0 0 400 300" className="block h-auto w-full" role="img" aria-hidden="true">
          {/* фон: книжные полки */}
          <rect x="0" y="0" width="400" height="300" className="fill-secondary" />
          <circle cx="200" cy="150" r="130" className="fill-background" opacity="0.6" />
          <g opacity="0.9">
            <rect x="16" y="40" width="10" height="56" rx="2" className="fill-primary" />
            <rect x="28" y="48" width="12" height="48" rx="2" className="fill-chart-4" />
            <rect x="42" y="36" width="9" height="60" rx="2" className="fill-chart-3" />
            <rect x="53" y="52" width="14" height="44" rx="2" className="fill-ink-2" />
            <rect x="10" y="96" width="66" height="5" rx="2" className="fill-ink-2" />
            <rect x="330" y="44" width="12" height="52" rx="2" className="fill-chart-3" />
            <rect x="344" y="54" width="10" height="42" rx="2" className="fill-primary" />
            <rect x="356" y="40" width="14" height="56" rx="2" className="fill-ink-2" />
            <rect x="372" y="50" width="10" height="46" rx="2" className="fill-chart-4" />
            <rect x="324" y="96" width="66" height="5" rx="2" className="fill-ink-2" />
          </g>

          {/* волосы сзади */}
          <path d="M140 140 Q130 60 200 52 Q270 60 260 140 L268 230 Q200 250 132 230 Z" fill={HAIR} />
          {/* тело */}
          <path d="M120 300 Q124 220 200 214 Q276 220 280 300 Z" className="fill-primary" />
          {/* шея */}
          <rect x="188" y="178" width="24" height="26" rx="8" fill={SKIN} />
          {/* лицо */}
          <ellipse cx="200" cy="138" rx="50" ry="56" fill={SKIN} />
          {/* чёлка */}
          <path d="M150 124 Q156 78 204 76 Q246 78 252 122 Q226 98 196 104 Q172 106 150 124 Z" fill={HAIR} />
          {/* бантик */}
          <g className="fill-primary">
            <path d="M232 82 L252 70 L250 94 Z" />
            <path d="M232 82 L216 66 L222 90 Z" />
            <circle cx="234" cy="82" r="5" className="fill-chart-4" />
          </g>
          {/* глаза */}
          {happy ? (
            <g className="stroke-ink-2" strokeWidth="4" fill="none" strokeLinecap="round">
              <path d="M170 134 Q180 124 190 134" />
              <path d="M210 134 Q220 124 230 134" />
            </g>
          ) : (
            <g className="fill-ink-2">
              <ellipse cx="180" cy="134" rx="5" ry="6.5" />
              <ellipse cx="220" cy="134" rx="5" ry="6.5" />
              <circle cx="182" cy="132" r="1.6" className="fill-background" />
              <circle cx="222" cy="132" r="1.6" className="fill-background" />
            </g>
          )}
          {/* румянец */}
          <circle cx="166" cy="154" r={happy ? 10 : 8} className="fill-accent" opacity="0.45" />
          <circle cx="234" cy="154" r={happy ? 10 : 8} className="fill-accent" opacity="0.45" />
          {/* улыбка */}
          {happy ? (
            <g>
              <path d="M174 154 Q200 190 226 154 Z" className="fill-chart-4" />
              <path d="M178 156 L222 156 Q218 164 200 164 Q182 164 178 156 Z" className="fill-background" />
              <path d="M188 172 Q200 180 212 172 Q206 166 200 166 Q194 166 188 172 Z" className="fill-accent" />
            </g>
          ) : (
            <path
              d="M184 158 Q200 172 216 158"
              className="stroke-ink-2"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          )}

          {/* раскрытая книга */}
          <g>
            <path d="M120 236 Q160 222 200 238 L200 290 Q160 276 120 290 Z" className="fill-background stroke-ink-2" strokeWidth="2" />
            <path d="M280 236 Q240 222 200 238 L200 290 Q240 276 280 290 Z" className="fill-background stroke-ink-2" strokeWidth="2" />
            <g className="stroke-muted-foreground" strokeWidth="1.5" opacity="0.6">
              <line x1="132" y1="248" x2="188" y2="252" />
              <line x1="132" y1="258" x2="188" y2="262" />
              <line x1="132" y1="268" x2="180" y2="272" />
              <line x1="212" y1="252" x2="268" y2="248" />
              <line x1="212" y1="262" x2="268" y2="258" />
              <line x1="220" y1="272" x2="268" y2="268" />
            </g>
            <line x1="200" y1="238" x2="200" y2="290" className="stroke-primary" strokeWidth="3" />
            {/* руки держат книгу */}
            <ellipse cx="122" cy="262" rx="12" ry="14" fill={SKIN} />
          </g>

          {/* чашка кофе */}
          <g>
            <path d="M306 236 Q320 216 312 200" className="stroke-muted-foreground" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6">
              <animate attributeName="opacity" values="0.2;0.7;0.2" dur="2.4s" repeatCount="indefinite" />
            </path>
            <path d="M324 236 Q338 216 330 200" className="stroke-muted-foreground" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5">
              <animate attributeName="opacity" values="0.6;0.2;0.6" dur="2.4s" repeatCount="indefinite" />
            </path>
            <path d="M292 244 L346 244 L340 290 Q319 298 298 290 Z" className="fill-ink-2" />
            <path d="M346 254 Q366 256 360 272 Q356 282 342 280" className="stroke-ink-2" strokeWidth="6" fill="none" />
            <path d="M310 262 Q316 256 320 262 Q324 256 330 262 Q330 270 320 278 Q310 270 310 262 Z" className="fill-primary" />
            <ellipse cx="282" cy="264" rx="12" ry="14" fill={SKIN} />
          </g>
        </svg>

        {/* сердечки-книжки */}
        {happy &&
          FLOATERS.map((f, i) => (
            <span
              key={i}
              className="anim-pop absolute flex size-9 items-center justify-center rounded-full bg-background/80 text-primary shadow-sm"
              style={{ left: f.left, top: f.top, animationDelay: f.delay }}
            >
              {f.book ? <BookHeartIcon className="size-5" /> : <HeartIcon className="size-5 fill-current" />}
            </span>
          ))}

        <span
          className={cn(
            'label-caps absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs whitespace-nowrap',
            happy ? 'bg-primary text-primary-foreground' : 'bg-background/85 text-foreground',
          )}
        >
          {happy ? 'Ещё разок?' : 'Нажми на меня'}
        </span>
      </button>
      <figcaption className="px-4 text-center text-lg font-semibold leading-snug text-foreground sm:px-0">
        Читай и улыбайся — твои книжные люди уже рядом!
      </figcaption>
    </figure>
  )
}
