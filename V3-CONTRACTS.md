# V3 Contracts (durable reference — read THIS instead of re-reading sources)

## Client services (client/src/services/)
- `lifeApi.goals | projects | events(/life/calendar) | notes | ideas | people` → crud: `list(params?)→T[]`, `get(id)→T`, `create(body)→T`, `update(id,body)→T`, `remove(id)`
- `lifeApi.milestones` → crud + `forGoal(goalId)→Milestone[]`
- `lifeApi.habits` → crud + `logs(habitId)→HabitLog[]` + `checkin(habitId,{logDate,done,note?})`
- `lifeApi.interactions` → `list(personId?)→Interaction[]`, `create({personId,type,notes?,occurredAt?})`
- `aiApi.chat(message)→CopilotReply` · `executeAction({type,params})→{result,refId?}` · `lifeScore()→LifeScore`
- `aiApi.nextBest()→ScoredTask[]` · `weeklyReview()→WeeklyReview` · `replan()→{suggestions,summary}`
- `aiApi.planDay(date?)→DayPlan` · `goalBlueprint(title,days,category?)→Blueprint` · `whatIf(scenario)→WhatIfResult`
- `replyText(r)` normalizes reply/message. All AI payloads defensive/optional fields.

## Shared UI (components/dashboard/v3shared.tsx)
`errText(e)`, `useCrudList(loader)→{items,setItems,loading,failed,reload}`,
`ListSkeleton({rows,className})`, `LoadError({onRetry})`, `Field({label,htmlFor,children})`,
`FormDialog({open,onClose,title,description?,submitLabel?,saving?,error?,onSubmit,children})`

## Other primitives
- `PageHeader, StatCard, EmptyState` from '@/components/dashboard/common'
- Card family '@/components/ui/card'; Button has `loading`,`icon`,`variant`,`size`; Badge+statusStyles '@/components/ui/badge'
- Dialog '@/components/ui/dialog'; Input/Textarea '@/components/ui/input'; Label; Select '@/components/ui/select'; Skeleton
- toast from 'sonner'; cn, formatDate, timeAgo from '@/lib/utils'
- Types in '@/types/v3': Goal{title,description,category,status,priority,progress,targetDate,why}, Milestone{goalId,title,dueDate,done,position}, Project{goalId,name,description,status,progress,dueDate}, Habit{name,description,frequency,targetPerWeek,color,archived}, HabitLog{log_date,done,note}, CalendarEvent{title,startsAt,endsAt,allDay,kind,location,notes}, Note{title,content,tags,projectId,pinned}, Idea{title,content,stage,tags}, Person{name,email,phone,company,role,tags,birthday,notes,nextFollowUp}, Interaction{id,userId,personId,type,notes,occurredAt,personName?}

## Pages must export named fns (App wiring uses `.then((m)=>({default:m.X}))`)

## Wiring TODO when pages exist
- App.tsx: lazy imports + routes under /dashboard: brain, goals, projects, habits, calendar, notes, ideas, people, memory, privacy
- prefetch.ts: add same keys
- Sidebar.tsx: add nav items (Brain after Overview; Goals; Projects; Habits; Calendar; Notes; Ideas; People; Memory; Privacy)
- DashboardLayout.tsx: mount CommandPalette (Ctrl/Cmd+K) — NOT yet mounted
