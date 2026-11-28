// Вымышленные компании. Совпадения с реальными случайны, решения заготовлены.

export type WorkMode = 'remote' | 'office' | 'hybrid'

export interface Terms {
  salaryMin: number
  salaryMax: number
  mode: WorkMode
  hours: number
  noCallsBefore11: boolean
  noLongTests: boolean
}

export interface Company {
  id: string
  name: string
  emoji: string
  vibe: string
  /** Сколько «строгости» компания готова стерпеть. */
  tolerance: number
  /** Особые капризы компании. */
  hatesRemote?: boolean
  lovesRemote?: boolean
  needsEarlyCalls?: boolean
  needsLongTests?: boolean
  yes: string
  no: string
}

export const DEFAULT_TERMS: Terms = {
  salaryMin: 2500,
  salaryMax: 4000,
  mode: 'hybrid',
  hours: 40,
  noCallsBefore11: false,
  noLongTests: false,
}

export const MODE_LABELS: Record<WorkMode, string> = {
  remote: 'Удалёнка',
  office: 'Офис',
  hybrid: 'Гибрид',
}

export const COMPANIES: Company[] = [
  {
    id: 'synergy',
    name: 'ООО Синергия Без Стратегов',
    emoji: '🧩',
    vibe: 'Уволили всех стратегов, теперь некому говорить «нет»',
    tolerance: 9,
    yes: 'Стратегов нет, спорить с твоими условиями некому.',
    no: 'Совет директоров в лице одного бухгалтера против.',
  },
  {
    id: 'duck',
    name: 'Стартап Уточка',
    emoji: '🦆',
    vibe: 'Дебажим, объясняя код резиновой уточке',
    tolerance: 11,
    lovesRemote: true,
    yes: 'Уточка кивнула. Это юридически обязывающий кивок.',
    no: 'Уточка отвернулась. Мы её слушаемся.',
  },
  {
    id: 'openspace',
    name: 'АО Опенспейс Навсегда',
    emoji: '🏢',
    vibe: 'У нас 400 человек в одном зале и один чайник',
    tolerance: 8,
    hatesRemote: true,
    yes: 'Тебе выдадут личный стул. Не на ротации.',
    no: 'Без тебя в опенспейсе слишком тихо, а удалёнку мы не умеем.',
  },
  {
    id: 'khinkali',
    name: 'Хинкали Капитал',
    emoji: '🥟',
    vibe: 'Венчурный фонд, инвестирует только с хвостиком',
    tolerance: 7,
    yes: 'Бюджет найден в соусе ткемали.',
    no: 'Вилка шире, чем наш хинкали. Не тянем.',
  },
  {
    id: 'standup',
    name: 'ИП Стендап в 9:00',
    emoji: '⏰',
    vibe: 'Ежедневный созвон на рассвете, камера обязательна',
    tolerance: 10,
    needsEarlyCalls: true,
    yes: 'Ладно, перенесём стендап. Ради тебя — на 11:01.',
    no: 'Без утренних созвонов мы не узнаем, что все живы.',
  },
  {
    id: 'battery',
    name: 'Социальная Батарейка Лтд',
    emoji: '🔋',
    vibe: 'Заряжаем интровертов, бережём их от спама',
    tolerance: 12,
    lovesRemote: true,
    yes: 'Твоя батарейка — наш KPI. Берём.',
    no: 'Даже наша батарейка столько не держит.',
  },
  {
    id: 'pitch',
    name: 'Питч-Дек Индастриз',
    emoji: '📊',
    vibe: 'Сделали 300 презентаций, продукт пока в планах',
    tolerance: 5,
    yes: 'Добавили тебя на слайд «Команда мечты».',
    no: 'Твои условия не влезают ни в один слайд.',
  },
  {
    id: 'monkey',
    name: 'Обезьянка и Яблоко',
    emoji: '🐒',
    vibe: 'Принимаем решения броском, сегодня попали',
    tolerance: 8.5,
    yes: 'Обезьянка попала в яблоко. Это знак.',
    no: 'Обезьянка промахнулась. Мы не спорим с обезьянкой.',
  },
  {
    id: 'test',
    name: 'Тестовое на Неделю',
    emoji: '📝',
    vibe: 'Сначала сделай нам весь продукт бесплатно, потом поговорим',
    tolerance: 4.5,
    needsLongTests: true,
    yes: 'Ну хорошо, тестовое — это просто прийти вовремя.',
    no: 'Как это без тестового на 40 часов? А как же традиции?',
  },
  {
    id: 'unicorn',
    name: 'Единорог (пока пони)',
    emoji: '🦄',
    vibe: 'Оценка 1 млрд, выручка 3 лимонада',
    tolerance: 6,
    lovesRemote: true,
    yes: 'Платим деньгами, а не опционами. Почти всегда.',
    no: 'Пони пока не тянет. Приходи, когда отрастёт рог.',
  },
]
