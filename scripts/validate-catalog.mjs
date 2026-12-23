import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const extensionsRoot = path.join(root, 'extensions')
const registryPath = path.join(root, 'registry.json')
const PUBLISHER = 'Cami Community'
const VERSION = '1.0.0'
const ACTIONS = new Set([
  'open-settings',
  'show-explorer',
  'show-search',
  'show-git',
  'show-debug',
  'show-tasks',
  'show-gole',
  'toggle-terminal'
])
const EXTENSION_ID = /^[a-z0-9][a-z0-9.-]{1,63}$/
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
const CONTRIBUTION_ID = /^[a-z][a-z0-9.-]{0,63}$/
const LANGUAGE_ID = /^[a-z][a-z0-9-]{0,31}$/
const EXTENSION_PATTERN = /^\.[a-z\d][a-z\d.-]{0,19}$/i
const HEX6 = /^#[0-9a-f]{6}$/i
const THEME_KEY = /^[\w.-]{1,80}$/
const THEME_TOKEN = /^[\w.-]{1,64}$/
const FONT_STYLE = /^(?:italic|bold|underline|strikethrough)(?:\s+(?:italic|bold|underline|strikethrough))*$/
const ALLOWED_CONTRIBUTION_KEYS = new Set(['commands', 'menus', 'panels', 'themes', 'languages'])
const ALLOWED_MANIFEST_KEYS = new Set(['id', 'name', 'publisher', 'version', 'description', 'contributes'])
const ALLOWED_FILES_PER_EXTENSION = new Set(['manifest.json', 'icon.svg'])

const failures = []
const checks = []

function check(condition, message) {
  if (condition) checks.push(message)
  else failures.push(message)
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readText(value, label, max) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > max) return false
  return true
}

function readStringArray(value, label, max, itemMax) {
  if (!Array.isArray(value) || value.length > 100) return false
  return value.every((item) => readText(item, label, itemMax))
}

function isPlainTextPanel(content) {
  if (typeof content !== 'string' || content.length === 0 || content.length > 20_000) return false
  if (/<[a-zA-Z!/?]/.test(content)) return false
  if (/\*\*|`/.test(content)) return false
  const lines = content.split('\n')
  for (const line of lines) {
    const trimmed = line.trimStart()
    if (/^#{1,6}\s/.test(trimmed)) return false
    if (/^>\s?/.test(trimmed)) return false
    if (/^\|/.test(trimmed)) return false
    if (/^```/.test(trimmed)) return false
    if (/^([-*+])\s/.test(trimmed)) return false
  }
  return true
}

function validateTheme(theme, label) {
  if (!isRecord(theme)) return failures.push(`${label}: theme invalide`)
  if (!readText(theme.id, `${label}.id`, 64) || !CONTRIBUTION_ID.test(theme.id)) {
    failures.push(`${label}: theme.id invalide`)
  }
  if (!readText(theme.label, `${label}.label`, 100)) failures.push(`${label}: theme.label invalide`)
  if (theme.base !== 'vs' && theme.base !== 'vs-dark') {
    failures.push(`${label}: theme.base doit etre vs ou vs-dark (Cami n accepte pas hc-black)`)
  }
  if (!isRecord(theme.colors)) {
    failures.push(`${label}: theme.colors invalide`)
    return
  }
  const entries = Object.entries(theme.colors)
  if (entries.length > 100) failures.push(`${label}: trop de couleurs de theme`)
  for (const [key, value] of entries) {
    if (!THEME_KEY.test(key) || !HEX6.test(value)) {
      failures.push(`${label}: couleur invalide ${key}=${value}`)
    }
  }
  if (!Array.isArray(theme.rules) || theme.rules.length > 100) {
    failures.push(`${label}: theme.rules invalide`)
    return
  }
  for (const rule of theme.rules) {
    if (!isRecord(rule)) {
      failures.push(`${label}: regle de theme invalide`)
      continue
    }
    if (!readText(rule.token, `${label}.rule.token`, 64) || !THEME_TOKEN.test(rule.token)) {
      failures.push(`${label}: token de theme invalide`)
    }
    if (!readText(rule.foreground, `${label}.rule.foreground`, 9) || !HEX6.test(rule.foreground)) {
      failures.push(`${label}: couleur de regle invalide`)
    }
    if (rule.fontStyle !== undefined && (!FONT_STYLE.test(rule.fontStyle) || !readText(rule.fontStyle, `${label}.fontStyle`, 60))) {
      failures.push(`${label}: fontStyle invalide`)
    }
  }
}

