const RESTART_DELAY_MS = 1500
const SERVICE_LOG = 'webui-restart'
const ROUTE_PREFIX = '/dsh-webui-restart/api'
const MAX_BODY_BYTES = 16 * 1024

export const name = 'webui-restart'
export const inject = ['webServer']

export const manifest = {
  id: 'webUiRestart',
  meta: {
    name: 'webui-restart.meta.name',
    description: 'webui-restart.meta.description',
  },
}

class WebUiRestartController {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  restartTimer
  /** @type {{ requestedAt: number, delayMs: number, reason: string } | undefined} */
  pending

  constructor(ctx) {
    this.ctx = ctx
  }

  clearPending(reason = 'cleared') {
    if (this.restartTimer) {
      clearTimeout(this.restartTimer)
      this.restartTimer = undefined
    }
    if (this.pending) {
      this.ctx.logger(SERVICE_LOG).info('Restart request cleared: %s', reason)
    }
    this.pending = undefined
  }

  getAppExit() {
    const appExit = this.ctx.get('appExit')
    return typeof appExit === 'function' ? appExit : undefined
  }

  snapshot() {
    const appExit = this.getAppExit()
    const now = Date.now()
    const pending = this.pending
    const remainingMs = pending ? Math.max(0, pending.requestedAt + pending.delayMs - now) : 0
    return {
      ok: true,
      available: !!appExit,
      scheduled: !!pending,
      requestedAt: pending?.requestedAt ?? 0,
      delayMs: pending?.delayMs ?? RESTART_DELAY_MS,
      remainingMs,
      reason: pending?.reason ?? '',
      pid: process.pid,
      platform: process.platform,
      listenerHint: 'If this Web UI is supervised by web-listener, it should restart automatically after a graceful exit.',
    }
  }

  async status() {
    return this.snapshot()
  }

  async cancel() {
    if (!this.pending) {
      return { ...this.snapshot(), cancelled: false, message: 'No restart is scheduled.' }
    }
    this.clearPending('cancelled-by-user')
    return { ...this.snapshot(), cancelled: true }
  }

  async restart(payload) {
    const reason = typeof payload?.reason === 'string' && payload.reason.trim() ? payload.reason.trim().slice(0, 120) : 'user-request'
    const appExit = this.getAppExit()
    if (!appExit) {
      return {
        ...this.snapshot(),
        ok: false,
        message: 'appExit is not available in this runtime.',
      }
    }
    if (this.pending) {
      return { ...this.snapshot(), alreadyScheduled: true }
    }

    const requestedAt = Date.now()
    this.pending = { requestedAt, delayMs: RESTART_DELAY_MS, reason }
    this.restartTimer = setTimeout(() => {
      const current = this.pending
      this.restartTimer = undefined
      this.pending = undefined
      try {
        this.ctx.logger(SERVICE_LOG).info('Graceful Web UI exit requested (reason=%s, delayMs=%d).', current?.reason ?? reason, current?.delayMs ?? RESTART_DELAY_MS)
        appExit(0)
      } catch (error) {
        this.pending = current
        this.ctx.logger(SERVICE_LOG).error(error)
      }
    }, RESTART_DELAY_MS)
    this.restartTimer.unref?.()
    this.ctx.logger(SERVICE_LOG).warn('Web UI restart scheduled in %dms (reason=%s).', RESTART_DELAY_MS, reason)
    return { ...this.snapshot(), alreadyScheduled: false }
  }
}

function sendJson(response, status, data) {
  const body = JSON.stringify(data)
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.end(body)
}

async function readJsonBody(request) {
  const chunks = []
  let total = 0
  for await (const chunk of request) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) throw httpError(413, 'Request body too large')
    chunks.push(chunk)
  }
  if (total === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw httpError(400, 'Invalid JSON body')
  }
}

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

async function dispatch(controller, method, path, body) {
  if (method === 'GET' && path === '/status') return controller.status()
  if (method === 'POST' && path === '/restart') return controller.restart(body)
  if (method === 'POST' && path === '/cancel') return controller.cancel()
  throw httpError(404, `Unknown endpoint: ${method} ${path}`)
}

export function apply(ctx) {
  const controller = new WebUiRestartController(ctx)

  ctx.effect(() => () => controller.clearPending('disposed'), 'webui-restart: cleanup')

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    handler: async (request, response) => {
      const url = new URL(request.url || '/', 'http://127.0.0.1')
      const path = url.pathname.slice(ROUTE_PREFIX.length) || '/'
      const method = request.method || 'GET'
      try {
        const body = method === 'POST' ? await readJsonBody(request) : {}
        const data = await dispatch(controller, method, path, body)
        sendJson(response, 200, data)
      } catch (error) {
        const status = Number.isFinite(error?.status) ? error.status : 500
        const message = error instanceof Error ? error.message : String(error)
        sendJson(response, status, { ok: false, message, error: message })
      }
    },
  }), 'webui-restart: route')
}
