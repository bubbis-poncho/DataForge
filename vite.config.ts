import path from "path"
import fs from "fs"
import react from "@vitejs/plugin-react"
import { defineConfig, searchForWorkspaceRoot } from "vite"
import sourceIdentifierPlugin from 'vite-plugin-source-identifier'

const isProd = process.env.BUILD_MODE === 'prod'

// Custom plugin for local file system operations in dev mode
const localFileSystemPlugin = () => ({
  name: 'local-file-system',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      // Only handle /api/dev/* routes
      if (!req.url?.startsWith('/api/dev/')) {
        return next()
      }

      const url = req.url.replace('/api/dev/', '')
      const dataDir = path.resolve(process.cwd(), 'data')

      // Security: prevent directory traversal
      if (url.includes('..') || url.includes('/.')) {
        res.statusCode = 403
        res.end('Forbidden')
        return
      }

      // Ensure data directory exists
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true })
      }

      // GET /api/dev/files - list all JSON files
      if (req.method === 'GET' && url === 'files') {
        try {
          const files = fs.readdirSync(dataDir)
            .filter(f => f.endsWith('.json'))
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(files))
        } catch (err) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Failed to read directory' }))
        }
        return
      }

      // GET /api/dev/files/:name - read a specific file
      if (req.method === 'GET' && url.startsWith('files/')) {
        const filename = url.replace('files/', '')
        const filepath = path.join(dataDir, filename)

        if (!fs.existsSync(filepath)) {
          res.statusCode = 404
          res.end(JSON.stringify([]))
          return
        }

        try {
          const content = fs.readFileSync(filepath, 'utf-8')
          const data = JSON.parse(content)
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        } catch (err) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Failed to read file' }))
        }
        return
      }

      // POST /api/dev/files/:name - write a file
      if (req.method === 'POST' && url.startsWith('files/')) {
        const filename = url.replace('files/', '')
        const filepath = path.join(dataDir, filename)

        let body = ''
        req.on('data', chunk => body += chunk)
        req.on('end', () => {
          try {
            const data = JSON.parse(body)
            fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ success: true }))
          } catch (err) {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'Failed to write file' }))
          }
        })
        return
      }

      // DELETE /api/dev/files/:name - delete a file
      if (req.method === 'DELETE' && url.startsWith('files/')) {
        const filename = url.replace('files/', '')
        const filepath = path.join(dataDir, filename)

        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath)
        }
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ success: true }))
        return
      }

      next()
    })
  }
})

export default defineConfig({
  plugins: [
    react(),
    localFileSystemPlugin(),
    sourceIdentifierPlugin({
      enabled: !isProd,
      attributePrefix: 'data-matrix',
      includeProps: true,
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    fs: {
      allow: [
        searchForWorkspaceRoot(process.cwd()),
      ],
    },
  },
})
