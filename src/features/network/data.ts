// Демо-данные и расчёт веса связи для «Сети с весами».
// Вайбы и умения совпадают со словами «ИИ-сегментатора» на странице «Расскажи голосом».
import { countLabel } from '../../lib/format'

export type Goal = 'work' | 'leisure' | 'dating'

export const GOALS: { id: Goal; label: string }[] = [
  { id: 'work', label: 'Работа' },
  { id: 'leisure', label: 'Досуг' },
  { id: 'dating', label: 'Дейтинг' },
]

export const VIBES = ['спокойный builder', 'энергичный продавец', 'вдумчивый аналитик', 'творческий хаос', 'душа компании']

/** Родственные вайбы: дают половину очков за вайб. */
export const VIBE_FRIENDS: Record<string, string[]> = {
  'спокойный builder': ['вдумчивый аналитик'],
  'вдумчивый аналитик': ['спокойный builder'],
  'энергичный продавец': ['душа компании'],
  'душа компании': ['энергичный продавец', 'творческий хаос'],
  'творческий хаос': ['душа компании'],
}

/** Умение и слова, по которым его узнаём в тексте «нужно / могу». */
export const SKILL_WORDS: Record<string, string[]> = {
  Дизайн: ['дизайн', 'интерфейс', 'макет', 'figma'],
  Продажи: ['прода', 'клиент', 'воронк', 'сделк'],
  React: ['react', 'фронт', 'сайт', 'прилож'],
  Python: ['python', 'бэкенд', 'бот', 'данн'],
  Юристика: ['юрист', 'договор', 'прав', 'юрид'],
  Питчи: ['питч', 'инвест', 'презентац'],
  Маркетинг: ['маркет', 'реклам', 'смм', 'продвиж'],
  Финансы: ['финанс', 'деньг', 'бюджет', 'юнит'],
  Найм: ['найм', 'нанять', 'команд', 'рекрут'],
  Фотография: ['фото', 'съёмк', 'съемк'],
  Готовка: ['готов', 'кухн', 'хинкали'],
  Бег: ['бег', 'пробеж', 'марафон'],
  Настолки: ['настолк', 'игр'],
  Музыка: ['музык', 'гитар', 'концерт'],
  Йога: ['йог', 'медитац'],
}

export const SKILLS = Object.keys(SKILL_WORDS)

export interface NetPerson {
  id: string
  emoji: string
  name: string
  role: string
  vibe: string
  goals: Goal[]
  /** Что человек может. */
  skills: string[]
  /** Что человеку нужно. */
  needs: string[]
  /** Сколько у вас общих отзывов: люди, которые работали и с тобой, и с ним. */
  sharedReviews: number
  quote: string
}

export const NET_PEOPLE: NetPerson[] = [
  { id: 'nino', emoji: '🦊', name: 'Нино', role: 'фаундер', vibe: 'спокойный builder', goals: ['work'], skills: ['Дизайн', 'Питчи'], needs: ['Продажи', 'React'], sharedReviews: 4, quote: 'Переделала наш онбординг за выходные' },
  { id: 'maksim', emoji: '🐶', name: 'Максим', role: 'юрист-технарь', vibe: 'вдумчивый аналитик', goals: ['work'], skills: ['Юристика', 'Python'], needs: ['Продажи', 'Маркетинг'], sharedReviews: 3, quote: 'Прочитал договор быстрее, чем я нашёл подвох' },
  { id: 'vera', emoji: '🐼', name: 'Вера', role: 'фотограф', vibe: 'творческий хаос', goals: ['leisure', 'work'], skills: ['Фотография', 'Дизайн'], needs: ['Маркетинг', 'Финансы'], sharedReviews: 2, quote: 'Сфоткала команду так, что инвестор спросил про моделей' },
  { id: 'giorgi', emoji: '🐻', name: 'Гиорги', role: 'девелопер', vibe: 'душа компании', goals: ['work', 'leisure'], skills: ['Продажи', 'Готовка'], needs: ['Юристика', 'Дизайн'], sharedReviews: 5, quote: 'Закрыл сделку за хинкали' },
  { id: 'lika', emoji: '🐱', name: 'Лика', role: 'маркетолог', vibe: 'энергичный продавец', goals: ['dating', 'leisure'], skills: ['Маркетинг', 'Бег'], needs: ['Фотография', 'Музыка'], sharedReviews: 1, quote: 'После пробежки с ней я записался на полумарафон' },
  { id: 'dan', emoji: '🐹', name: 'Дэн', role: 'фронтендер', vibe: 'спокойный builder', goals: ['work', 'leisure'], skills: ['React', 'Настолки'], needs: ['Дизайн', 'Питчи'], sharedReviews: 3, quote: 'Починил прод в 3 ночи и не написал об этом пост' },
  { id: 'ana', emoji: '🦉', name: 'Ана', role: 'финансист', vibe: 'вдумчивый аналитик', goals: ['leisure', 'work'], skills: ['Финансы', 'Настолки'], needs: ['Python', 'Найм'], sharedReviews: 2, quote: 'Обыграла всех в «Каркассон» и посчитала юнит-экономику' },
  { id: 'sandro', emoji: '🐯', name: 'Сандро', role: 'рекрутер', vibe: 'душа компании', goals: ['dating', 'work'], skills: ['Музыка', 'Найм'], needs: ['Маркетинг', 'React'], sharedReviews: 2, quote: 'Нанял нам двух сильных людей и сыграл на гитаре' },
  { id: 'mariam', emoji: '🐰', name: 'Мариам', role: 'копирайтер', vibe: 'творческий хаос', goals: ['leisure', 'dating'], skills: ['Йога', 'Маркетинг'], needs: ['Фотография', 'Бег'], sharedReviews: 1, quote: 'Придумала слоган на салфетке, его не превзошли' },
  { id: 'timur', emoji: '🐺', name: 'Тимур', role: 'бэкендер', vibe: 'спокойный builder', goals: ['work', 'dating'], skills: ['Python', 'Бег'], needs: ['Продажи', 'Дизайн'], sharedReviews: 4, quote: 'Написал бота, который отвечает за меня на созвонах' },
  { id: 'eka', emoji: '🦄', name: 'Эка', role: 'продакт', vibe: 'энергичный продавец', goals: ['work'], skills: ['Продажи', 'Питчи'], needs: ['Python', 'Юристика'], sharedReviews: 3, quote: 'Продала наш MVP, которого ещё не было' },
  { id: 'oleg', emoji: '🐢', name: 'Олег', role: 'бухгалтер-стендапер', vibe: 'душа компании', goals: ['leisure', 'dating'], skills: ['Финансы', 'Музыка'], needs: ['Йога', 'Готовка'], sharedReviews: 0, quote: 'Сдал отчётность и рассмешил налоговую' },
  { id: 'sofi', emoji: '🐧', name: 'Софи', role: 'дизайнер', vibe: 'вдумчивый аналитик', goals: ['dating', 'work'], skills: ['Дизайн', 'Йога'], needs: ['React', 'Настолки'], sharedReviews: 2, quote: 'Нашла в нашем интерфейсе 12 мест, где люди теряются' },
  { id: 'levan', emoji: '🦁', name: 'Леван', role: 'шеф-повар', vibe: 'творческий хаос', goals: ['leisure', 'dating'], skills: ['Готовка', 'Фотография'], needs: ['Маркетинг', 'Финансы'], sharedReviews: 1, quote: 'Накормил хакатон из 40 человек одной кастрюлей' },
  { id: 'kate', emoji: '🐨', name: 'Катя', role: 'аналитик', vibe: 'вдумчивый аналитик', goals: ['work', 'leisure'], skills: ['Python', 'Настолки'], needs: ['Питчи', 'Найм'], sharedReviews: 4, quote: 'Построила дашборд, который понял даже CEO' },
]