function validateLanguage(language, label) {
  if (!isRecord(language)) return failures.push(`${label}: language invalide`)
  if (!readText(language.id, `${label}.id`, 32) || !LANGUAGE_ID.test(language.id)) {
    failures.push(`${label}: language.id invalide`)
  }
  if (!readStringArray(language.extensions, `${label}.extensions`, 24, 24) || language.extensions.length === 0) {
    failures.push(`${label}: extensions invalides`)
  } else {
    for (const extension of language.extensions) {
      if (!EXTENSION_PATTERN.test(extension)) failures.push(`${label}: extension invalide ${extension}`)
    }
  }
  if (!readStringArray(language.aliases, `${label}.aliases`, 60, 60)) failures.push(`${label}: aliases invalides`)
  if (!readStringArray(language.keywords, `${label}.keywords`, 60, 60)) failures.push(`${label}: keywords invalides`)
  if (language.lineComment !== undefined && !readText(language.lineComment, `${label}.lineComment`, 8)) {
    failures.push(`${label}: lineComment invalide`)
  }
  if (language.blockComment !== undefined) {
    if (!Array.isArray(language.blockComment) || language.blockComment.length !== 2) {
      failures.push(`${label}: blockComment doit avoir deux marqueurs`)
    } else if (!language.blockComment.every((part) => readText(part, `${label}.blockComment`, 8))) {
      failures.push(`${label}: blockComment invalide`)
    }
  }
  if (!Array.isArray(language.brackets) || language.brackets.length > 100) {
    failures.push(`${label}: brackets invalides`)
  } else {
    for (const pair of language.brackets) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every((part) => readText(part, `${label}.brackets`, 4))) {
        failures.push(`${label}: paire de brackets invalide`)
        break
      }
    }
  }
}

function validateManifest(manifest, label) {
  if (!isRecord(manifest)) return failures.push(`${label}: racine invalide`)
  if (!isRecord(manifest.contributes)) return failures.push(`${label}: contributes invalide`)
  for (const key of Object.keys(manifest)) {
    if (!ALLOWED_MANIFEST_KEYS.has(key)) failures.push(`${label}: cle top-level involuee ${key}`)
  }
  if (!readText(manifest.id, `${label}.id`, 64) || !EXTENSION_ID.test(manifest.id)) {
    failures.push(`${label}: id d extension invalide`)
  }
  if (!readText(manifest.name, `${label}.name`, 100)) failures.push(`${label}: name invalide`)
  if (!readText(manifest.publisher, `${label}.publisher`, 100)) failures.push(`${label}: publisher invalide`)
  if (!readText(manifest.version, `${label}.version`, 40) || !VERSION_PATTERN.test(manifest.version)) {
    failures.push(`${label}: version invalide`)
  }
  if (!readText(manifest.description, `${label}.description`, 500)) failures.push(`${label}: description invalide`)

  const contributions = manifest.contributes
  for (const key of Object.keys(contributions)) {
    if (!ALLOWED_CONTRIBUTION_KEYS.has(key)) failures.push(`${label}: contribution involuee ${key}`)
  }
  const commands = contributions.commands ?? []
  const menus = contributions.menus ?? []
  const panels = contributions.panels ?? []
  const themes = contributions.themes ?? []
  const languages = contributions.languages ?? []
  if (commands.length + menus.length + panels.length + themes.length + languages.length === 0) {
    failures.push(`${label}: aucune contribution`)
  }

  const ids = new Set()
  const register = (item) => {
    if (!isRecord(item) || !readText(item.id, `${label}.contribution.id`, 64) || !CONTRIBUTION_ID.test(item.id)) {
      failures.push(`${label}: identifiant de contribution invalide`)
      return
    }
    if (ids.has(item.id)) failures.push(`${label}: identifiant duplique ${item.id}`)
    ids.add(item.id)
  }

  for (const command of commands) {
    if (!isRecord(command)) {
      failures.push(`${label}: commande invalide`)
      continue
    }
    register(command)
    if (!readText(command.title, `${label}.command.title`, 100)) failures.push(`${label}: commande.title invalide`)
    if (typeof command.action !== 'string' || !ACTIONS.has(command.action)) {
      failures.push(`${label}: action non autorisee ${command.action}`)
    }
  }
  const commandIds = new Set(commands.map((command) => command?.id).filter(Boolean))
  for (const menu of menus) {
    if (!isRecord(menu)) {
      failures.push(`${label}: menu invalide`)
      continue
    }
    register(menu)
    if (!readText(menu.title, `${label}.menu.title`, 100)) failures.push(`${label}: menu.title invalide`)
    if (!readText(menu.command, `${label}.menu.command`, 64) || !commandIds.has(menu.command)) {
      failures.push(`${label}: menu reference une commande inconnue`)
    }
  }
  for (const panel of panels) {
    if (!isRecord(panel)) {
      failures.push(`${label}: panneau invalide`)
      continue
    }
    register(panel)
    if (!readText(panel.title, `${label}.panel.title`, 100)) failures.push(`${label}: panel.title invalide`)
    if (!isPlainTextPanel(panel.content)) failures.push(`${label}: panel non texte brut ou trop long`)
  }
  for (const theme of themes) validateTheme(theme, label)
  for (const language of languages) validateLanguage(language, label)

  if (themes.length > 0 && (languages.length > 0 || commands.length > 0 || menus.length > 0 || panels.length > 0)) {
    failures.push(`${label}: un theme ne doit pas combiner d autres contributions`)
  }
  if (languages.length > 0 && (themes.length > 0 || commands.length > 0 || menus.length > 0 || panels.length > 0)) {
    failures.push(`${label}: un langage ne doit pas combiner d autres contributions`)
  }
  if (themes.length === 0 && languages.length === 0) {
    if (commands.length === 0 || panels.length === 0) {
      failures.push(`${label}: un pack doit decliner au moins une commande et un panneau`)
    }
  }
}

