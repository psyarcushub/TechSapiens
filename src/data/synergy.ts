// Демо-данные и правила «ИИ понарошку» для комплементарного подбора (Human Synergy).
// Никакой нейросети: только заготовленные правила ниже. Используют страница
// «Синергия» и виджет на главной, поэтому данные лежат в общей папке src/data.

export type SkillArea = 'tech' | 'design' | 'business' | 'data' | 'people' | 'quality'
export type Thinking = 'analytic' | 'creative' | 'systemic' | 'practical'
export type Value = 'stability' | 'freedom' | 'impact' | 'growth'
export type Risk = 'low' | 'mid' | 'high'
export type Talk = 'direct' | 'diplomatic' | 'written' | 'story'

export interface SynergyQuiz {
  skills: SkillArea[]
  thinking: Thinking | ''
  values: Value[]
  risk: Risk | ''
  talk: Talk | ''
}

export const EMPTY_QUIZ: SynergyQuiz = { skills: [], thinking: '', values: [], risk: '', talk: '' }

export const SKILL_LABELS: Record<SkillArea, string> = {
  tech: 'Код и техника',
  design: 'Дизайн и вкус',
  business: 'Бизнес и продажи',
  data: 'Данные и цифры',
  people: 'Люди и комьюнити',
  quality: 'Качество и проверка',
}

export const THINKING_LABELS: Record<Thinking, string> = {
  analytic: 'Аналитик',
  creative: 'Творец',
  systemic: 'Системщик',
  practical: 'Практик',
}

export const VALUE_LABELS: Record<Value, string> = {
  stability: 'Надёжность',
  freedom: 'Свобода',
  impact: 'Польза людям',
  growth: 'Рост',
}

export const RISK_LABELS: Record<Risk, string> = {
  low: 'Сначала подстелю соломку',
  mid: 'Риск по расчёту',
  high: 'Прыгаю, потом ищу парашют',
}

export const TALK_LABELS: Record<Talk, string> = {
  direct: 'Прямо в лоб',
  diplomatic: 'Мягко и дипломатично',
  written: 'Лучше письменно',
  story: 'Через истории',
}

export interface SynergyPerson {
  id: string
  name: string
  role: string
  city: string
  skills: SkillArea[]
  thinking: Thinking
  values: Value[]
  risk: Risk
  talk: Talk
  /** Что о человеке пишут коллеги (о себе здесь писать нельзя). */
  review: string
  /** Чем вы полезны друг другу (для виджета недели). */
  useful: string
  /** Чего вам вместе не хватает. */
  missing: string
  /** Первый шаг на 10 минут. */
  step: string
}

