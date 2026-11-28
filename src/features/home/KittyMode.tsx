import { useEffect } from 'react'
import { HeartIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import './hello-kitty.css'

const KITTY_CLASS = 'home-kitty'

/** Ставит или снимает класс оформления на корневом элементе. */
function applyKitty(on: boolean) {
  try {
    const root = document.documentElement
    if (on) root.classList.add(KITTY_CLASS)
    else root.classList.remove(KITTY_CLASS)
  } catch {
    // без документа просто остаёмся в обычном стиле
  }
}

export function KittyMode() {
  const [on, setOn] = useLocalState<boolean>('home:kitty', false)

  // Класс остаётся и после ухода с главной: розовый мир не выключается сам
  useEffect(() => {
    applyKitty(on === true)
  }, [on])

  return (
    <Card size="sm" className="home-kitty-preview">
      <CardHeader>
        <p className="label-caps text-xs text-primary">Оформление</p>
        <CardTitle className="text-lg">Режим Hello Kitty</CardTitle>
        <CardDescription>
          Розовая палитра, круглые карточки, бантики и котики в заголовках. Нетворкинг стал мягче на 40% (по нашим
          ощущениям).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-muted px-3">
          <HeartIcon className="size-5 shrink-0 text-primary" aria-hidden />
          <Label htmlFor="home-kitty-switch" className="flex-1 text-base">
            {on ? 'Мяу, режим включён 🎀' : 'Включить розовый режим'}
          </Label>
          <Switch id="home-kitty-switch" checked={on === true} onCheckedChange={(v) => setOn(v === true)} />
        </div>
      </CardContent>
    </Card>
  )
}
