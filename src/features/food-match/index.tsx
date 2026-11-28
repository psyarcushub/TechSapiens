import { CakeSliceIcon, ChefHatIcon, RotateCcwIcon, SoupIcon, UtensilsIcon } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CUISINES, DISHES, FOOD_PEOPLE, RECIPE_STEPS } from './data'
import type { CuisineId, Dish, FoodPerson } from './data'

export const feature: FeatureManifest = {
  id: 'food-match',
  title: 'Скажи, что ты ешь',
  short: 'Кухня',
  icon: 'ramen_dining',
  kind: 'page',
  order: 120,
  component: FoodMatch,
  authors: ['Anton F.'],
}

const DISH_FORMS: [string, string, string] = ['общее блюдо', 'общих блюда', 'общих блюд']

function dishById(id: string): Dish | undefined {
  return DISHES.find((d) => d.id === id)
}

/** Имя или, если человек скрылся, название его первого любимого блюда. */
function displayName(p: FoodPerson): string {
  if (p.name) return p.name
  return dishById(p.dishes[0] ?? '')?.anon ?? 'Анонимный Обед'
}

function avatarOf(p: FoodPerson): string {
  if (!p.name) return dishById(p.dishes[0] ?? '')?.emoji ?? '🍽️'
  return p.name
    .split(' ')
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
}

