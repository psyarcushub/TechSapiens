// Демо-данные «Кулинарного нетворкинга». Все люди вымышленные.

export interface Dish {
  id: string
  name: string
  /** Для подписи анонима: «Анонимный Хинкали» */
  anon: string
  emoji: string
  cuisine: CuisineId
}

export type CuisineId = 'georgian' | 'asian' | 'latin' | 'slavic' | 'mediterranean'

export const CUISINES: { id: CuisineId; name: string; emoji: string }[] = [
  { id: 'georgian', name: 'Грузинская', emoji: '🇬🇪' },
  { id: 'asian', name: 'Азиатская', emoji: '🥢' },
  { id: 'latin', name: 'Латиноамериканская', emoji: '🌮' },
  { id: 'slavic', name: 'Славянская', emoji: '🥟' },
  { id: 'mediterranean', name: 'Средиземноморская', emoji: '🫒' },
]

export const DISHES: Dish[] = [
  { id: 'khachapuri', name: 'Хачапури', anon: 'Анонимный Хачапури', emoji: '🧀', cuisine: 'georgian' },
  { id: 'khinkali', name: 'Хинкали', anon: 'Анонимный Хинкали', emoji: '🥟', cuisine: 'georgian' },
  { id: 'pkhali', name: 'Пхали', anon: 'Анонимное Пхали', emoji: '🥬', cuisine: 'georgian' },
  { id: 'ramen', name: 'Рамен', anon: 'Анонимный Рамен', emoji: '🍜', cuisine: 'asian' },
  { id: 'padthai', name: 'Пад-тай', anon: 'Анонимный Пад-тай', emoji: '🍤', cuisine: 'asian' },
  { id: 'sushi', name: 'Суши', anon: 'Анонимные Суши', emoji: '🍣', cuisine: 'asian' },
  { id: 'tacos', name: 'Тако', anon: 'Анонимный Тако', emoji: '🌮', cuisine: 'latin' },
  { id: 'burrito', name: 'Буррито', anon: 'Анонимный Буррито', emoji: '🌯', cuisine: 'latin' },
  { id: 'ceviche', name: 'Севиче', anon: 'Анонимное Севиче', emoji: '🐟', cuisine: 'latin' },
  { id: 'borscht', name: 'Борщ', anon: 'Анонимный Борщ', emoji: '🍲', cuisine: 'slavic' },
  { id: 'pelmeni', name: 'Пельмени', anon: 'Анонимные Пельмени', emoji: '🥟', cuisine: 'slavic' },
  { id: 'syrniki', name: 'Сырники', anon: 'Анонимные Сырники', emoji: '🥞', cuisine: 'slavic' },
  { id: 'paella', name: 'Паэлья', anon: 'Анонимная Паэлья', emoji: '🥘', cuisine: 'mediterranean' },
  { id: 'pizza', name: 'Пицца', anon: 'Анонимная Пицца', emoji: '🍕', cuisine: 'mediterranean' },
  { id: 'hummus', name: 'Хумус', anon: 'Анонимный Хумус', emoji: '🫘', cuisine: 'mediterranean' },
]

export interface FoodPerson {
  id: string
  /** null — человек не захотел называть имя, подпишем блюдом */
  name: string | null
  role: string
  dishes: string[]
  can: string
}

export const FOOD_PEOPLE: FoodPerson[] = [
  { id: 'p1', name: 'Нино Беридзе', role: 'Продакт', dishes: ['khachapuri', 'khinkali', 'ramen'], can: 'разобрать воронку за обедом' },
  { id: 'p2', name: null, role: 'Бэкенд', dishes: ['khinkali', 'pelmeni', 'borscht'], can: 'поднять API за выходные' },
  { id: 'p3', name: 'Вера Орлова', role: 'Дизайнер', dishes: ['padthai', 'sushi', 'hummus'], can: 'сделать лендинг, от которого не тошнит' },
  { id: 'p4', name: null, role: 'Маркетолог', dishes: ['tacos', 'burrito', 'paella'], can: 'найти первых 100 пользователей' },
  { id: 'p5', name: 'Глеб Соколов', role: 'Фронтенд', dishes: ['ramen', 'padthai', 'pizza'], can: 'собрать прототип к утру' },
  { id: 'p6', name: 'Дина Ахмедова', role: 'Копирайтер', dishes: ['borscht', 'syrniki', 'khachapuri'], can: 'переписать питч человеческим языком' },
  { id: 'p7', name: null, role: 'Аналитик', dishes: ['paella', 'hummus', 'pizza'], can: 'посчитать юнит-экономику на салфетке' },
  { id: 'p8', name: 'Леван Гогуа', role: 'Основатель', dishes: ['khinkali', 'pkhali', 'khachapuri'], can: 'познакомить с инвестором' },
  { id: 'p9', name: null, role: 'Девопс', dishes: ['sushi', 'ramen', 'pelmeni'], can: 'выкатить в пятницу и выжить' },
  { id: 'p10', name: 'Софья Ким', role: 'Юрист', dishes: ['ceviche', 'tacos', 'sushi'], can: 'прочитать договор до конца' },
  { id: 'p11', name: 'Марат Хасанов', role: 'Инвестор', dishes: ['pelmeni', 'syrniki', 'paella'], can: 'задать неудобный вопрос про выручку' },
  { id: 'p12', name: null, role: 'Тестировщик', dishes: ['burrito', 'ceviche', 'padthai'], can: 'сломать всё за 5 минут' },
  { id: 'p13', name: 'Тамара Джапаридзе', role: 'Комьюнити', dishes: ['pkhali', 'hummus', 'khinkali'], can: 'собрать зал на митап' },
  { id: 'p14', name: null, role: 'Дизайнер', dishes: ['syrniki', 'borscht', 'tacos'], can: 'нарисовать иконки без слёз' },
]

/** Шаги «рецепта пирога хорошего контакта» */
export const RECIPE_STEPS = [
  'Смешайте общие вкусы до однородной симпатии.',
  'Добавьте щепотку «а ты где обедаешь?».',
  'Выпекайте 10 минут за одним столом при средней неловкости.',
  'Подавайте тёплым: напишите в тот же день.',
]
