import { queryFloodsNearPoint, type FloodAtPoint } from './flood-reports'
import {
  querySatelliteFloodsAtPoint,
  type SatelliteFlood,
} from './flood-satellite'
import { queryNewsFloodsNearPoint, type NewsFlood } from './flood-news'

// Flood records near a point, grouped into events within each source. NOAA
// reports group by the NWS episode, one storm system. Satellite and news
// records group by date: a record joins the event before it when it starts
// within GROUP_DAYS of a member's start, or before a member's end when that
// member lasted no longer than MAX_WINDOW_DAYS.

export type FloodSource = 'satellite' | 'noaa' | 'news'

export type FloodEvent = {
  id: string
  date: string
  year: number
  satellite: SatelliteFlood[]
  reports: FloodAtPoint[]
  news: NewsFlood[]
}

const GROUP_DAYS = 3
// longer records, like seasonal satellite composites, span many floods
const MAX_WINDOW_DAYS = 31
const DAY_MS = 86_400_000

const toTime = (date: string) => new Date(`${date}T00:00:00Z`).getTime()

type Dated = { start: number; joinUntil: number } & (
  | { source: 'satellite'; item: SatelliteFlood }
  | { source: 'noaa'; item: FloodAtPoint }
  | { source: 'news'; item: NewsFlood }
)

const dated = (begin: string, end: string) => {
  const start = toTime(begin)
  const stop = toTime(end)
  const window = (stop - start) / DAY_MS
  return {
    start,
    joinUntil: Math.max(
      window <= MAX_WINDOW_DAYS ? stop : start,
      start + GROUP_DAYS * DAY_MS,
    ),
  }
}

const newEvent = (id: string, start: number): FloodEvent => {
  const date = new Date(start).toISOString().slice(0, 10)
  return {
    id,
    date,
    year: Number(date.slice(0, 4)),
    satellite: [],
    reports: [],
    news: [],
  }
}

const add = (event: FloodEvent, record: Dated) => {
  if (record.start < toTime(event.date)) {
    event.date = new Date(record.start).toISOString().slice(0, 10)
    event.year = Number(event.date.slice(0, 4))
  }
  if (record.source === 'satellite') event.satellite.push(record.item)
  else if (record.source === 'noaa') event.reports.push(record.item)
  else event.news.push(record.item)
}

// NOAA reports, one event per episode
const groupReports = (reports: FloodAtPoint[]): FloodEvent[] => {
  const byEpisode = new Map<string, Dated[]>()
  for (const item of reports) {
    const record: Dated = {
      ...dated(item.beginDate, item.endDate),
      source: 'noaa',
      item,
    }
    if (!Number.isFinite(record.start)) continue
    const key = String(item.episodeId ?? `report-${item.id}`)
    byEpisode.set(key, [...(byEpisode.get(key) ?? []), record])
  }
  return [...byEpisode].map(([key, records]) => {
    const event = newEvent(
      `noaa-${key}`,
      Math.min(...records.map((r) => r.start)),
    )
    records.forEach((r) => add(event, r))
    return event
  })
}

// satellite or news records, chained by date
const groupByDate = (records: Dated[]): FloodEvent[] => {
  const events: FloodEvent[] = []
  let joinUntil = -Infinity
  const valid = records.filter((r) => Number.isFinite(r.start))
  for (const record of valid.sort((a, b) => a.start - b.start)) {
    if (record.start > joinUntil) {
      const event = newEvent('', record.start)
      event.id = `flood-${event.date}-${record.source}`
      events.push(event)
      joinUntil = record.joinUntil
    } else {
      joinUntil = Math.max(joinUntil, record.joinUntil)
    }
    add(events[events.length - 1], record)
  }
  return events
}

export const groupFloodEvents = (
  satellite: SatelliteFlood[],
  reports: FloodAtPoint[],
  news: NewsFlood[],
): FloodEvent[] =>
  [
    ...groupReports(reports),
    ...groupByDate(
      satellite.map(
        (item): Dated => ({
          ...dated(item.began, item.ended),
          source: 'satellite',
          item,
        }),
      ),
    ),
    ...groupByDate(
      news.map(
        (item): Dated => ({
          ...dated(item.startDate, item.endDate),
          source: 'news',
          item,
        }),
      ),
    ),
  ].sort((a, b) => b.date.localeCompare(a.date))

// flood events near the point, most recent first
export const queryFloodHistory = async (
  point: [number, number],
  signal?: AbortSignal,
): Promise<FloodEvent[]> => {
  const [satellite, reports, news] = await Promise.all([
    querySatelliteFloodsAtPoint(point, signal),
    queryFloodsNearPoint(point, signal),
    queryNewsFloodsNearPoint(point, signal),
  ])
  return groupFloodEvents(satellite, reports, news)
}