export const synergyPeople: SynergyPerson[] = [
  {
    id: 'nata-qa',
    name: 'Ната Беридзе',
    role: 'QA Engineer',
    city: 'Тбилиси',
    skills: ['quality', 'tech'],
    thinking: 'analytic',
    values: ['stability', 'impact'],
    risk: 'low',
    talk: 'direct',
    review: '«Сломала наш релиз за 4 минуты. Спасибо ей за это» — коллега по стартапу',
    useful: 'Она найдёт дыры в твоей идее раньше пользователей, ты дашь ей продукт, который не стыдно ломать.',
    missing: 'Никто из вас не любит продавать. Нужен человек, который скажет «купите» без покраснения.',
    step: 'Покажи ей свой самый хрупкий экран и засеки, за сколько секунд она его уронит.',
  },
  {
    id: 'lika-fashion',
    name: 'Лика Чхеидзе',
    role: 'Fashion Designer',
    city: 'Батуми',
    skills: ['design', 'people'],
    thinking: 'creative',
    values: ['freedom', 'impact'],
    risk: 'high',
    talk: 'story',
    review: '«Сделала из скучного дашборда вещь, которую хочется носить» — заказчик',
    useful: 'Лика знает, как вещь выглядит желанной, ты знаешь, как она работает. Вместе получится то, что и работает, и нравится.',
    missing: 'Цифр. Вы оба верите глазам, а не таблицам.',
    step: 'Обменяйтесь одной вещью, которую каждый считает идеально сделанной, и объясните почему.',
  },
  {
    id: 'dato-founder',
    name: 'Дато Гелашвили',
    role: 'Entrepreneur',
    city: 'Тбилиси',
    skills: ['business', 'people'],
    thinking: 'practical',
    values: ['growth', 'freedom'],
    risk: 'high',
    talk: 'direct',
    review: '«Продал идею раньше, чем мы её придумали. И это сработало» — бывший кофаундер',
    useful: 'Дато превращает идеи в деньги, ты превращаешь его обещания в работающий продукт.',
    missing: 'Тормозов. Кто-то должен спросить «а что если не взлетит?»',
    step: 'Расскажи ему свою идею за 60 секунд и попроси назвать первого платящего клиента.',
  },
  {
    id: 'sasha-data',
    name: 'Саша Ким',
    role: 'Data Scientist',
    city: 'Ереван',
    skills: ['data', 'tech'],
    thinking: 'analytic',
    values: ['growth', 'stability'],
    risk: 'mid',
    talk: 'written',
    review: '«Нашёл в наших данных то, что мы три года прятали от себя» — продакт',
    useful: 'Саша проверит твоё чутьё цифрами, ты подскажешь, какие вопросы вообще стоит задавать данным.',
    missing: 'Голоса. Оба предпочитаете писать, а кому-то надо выйти на сцену.',
    step: 'Пришли ему одну метрику, в которой не уверен, и спроси, как бы он её проверил.',
  },
  {
    id: 'tamo-barista',
    name: 'Тамо Квирикашвили',
    role: 'Бариста-философ',
    city: 'Кутаиси',
    skills: ['people'],
    thinking: 'creative',
    values: ['impact', 'freedom'],
    risk: 'mid',
    talk: 'story',
    review: '«Помнит, как вы пьёте кофе и о чём вы переживали в прошлый раз» — постоянный гость',
    useful: 'Тамо каждый день слышит 200 живых людей. Это готовое исследование пользователей с пенкой.',
    missing: 'Любой техники. Вам нужен кто-то, кто соберёт прототип.',
    step: 'Спроси у неё, на что гости жалуются чаще всего, и запиши три фразы дословно.',
  },
  {
    id: 'irakli-law',
    name: 'Ираклий Абашидзе',
    role: 'Юрист-технарь',
    city: 'Тбилиси',
    skills: ['business', 'quality'],
    thinking: 'systemic',
    values: ['stability', 'growth'],
    risk: 'low',
    talk: 'diplomatic',
    review: '«Читает договор до конца. Мы до сих пор в шоке» — фаундер',
    useful: 'Он закроет риски, о которых ты не думал, ты покажешь ему, как выглядит продукт изнутри.',
    missing: 'Безумия. Кто-то должен предложить идею, от которой юрист вздрогнет.',
    step: 'Задай ему один вопрос «а так вообще можно?» про свой проект.',
  },
  {
    id: 'gio-backend',
    name: 'Гиорги Мамулашвили',
    role: 'Backend-разработчик',
    city: 'Тбилиси',
    skills: ['tech'],
    thinking: 'systemic',
    values: ['stability', 'freedom'],
    risk: 'mid',
    talk: 'written',
    review: '«Сервер упал один раз за год, и то потому что его уронили мы» — тимлид',
    useful: 'Гиорги построит то, что выдержит нагрузку, ты объяснишь, зачем это кому-то нужно.',
    missing: 'Красоты. Ваш продукт рискует работать идеально и выглядеть как терминал 1994 года.',
    step: 'Набросайте на салфетке, из каких трёх частей состоит твоя идея.',
  },
  {
    id: 'mari-ux',
    name: 'Мари Церетели',
    role: 'UX-исследователь',
    city: 'Тбилиси',
    skills: ['design', 'data'],
    thinking: 'analytic',
    values: ['impact', 'growth'],
    risk: 'mid',
    talk: 'diplomatic',
    review: '«Задала пользователю один вопрос, и мы выкинули полгода работы. Правильно сделали» — CEO',
    useful: 'Мари скажет, что людям на самом деле нужно, ты сделаешь так, чтобы это появилось.',
    missing: 'Скорости. Вы оба хотите сначала всё проверить.',
    step: 'Попроси её придумать один вопрос, который стоит задать твоему пользователю.',
  },
  {
    id: 'anna-mkt',
    name: 'Анна Лебедева',
    role: 'Маркетолог',
    city: 'Белград',
    skills: ['business', 'people'],
    thinking: 'creative',
    values: ['growth', 'impact'],
    risk: 'high',
    talk: 'story',
    review: '«Придумала слоган, который клиенты сами набили себе на чашки» — заказчик',
    useful: 'Анна расскажет про твой продукт так, что захочется купить. Ты дашь ей то, про что не стыдно рассказывать.',
    missing: 'Скучного человека с таблицами. Это комплимент.',
    step: 'Попроси её придумать заголовок для твоего проекта за 3 минуты.',
  },
  {
    id: 'levan-fin',
    name: 'Леван Джапаридзе',
    role: 'Финансист',
    city: 'Тбилиси',
    skills: ['data', 'business'],
    thinking: 'systemic',
    values: ['stability', 'growth'],
    risk: 'low',
    talk: 'direct',
    review: '«Спросил про юнит-экономику так, что мы наконец её посчитали» — фаундер',
    useful: 'Леван скажет, сколько твоя идея стоит на самом деле. Ты покажешь ему, где деньги ещё не считали.',
    missing: 'Мечты. Без неё таблица с прибылью остаётся таблицей.',
    step: 'Назови ему цену своего продукта и выслушай, почему она неправильная.',
  },
  {
    id: 'olga-teacher',
    name: 'Ольга Сванидзе',
    role: 'Преподаватель',
    city: 'Кутаиси',
    skills: ['people', 'quality'],
    thinking: 'practical',
    values: ['impact', 'stability'],
    risk: 'low',
    talk: 'diplomatic',
    review: '«Объяснила студентам блокчейн так, что понял даже я» — коллега',
    useful: 'Ольга умеет объяснять сложное просто. Ты дашь ей сложное, которое стоит объяснить.',
    missing: 'Денег и наглости. Нужен кто-то, кто пойдёт продавать.',
    step: 'Объясни ей свою работу, а она перескажет это так, как понял бы десятилетний.',
  },
  {
    id: 'nika-sound',
    name: 'Ника Габуния',
    role: 'Звукорежиссёр',
    city: 'Тбилиси',
    skills: ['design', 'tech'],
    thinking: 'creative',
    values: ['freedom', 'growth'],
    risk: 'high',
    talk: 'written',
    review: '«Сделал звук уведомления, от которого не хочется выкинуть телефон» — продакт',
    useful: 'Ника слышит детали, которые все пропускают. Ты дашь ему продукт, где звук и ощущение решают.',
    missing: 'Организованности. Кто-то должен записать, о чём вы договорились.',
    step: 'Включите друг другу самый раздражающий звук из своих приложений и обсудите, почему так.',
  },
]

