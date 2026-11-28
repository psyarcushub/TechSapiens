import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CheckIcon, MicIcon, SparklesIcon, UserPlusIcon, XIcon } from 'lucide-react'
import type { FeatureManifest } from '../../app/types'
import { useLocalState } from '../../lib/store'
import { countLabel } from '../../lib/format'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { GOALS, NET_PEOPLE, SKILLS, VIBES, explain, weightOf, type Goal, type Me, type NetPerson, type Weight } from './data'

export const feature: FeatureManifest = {
  id: 'network',
  title: 'Сеть с весами',
  short: 'Сеть',
  icon: 'hub',
  kind: 'page',
  order: 11,
  component: NetworkPage,
  authors: ['Syuzana', 'Eugene U.'],
}

interface VoiceProfile {
  text: string
  goal: string
  vibe: string
  skills: string[]
}

interface NeedCan {
  need: string
  can: string
}

const EMPTY_VOICE: VoiceProfile = { text: '', goal: '', vibe: '', skills: [] }
const EMPTY_NC: NeedCan = { need: '', can: '' }
const ALL = 'all'

function isGoal(v: unknown): v is Goal {
  return v === 'work' || v === 'leisure' || v === 'dating'
}

interface Scored {
  person: NetPerson
  w: Weight
}

