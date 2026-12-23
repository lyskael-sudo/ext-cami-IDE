import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = process.cwd()
const EXT_DIR = path.join(ROOT, 'extensions')

const KEEP = new Set([
  'theme-nord',
  'theme-catppuccin-mocha',
  'theme-tokyo-night',
  'theme-gruvbox-dark',
  'theme-monokai',
  'theme-solarized-light',
  'theme-one-light',
  'theme-high-contrast',
  'pack-workbench',
  'pack-keyboard-shortcuts',
  'pack-git-cheat-sheet',
  'lang-python',
  'lang-bash',
  'lang-c',
  'lang-cpp',
  'lang-rust',
  'lang-go',
  'lang-typescript',
  'lang-javascript',
  'lang-sql',
  'lang-dockerfile',
  'lang-toml',
  'lang-yaml',
  'lang-ini',
  'lang-makefile',
  'lang-cmake',
  'lang-nix',
  'lang-lua',
  'lang-zig',
  'lang-kotlin',
  'lang-swift',
  'lang-dart',
  'lang-elixir',
  'lang-haskell',
  'lang-ruby',
  'lang-php',
  'lang-graphql',
  'lang-prisma',
  'lang-hcl',
  'lang-nginx',
  'lang-html',
  'lang-css',
  'lang-markdown',
  'lang-json',
  'lang-gleam',
  'lang-typst'
])

const LANG_BRANDS = {
  'lang-python': { label: 'PY', bg: '#1e3a5f', accent: '#ffd43b' },
  'lang-bash': { label: 'SH', bg: '#1b2b1e', accent: '#4eaa25' },
  'lang-c': { label: 'C', bg: '#1d2b4f', accent: '#a8b9cc' },
  'lang-cpp': { label: 'C++', bg: '#102a54', accent: '#00599c' },
  'lang-rust': { label: 'RS', bg: '#2b1810', accent: '#f74c00' },
  'lang-go': { label: 'GO', bg: '#0c3547', accent: '#00add8' },
  'lang-javascript': { label: 'JS', bg: '#332d0d', accent: '#f7df1e', fg: '#f7df1e' },
  'lang-typescript': { label: 'TS', bg: '#12294a', accent: '#3178c6' },
  'lang-dockerfile': { label: 'DK', bg: '#0f2c4c', accent: '#2496ed' },
  'lang-css': { label: 'CSS', bg: '#122d4f', accent: '#264de4' },
  'lang-html': { label: 'HTM', bg: '#3b1c12', accent: '#e34f26' },
  'lang-sql': { label: 'SQL', bg: '#1f2937', accent: '#38bdf8' },
  'lang-yaml': { label: 'YML', bg: '#2b1b2e', accent: '#cb171e' },
  'lang-json': { label: '{}', bg: '#23272e', accent: '#facc15' },
  'lang-cmake': { label: 'CM', bg: '#1b2a38', accent: '#064f8c' },
  'lang-elixir': { label: 'EX', bg: '#2b1838', accent: '#a855f7' },
  'lang-toml': { label: 'TOML', bg: '#252525', accent: '#9c430c' },
  'lang-ini': { label: 'INI', bg: '#2b2b2b', accent: '#a1a1a1' },
  'lang-makefile': { label: 'MK', bg: '#1b2b3b', accent: '#6d8086' },
  'lang-nix': { label: 'NIX', bg: '#1b2b4f', accent: '#7e7eff' },
  'lang-lua': { label: 'LUA', bg: '#1b2b3b', accent: '#000080' },
  'lang-zig': { label: 'ZIG', bg: '#1b2b3b', accent: '#f7a11a' },
  'lang-kotlin': { label: 'KT', bg: '#1b2b4f', accent: '#7f52ff' },
  'lang-swift': { label: 'SW', bg: '#1b2b3b', accent: '#f0522f' },
  'lang-dart': { label: 'DART', bg: '#1b2b4f', accent: '#0175c2' },
  'lang-haskell': { label: 'HS', bg: '#1b2b4f', accent: '#5e5086' },
  'lang-ruby': { label: 'RB', bg: '#3b1b1b', accent: '#cc342d' },
  'lang-php': { label: 'PHP', bg: '#2b2b4f', accent: '#777bb3' },
  'lang-graphql': { label: 'GQL', bg: '#1b2b3b', accent: '#e535ab' },
  'lang-prisma': { label: 'PRZ', bg: '#1b2b4f', accent: '#2d79a8' },
  'lang-hcl': { label: 'HCL', bg: '#1b2b4f', accent: '#7b72ff' },
  'lang-nginx': { label: 'NGX', bg: '#1b2b3b', accent: '#009639' },
  'lang-markdown': { label: 'MD', bg: '#23272e', accent: '#ffffff' },
  'lang-gleam': { label: 'GL', bg: '#2b1b2b', accent: '#ff69b4' },
  'lang-typst': { label: 'TY', bg: '#1b2b3b', accent: '#ff7000' }
}

const SIMPLE_ICONS = {
  'lang-python': 'siPython',
  'lang-bash': 'siGnubash',
  'lang-c': 'siC',
  'lang-cpp': 'siCplusplus',
  'lang-rust': 'siRust',
  'lang-go': 'siGo',
  'lang-javascript': 'siJavascript',
  'lang-typescript': 'siTypescript',
  'lang-dockerfile': 'siDocker',
  'lang-toml': 'siToml',
  'lang-yaml': 'siYaml',
  'lang-cmake': 'siCmake',
  'lang-nix': 'siNixos',
  'lang-lua': 'siLua',
  'lang-zig': 'siZig',
  'lang-kotlin': 'siKotlin',
  'lang-swift': 'siSwift',
  'lang-dart': 'siDart',
  'lang-elixir': 'siElixir',
  'lang-haskell': 'siHaskell',
  'lang-ruby': 'siRuby',
  'lang-php': 'siPhp',
  'lang-graphql': 'siGraphql',
  'lang-prisma': 'siPrisma',
  'lang-hcl': 'siTerraform',
  'lang-nginx': 'siNginx',
  'lang-html': 'siHtml5',
  'lang-css': 'siCss',
  'lang-markdown': 'siMarkdown',
  'lang-json': 'siJson',
  'lang-gleam': 'siGleam',
  'lang-typst': 'siTypst'
}