function FoodMatch() {
  const [pickedRaw, setPicked] = useLocalState<string[]>('food-match:dishes', [])
  const [cuisineRaw, setCuisine] = useLocalState<string>('food-match:cuisine', '')
  const picked = Array.isArray(pickedRaw) ? pickedRaw.filter((id) => typeof id === 'string' && !!dishById(id)) : []

  const matches = FOOD_PEOPLE.map((p) => ({ p, common: p.dishes.filter((d) => picked.includes(d)) }))
    .filter((m) => m.common.length > 0)
    .sort((a, b) => b.common.length - a.common.length)
    .slice(0, 4)

  // Кухня по умолчанию: та, из которой выбрано больше всего блюд
  const counts = CUISINES.map((c) => ({ id: c.id, n: picked.filter((id) => dishById(id)?.cuisine === c.id).length }))
  const favourite = counts.slice().sort((a, b) => b.n - a.n)[0]
  const cuisine: CuisineId =
    CUISINES.find((c) => c.id === cuisineRaw)?.id ?? (favourite && favourite.n > 0 ? favourite.id : 'georgian')

  return (
    <div className="flex flex-col gap-8">
      <section className="poster flex flex-col gap-3 rounded-sheet p-5">
        <p className="label-caps text-xs">Кулинарный нетворкинг · вопрос дня</p>
        <h2 className="text-3xl leading-tight">Скажи, что ты ешь, и мы скажем, с кем тебе работать</h2>
        <p className="text-base opacity-80">
          Полезную связь надо готовить по правильному рецепту. Отметь любимые блюда — подберём людей с тем же вкусом.
          Кто не хочет называть имя, подписан своим блюдом.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="label-caps text-xs text-primary">Шаг 1 · выбор</p>
            <h2 className="text-2xl lg:text-4xl">Что ты любишь</h2>
          </div>
          {picked.length > 0 && (
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setPicked([])}>
              <RotateCcwIcon data-icon="inline-start" />
              Сбросить
            </Button>
          )}
        </div>
        <ToggleGroup
          type="multiple"
          variant="outline"
          value={picked}
          onValueChange={(v) => setPicked(Array.isArray(v) ? v : [])}
          className="flex w-full flex-wrap justify-start gap-2"
        >
          {DISHES.map((d) => (
            <ToggleGroupItem key={d.id} value={d.id} aria-label={d.name} className="min-h-11 rounded-full px-3">
              <span aria-hidden>{d.emoji}</span> {d.name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="text-sm text-muted-foreground">Выбрано: {countLabel(picked.length, ['блюдо', 'блюда', 'блюд'])}</p>
        {matches[0] && (
          <p key={picked.join(',')} className="anim-pop rounded-xl bg-secondary p-3 text-sm text-secondary-foreground" aria-live="polite">
            <span className="font-semibold">Совпадение!</span> {displayName(matches[0].p)}, {matches[0].p.role.toLowerCase()}:{' '}
            {countLabel(matches[0].common.length, DISH_FORMS)}
            {matches.length > 1 ? ` и ещё ${countLabel(matches.length - 1, ['человек', 'человека', 'человек'])} ниже` : ''}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <p className="label-caps text-xs text-primary">Шаг 2 · совпадения</p>
          <h2 className="text-2xl lg:text-4xl">С кем у тебя один вкус</h2>
        </div>
        <Recipe picked={picked} matches={matches} />
        <ProjectMenu cuisine={cuisine} onCuisine={(c) => setCuisine(c)} picked={picked} />
      </section>

      <LunchOffer matches={matches} />
      <Toaster position="top-center" />
    </div>
  )
}

/* ---------- Предложение пообедать ---------- */

const LUNCH_SLOTS = ['Сегодня 13:00', 'Сегодня 14:30', 'Завтра 13:00']

function LunchOffer({ matches }: { matches: { p: FoodPerson; common: string[] }[] }) {
  const [invitedRaw, setInvited] = useLocalState<Record<string, string>>('food-match:lunch', {})
  const [slotRaw, setSlot] = useLocalState<string>('food-match:lunch-slot', LUNCH_SLOTS[0] ?? '')
  const invited = invitedRaw && typeof invitedRaw === 'object' ? invitedRaw : {}
  const slot = LUNCH_SLOTS.includes(slotRaw) ? slotRaw : (LUNCH_SLOTS[0] ?? '')
  const top = matches[0]

  const invite = (p: FoodPerson, dishName: string) => {
    setInvited((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), [p.id]: slot }))
    toast(`${displayName(p)} позван на ${dishName.toLowerCase()} · ${slot}. Приглашение понарошку, аппетит настоящий`)
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <p className="label-caps text-xs text-primary">Шаг 3 · обед</p>
        <h2 className="text-2xl lg:text-4xl">Предложи пообедать</h2>
        <p className="text-sm text-muted-foreground">Общее блюдо — лучший первый шаг на 10 минут. Остальные 50 минут жуёте молча, это нормально.</p>
      </div>
      {!top ? (
        <Card className="text-center">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-2">
              <SoupIcon className="size-5 text-primary" />
              Обедать пока не с кем
            </CardTitle>
            <CardDescription>Отметь блюда в шаге 1, и здесь появится человек, которого можно позвать на обед.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <SoupIcon className="size-5 text-primary" />
              {displayName(top.p)}
            </CardTitle>
            <CardDescription>
              {top.p.role} · {countLabel(top.common.length, DISH_FORMS)}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="rounded-xl bg-muted p-3 text-sm">
              «Привет! Мы оба любим {(dishById(top.common[0] ?? '')?.name ?? 'вкусное').toLowerCase()}. Говорят, ты можешь{' '}
              {top.p.can}. Пойдём на обед?»
            </p>
            <ToggleGroup
              type="single"
              variant="outline"
              value={slot}
              onValueChange={(v) => v && setSlot(v)}
              className="flex w-full flex-wrap justify-start gap-2"
            >
              {LUNCH_SLOTS.map((s) => (
                <ToggleGroupItem key={s} value={s} className="min-h-11 rounded-full px-3">
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {invited[top.p.id] ? (
              <Badge className="h-9 self-start px-3 text-sm">Обед назначен: {invited[top.p.id]}</Badge>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={() => invite(top.p, dishById(top.common[0] ?? '')?.name ?? 'обед')}>
                <UtensilsIcon data-icon="inline-start" />
                {invited[top.p.id] ? 'Позвать ещё раз' : 'Позвать на обед'}
              </Button>
            </div>
            {matches.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {matches.slice(1).map(({ p, common }) => (
                  <Button
                    key={p.id}
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => invite(p, dishById(common[0] ?? '')?.name ?? 'обед')}
                  >
                    {invited[p.id] ? '✓ ' : ''}
                    {displayName(p)}
                  </Button>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">Приглашение понарошку: никто ничего не получит, но уточка напомнит про обед.</p>
          </CardContent>
        </Card>
      )}
    </section>
  )
}

/* ---------- Рецепт пирога хорошего контакта ---------- */

function Recipe({ picked, matches }: { picked: string[]; matches: { p: FoodPerson; common: string[] }[] }) {
  if (picked.length === 0) {
    return (
      <Card className="text-center">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2">
            <CakeSliceIcon className="size-5 text-primary" />
            Пирог ещё не замешан
          </CardTitle>
          <CardDescription>Отметь хотя бы одно блюдо, и мы выдадим рецепт пирога хорошего контакта.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (matches.length === 0) {
    return (
      <Card className="text-center">
        <CardHeader>
          <CardTitle>Уникальный вкус</CardTitle>
          <CardDescription>Никто пока не ест то же, что ты. Попробуй добавить что-нибудь попроще, например борщ.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="anim-pop">
      <CardHeader>
        <p className="label-caps text-xs text-primary">Совпадения · рецепт</p>
        <CardTitle className="flex items-center gap-2 text-xl">
          <CakeSliceIcon className="size-5 text-primary" />
          Пирог хорошего контакта
        </CardTitle>
        <CardDescription>Ингредиенты: {countLabel(matches.length, ['человек', 'человека', 'человек'])} с твоим вкусом</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {matches.map(({ p, common }) => (
            <li key={p.id} className="flex gap-3 rounded-xl border border-border p-3">
              <Avatar size="lg" className="ring-2 ring-primary">
                <AvatarFallback className={cn(!p.name && 'text-xl')}>{avatarOf(p)}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-base font-semibold leading-snug">
                  {displayName(p)}
                  <span className="font-light text-muted-foreground">, {p.role}</span>
                </p>
                <p className="text-sm">Может: {p.can}</p>
                <div className="flex flex-wrap gap-1.5">
                  {common.map((id) => {
                    const d = dishById(id)
                    return d ? (
                      <Badge key={id} variant="secondary">
                        {d.emoji} {d.name}
                      </Badge>
                    ) : null
                  })}
                  {!p.name && <Badge variant="outline">аноним</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{countLabel(common.length, DISH_FORMS)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-muted p-3">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <ChefHatIcon className="size-4 text-primary" />
            Способ приготовления
          </p>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
            {RECIPE_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
        <p className="text-xs text-muted-foreground">Люди и вкусы демонстрационные, подбор понарошку.</p>
      </CardContent>
    </Card>
  )
}

/* ---------- Меню проекта ---------- */

function ProjectMenu({ cuisine, onCuisine, picked }: { cuisine: CuisineId; onCuisine: (c: CuisineId) => void; picked: string[] }) {
  const info = CUISINES.find((c) => c.id === cuisine)
  const cuisineDishes = DISHES.filter((d) => d.cuisine === cuisine)

  const team = FOOD_PEOPLE.map((p) => {
    const own = p.dishes.filter((id) => dishById(id)?.cuisine === cuisine)
    return { p, own }
  })
    .filter((t) => t.own.length > 0)
    .sort((a, b) => b.own.length - a.own.length)
    .slice(0, 4)

  const mine = picked.filter((id) => dishById(id)?.cuisine === cuisine).length
  const teamScore = team.length > 0 ? team.reduce((s, t) => s + t.own.length, 0) / (team.length * 3) : 0
  const myScore = cuisineDishes.length > 0 ? mine / cuisineDishes.length : 0
  const score = Math.round((teamScore * 0.6 + myScore * 0.4) * 100)
  const verdict =
    score >= 75 ? 'Шеф-команда: доедят проект до релиза' : score >= 50 ? 'Вкусно, но пересолят дедлайны' : 'Фьюжн на свой страх и риск'

  return (
    <section className="flex flex-col gap-3">
      <div>
        <p className="label-caps text-xs text-primary">Совпадения · команда по кухне</p>
        <h3 className="text-xl lg:text-2xl">Меню проекта</h3>
        <p className="text-sm text-muted-foreground">
          Успешный проект — это меню из блюд одной кухни. Выбери кухню, и мы соберём команду, где каждый приносит своё блюдо.
        </p>
      </div>

      <ToggleGroup
        type="single"
        variant="outline"
        value={cuisine}
        onValueChange={(v) => {
          const found = CUISINES.find((c) => c.id === v)
          if (found) onCuisine(found.id)
        }}
        className="flex w-full flex-wrap justify-start gap-2"
      >
        {CUISINES.map((c) => (
          <ToggleGroupItem key={c.id} value={c.id} aria-label={c.name} className="min-h-11 rounded-full px-3">
            <span aria-hidden>{c.emoji}</span> {c.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <UtensilsIcon className="size-5 text-primary" />
            Команда «{info?.name ?? 'Кухня'} кухня»
          </CardTitle>
          <CardDescription>{verdict}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="flex flex-col divide-y divide-border">
            {team.map(({ p, own }) => {
              const dish = dishById(own[0] ?? '')
              return (
                <li key={p.id} className="flex min-h-14 items-center gap-3 py-2">
                  <span className="text-2xl" aria-hidden>
                    {dish?.emoji ?? '🍽️'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{p.name ?? dish?.anon ?? displayName(p)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.role} · приносит {dish?.name ?? 'сюрприз'}
                    </p>
                  </div>
                </li>
              )
            })}
            {team.length === 0 && <li className="py-2 text-sm text-muted-foreground">На этой кухне пока пусто.</li>}
          </ul>

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold">Вкусовая совместимость</span>
              <span className="text-2xl font-semibold tabular-nums text-primary">{score}%</span>
            </div>
            <Progress value={score} />
            <p className="text-xs text-muted-foreground">
              Ты сам любишь {mine} из {cuisineDishes.length} блюд этой кухни. Формула шуточная, команда демонстрационная.
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
