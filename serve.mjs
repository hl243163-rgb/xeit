/**
 * serve.mjs —— 本地静态预览服务器（零依赖，只用 Node 内置模块）
 *
 * 用法：
 *   node serve.mjs                默认 127.0.0.1:8090（只有本机能访问）
 *   node serve.mjs 3000           指定端口
 *   node serve.mjs --lan          绑定 0.0.0.0，同一局域网内的手机也能访问
 *   node serve.mjs 3000 --lan     两个一起用
 *
 * 为什么不写 python -m http.server：
 *   这台机器上 PATH 里的 python 是 Windows 商店的占位程序，实际不能执行。
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { join, extname, normalize, sep, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exec } from 'node:child_process'
import { networkInterfaces } from 'node:os'

const ROOT = dirname(fileURLToPath(import.meta.url))

const ARGS = process.argv.slice(2)
const LAN = ARGS.includes('--lan')                       // 是否允许局域网访问
const START_PORT = Number(ARGS.find(a => /^\d+$/.test(a))) || 8090
const HOST = LAN ? '0.0.0.0' : '127.0.0.1'
const MAX_TRIES = 10

/** 找出本机可用于局域网访问的 IPv4 地址 */
function lanAddresses() {
  const out = []
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family !== 'IPv4' || ni.internal) continue
      // 排除 Clash 的 fake-ip 网段和虚拟网卡
      if (/^198\.1[89]\./.test(ni.address)) continue
      out.push({ name, address: ni.address })
    }
  }
  return out
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm':  'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.mjs':  'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md':   'text/markdown; charset=utf-8',   // 博客靠 fetch 读取，必须是文本类型
  '.txt':  'text/plain; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.mp4':  'video/mp4',
}

async function sendFile(res, filePath, status = 200) {
  const body = await readFile(filePath)
  res.writeHead(status, {
    'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',      // 开发时禁用缓存，改完刷新就能看到
  })
  res.end(body)
}

async function handle(req, res) {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch { pathname = '/' }

  // 防目录穿越：规范化后必须仍在 ROOT 内
  let rel = normalize(pathname).replace(/^([/\\])+/, '')
  const target = join(ROOT, rel)
  if (target !== ROOT && !target.startsWith(ROOT + sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('403 Forbidden')
  }

  try {
    const info = await stat(target)
    if (info.isDirectory()) return sendFile(res, join(target, 'index.html'))
    return sendFile(res, target)
  } catch {
    // 找不到 → 交给自定义 404 页面（注意状态码要用 404，不是 200）
    try { return sendFile(res, join(ROOT, '404.html'), 404) }
    catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('404 Not Found')
    }
  }
}

const server = createServer((req, res) => {
  handle(req, res).catch(() => {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('500 Internal Server Error')
  })
})

/** 端口被占用就自动往后找 */
function listen(port, tries = 0) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && tries < MAX_TRIES) {
      console.log(`  Port ${port} in use, trying ${port + 1} ...`)
      listen(port + 1, tries + 1)
    } else {
      console.error('启动失败:', err.message)
      process.exit(1)
    }
  })
  server.listen(port, HOST, () => {
    const local = `http://127.0.0.1:${port}/`
    console.log('')
    console.log('  ==============================================')
    console.log('     Xeit 本地预览已启动')
    console.log('  ==============================================')
    console.log('')
    console.log(`    本机访问   ${local}`)
    console.log(`    博客       ${local}blog.html`)
    console.log(`    文章示例   ${local}post.html?p=markdown-guide`)
    console.log('')

    if (LAN) {
      const addrs = lanAddresses()
      if (addrs.length) {
        console.log('    手机访问（需连同一个 Wi-Fi）：')
        for (const a of addrs) {
          console.log(`      http://${a.address}:${port}/`)
        }
        console.log('')
        console.log('    ⚠️ 打不开的常见原因：')
        console.log('       · 校园网/公司网的「AP 隔离」会阻断设备互访')
        console.log('       · Windows 防火墙首次会弹窗，需要点「允许访问」')
        console.log('')
      } else {
        console.log('    未找到可用的局域网地址（可能只有回环网卡）。')
        console.log('')
      }
    } else {
      console.log('    提示：加 --lan 参数可让同一局域网内的手机访问')
      console.log('')
    }

    console.log('    停止服务：按 Ctrl+C，或直接关掉这个窗口')
    console.log('')
    // 自动打开浏览器（只在默认端口打开，避免刷屏）
    exec(`start "" "${local}"`, { shell: 'cmd.exe' })
  })
}

listen(START_PORT)