/** Что знаем о тебе: «нужно / могу» с главной и рассказ голосом. */
export interface Me {
  need: string
  can: string
  vibe: string
  skills: string[]
}

export interface Weight {
  total: number
  reviews: number
  needCan: number
  vibe: number
  /** Человек может то, что тебе нужно. */
  helpsWith: string[]
  /** Тебе есть чем помочь ему. */
  youHelp: string[]
}

function skillsInText(text: string): string[] {
  const t = text.toLowerCase()
  if (!t.trim()) return []
  return SKILLS.filter((s) => (SKILL_WORDS[s] ?? []).some((w) => t.includes(w)))
}

/** Вес связи 0–100: общие отзывы до 40, «нужно / могу» до 35, вайб до 25. */
export function weightOf(p: NetPerson, me: Me): Weight {
  const reviews = Math.round((Math.min(5, Math.max(0, p.sharedReviews)) / 5) * 40)

  const wanted = skillsInText(me.need)
  const offered = Array.from(new Set([...skillsInText(me.can), ...me.skills]))
  const helpsWith = p.skills.filter((s) => wanted.includes(s))
  const youHelp = p.needs.filter((s) => offered.includes(s))
  const needCan = Math.min(35, helpsWith.length * 20 + youHelp.length * 15)

  let vibe = 5
  if (me.vibe && p.vibe === me.vibe) vibe = 25
  else if (me.vibe && (VIBE_FRIENDS[me.vibe] ?? []).includes(p.vibe)) vibe = 14

  const total = Math.max(0, Math.min(100, reviews + needCan + vibe))
  return { total, reviews, needCan, vibe, helpsWith, youHelp }
}

/** Человеческое объяснение, почему рекомендуем. */
export function explain(p: NetPerson, w: Weight, me: Me): string {
  const parts: string[] = []
  if (w.helpsWith.length) parts.push(`может то, что тебе нужно: ${w.helpsWith.join(', ').toLowerCase()}`)
  if (w.youHelp.length) parts.push(`ему нужно то, что можешь ты: ${w.youHelp.join(', ').toLowerCase()}`)
  if (p.sharedReviews > 0)
    parts.push(`${countLabel(p.sharedReviews, ['общий отзыв', 'общих отзыва', 'общих отзывов'])} от людей, с которыми вы оба работали`)
  if (me.vibe && p.vibe === me.vibe) parts.push(`тот же вайб: ${p.vibe}`)
  else if (w.vibe > 5) parts.push(`вайбы дополняют друг друга: ты ${me.vibe}, он(а) ${p.vibe}`)
  if (!parts.length) parts.push('случай и обезьянка так решили')
  const text = parts.join('; ')
  return text.charAt(0).toUpperCase() + text.slice(1) + '.'
}
