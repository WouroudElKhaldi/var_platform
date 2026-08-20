import type { Plugin, Connect } from 'vite'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import type { ServerResponse } from 'node:http'

// Dev-only stand-in for a real backend (the actual NestJS/Prisma/Postgres
// backend is Phase 2+ — see CLAUDE.md/docs/architecture.md). Reads and
// mutates web/src/mocks/data/*.json directly, so dashboard CRUD actions
// persist across reloads without a real API. `apply: 'serve'` means this
// middleware — and the whole /__dev-api surface — does not exist at all in
// `vite build`; there is nothing here to strip out or disable for
// production, it simply isn't bundled.
const DATA_DIR = path.resolve(import.meta.dirname, '../src/mocks/data')

type Row = { id: string; [key: string]: unknown }

function collectionPath(collection: string) {
  return path.join(DATA_DIR, `${collection}.json`)
}

function readCollection(collection: string): Row[] {
  const file = collectionPath(collection)
  if (!existsSync(file)) return []
  return JSON.parse(readFileSync(file, 'utf-8'))
}

function writeCollection(collection: string, rows: Row[]) {
  writeFileSync(collectionPath(collection), JSON.stringify(rows, null, 2) + '\n', 'utf-8')
}

function genId(collection: string) {
  const prefix = collection.replace(/s$/, '').slice(0, 8)
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

async function readBody(req: Connect.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const raw = Buffer.concat(chunks).toString('utf-8')
  return raw ? JSON.parse(raw) : undefined
}

export function devDataApi(): Plugin {
  return {
    name: 'dev-data-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev-api', async (req, res, next) => {
        try {
          const url = new URL(req.url ?? '', 'http://localhost')
          const [collection, idOrAction] = url.pathname.split('/').filter(Boolean)
          if (!collection || !/^[a-z-]+$/.test(collection)) return next()

          if (req.method === 'GET' && !idOrAction) {
            return sendJson(res, 200, readCollection(collection))
          }

          if (req.method === 'POST' && idOrAction === 'reorder') {
            const orderedIds = (await readBody(req)) as string[]
            const items = readCollection(collection)
            const byId = new Map(items.map((it) => [it.id, it]))
            const reordered = orderedIds.map((id) => byId.get(id)).filter((it): it is Row => Boolean(it))
            // Anything not named in orderedIds (shouldn't normally happen) stays appended, so nothing silently disappears.
            const remaining = items.filter((it) => !orderedIds.includes(it.id))
            const next = [...reordered, ...remaining]
            writeCollection(collection, next)
            return sendJson(res, 200, next)
          }

          if (req.method === 'POST' && !idOrAction) {
            const payload = (await readBody(req)) as Record<string, unknown>
            const newItem: Row = { ...payload, id: genId(collection) }
            const items = readCollection(collection)
            writeCollection(collection, [newItem, ...items])
            return sendJson(res, 201, newItem)
          }

          if (req.method === 'PUT' && idOrAction) {
            const payload = (await readBody(req)) as Record<string, unknown>
            const items = readCollection(collection)
            const index = items.findIndex((it) => it.id === idOrAction)
            if (index === -1) return sendJson(res, 404, { error: 'not_found' })
            const updated: Row = { ...items[index], ...payload, id: idOrAction }
            const next = [...items]
            next[index] = updated
            writeCollection(collection, next)
            return sendJson(res, 200, updated)
          }

          if (req.method === 'DELETE' && idOrAction) {
            const items = readCollection(collection)
            const next = items.filter((it) => it.id !== idOrAction)
            writeCollection(collection, next)
            return sendJson(res, 200, { ok: true })
          }

          return sendJson(res, 405, { error: 'method_not_allowed' })
        } catch (err) {
          return sendJson(res, 500, { error: (err as Error).message })
        }
      })
    },
  }
}