if (!fs.existsSync(registryPath)) {
  console.error('registry.json introuvable.')
  process.exit(1)
}

const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'))
check(registry.version === 1, 'registry.version vaut 1')
check(Array.isArray(registry.extensions), 'registry.extensions est un tableau')
check(registry.extensions.length === 46, `registry contient exactement 46 entrees (trouve ${registry.extensions?.length ?? 0})`)

const ids = new Set()
const seenPaths = new Set()
const iconHashes = new Set()
const dirs = fs.existsSync(extensionsRoot)
  ? fs.readdirSync(extensionsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  : []
check(dirs.length === 46, `extensions/ contient exactement 46 dossiers (trouve ${dirs.length})`)

for (const entry of registry.extensions ?? []) {
  const label = `registry/${entry?.id ?? '?'}`
  if (!isRecord(entry)) {
    failures.push(`${label}: entree invalide`)
    continue
  }
  const keys = Object.keys(entry).sort()
  const expected = ['description', 'id', 'manifestPath', 'sha256', 'version']
  check(
    keys.length === expected.length && expected.every((key) => keys.includes(key)),
    `${label}: schema registry complet`
  )
  if (!readText(entry.id, `${label}.id`, 64) || !EXTENSION_ID.test(entry.id)) failures.push(`${label}: id invalide`)
  if (ids.has(entry.id)) failures.push(`${label}: id duplique dans le registry`)
  ids.add(entry.id)
  if (!readText(entry.version, `${label}.version`, 40) || !VERSION_PATTERN.test(entry.version)) {
    failures.push(`${label}: version invalide`)
  }
  if (entry.version !== VERSION) failures.push(`${label}: version attendue ${VERSION}`)
  if (!readText(entry.description, `${label}.description`, 500)) failures.push(`${label}: description invalide`)
  const expectedPath = `extensions/${entry.id}/manifest.json`
  if (entry.manifestPath !== expectedPath) failures.push(`${label}: manifestPath invalide`)
  if (typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
    failures.push(`${label}: sha256 invalide`)
  }
  if (seenPaths.has(entry.manifestPath)) failures.push(`${label}: manifestPath duplique`)
  seenPaths.add(entry.manifestPath)

  const manifestPath = path.join(root, entry.manifestPath)
  if (!fs.existsSync(manifestPath)) {
    failures.push(`${label}: manifest.json introuvable`)
    continue
  }
  const manifestBytes = fs.readFileSync(manifestPath)
  const actualSha = crypto.createHash('sha256').update(manifestBytes).digest('hex')
  check(actualSha === entry.sha256, `${label}: sha256 correspond aux octets UTF-8`)
  let manifest
  try {
    manifest = JSON.parse(manifestBytes.toString('utf8'))
  } catch {
    failures.push(`${label}: manifest.json n est pas du JSON valide`)
    continue
  }
  validateManifest(manifest, label)
  if (manifest.id !== entry.id) failures.push(`${label}: id du manifeste different du registry`)
  if (manifest.version !== entry.version) failures.push(`${label}: version du manifeste different du registry`)
  if (manifest.publisher !== PUBLISHER) failures.push(`${label}: publisher attendu ${PUBLISHER}`)

  const extensionDir = path.join(extensionsRoot, entry.id)
  if (!fs.existsSync(extensionDir)) {
    failures.push(`${label}: dossier d extension introuvable`)
    continue
  }
  const files = fs.readdirSync(extensionDir).sort()
  check(
    files.length === 2 && ALLOWED_FILES_PER_EXTENSION.has(files[0]) && ALLOWED_FILES_PER_EXTENSION.has(files[1]),
    `${label}: uniquement manifest.json et icon.svg`
  )
  const iconPath = path.join(extensionDir, 'icon.svg')
  if (!fs.existsSync(iconPath)) {
    failures.push(`${label}: icon.svg introuvable`)
    continue
  }
  const icon = fs.readFileSync(iconPath, 'utf8')
  check(icon.includes('width="64"') && icon.includes('height="64"'), `${label}: icone 64x64`)
  check(/viewBox="0 0 64 64"/.test(icon), `${label}: icone viewBox 64x64`)
  check(!/<script/i.test(icon), `${label}: icone sans script`)
  check(!/<image/i.test(icon), `${label}: icone sans image externe`)
  check(!/href|xlink:href|@import|url\(/i.test(icon), `${label}: icone sans reference externe`)
  check(icon.trimStart().startsWith('<svg') && icon.trimEnd().endsWith('</svg>'), `${label}: icone SVG structuree`)
  const iconSha = crypto.createHash('sha256').update(icon).digest('hex')
  check(!iconHashes.has(iconSha), `${label}: icone distincte`)
  iconHashes.add(iconSha)
  check(!/<\/>/.test(icon), `${label}: icone sans markeur generique </>`)
}

const registryIds = new Set((registry.extensions ?? []).map((entry) => entry?.id).filter(Boolean))
for (const dir of dirs) {
  check(registryIds.has(dir), `extensions/${dir}: presente dans le registry`)
}

const themes = (registry.extensions ?? []).filter((entry) => entry?.id.startsWith('theme-'))
const languages = (registry.extensions ?? []).filter((entry) => entry?.id.startsWith('lang-'))
const packs = (registry.extensions ?? []).filter((entry) => entry?.id.startsWith('pack-'))
const workflows = (registry.extensions ?? []).filter(
  (entry) => entry?.id.startsWith('gole-') || entry?.id.startsWith('workflow-')
)
check(themes.length === 8, `repartition: 8 themes (trouve ${themes.length})`)
check(languages.length === 35, `repartition: 35 langages (trouve ${languages.length})`)
check(packs.length === 3, `repartition: 3 packs (trouve ${packs.length})`)
check(workflows.length === 0, `repartition: 0 packs Gole/workflow (trouve ${workflows.length})`)

if (failures.length > 0) {
  console.error(`Validation ECHOUEE : ${failures.length} probleme(s).`)
  for (const failure of failures) console.error(` - ${failure}`)
  process.exit(1)
}

console.log('Validation OK')
console.log(`  ${checks.length} verifications assidues`)
console.log('  46 extensions declaratives (manifest.json + icon.svg uniquement)')
console.log('  8 themes Monaco, 35 configurations de langages, 3 packs, 0 packs Gole/workflow')
console.log('  46 SHA-256 de manifest.json verifies')
console.log('  icones uniques et sans marqueur generique </>')