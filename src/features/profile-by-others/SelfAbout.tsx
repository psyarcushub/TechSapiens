import { useState } from 'react'
import { CheckIcon, ClockIcon, PencilIcon, RotateCcwIcon, ShieldCheckIcon } from 'lucide-react'
import { useLocalState } from '../../lib/store'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const SELF_MAX = 280
const NEEDED = 2

const COLLEAGUES = [
  { id: 'nino', name: 'Нино', role: 'делали вместе релиз' },
  { id: 'giorgi', name: 'Гиорги', role: 'спорили о дедлайнах' },
  { id: 'vera', name: 'Вера', role: 'рисовала ему макеты' },
]

interface SelfAbout {
  text: string
  approvals: string[]
}

const EMPTY: SelfAbout = { text: '', approvals: [] }

export function SelfAboutBlock() {
  const [saved, setSaved] = useLocalState<SelfAbout>('profile-by-others:self-about', EMPTY)
  const text = typeof saved?.text === 'string' ? saved.text : ''
  const approvals = Array.isArray(saved?.approvals) ? saved.approvals.filter((a) => typeof a === 'string') : []
  const [draft, setDraft] = useState(text)
  const [editing, setEditing] = useState(text.length === 0)
  const confirmed = text.length > 0 && approvals.length >= NEEDED

  const submit = () => {
    const clean = draft.trim().slice(0, SELF_MAX)
    if (!clean) return
    // Новый текст надо подтверждать заново: коллеги подписывались под старым
    setSaved({ text: clean, approvals: clean === text ? approvals : [] })
    setEditing(false)
  }

  const approve = (id: string) => {
    setSaved((prev) => {
      const list = Array.isArray(prev?.approvals) ? prev.approvals : []
      return { text: typeof prev?.text === 'string' ? prev.text : '', approvals: list.includes(id) ? list : [...list, id] }
    })
  }

  return (
    <section className="flex flex-col gap-3">
      <p className="label-caps text-xs text-muted-foreground">Компромисс</p>
      <h2 className="text-2xl leading-tight">Сам о себе (на проверке)</h2>
      <p className="text-base leading-relaxed text-muted-foreground">
        Отзывы коллег выше главнее. Но пару строк о себе написать можно: в профиле они появятся, когда {NEEDED} человека,
        с которыми ты работал, нажмут «Подтверждаю». Слово «визионер» не поможет.
      </p>

      {editing ? (
        <Card size="sm">
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor="pbo-self-about">О себе, коротко и честно</Label>
            <Textarea
              id="pbo-self-about"
              value={draft}
              maxLength={SELF_MAX}
              rows={4}
              placeholder="Например: довожу прототипы до первых клиентов и не боюсь звонить юристам"
              onChange={(e) => setDraft(e.target.value.slice(0, SELF_MAX))}
            />
            <div className="flex items-center justify-between gap-2">
              <span className={cn('text-xs text-muted-foreground', draft.length >= SELF_MAX && 'text-destructive')}>
                {draft.length} / {SELF_MAX}
              </span>
              <div className="flex gap-2">
                {text.length > 0 && (
                  <Button variant="ghost" className="min-h-11" onClick={() => { setDraft(text); setEditing(false) }}>
                    Отмена
                  </Button>
                )}
                <Button className="min-h-11" disabled={draft.trim().length === 0} onClick={submit}>
                  Отправить на проверку
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card size="sm" className={cn(!confirmed && 'bg-muted')}>
          <CardHeader>
            <CardTitle className="text-base">Обо мне</CardTitle>
            <CardDescription>
              {confirmed ? (
                <Badge>
                  <ShieldCheckIcon data-icon="inline-start" />
                  Подтвердили {approvals.length} коллеги
                </Badge>
              ) : (
                <Badge variant="outline">
                  <ClockIcon data-icon="inline-start" />
                  Ждёт подтверждения от тех, с кем ты работал
                </Badge>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className={cn('text-[15px] leading-snug break-words', !confirmed && 'italic text-muted-foreground opacity-60')}>
              «{text}»
            </p>
            <p className="text-xs text-muted-foreground">
              {confirmed
                ? 'Текст виден в профиле, под отзывами коллег.'
                : `Пока его видишь только ты. Подтверждений: ${Math.min(approvals.length, NEEDED)} из ${NEEDED}.`}
            </p>
            <Button variant="outline" className="min-h-11 self-start" onClick={() => { setDraft(text); setEditing(true) }}>
              <PencilIcon data-icon="inline-start" />
              Переписать (подтверждения сбросятся)
            </Button>
          </CardContent>
        </Card>
      )}

      {text.length > 0 && !editing && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-base">Коллеги проверяют</CardTitle>
            <CardDescription>Имитация: жми за коллег сам, настоящих уведомлений никто не получит.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border">
            {COLLEAGUES.map((c) => {
              const done = approvals.includes(c.id)
              return (
                <div key={c.id} className="flex min-h-14 items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.role}</p>
                  </div>
                  <Button
                    size="sm"
                    className="min-h-11"
                    variant={done ? 'secondary' : 'default'}
                    disabled={done}
                    onClick={() => approve(c.id)}
                  >
                    {done ? <CheckIcon data-icon="inline-start" /> : null}
                    {done ? 'Подтвердил(а)' : 'Подтверждаю'}
                  </Button>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {approvals.length > 0 && (
        <Button
          variant="ghost"
          className="min-h-11 self-start"
          onClick={() => setSaved({ text, approvals: [] })}
        >
          <RotateCcwIcon data-icon="inline-start" />
          Сбросить подтверждения
        </Button>
      )}
    </section>
  )
}