const RISK_LEVEL: Record<Risk, number> = { low: 0, mid: 1, high: 2 }

export interface MatchReason {
  text: string
  points: number
}

export interface PersonMatch {
  person: SynergyPerson
  score: number
  reasons: MatchReason[]
  /** Области, которых нет у пользователя и которые закрывает этот человек. */
  fills: SkillArea[]
}

function safeQuiz(q: Partial<SynergyQuiz> | null | undefined): SynergyQuiz {
  return {
    skills: Array.isArray(q?.skills) ? q.skills.filter((s): s is SkillArea => s in SKILL_LABELS) : [],
    thinking: q?.thinking && q.thinking in THINKING_LABELS ? q.thinking : '',
    values: Array.isArray(q?.values) ? q.values.filter((v): v is Value => v in VALUE_LABELS) : [],
    risk: q?.risk && q.risk in RISK_LABELS ? q.risk : '',
    talk: q?.talk && q.talk in TALK_LABELS ? q.talk : '',
  }
}

/** «ИИ понарошку»: оценка, насколько человек дополняет, а не повторяет. От 0 до 100. */
export function scorePerson(rawQuiz: Partial<SynergyQuiz> | null | undefined, person: SynergyPerson): PersonMatch {
  const quiz = safeQuiz(rawQuiz)
  const reasons: MatchReason[] = []
  const fills = person.skills.filter((s) => !quiz.skills.includes(s))
  const overlap = person.skills.filter((s) => quiz.skills.includes(s))
  if (fills.length) {
    reasons.push({ text: `закрывает: ${fills.map((s) => SKILL_LABELS[s].toLowerCase()).join(', ')}`, points: fills.length * 18 })
  }
  if (overlap.length) {
    reasons.push({ text: `повторяет тебя: ${overlap.map((s) => SKILL_LABELS[s].toLowerCase()).join(', ')}`, points: -overlap.length * 10 })
  }
  if (quiz.thinking) {
    if (quiz.thinking !== person.thinking) {
      reasons.push({ text: `думает иначе: ${THINKING_LABELS[person.thinking].toLowerCase()}, а не ${THINKING_LABELS[quiz.thinking].toLowerCase()}`, points: 15 })
    } else {
      reasons.push({ text: 'думает так же, как ты: спорить будет не о чем', points: -5 })
    }
  }
  const sharedValues = person.values.filter((v) => quiz.values.includes(v))
  if (sharedValues.length) {
    reasons.push({ text: `общие ценности: ${sharedValues.map((v) => VALUE_LABELS[v].toLowerCase()).join(', ')}, не разбежитесь`, points: sharedValues.length * 10 })
  }
  if (quiz.risk) {
    const gap = Math.abs(RISK_LEVEL[quiz.risk] - RISK_LEVEL[person.risk])
    if (gap === 1) reasons.push({ text: 'риск уравновешивает, но без драм', points: 12 })
    if (gap === 2) reasons.push({ text: 'полярное отношение к риску: газ и тормоз в одной машине', points: 6 })
  }
  if (quiz.talk && quiz.talk !== person.talk) {
    reasons.push({ text: `общается по-другому: «${TALK_LABELS[person.talk].toLowerCase()}»`, points: 5 })
  }
  const raw = 30 + reasons.reduce((s, r) => s + r.points, 0)
  return { person, score: Math.max(5, Math.min(99, raw)), reasons, fills }
}

