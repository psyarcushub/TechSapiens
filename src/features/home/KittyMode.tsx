import { useEffect } from 'react'
import { BriefcaseIcon, HeartIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import './hello-kitty.css'
import './business.css'

const KITTY_CLASS = 'home-kitty'
const NOBIZ_CLASS = 'home-nobiz'

/** Ставит или снимает класс оформления на корневом элементе. */
function applyClass(name: string, on: boolean) {
  try {
    const root = document.documentElement
    if (on) root.classList.add(name)
    else root.classList.remove(name)
  } catch {
    // без документа просто остаёмся в обычном стиле
  }
}

/** Деловой режим включён по умолчанию; розовый режим его выключает. */
export function useLookModes() {
  const [kittyRaw, setKitty] = useLocalState<boolean>('home:kitty', false)
  const [bizRaw, setBiz] = useLocalState<boolean>('home:biz', true)
  const kitty = kittyRaw === true
  const biz = bizRaw !== false && !kitty

  // Классы остаются и после ухода с главной
  useEffect(() => {
    applyClass(KITTY_CLASS, kitty)
    applyClass(NOBIZ_CLASS, !biz)
  }, [kitty, biz])

  const setBizMode = (on: boolean) => {
    setBiz(on)
    if (on) setKitty(false)
  }
  const setKittyMode = (on: boolean) => {
    setKitty(on)
    if (on) setBiz(false)
  }
  return { kitty, biz, setBizMode, setKittyMode }
}

export function KittyMode() {
  const { kitty, biz, setBizMode, setKittyMode } = useLookModes()

  return (
    <Card size="sm" className="home-kitty-preview">
      <CardHeader>
        <p className="label-caps text-xs text-primary">Оформление</p>
        <CardTitle className="text-lg">Деловой режим или Hello Kitty</CardTitle>
        <CardDescription>
          Деловой: сине-серая палитра, строгий шрифт, обезьянка и уточка ведут себя прилично и уменьшены. Hello Kitty:
          розовая палитра, бантики и котики. Нетворкинг мягче на 40% (по нашим ощущениям).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-muted px-3">
          <BriefcaseIcon className="size-5 shrink-0 text-primary" aria-hidden />
          <Label htmlFor="home-biz-switch" className="flex-1 text-base">
            {biz ? 'Деловой режим включён' : 'Деловой режим'}
          </Label>
          <Switch id="home-biz-switch" checked={biz} onCheckedChange={(v) => setBizMode(v === true)} />
        </div>
        <div className="flex min-h-12 items-center gap-3 rounded-xl bg-muted px-3">
          <HeartIcon className="size-5 shrink-0 text-primary" aria-hidden />
          <Label htmlFor="home-kitty-switch" className="flex-1 text-base">
            {kitty ? 'Мяу, режим включён 🎀' : 'Включить розовый режим'}
          </Label>
          <Switch id="home-kitty-switch" checked={kitty} onCheckedChange={(v) => setKittyMode(v === true)} />
        </div>
        <p className="text-xs text-muted-foreground">Если выключить оба, будет классический розово-чёрный стиль.</p>
      </CardContent>
    </Card>
  )
}