function NetworkPage() {
  const [voiceRaw] = useLocalState<VoiceProfile>('voice-story:profile', EMPTY_VOICE)
  const [ncRaw] = useLocalState<NeedCan>('home:need-can', EMPTY_NC)
  const [goalRaw, setGoal] = useLocalState<string>('network:goal', '')
  const [linksRaw, setLinks] = useLocalState<string[]>('network:links', [])
  const [vibe, setVibe] = useState<string>(ALL)
  const [skills, setSkills] = useState<string[]>([])

  const voice: VoiceProfile = {
    text: typeof voiceRaw?.text === 'string' ? voiceRaw.text : '',
    goal: typeof voiceRaw?.goal === 'string' ? voiceRaw.goal : '',
    vibe: typeof voiceRaw?.vibe === 'string' ? voiceRaw.vibe : '',
    skills: Array.isArray(voiceRaw?.skills) ? voiceRaw.skills.filter((s): s is string => typeof s === 'string') : [],
  }
  const hasVoice = voice.vibe !== '' || voice.skills.length > 0
  const goal: Goal = isGoal(goalRaw) ? goalRaw : isGoal(voice.goal) ? voice.goal : 'work'
  const links = Array.isArray(linksRaw) ? linksRaw.filter((x): x is string => typeof x === 'string') : []

  const me: Me = {
    need: typeof ncRaw?.need === 'string' ? ncRaw.need : '',
    can: typeof ncRaw?.can === 'string' ? ncRaw.can : '',
    vibe: voice.vibe || (vibe !== ALL ? vibe : ''),
    skills: voice.skills,
  }

  const scored: Scored[] = useMemo(
    () =>
      NET_PEOPLE.filter((p) => p.goals.includes(goal))
        .map((person) => ({ person, w: weightOf(person, me) }))
        .sort((a, b) => b.w.total - a.w.total),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goal, me.need, me.can, me.vibe, me.skills.join('|')],
  )

  const top = scored.slice(0, 3)
  const filtered = scored.filter(
    (s) => (vibe === ALL || s.person.vibe === vibe) && skills.every((sk) => s.person.skills.includes(sk)),
  )

  const toggleLink = (id: string) => {
    setLinks((prev) => {
      const list = Array.isArray(prev) ? prev : []
      return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2" aria-label="Цель">
        <p className="label-caps text-xs text-muted-foreground">Кого ищем</p>
        <ToggleGroup
          type="single"
          variant="outline"
          value={goal}
          onValueChange={(v) => {
            if (isGoal(v)) setGoal(v)
          }}
          className="w-full"
        >
          {GOALS.map((g) => (
            <ToggleGroupItem key={g.id} value={g.id} className="min-h-11 flex-1">
              {g.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>

      <section className="flex flex-col gap-3" aria-label="Фильтры">
        <div className="flex flex-col gap-1.5">
          <p className="label-caps text-xs text-muted-foreground">Вайб</p>
          <Select value={vibe} onValueChange={setVibe}>
            <SelectTrigger className="min-h-11 w-full">
              <SelectValue placeholder="Любой вайб" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Любой вайб</SelectItem>
              {VIBES.map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="label-caps text-xs text-muted-foreground">Умения</p>
          <ToggleGroup
            type="multiple"
            variant="outline"
            value={skills}
            onValueChange={(v) => setSkills(Array.isArray(v) ? v : [])}
            className="flex w-full flex-wrap justify-start gap-2"
          >
            {SKILLS.map((s) => (
              <ToggleGroupItem key={s} value={s} className="min-h-11 rounded-full px-3">
                {s}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {(vibe !== ALL || skills.length > 0) && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              setVibe(ALL)
              setSkills([])
            }}
          >
            <XIcon data-icon="inline-start" />
            Сбросить фильтры
          </Button>
        )}
      </section>

      {hasVoice ? (
        <p className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
          Подбор учитывает твой рассказ голосом: вайб «{voice.vibe || 'не понят'}»
          {voice.skills.length > 0 ? `, умения: ${voice.skills.join(', ')}` : ''}.
        </p>
      ) : (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-base">Подбор пока вслепую</CardTitle>
            <CardDescription>Расскажи о себе голосом 30 секунд, и веса станут точнее. Анкет не будет.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="self-start">
              <Link to="/f/voice-story">
                <MicIcon data-icon="inline-start" />
                Расскажи голосом
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {top.length > 0 && (
        <section className="poster flex flex-col gap-4 rounded-sheet p-5" aria-label="Рекомендуем">
          <p className="label-caps text-xs">Рекомендуем</p>
          <h2 className="text-2xl leading-tight">Топ-3 под твою цель</h2>
          {top.map(({ person, w }, i) => (
            <div key={person.id} className="flex flex-col gap-2 rounded-xl bg-ink-2 p-4 text-on-ink">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold opacity-70">#{i + 1}</span>
                <Avatar className="ring-2 ring-primary">
                  <AvatarFallback className="text-xl">{person.emoji}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{person.name}</p>
                  <p className="truncate text-sm opacity-80">{person.vibe}</p>
                </div>
                <span className="text-2xl font-semibold tabular-nums">{w.total}</span>
              </div>
              <p className="flex gap-2 text-sm opacity-90">
                <SparklesIcon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {explain(person, w, me)}
              </p>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3" aria-label="Люди">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-lg font-semibold">{countLabel(filtered.length, ['человек', 'человека', 'человек'])}</p>
          <p className="text-sm text-muted-foreground">в связях: {links.length}</p>
        </div>
        {filtered.length === 0 && (
          <p className="rounded-xl bg-muted p-4 text-base">
            Таких пока нет. Ослабь фильтры: идеальных людей не бывает, бывают хорошие отзывы.
          </p>
        )}
        {filtered.map(({ person, w }) => {
          const linked = links.includes(person.id)
          return (
            <Card key={person.id} size="sm">
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Avatar size="lg" className="ring-2 ring-primary">
                    <AvatarFallback className="text-2xl">{person.emoji}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {person.name}, {person.role}
                    </p>
                    <p className="text-sm text-muted-foreground">{person.vibe}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {person.skills.map((s) => (
                    <Badge key={s} variant="outline">
                      {s}
                    </Badge>
                  ))}
                  <Badge variant="secondary">нужно: {person.needs.join(', ').toLowerCase()}</Badge>
                </div>
                <p className="text-sm">«{person.quote}»</p>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Вес связи</span>
                    <span className="font-semibold tabular-nums">{w.total} / 100</span>
                  </div>
                  <Progress value={w.total} aria-label={`Вес связи ${w.total} из 100`} />
                  <p className="text-xs text-muted-foreground">
                    отзывы {w.reviews}/40 · нужно-могу {w.needCan}/35 · вайб {w.vibe}/25
                  </p>
                </div>
                <Button
                  variant={linked ? 'secondary' : 'default'}
                  className="min-h-11"
                  onClick={() => toggleLink(person.id)}
                  aria-pressed={linked}
                >
                  {linked ? <CheckIcon data-icon="inline-start" /> : <UserPlusIcon data-icon="inline-start" />}
                  {linked ? 'В связях' : 'Добавить связь'}
                </Button>
              </CardContent>
            </Card>
          )
        })}
        <p className="text-xs text-muted-foreground">
          Люди вымышленные, связи хранятся только в этом браузере. Вес: общие отзывы до 40, совпадение «нужно / могу» до
          35, вайб до 25.
        </p>
      </section>
    </div>
  )
}