export function rankPeople(quiz: Partial<SynergyQuiz> | null | undefined): PersonMatch[] {
  return synergyPeople.map((p) => scorePerson(quiz, p)).sort((a, b) => b.score - a.score)
}

export interface DreamTeam {
  members: PersonMatch[]
  covered: SkillArea[]
  missing: SkillArea[]
  synergy: number
  product: string
  experiment: string
}

const PRODUCT_IDEAS: { need: SkillArea[]; idea: string; experiment: string }[] = [
  { need: ['quality', 'design', 'business'], idea: 'ИИ-продукт, который не стыдно показать: стильный, надёжный и с первыми продажами', experiment: 'За вечер собрать лендинг ИИ-стилиста, сломать его и продать первому знакомому' },
  { need: ['data', 'people'], idea: 'Сервис, который по данным находит одиноких людей в городе и знакомит их за кофе', experiment: 'Опросить 10 человек в кофейне и посчитать, сколько из них хотят такой сервис' },
  { need: ['tech', 'design'], idea: 'Приложение, которое работает так же красиво, как выглядит', experiment: 'Сделать один экран за 2 часа: один рисует, другой сразу собирает' },
  { need: ['business', 'data'], idea: 'Финтех-игрушка, которая учит считать деньги без занудства', experiment: 'Посчитать юнит-экономику идеи на салфетке и показать трём людям' },
  { need: ['people', 'quality'], idea: 'Онлайн-курс, который реально доходят до конца', experiment: 'Провести 15-минутный урок для трёх друзей и собрать честные отзывы' },
]

/** Жадный подбор: берём тех, кто закрывает больше всего недостающих областей. */
export function buildDreamTeam(rawQuiz: Partial<SynergyQuiz> | null | undefined, size = 3): DreamTeam {
  const quiz = safeQuiz(rawQuiz)
  const ranked = rankPeople(quiz)
  const covered = new Set<SkillArea>(quiz.skills)
  const members: PersonMatch[] = []
  for (let i = 0; i < size; i++) {
    let best: PersonMatch | undefined
    let bestGain = -Infinity
    for (const m of ranked) {
      if (members.includes(m)) continue
      const gain = m.person.skills.filter((s) => !covered.has(s)).length * 30 + m.score
      if (gain > bestGain) {
        bestGain = gain
        best = m
      }
    }
    if (!best) break
    members.push(best)
    best.person.skills.forEach((s) => covered.add(s))
  }
  const all = Object.keys(SKILL_LABELS) as SkillArea[]
  const coveredList = all.filter((s) => covered.has(s))
  const missing = all.filter((s) => !covered.has(s))
  const avg = members.length ? members.reduce((s, m) => s + m.score, 0) / members.length : 0
  const synergy = Math.round(Math.min(99, (coveredList.length / all.length) * 60 + avg * 0.4))
  const idea =
    PRODUCT_IDEAS.find((p) => p.need.every((n) => covered.has(n))) ?? PRODUCT_IDEAS[PRODUCT_IDEAS.length - 1]
  return {
    members,
    covered: coveredList,
    missing,
    synergy,
    product: idea?.idea ?? 'Что-то, чего ещё нет',
    experiment: idea?.experiment ?? 'Выпить кофе и придумать',
  }
}

/** Понедельник текущей недели в виде строки. */
export function synergyWeekKey(d: Date = new Date()): string {
  const x = new Date(d)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`
}
