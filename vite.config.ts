import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { request as httpsRequest } from 'node:https'

function sendJson(response: ServerResponse, statusCode: number, payload: unknown) {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(payload))
}

function createWereadProxyMiddleware() {
  return (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    if (request.url !== '/api/weread' || request.method !== 'POST') {
      next()
      return
    }

    const headerApiKey = request.headers['x-weread-api-key']
    const apiKey =
      (typeof headerApiKey === 'string' ? headerApiKey.trim() : '') ||
      process.env.WEREAD_API_KEY ||
      process.env.VITE_WEREAD_API_KEY

    if (!apiKey) {
      sendJson(response, 400, { errcode: -1, errmsg: '缺少微信读书 API Key' })
      return
    }

    let body = ''

    request.on('data', (chunk) => {
      body += chunk
    })

    request.on('end', () => {
      const upstream = httpsRequest(
        'https://i.weread.qq.com/api/agent/gateway',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
          },
        },
        (upstreamResponse) => {
          response.statusCode = upstreamResponse.statusCode ?? 502

          if (upstreamResponse.headers['content-type']) {
            response.setHeader('Content-Type', upstreamResponse.headers['content-type'])
          }

          upstreamResponse.pipe(response)
        },
      )

      upstream.on('error', () => {
        sendJson(response, 502, { errcode: -1, errmsg: '微信读书代理请求失败' })
      })

      upstream.write(body)
      upstream.end()
    })
  }
}

type WereadProxyMiddleware = ReturnType<typeof createWereadProxyMiddleware>

interface MiddlewareServer {
  middlewares: {
    use: (middleware: WereadProxyMiddleware) => void
  }
}

function wereadProxyPlugin() {
  const middleware = createWereadProxyMiddleware()

  return {
    name: 'weread-proxy',
    configureServer(server: MiddlewareServer) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server: MiddlewareServer) {
      server.middlewares.use(middleware)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), wereadProxyPlugin()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
