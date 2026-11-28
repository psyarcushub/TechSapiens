// Картинки онбординга: встроенный SVG и эмодзи, без файлов из интернета.

const SVG = 'h-full w-full'

function Emoji({ x, y, size, children }: { x: number; y: number; size: number; children: string }) {
  const mascot = children === '🐒' || children === '🦆'
  return (
    <text x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central" className={mascot ? 'home-mascot' : undefined}>
      {children}
    </text>
  )
}

export function NoSelfArt() {
  return (
    <svg viewBox="0 0 320 240" className={SVG} role="img" aria-label="Зачёркнутое «я — стратег» и две карточки: нужно и могу">
      <rect x="40" y="26" width="240" height="56" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <text x="160" y="56" textAnchor="middle" dominantBaseline="central" fontSize="22" className="fill-muted-foreground">
        Я — визионер-стратег
      </text>
      <line x1="48" y1="56" x2="272" y2="56" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
      <Emoji x={286} y={30} size={30}>🚫</Emoji>
      <rect x="28" y="110" width="124" height="100" rx="16" className="fill-primary" />
      <Emoji x={90} y={146} size={36}>🙏</Emoji>
      <text x="90" y="188" textAnchor="middle" fontSize="18" fontWeight="600" className="fill-primary-foreground">
        мне нужно
      </text>
      <rect x="168" y="110" width="124" height="100" rx="16" className="fill-ink" />
      <Emoji x={230} y={146} size={36}>💪</Emoji>
      <text x="230" y="188" textAnchor="middle" fontSize="18" fontWeight="600" className="fill-on-ink">
        я могу
      </text>
    </svg>
  )
}

export function ColleaguesArt() {
  return (
    <svg viewBox="0 0 320 240" className={SVG} role="img" aria-label="Три коллеги пишут отзывы в профиль">
      <rect x="95" y="70" width="130" height="150" rx="16" className="fill-card stroke-border" strokeWidth="2" />
      <circle cx="160" cy="108" r="24" className="fill-secondary stroke-primary" strokeWidth="3" />
      <Emoji x={160} y={108} size={26}>🙂</Emoji>
      <rect x="112" y="146" width="96" height="9" rx="4" className="fill-muted" />
      <rect x="112" y="164" width="76" height="9" rx="4" className="fill-muted" />
      <rect x="112" y="182" width="88" height="9" rx="4" className="fill-muted" />
      <g>
        <rect x="10" y="22" width="96" height="40" rx="14" className="fill-primary" />
        <text x="58" y="42" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" className="fill-primary-foreground">
          чинит прод
        </text>
        <Emoji x={30} y={86} size={34}>👩‍💻</Emoji>
      </g>
      <g>
        <rect x="214" y="22" width="96" height="40" rx="14" className="fill-ink" />
        <text x="262" y="42" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" className="fill-on-ink">
          не душнит
        </text>
        <Emoji x={290} y={86} size={34}>🧑‍💼</Emoji>
      </g>
      <g>
        <rect x="226" y="168" width="88" height="40" rx="14" className="fill-secondary" />
        <text x="270" y="188" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" className="fill-secondary-foreground">
          сдаёт в срок
        </text>
        <Emoji x={40} y={190} size={34}>✍️</Emoji>
      </g>
    </svg>
  )
}

export function SlotArt() {
  return (
    <svg viewBox="0 0 320 240" className={SVG} role="img" aria-label="Обезьянка кидает какашку в яблоко, барабаны крутятся">
      <Emoji x={44} y={70} size={52}>🐒</Emoji>
      <path d="M70 52 Q150 -6 226 44" fill="none" className="stroke-primary" strokeWidth="3" strokeDasharray="6 7" strokeLinecap="round" />
      <Emoji x={140} y={22} size={26}>💩</Emoji>
      <Emoji x={250} y={58} size={46}>🍎</Emoji>
      <Emoji x={284} y={30} size={22}>💥</Emoji>
      <rect x="30" y="112" width="260" height="104" rx="18" className="fill-ink" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={48 + i * 78} y="128" width="68" height="72" rx="12" className="fill-card" />
          <Emoji x={82 + i * 78} y={164} size={36}>{['🐹', '🐹', '🐹'][i]}</Emoji>
        </g>
      ))}
      <circle cx="300" cy="130" r="10" className="fill-primary" />
      <line x1="300" y1="140" x2="300" y2="180" className="stroke-primary" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function ShieldArt() {
  return (
    <svg viewBox="0 0 320 240" className={SVG} role="img" aria-label="Батарейка и уточка отбивают спам">
      <rect x="40" y="60" width="110" height="160" rx="18" className="fill-card stroke-ink" strokeWidth="4" />
      <rect x="75" y="44" width="40" height="18" rx="6" className="fill-ink" />
      <rect x="54" y="160" width="82" height="46" rx="10" className="fill-primary" />
      <rect x="54" y="108" width="82" height="46" rx="10" className="fill-primary" opacity="0.6" />
      <rect x="54" y="74" width="82" height="28" rx="10" className="fill-muted" />
      <Emoji x={95} y={88} size={18}>⚡</Emoji>
      <Emoji x={230} y={160} size={78}>🦆</Emoji>
      <rect x="182" y="40" width="120" height="44" rx="14" className="fill-secondary" />
      <text x="242" y="62" textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="600" className="fill-secondary-foreground">
        Кря! Важное
      </text>
      <Emoji x={176} y={226} size={22}>📩</Emoji>
      <Emoji x={290} y={226} size={22}>📩</Emoji>
      <line x1="164" y1="214" x2="188" y2="238" className="stroke-primary" strokeWidth="4" strokeLinecap="round" />
      <line x1="278" y1="214" x2="302" y2="238" className="stroke-primary" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function StreetArt() {
  return (
    <svg viewBox="0 0 320 240" className={SVG} role="img" aria-label="Телефон фотографирует дерево и солнце на улице">
      <Emoji x={60} y={50} size={44}>☀️</Emoji>
      <Emoji x={270} y={40} size={30}>☁️</Emoji>
      <Emoji x={40} y={190} size={46}>🌳</Emoji>
      <Emoji x={286} y={196} size={40}>🌷</Emoji>
      <rect x="110" y="30" width="100" height="190" rx="20" className="fill-ink" />
      <rect x="120" y="50" width="80" height="140" rx="10" className="fill-secondary" />
      <Emoji x={160} y={110} size={44}>🌿</Emoji>
      <Emoji x={160} y={160} size={22}>🐦</Emoji>
      <circle cx="160" cy="205" r="9" className="fill-primary" />
      <rect x="196" y="16" width="96" height="32" rx="14" className="fill-primary" />
      <text x="244" y="32" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" className="fill-primary-foreground">
        день закрыт ✓
      </text>
    </svg>
  )
}
