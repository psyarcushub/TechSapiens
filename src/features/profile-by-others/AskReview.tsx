import { useState } from 'react'
import { toast } from 'sonner'
import { MailQuestionIcon, MessageSquareReplyIcon, Trash2Icon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { timeAgo } from '../../lib/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DEMO_REVIEWS, SCANNERS, type Review } from './data'

// «Попросить отзыв»: просьба уходит понарошку, ответ можно «получить» одной кнопкой.

interface Ask {
  id: string
  name: string
  at: number
}

const ANSWERS = [
  'Довёл наш общий проект до релиза и ни разу не сказал слово «синергия»',
  'Помог с переговорами, после которых клиент сам предложил скидку',
  'Переписал питч за вечер, и инвестор перестал смотреть в телефон',
  'Собрал команду на выходные и починил всё, что мы сломали',
]

export const PBO_TOASTER = 'profile-by-others'

function say(text: string) {
  toast(text, { toasterId: PBO_TOASTER })
}

function cleanAsks(list: unknown): Ask[] {
  if (!Array.isArray(list)) return []
  return list.filter(
    (a): a is Ask => !!a && typeof a === 'object' && typeof (a as Ask).id === 'string' && typeof (a as Ask).name === 'string',
  )
}

export function AskReview() {
  const [rawAsks, setAsks] = useLocalState<Ask[]>('profile-by-others:asks', [])
  const [, setReviews] = useLocalState<Review[]>('profile-by-others:reviews', DEMO_REVIEWS)
  const asks = cleanAsks(rawAsks)
  const [pick, setPick] = useState('')
  const [custom, setCustom] = useState('')

  const ask = () => {
    const name = (custom.trim() || pick).slice(0, 40)
    if (!name) {
      say('Сначала выбери или впиши, кого попросить')
      return
    }
    if (asks.some((a) => a.name === name)) {
      say(`${name} уже получил просьбу. Уточка не любит спам`)
      return
    }
    const now = Date.now()
    setAsks((prev) => [{ id: `a${now}`, name, at: now }, ...cleanAsks(prev)])
    setPick('')
    setCustom('')
    say(`Просьба улетела к человеку по имени ${name}. Понарошку: настоящих писем нет`)
  }

  const answered = (a: Ask) => {
    const now = Date.now()
    const text = ANSWERS[(a.name.length + asks.length) % ANSWERS.length] ?? ANSWERS[0]
    setReviews((prev) => [
      { id: `r${now}`, author: a.name, text, again: true, at: now },
      ...(Array.isArray(prev) ? prev : []),
    ])
    setAsks((prev) => cleanAsks(prev).filter((x) => x.id !== a.id))
    say(`${a.name} ответил(а), отзыв уже в профиле выше. Ответ понарошку`)
  }

  const remove = (a: Ask) => {
    setAsks((prev) => cleanAsks(prev).filter((x) => x.id !== a.id))
    say(`Просьба к ${a.name} удалена`)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <MailQuestionIcon className="size-5 text-primary" />
          Попросить отзыв
        </CardTitle>
        <CardDescription>
          Хвалить себя нельзя, а попросить того, с кем делал дело, можно. Просьбы понарошку и хранятся в этом браузере.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ToggleGroup
          type="single"
          variant="outline"
          value={pick}
          onValueChange={(v) => {
            setPick(typeof v === 'string' ? v : '')
            setCustom('')
          }}
          className="flex w-full flex-wrap justify-start gap-2"
        >
          {SCANNERS.map((n) => (
            <ToggleGroupItem key={n} value={n} className="min-h-11 rounded-full px-3">
              {n}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pbo-ask-name">Или впиши имя</Label>
          <Input
            id="pbo-ask-name"
            value={custom}
            maxLength={40}
            placeholder="Например: бывший тимлид Дато"
            onChange={(e) => setCustom(e.target.value)}
          />
        </div>
        <Button size="lg" onClick={ask}>
          <MailQuestionIcon data-icon="inline-start" />
          Попросить отзыв
        </Button>

        {asks.length > 0 && (
          <ul className="flex flex-col gap-2">
            {asks.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 rounded-xl bg-muted p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{a.name}</span>
                  <Badge variant="outline">ждём ответа</Badge>
                  <span className="text-xs text-muted-foreground">{timeAgo(a.at)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" className="min-h-11" onClick={() => answered(a)}>
                    <MessageSquareReplyIcon data-icon="inline-start" />
                    Ответил (понарошку)
                  </Button>
                  <Button size="sm" variant="ghost" className="min-h-11" onClick={() => remove(a)}>
                    <Trash2Icon data-icon="inline-start" />
                    Удалить
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