const PACK_BRANDS = {
  'pack-workbench': { label: 'WB', bg: '#172033', accent: '#7dd3fc' },
  'pack-keyboard-shortcuts': { label: 'KS', bg: '#1f2937', accent: '#fbbf24' },
  'pack-git-cheat-sheet': { label: 'GIT', bg: '#2b1b1b', accent: '#f97316' }
}

let simpleIcons = null
try {
  simpleIcons = await import('simple-icons')
} catch {
  simpleIcons = null
}

function createDistinctSvg({ label, bg, fg = '#ffffff', accent = '#38bdf8' }) {
  const safe = String(label).slice(0, 4).toUpperCase()
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <rect x="2" y="2" width="60" height="60" rx="12" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <text x="32" y="39" text-anchor="middle" fill="${fg}" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="${safe.length > 2 ? 18 : 24}" letter-spacing="0.5">${safe}</text>
</svg>
`
}

function createBrandSvg({ path, bg, fg = '#ffffff', accent = '#38bdf8' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <rect x="2" y="2" width="60" height="60" rx="12" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <g transform="translate(8 8) scale(2)">
    <path d="${path}" fill="${fg}"/>
  </g>
</svg>
`
}

function createThemeSvg(theme) {
  const colors = theme?.colors ?? {}
  const bg = colors['editor.background'] ?? '#1e1e1e'
  const fg = colors['editor.foreground'] ?? '#d4d4d4'
  const accent = colors['editorCursor.foreground'] ?? '#00ffff'
  const sidebar = colors['sideBar.background'] ?? bg
  const selection = colors['editor.selectionBackground'] ?? accent
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <rect x="2" y="2" width="60" height="60" rx="12" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="10" y="10" width="20" height="20" rx="4" fill="${sidebar}"/>
  <rect x="34" y="10" width="20" height="20" rx="4" fill="${fg}" opacity="0.92"/>
  <rect x="10" y="34" width="20" height="20" rx="4" fill="${accent}"/>
  <rect x="34" y="34" width="20" height="20" rx="4" fill="${selection}"/>
</svg>
`
}

function writeIcon(entry) {
  const dir = path.join(EXT_DIR, entry.id)
  const manifestPath = path.join(dir, 'manifest.json')
  const iconPath = path.join(dir, 'icon.svg')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))

  if (entry.id.startsWith('lang-')) {
    const brand = LANG_BRANDS[entry.id] ?? {
      label: entry.id.slice(5).slice(0, 4).toUpperCase(),
      bg: '#1f2937',
      accent: '#38bdf8'
    }
    const simpleName = SIMPLE_ICONS[entry.id]
    const simpleIcon = simpleName && simpleIcons ? simpleIcons[simpleName] : null
    if (simpleIcon?.path) {
      fs.writeFileSync(iconPath, createBrandSvg({
        path: simpleIcon.path,
        bg: brand.bg,
        fg: brand.fg ?? '#ffffff',
        accent: brand.accent
      }), 'utf8')
      return
    }
    fs.writeFileSync(iconPath, createDistinctSvg(brand), 'utf8')
    return
  }

  if (entry.id.startsWith('theme-')) {
    const theme = manifest.contributes?.themes?.[0]
    if (theme) {
      fs.writeFileSync(iconPath, createThemeSvg(theme), 'utf8')
      return
    }
  }

  const brand = PACK_BRANDS[entry.id] ?? {
    label: entry.id.replace(/^(theme|lang|pack)-/, '').slice(0, 4).toUpperCase(),
    bg: '#1f2937',
    accent: '#38bdf8'
  }
  fs.writeFileSync(iconPath, createDistinctSvg(brand), 'utf8')
}

export function rebuildRegistry(keptEntries) {
  const registry = { version: 1, extensions: [] }
  for (const entry of keptEntries) {
    const dir = path.join(EXT_DIR, entry.id)
    const manifestPath = path.join(dir, 'manifest.json')
    const raw = fs.readFileSync(manifestPath)
    const sha256 = crypto.createHash('sha256').update(raw).digest('hex')

    writeIcon(entry)

    registry.extensions.push({
      id: entry.id,
      version: entry.version,
      description: entry.description,
      manifestPath: `extensions/${entry.id}/manifest.json`,
      sha256
    })
  }
  fs.writeFileSync(path.join(ROOT, 'registry.json'), JSON.stringify(registry, null, 2) + '\n', 'utf8')
}

const current = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'))
const keptEntries = current.extensions.filter((entry) => KEEP.has(entry.id))
const missing = [...KEEP].filter((id) => !keptEntries.some((entry) => entry.id === id))
if (missing.length > 0) {
  throw new Error(`Extensions manquantes dans registry.json: ${missing.join(', ')}`)
}

const extras = current.extensions.filter((entry) => !KEEP.has(entry.id))
if (extras.length > 0) {
  throw new Error(`Extensions absentes de KEEP: ${extras.map((entry) => entry.id).join(', ')}`)
}

rebuildRegistry(keptEntries)