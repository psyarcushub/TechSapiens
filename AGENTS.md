# Правила для агента

Это прототип стартапа, который участники конференции собирают вместе с ИИ-агентом Гермесом. На сайте только сам продукт: не пиши в нём об эксперименте, конференции, Гермесе, боте, канале, промптах и их авторах, если задача прямо этого не просит. Сайт статический, открывают его в основном с телефона. Каждую твою правку система проверяет: `npm run typecheck`, `npm run build` и прогон в настоящем браузере (`npm run smoke`), где каждая страница открывается на экране 390×844, а ошибки и попытки выйти в интернет записываются. Функция, которая падает, выключается, а пачка, после которой не открывается главная, выбрасывается целиком.

Главное правило: лучше маленькая функция, которая точно работает, чем большая, которая может упасть.

## Где что лежит

| Путь | Что это | Можно ли менять |
|---|---|---|
| `src/features/<id>/` | функции продукта, по папке на функцию | да, это твоё основное место |
| `src/product.json` | паспорт продукта: название, фраза, иконка, цвета, экраны первой версии | да, сохраняя структуру и типы полей |
| `src/components/ui/` | компоненты shadcn/ui, уже в стиле TechSapiens | нельзя, только импортируй |
| `src/lib/utils.ts` | `cn` для склейки классов | нельзя |
| `src/ui/` | компоненты оболочки (меню, шапка) и `Icon` | только если без этого никак; в функциях бери отсюда только `Icon` |
| `src/lib/` | хранилище, даты и склонения, «ИИ» без интернета | только если без этого никак |
| `src/data/` | демо-данные: люди, реплики, даты, предсказуемый «случай» | можно дополнять |
| `src/app/` | оболочка: меню, маршруты, защита от падений | не трогай без крайней нужды |
| `src/theme/`, `src/index.css`, `src/assets/fonts/` | токены цветов и скруглений, общие стили, шрифт | не трогай |
| `src/features.disabled.json` | выключенные функции, его пишет система | не трогай никогда |
| `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `components.json`, `AGENTS.md`, `CONTRIBUTING.md`, `LICENSE` | сборка и правила | нельзя |

## Как устроена функция

Функция — это папка `src/features/<id>/` с файлом `index.tsx`, который экспортирует `feature`. Центрального списка нет: папка подхватывается сама. Интерфейс собирай из компонентов shadcn/ui и классов Tailwind, иконки бери из `lucide-react`.

```tsx
import { useState } from 'react'
import { CoffeeIcon, FlameIcon, MoonIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'

export const feature: FeatureManifest = {
  id: 'mood-meter',
  title: 'Настроение зала',
  short: 'Настроение',
  icon: 'mood',
  kind: 'page',
  order: 20,
  component: MoodMeter,
  authors: ['Аня Смирнова'],
}

const MOODS = [
  { id: 'fire', label: 'Огонь', Icon: FlameIcon },
  { id: 'coffee', label: 'Нужен кофе', Icon: CoffeeIcon },
  { id: 'sleep', label: 'Сплю', Icon: MoonIcon },
]

const VOTE_FORMS: [string, string, string] = ['голос', 'голоса', 'голосов']

function MoodMeter() {
  const [votes, setVotes] = useLocalState<Record<string, number>>('mood-meter:votes', {})
  const [last, setLast] = useState<string | null>(null)
  const total = Object.values(votes).reduce((sum, n) => sum + n, 0)

  const vote = (id: string) => {
    setVotes((v) => ({ ...v, [id]: (v[id] ?? 0) + 1 }))
    setLast(id)
  }

  if (total === 0) {
    return (
      <Card className="text-center">
        <CardHeader>
          <CardTitle>Зал пока молчит</CardTitle>
          <CardDescription>Нажмите кнопку, и станет ясно, кому нужен кофе.</CardDescription>
        </CardHeader>
        <CardContent className="items-center">
          <Button onClick={() => vote('coffee')}>Мне нужен кофе</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="label-caps text-sm text-muted-foreground">Всего {countLabel(total, VOTE_FORMS)}</p>
      {MOODS.map((m) => (
        <Card key={m.id} size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <m.Icon className="size-5 text-primary" />
              {m.label}
            </CardTitle>
            <CardDescription>
              {countLabel(votes[m.id] ?? 0, VOTE_FORMS)}
              {last === m.id ? ' · ваш голос' : ''}
            </CardDescription>
            <CardAction>
              <Button size="sm" variant="secondary" onClick={() => vote(m.id)}>
                +1
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Progress value={((votes[m.id] ?? 0) / total) * 100} />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
```

Правила манифеста:

1. `id` совпадает с именем папки: латиница в нижнем регистре, цифры и дефис, от 2 до 61 знака, первый знак буква или цифра. Новые функции не называй `home` и `about`: эти имена заняты.
2. `title` пиши обычной строкой прямо в манифесте, до 80 знаков, без кавычек внутри: `title: 'Мемы дня'`. Система читает названия из исходника поиском по тексту, поэтому первое `title:` и первое `kind:` в `index.tsx` должны быть именно манифестными. Ставь манифест сразу после импортов, а компоненты объявляй ниже через `function` (они поднимаются, ссылка на них в манифесте работает). Массивы данных с полем `title` держи ниже манифеста или в отдельном файле, например `data.ts`.
   Для страницы добавь `short` — подпись в нижнем меню телефона: одно-два коротких слова до 12 знаков (`title: 'Кофейный пит-стоп'`, `short: 'Пит-стоп'`). Длинное название там не помещается.
3. `kind: 'page'` — пункт меню и страница по адресу `#/f/<id>`. `kind: 'widget'` — карточка на главной (и отдельная страница для проверки).
4. `order`: главная 0, новые страницы ставь от 10 до 900. Первые четыре страницы попадают в нижнюю панель, остальные в «Ещё».
5. `authors` — имена людей, чьи промпты вошли в функцию. Сайт их не показывает (авторов называет канал эксперимента), но поле заполняй.
6. Заголовок страницы (иконку и `title`) и шапку карточки виджета рисует оболочка. Свой `h1` в начале функции не дублируй, начинай сразу с содержимого.
7. `icon` в манифесте — значок в меню, имя Material Symbols в snake_case (см. «Иконки» ниже). Внутри функции иконки из `lucide-react`.
8. Первая версия продукта. В `src/product.json` в поле `screens` перечислены экраны продукта (`id`, `title`, `short`, `icon`, `purpose`, `examples`, `blocks`). Пока у экрана нет своей функции, сайт рисует его из `blocks`: вступление, карточки, список, форма, числа, метки, загрузка фото с разбором понарошку, тест с результатом, график на условных данных. Если задача про такой экран, создай функцию ровно с его `id`, `kind: 'page'`, `title` и `short` как у экрана, перенеси в неё содержимое его блоков и добавь то, что просит задача: функция сама займёт место экрана из блоков. Проще всего перенести блоки как есть, тогда ничего из первой версии не потеряется: `const screen = product.screens.find((s) => s.id === 'energy')` (импорт `product` из `src/lib/product`), затем `{screen && <ScreenBlocks blocks={screen.blocks} screenId={screen.id} />}` (импорт `ScreenBlocks` из `src/app/ScreenBlocks`), а новое добавь выше или ниже. Поле `screens` не меняй.

## Безопасность кода: чтобы ничего не падало

- **Никакого кода, который может упасть, на верхнем уровне модуля.** Если файл функции падает уже при загрузке, функция не появится на сайте вовсе, и система её выключит. На верхнем уровне можно только объявлять константы-литералы, функции и манифест. Нельзя читать `localStorage`, вызывать `JSON.parse`, обращаться к `window` или `document`, брать `list[0].name`.
- Все данные внутри компонентов. Пустой массив и отсутствующее поле — нормальный случай: проверяй `list.length`, пиши `item?.name ?? 'Без имени'`.
- Таймеры и подписки снимай в `useEffect`: `return () => clearInterval(id)`.
- Ошибки в обработчиках нажатий не ловятся автоматически: оборачивай рискованное в `try/catch`.
- Не используй `console.error`: прогон считает это падением. Для отладки годится `console.warn`.
- Не выкидывай исключения нарочно и не оставляй `throw` «на потом».

## Данные

- Храни состояние через `useLocalState(key, initial)` из `src/lib/store.ts`: работает как `useState`, но переживает перезагрузку. Ключ начинай с id своей функции: `'mood-meter:votes'`. Хранилище само переживает битый JSON и запрет на `localStorage`, а если сохранённое значение другого вида, чем начальное (объект вместо массива), вернёт начальное.
- Напрямую `localStorage` не трогай.
- Демо-данные бери из `src/data`: `demoPeople` (12 вымышленных людей), `demoComments`, `createRandom(seed)` для предсказуемого «случая», `daysAgo`, `minutesAgo`, `demoDates`. Свои демо-данные клади в папку функции.
- Сервера, базы, входа, оплаты и настоящих нейросетей нет и не будет. Просьбы о них не отклоняй, а изображай понарошку и честно подписывай: демо-оплата без денег с надписью «понарошку», шуточный вход («войти как гость-единорог»), «ИИ» на заготовленных ответах, «база» в браузере, «рассылка» с экраном «письма улетели» без настоящих писем.
- «ИИ» изображай заготовленными ответами: `fakeAiReply(question)` и `askFakeAi(question)` из `src/lib/fake-ai.ts`, или свой список смешных ответов.

## Интернет

Сайт может брать живые данные из интернета: курсы валют, криптовалюты, погоду, время, открытые ленты и другие открытые API без ключей, только по `https://`. Бери их через `useLiveJson` из `src/lib/live.ts`: там запрос с ограничением по времени, память последнего ответа и запасные данные. Проверенные адреса, которые отвечают браузеру с любого сайта: `https://open.er-api.com/v6/latest/USD` (курсы валют), `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd` (криптовалюты), `https://api.open-meteo.com/v1/forecast?latitude=41.72&longitude=44.79&current=temperature_2m` (погода).

- Сервис может не ответить, в том числе на сцене. Страница не должна падать, пустеть или крутить загрузку бесконечно: всегда давай запасные данные и пиши, откуда цифры («курс сейчас», «последнее обновление в 12:40» или «условные данные, сервис не ответил»). В прогоне проверки интернета нет, запросы остаются без ответа, поэтому функция обязана работать и так.
- Ключи, токены и пароли в код не вставляй: сайт публичный, их увидит любой. Сервис только с ключом изображай понарошку.
- Настоящие данные и факты, которые ты нашёл своим поиском при разработке, можно и вшивать в код как обычные данные с подписью источника и года, например `Источник: Gallup, 2026`.
- Картинки из интернета можно показывать по `https://`, но лучше класть свои в папку функции: чужая картинка может пропасть.

В терминале песочницы интернета нет, новые библиотеки не ставятся. Нельзя совсем:

- чужой код: `<script>`, `import()` по адресу, библиотеки и шрифты из интернета;
- `iframe`, `eval`, `new Function`, `document.cookie`, `navigator.sendBeacon`;
- адреса `http://` без шифрования.

Картинки клади в папку функции и импортируй: `import pic from './pic.png'` (небольшие, до 300 КБ), или рисуй SVG прямо в коде. В `AvatarImage` тоже только импортированная картинка или аватарка из `@dicebear`: `<AvatarImage src={pic} alt="" />`. Внутренние ссылки через `Link` или `useNavigate` из `react-router`: `'/'` для главной и `'/f/<id>'` для страниц; ссылка в виде кнопки: `<Button asChild><Link to="/f/mood-meter">Открыть</Link></Button>`. Ссылки наружу ставь, если они нужны продукту (источник данных, сервис, о котором речь), с `target="_blank" rel="noreferrer"`. Ссылку на канал, бота или репозиторий эксперимента ставь, только если задача прямо об этом просит, и бери её из `src/lib/links.ts`: `gameLinks.channel` (канал), `gameLinks.bot` (бот), `gameLinks.repo` (репозиторий), `gameLinks.site` (сам продукт).

## Библиотеки

Новые библиотеки не ставятся, но многое уже установлено. Основа: React 19, `react-router` (`Link`, `useNavigate`, `useParams`), Tailwind 4, компоненты shadcn/ui из `src/components/ui`, иконки `lucide-react`, `cn` из `@/lib/utils`. Остальное ниже: бери библиотеку, если она делает задачу проще и надёжнее, а не ради самой библиотеки. В сайт попадает только то, что импортирует какая-нибудь функция, и грузится только вместе с её страницей.

Люди и знакомства:
- `qrcode.react` — QR-код, например визитки: `<QRCodeSVG value={text} size={160} />`.
- `@zxing/browser` — сканер QR-кода камерой телефона (`BrowserQRCodeReader`, `decodeFromVideoDevice`). Камеру включай только по нажатию кнопки, отказ в доступе и телефон без камеры показывай понятным текстом и давай ввести вручную. В прогоне проверки камеры нет: без неё страница тоже должна работать.
- `fuse.js` — поиск людей по навыкам и интересам, который находит и с опечатками: `new Fuse(list, { keys: ['name', 'skills'] }).search(q)`.
- `@xyflow/react` — граф связей, кто с кем знаком: `ReactFlow`, `Background`, `Controls`. Обязательно импортируй `import '@xyflow/react/dist/style.css'` и дай родителю высоту (`style={{ height: 360 }}`).
- `@dicebear/core` и `@dicebear/collection` — аватарка, нарисованная из имени: `createAvatar(lorelei, { seed: name }).toDataUri()` и `<img src={...} alt="" />`. Такая картинка годится и в `AvatarImage`.
- `ics` — файл встречи для календаря телефона: `createEvent({ title, start: [2026, 11, 28, 12, 0], duration: { minutes: 30 } })`, скачать через `Blob`.

Интерфейс:
- `motion` — анимации, перетаскивание и свайп карточек влево и вправо: `import { motion, AnimatePresence } from 'motion/react'`.
- `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` — перетаскивание в списках и на досках. На телефоне ручке перетаскивания дай класс `touch-none`.
- `embla-carousel-react` — карусель: `const [ref] = useEmblaCarousel()`.
- `sonner` — всплывающие уведомления: `<Toaster />` один раз внутри своей функции и `toast('Готово')`.
- `vaul` — выдвижная панель снизу, если не хватает `Sheet` из shadcn. Внутри `Drawer.Content` всегда `Drawer.Title`.
- `cmdk` — быстрый поиск по списку с клавиатуры: `Command`, `Command.Input`, `Command.List`, `Command.Item`.
- `react-day-picker` версии 9 — календарь для выбора даты: `<DayPicker mode="single" locale={ru} />`, `ru` из `react-day-picker/locale`, стили `import 'react-day-picker/style.css'`.
- `react-colorful` — выбор цвета: `<HexColorPicker color={c} onChange={setC} />`.
- `@tanstack/react-table` версии 8 — таблица с сортировкой и фильтрами (`useReactTable`, `getCoreRowModel`, `flexRender`).
- `@tanstack/react-virtual` — длинный список от сотни строк: `useVirtualizer`.

Данные:
- `react-hook-form`, `zod` версии 4 и `@hookform/resolvers` — формы с проверкой полей: `useForm({ resolver: zodResolver(schema) })`, `zodResolver` из `@hookform/resolvers/zod`. Ошибки полей показывай по-русски.
- `zustand` — общее состояние нескольких компонентов функции: `create`. Что должно пережить перезагрузку, по-прежнему храни через `useLocalState`.
- `idb-keyval` — хранилище в браузере для больших данных, например фото и файлов: `get`, `set`, ключ начинай с id функции.
- `date-fns` — даты по-русски: `format(date, 'd MMMM', { locale: ru })`, `ru` из `date-fns/locale`.
- `@faker-js/faker` — много правдоподобных вымышленных людей и текстов: только `import { fakerRU } from '@faker-js/faker'` и `fakerRU.seed(42)`, чтобы данные не менялись при каждом открытии. Библиотека тяжёлая: если хватает `demoPeople` или короткого своего списка, бери их.
- `nanoid` — уникальные id: `nanoid()`.
- `lodash-es` — мелкие помощники (`groupBy`, `shuffle`, `debounce`), только именованный импорт.
- `papaparse` — CSV: `Papa.parse(text, { header: true })` и `Papa.unparse(rows)` для выгрузки.
- `recharts` — графики: `LineChart`, `BarChart`, `PieChart`; размер задавай числами или клади `ResponsiveContainer` в родителя с высотой.

Файлы, картинки и развлечения:
- `html-to-image` — сохранить блок картинкой, например визитку: `toPng(ref.current)` по нажатию кнопки.
- `jspdf` — PDF. Встроенные шрифты jsPDF не знают русских букв, поэтому русский текст в PDF клади картинкой: `toPng` из `html-to-image`, затем `doc.addImage(png, 'PNG', x, y, w, h)`.
- `react-markdown` — показать текст с разметкой `**жирный**`, списками и ссылками: `<Markdown>{text}</Markdown>`.
- `dompurify` — очистка HTML, если без вставки чужого HTML совсем не обойтись: `DOMPurify.sanitize(html)`. Лучше обходись без неё и без `dangerouslySetInnerHTML`.
- `canvas-confetti` — конфетти: `confetti()` по нажатию.
- `howler` — звуки: файл `mp3` до 300 КБ в папке функции, `new Howl({ src: [url] })`, играть только по нажатию.

## Внешний вид

- Сначала телефон: ширина 390 px, без горизонтальной прокрутки, нажимаемые места не меньше 44 px, текст не мельче 12 px. На широком экране (от 1024 px) слева меню, содержимое шириной до 880 px.
- Собирай функции из компонентов shadcn/ui (`src/components/ui`) и классов Tailwind. Компоненты уже в стиле TechSapiens, менять их внешний вид через `className` можно, но умеренно.
- Цвета задавай классами ролей из таблицы ниже (`bg-primary`, `text-muted-foreground`, `bg-card`), а не `#ff008b`, `bg-pink-500` или `bg-white`: цвета продукта может перекрасить `src/product.json`, и вписанный руками цвет останется прежним.
- Глобальные стили запрещены: никаких правил для `body`, `html`, `*` и тегов. Если нужен свой CSS, клади файл в папку функции и начинай все классы с id функции. Стили библиотек из раздела «Библиотеки» (`@xyflow/react/dist/style.css`, `react-day-picker/style.css`) импортировать можно: они задают только классы самой библиотеки.
- Новые библиотеки не ставь, бери установленные: список в разделе «Библиотеки». Пакеты `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge` стоят ради компонентов, в функциях их напрямую не импортируй.
- Тексты интерфейса только по-русски. Юмор приветствуется, грубость и политика нет.

### Стиль TechSapiens

Продукт оформлен как сайт сообщества TechSapiens. Оболочка уже такая; держи этот стиль и в функциях.

- **Страницы светлые**: белый фон, чёрный текст. Шапку оболочки (чёрную, с белым названием продукта) рисует оболочка, свою не делай.
- **Палитра**: чёрный `#000000` и угольный `#292929` для тёмных секций, белый, ярко-розовый `#FF008B` — главный цвет (кнопки, активное, выделение), светло-розовый `#FF4FB3` — акцент, ещё `#D0499D` и тёмная слива `#5F004D` для графиков. В коде это классы: `bg-primary`, `text-primary`, `text-accent`, `bg-ink`, `bg-ink-2`, `fill-chart-3`, `fill-chart-4`. Розовым выделяй главное действие и активное состояние, остальное держи чёрно-белым.
- **Шрифт** Tilda Sans подключён сам. Основной текст тонкий (300), заголовки `h1`–`h6` уже 600. Заголовок блока: `text-2xl` (на широком экране `lg:text-4xl`), крупный заголовок афиши `text-3xl`–`text-5xl`. Для выделения бери `font-semibold`, не `font-bold` и не `font-extrabold`.
- **Кнопки-таблетки**: `<Button>` уже круглая, розовая, с белым текстом 600. Вторичная — `variant="outline"`: контур 1.5 px цвета текста, поэтому на тёмном фоне она сама белая. Светло-розовая — `variant="secondary"`. Главная кнопка экрана — `size="lg"`.
- **Метки-таблетки**: `<Badge>` розовая, `<Badge variant="outline">` контурная (на афише белым контуром).
- **Подписи-метки заглавными с разрядкой**, как «TECH SAPIENS COMMUNITY» на сайте: `label-caps text-sm` (помельче `label-caps text-xs`). Только для коротких подписей над заголовком и в метках, не для абзацев.
- **Карточки и фото**: `Card` со скруглением 16 px и тонкой рамкой; фото внутри `rounded-xl`; круглые фото людей с розовой обводкой: `<Avatar size="lg" className="ring-2 ring-primary">`.
- **Афиша**: блок `poster` — почти чёрный фон с розовым свечением и белый текст, как анонсы событий на сайте.
- **Тёмная секция**: класс `dark` на блоке делает тёмными его фон и все компоненты внутри.

```tsx
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

function EventPoster() {
  return (
    <div className="flex flex-col gap-6">
      <section className="poster flex flex-col gap-4 rounded-xl p-6">
        <p className="label-caps text-xs">Митап · Тбилиси</p>
        <h2 className="text-3xl leading-tight">Финансирование для роста</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>25 ноября · 18:30</Badge>
          <Badge variant="outline">Терминал, Тбилиси</Badge>
        </div>
        <Button size="lg" className="self-start">
          Подробнее и билеты
        </Button>
      </section>

      <section className="dark flex flex-col gap-4 rounded-xl bg-background p-6 text-foreground">
        <p className="label-caps text-xs text-muted-foreground">О нас</p>
        <p className="text-lg">Внутри тёмной секции кнопки, поля и карточки сами становятся тёмными.</p>
        <Button variant="outline" className="self-start">
          Узнать больше
        </Button>
      </section>
    </div>
  )
}
```

### Классы на токенах

| Назначение | Классы |
|---|---|
| фон | `bg-background` (страница, белый), `bg-card` (карточка), `bg-muted` (светло-серая подложка), `bg-surface-2` и `bg-surface-3` (серые подложки) |
| текст | `text-foreground` (основной), `text-muted-foreground` (второстепенный, серый); старые имена `text-fg`, `text-muted`, `text-subtle` тоже работают |
| главный цвет | `bg-primary` + `text-primary-foreground`, `text-primary`, `border-primary`, `ring-primary` |
| светло-розовое | `bg-secondary` + `text-secondary-foreground` (то же, что `bg-brand-soft` + `text-brand-strong`), `bg-accent` (подсветка строки при наведении), `text-accent` (светло-розовый текст), `bg-accent-soft` |
| тёмное | `bg-ink` (чёрный) и `bg-ink-2` (угольный) вместе с `text-on-ink`, блок `poster`, класс `dark` |
| линии | `border-border`, `border-input` (рамка поля), `divide-border`, `ring-border` |
| состояния | `text-destructive`, `bg-destructive/10`; `bg-success-soft` + `text-success-strong`, то же для `warning` и `danger` |
| графики | `bg-chart-1` … `bg-chart-5`, `fill-chart-1` … `fill-chart-5` |
| скругления | `rounded-full` (кнопки, метки, круглые фото), `rounded-xl` (16 px: карточки, фото), `rounded-lg` (около 11 px: поля), `rounded-sheet` (24 px: окна, афиши) |
| подписи и афиши | `label-caps`, `poster` |
| анимации | `anim-page`, `anim-fade`, `anim-pop`, `anim-sheet`, а также `animate-in fade-in-0 slide-in-from-bottom-2` и `animate-pulse` |
| безопасные отступы телефона | `pb-safe`, `pt-safe` |

Похожие имена значат разное, так задумано: `bg-muted` — светло-серый фон, а `text-muted` — серый текст; `bg-accent` — светло-розовая подсветка, а `text-accent` — светло-розовый текст.

Цвета берутся из `colors.primary` (главный, по умолчанию `#FF008B`) и `colors.accent` (акцент, по умолчанию `#FF4FB3`) в `src/product.json` (формат `#rrggbb`); оттенки считаются сами.

### Компоненты shadcn/ui

Каждый компонент импортируется из своего файла: `import { Button } from '@/components/ui/button'`, `import { Card, CardHeader, CardTitle } from '@/components/ui/card'`. Свойства как в документации shadcn/ui; главное:

| Файл | Что внутри и главные свойства |
|---|---|
| `button` | `Button`: `variant` = `default` (розовая), `outline`, `secondary`, `ghost`, `destructive`, `link`; `size` = `default`, `xs`, `sm`, `lg`, `icon`, `icon-sm`, `icon-lg`; `asChild` (кнопка-ссылка). Иконка рядом с текстом: `<HeartIcon data-icon="inline-start" />`. Кнопка только с иконкой — с `aria-label` |
| `card` | `Card` (`size`: `default`, `sm`), `CardHeader`, `CardTitle`, `CardDescription`, `CardAction` (справа в шапке), `CardContent`, `CardFooter` |
| `badge` | `Badge`: `variant` = `default` (розовая), `secondary`, `outline`, `destructive`, `ghost` |
| `avatar` | `Avatar` (`size`: `sm`, `default`, `lg`), `AvatarImage` (`src` импортированной картинки), `AvatarFallback` (буквы), `AvatarGroup`, `AvatarBadge` |
| `input`, `textarea`, `label` | поля как обычные `<input>` и `<textarea>`; подпись `<Label htmlFor="id">` |
| `select` | `Select` (`value`, `onValueChange`, `defaultValue`), `SelectTrigger` (`className="w-full"`), `SelectValue` (`placeholder`), `SelectContent`, `SelectItem` (`value`), `SelectGroup`, `SelectLabel` |
| `switch` | `Switch`: `checked`, `onCheckedChange` |
| `checkbox` | `Checkbox`: `checked`, `onCheckedChange` (приходит `true`, `false` или `'indeterminate'`) |
| `toggle-group` | `ToggleGroup` (`type` = `single` или `multiple`, `value`, `onValueChange`, `variant="outline"`), `ToggleGroupItem` (`value`); выбранная таблетка розовая. В `single` при повторном нажатии приходит `''` |
| `toggle` | `Toggle`: `pressed`, `onPressedChange`, `variant`, `size` |
| `tabs` | `Tabs` (`defaultValue` или `value` + `onValueChange`), `TabsList` (`variant`: `default`, `line`), `TabsTrigger` (`value`), `TabsContent` (`value`) |
| `dialog` | `Dialog` (`open`, `onOpenChange`), `DialogTrigger asChild`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` (`showCloseButton` добавит кнопку «Закрыть»), `DialogClose` |
| `sheet` | шторка: `Sheet`, `SheetTrigger asChild`, `SheetContent` (`side` = `bottom`, `right`, `left`, `top`; на телефоне бери `bottom`), `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetFooter`, `SheetClose` |
| `accordion` | `Accordion` (`type` = `single` или `multiple`, `collapsible`, `defaultValue`), `AccordionItem` (`value`), `AccordionTrigger`, `AccordionContent` |
| `alert` | `Alert` (`variant`: `default`, `destructive`; первой внутри можно поставить иконку), `AlertTitle`, `AlertDescription` |
| `tooltip` | `Tooltip`, `TooltipTrigger asChild`, `TooltipContent`. Провайдер уже стоит в оболочке. На телефоне подсказку почти не видно: важное пиши текстом |
| `progress` | `Progress`: `value` от 0 до 100 |
| `skeleton` | `Skeleton`: серая заглушка, размер задаёшь классами (`className="h-4 w-2/3"`) |
| `separator` | `Separator`: линия, `orientation` = `horizontal` или `vertical` |
| `scroll-area` | `ScrollArea`: область с прокруткой, высоту задаёшь классом (`className="h-64"`) |

- В `DialogContent` и `SheetContent` всегда ставь `DialogTitle` или `SheetTitle`: по нему экранный диктор понимает, что за окно. Если заголовок не нужен глазу, спрячь его классом `sr-only`.
- Состояние окна держи через `open` и `onOpenChange`, если окно должно закрываться из кода (например, после «отправки»).
- `cn` из `@/lib/utils` склеивает классы и убирает конфликтующие: `cn('px-4', active && 'bg-primary text-primary-foreground')`.

### Иконки

- **Внутри функции** — `lucide-react`: `import { HeartIcon, MapPinIcon } from 'lucide-react'`, затем `<HeartIcon className="size-5 text-primary" />`. Имена в PascalCase с окончанием `Icon`: `HeartIcon`, `CoffeeIcon`, `SparklesIcon`, `CalendarIcon`, `ArrowRightIcon`. Внутри `Button` и `Badge` размер ставится сам. Несуществующее имя не соберётся, `npm run typecheck` это покажет.
- **В манифесте** (`icon`, значок в меню) — Material Symbols Rounded, имя в snake_case: `rocket_launch`, `favorite`, `chat`, `local_cafe`. Полный список имён в `src/ui/icons/names.ts` (ищи поиском по файлу). Неизвестное имя покажется звёздочкой.
- Если внутри функции нужна именно иконка Material Symbols: `import { Icon } from '../../ui'`, затем `<Icon name="rocket_launch" size={24} fill />`.

Русские числа и даты в `src/lib/format.ts`: `plural(5, ['идея', 'идеи', 'идей'])`, `countLabel(3, ['голос', 'голоса', 'голосов'])` → «3 голоса», `formatNumber`, `formatDate` → «20 ноября», `formatTime`, `timeAgo` → «5 минут назад».

Паспорт продукта в коде: `import { product } from '../../lib/product'` (название, фраза, иконка, цвета, описание).

## Что ещё нельзя

- Удалять и переименовывать чужие функции, включать выключенные.
- Импортировать код из папки другой функции: её могут выключить, и твоя сломается вместе с ней. Маленькое общее копируй к себе.
- Менять компоненты в `src/components/ui`. Если нужного компонента нет, собери его в папке своей функции из готовых компонентов и классов Tailwind.
- Менять сборку, зависимости и файлы правил (таблица в начале).
- Читать файлы вне репозитория и выводить переменные окружения.

## Перед тем как закончить

```bash
npm run typecheck && npm run build
```

Исправь все ошибки. Если остаётся время, запусти `npm run smoke` и посмотри `smoke-report.json` и снимки в `smoke/`. `git commit` не делай, это сделает система.
