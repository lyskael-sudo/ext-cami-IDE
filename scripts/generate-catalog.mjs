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

if (!fs.existsSync(path.join(root, 'README.md')) || !fs.existsSync(path.join(root, 'LICENSE'))) {
  console.error('Lance ce script depuis le dépôt du catalogue ext-cami-IDE.')
  process.exit(1)
}

const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('hex')

function hashString(value) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % 360
}

function hslHex(hue, saturation, lightness) {
  const h = ((hue % 360) + 360) % 360
  const s = saturation / 100
  const l = lightness / 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return `#${[f(0), f(8), f(4)]
    .map((channel) => Math.round(channel * 255).toString(16).padStart(2, '0'))
    .join('')}`
}

function escapeXml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function iconSvg({ id, category, palette = [] }) {
  const hue = hashString(id)
  const background = hslHex(hue, 45, 16)
  const foreground = hslHex(hue, 20, 84)
  const accent = hslHex(hue, 78, 58)
  let body = ''

  if (category === 'theme') {
    const colors = palette.length >= 4 ? palette : [accent, foreground, hslHex(hue + 40, 65, 60), hslHex(hue - 40, 65, 52)]
    body = `
  <rect width="64" height="64" rx="12" fill="${background}"/>
  <rect x="11" y="12" width="19" height="19" rx="4" fill="${colors[0]}"/>
  <rect x="34" y="12" width="19" height="19" rx="4" fill="${colors[1]}"/>
  <rect x="11" y="35" width="19" height="19" rx="4" fill="${colors[2]}"/>
  <rect x="34" y="35" width="19" height="19" rx="4" fill="${colors[3]}"/>`
  } else if (category === 'language') {
    body = `
  <rect width="64" height="64" rx="12" fill="${background}"/>
  <path d="M21 20 L11 32 L21 44" fill="none" stroke="${foreground}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M43 20 L53 32 L43 44" fill="none" stroke="${foreground}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M36 16 L28 48" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`
  } else if (category === 'workflow') {
    body = `
  <rect width="64" height="64" rx="12" fill="${background}"/>
  <rect x="12" y="14" width="40" height="32" rx="10" fill="none" stroke="${foreground}" stroke-width="3"/>
  <circle cx="24" cy="26" r="4" fill="${accent}"/>
  <circle cx="40" cy="26" r="4" fill="${accent}"/>
  <path d="M24 38 Q32 44 40 38" fill="none" stroke="${foreground}" stroke-width="3" stroke-linecap="round"/>
  <rect x="26" y="46" width="12" height="4" rx="2" fill="${accent}"/>`
  } else {
    body = `
  <rect width="64" height="64" rx="12" fill="${background}"/>
  <rect x="12" y="12" width="18" height="18" rx="4" fill="${accent}"/>
  <rect x="34" y="12" width="18" height="18" rx="4" fill="${foreground}" opacity="0.82"/>
  <rect x="12" y="34" width="18" height="18" rx="4" fill="${foreground}" opacity="0.62"/>
  <rect x="34" y="34" width="18" height="18" rx="4" fill="${accent}" opacity="0.88"/>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" role="img">
  <title>${escapeXml(id)}</title>${body}
</svg>
`
}

const BRACKETS = [['{', '}'], ['[', ']'], ['(', ')']]

const THEMES = [
  {
    id: 'theme-nord',
    themeId: 'nord',
    name: 'Nord',
    description: "Thème Nord pour l'éditeur Monaco, base vs-dark, avec palette froide et règles de coloration complètes.",
    base: 'vs-dark',
    palette: {
      bg: '#2e3440', fg: '#d8dee9', comment: '#616e88', keyword: '#81a1c1',
      string: '#a3be8c', number: '#b48ead', type: '#8fbcbb', func: '#88c0d0',
      variable: '#d8dee9', constant: '#eceff4', operator: '#81a1c1', accent: '#88c0d0',
      surface: '#3b4252', border: '#4c566a', selection: '#434c5e', lineHighlight: '#353c4a'
    }
  },
  {
    id: 'theme-solarized-dark',
    themeId: 'solarized-dark',
    name: 'Solarized Dark',
    description: "Thème Solarized Dark pour Monaco, base vs-dark, avec contrastes doux et couleurs canoniques.",
    base: 'vs-dark',
    palette: {
      bg: '#002b36', fg: '#839496', comment: '#586e75', keyword: '#859900',
      string: '#2aa198', number: '#d33682', type: '#b58900', func: '#268bd2',
      variable: '#839496', constant: '#cb4b16', operator: '#cb4b16', accent: '#2aa198',
      surface: '#073642', border: '#586e75', selection: '#073642', lineHighlight: '#073642'
    }
  },
  {
    id: 'theme-monokai',
    themeId: 'monokai',
    name: 'Monokai',
    description: "Thème Monokai pour Monaco, base vs-dark, avec vert foncé chaud et accents magenta et jaune.",
    base: 'vs-dark',
    palette: {
      bg: '#272822', fg: '#f8f8f2', comment: '#75715e', keyword: '#f92672',
      string: '#e6db74', number: '#ae81ff', type: '#66d9ef', func: '#a6e22e',
      variable: '#f8f8f2', constant: '#fd971f', operator: '#f92672', accent: '#66d9ef',
      surface: '#30312a', border: '#49483e', selection: '#49483e', lineHighlight: '#2d2e27'
    }
  },
  {
    id: 'theme-tokyo-night',
    themeId: 'tokyo-night',
    name: 'Tokyo Night',
    description: "Thème Tokyo Night pour Monaco, base vs-dark, avec bleus profonds et accents vifs.",
    base: 'vs-dark',
    palette: {
      bg: '#1a1b26', fg: '#c0caf5', comment: '#565f89', keyword: '#bb9af7',
      string: '#9ece6a', number: '#ff9e64', type: '#2ac3de', func: '#7aa2f7',
      variable: '#c0caf5', constant: '#ff9e64', operator: '#bb9af7', accent: '#7aa2f7',
      surface: '#24283b', border: '#3b4261', selection: '#283457', lineHighlight: '#1f2335'
    }
  },
  {
    id: 'theme-catppuccin-mocha',
    themeId: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    description: "Thème Catppuccin Mocha pour Monaco, base vs-dark, avec douceur rose et bleus étendus.",
    base: 'vs-dark',
    palette: {
      bg: '#1e1e2e', fg: '#cdd6f4', comment: '#6c7086', keyword: '#cba6f7',
      string: '#a6e3a1', number: '#fab387', type: '#f38ba8', func: '#89b4fa',
      variable: '#cdd6f4', constant: '#f9e2af', operator: '#cba6f7', accent: '#89b4fa',
      surface: '#181825', border: '#45475a', selection: '#585b70', lineHighlight: '#313244'
    }
  },
  {
    id: 'theme-gruvbox-dark',
    themeId: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    description: "Thème Gruvbox Dark pour Monaco, base vs-dark, avec vert olive et orange chaud.",
    base: 'vs-dark',
    palette: {
      bg: '#282828', fg: '#ebdbb2', comment: '#928374', keyword: '#fb4934',
      string: '#b8bb26', number: '#d3869b', type: '#8ec07c', func: '#fabd2f',
      variable: '#ebdbb2', constant: '#fe8019', operator: '#fb4934', accent: '#8ec07c',
      surface: '#3c3836', border: '#504945', selection: '#458588', lineHighlight: '#32302f'
    }
  },
  {
    id: 'theme-gruvbox-light',
    themeId: 'gruvbox-light',
    name: 'Gruvbox Light',
    description: "Thème Gruvbox Light pour Monaco, base vs, avec papier chaud et accents contrastés.",
    base: 'vs',
    palette: {
      bg: '#fbf1c7', fg: '#3c3836', comment: '#928374', keyword: '#d65d0e',
      string: '#458588', number: '#b57614', type: '#b57614', func: '#79740e',
      variable: '#3c3836', constant: '#af3a03', operator: '#d65d0e', accent: '#b57614',
      surface: '#ebdbb2', border: '#d5c4a1', selection: '#d5c4a1', lineHighlight: '#eddeb0'
    }
  },
  {
    id: 'theme-one-dark',
    themeId: 'one-dark',
    name: 'One Dark',
    description: "Thème One Dark pour Monaco, base vs-dark, avec bleu-gris et couleurs atomiques.",
    base: 'vs-dark',
    palette: {
      bg: '#282c34', fg: '#abb2bf', comment: '#5c6370', keyword: '#c678dd',
      string: '#98c379', number: '#d19a66', type: '#56b6c2', func: '#61afef',
      variable: '#e06c75', constant: '#d19a66', operator: '#56b6c2', accent: '#61afef',
      surface: '#21252b', border: '#3b4048', selection: '#3e4451', lineHighlight: '#2c313a'
    }
  },
  {
    id: 'theme-one-light',
    themeId: 'one-light',
    name: 'One Light',
    description: "Thème One Light pour Monaco, base vs, avec fond neutre et accents bleu et vert.",
    base: 'vs',
    palette: {
      bg: '#fafafa', fg: '#383a42', comment: '#a0a1a7', keyword: '#a626a4',
      string: '#50a14f', number: '#986801', type: '#21867a', func: '#4078f2',
      variable: '#e45649', constant: '#986801', operator: '#018eb7', accent: '#4078f2',
      surface: '#f5f5f5', border: '#e3e3e3', selection: '#e8e8e8', lineHighlight: '#f0f0f0'
    }
  },
  {
    id: 'theme-rose-pine',
    themeId: 'rose-pine',
    name: 'Rosé Pine',
    description: "Thème Rosé Pine pour Monaco, base vs-dark, avec prune, saumon et bleu glacial.",
    base: 'vs-dark',
    palette: {
      bg: '#232136', fg: '#e0def4', comment: '#6e6a86', keyword: '#c4a7e7',
      string: '#3e8fb0', number: '#f6c177', type: '#9ccfd8', func: '#edaf88',
      variable: '#e0def4', constant: '#f6c177', operator: '#c4a7e7', accent: '#9ccfd8',
      surface: '#2a273f', border: '#44415a', selection: '#56526e', lineHighlight: '#2f2c44'
    }
  },
  {
    id: 'theme-cyberpunk-cyan',
    themeId: 'cyberpunk-cyan',
    name: 'Cyberpunk Cyan',
    description: "Thème Cyberpunk Cyan pour Monaco, base vs-dark, avec cyan, magenta et fond violet noir.",
    base: 'vs-dark',
    palette: {
      bg: '#0d0221', fg: '#e6e6e6', comment: '#7a6cff', keyword: '#00f0ff',
      string: '#f9f871', number: '#ff00c1', type: '#00ff9c', func: '#00f0ff',
      variable: '#e6e6e6', constant: '#ff00c1', operator: '#00f0ff', accent: '#00f0ff',
      surface: '#140a2e', border: '#3a2b6b', selection: '#2a1b52', lineHighlight: '#12072a'
    }
  },
  {
    id: 'theme-obsidian',
    themeId: 'obsidian',
    name: 'Obsidian',
    description: "Thème Obsidian pour Monaco, base vs-dark, avec gris chaud et bleu de code classique.",
    base: 'vs-dark',
    palette: {
      bg: '#1e1e1e', fg: '#d4d4d4', comment: '#6a6a6a', keyword: '#4ec9b0',
      string: '#ce9178', number: '#b5cea8', type: '#4ec9b0', func: '#dcdcaa',
      variable: '#9cdcfe', constant: '#dcdcda', operator: '#4ec9b0', accent: '#569cd6',
      surface: '#252526', border: '#3c3c3c', selection: '#264f78', lineHighlight: '#2a2a2a'
    }
  },
  {
    id: 'theme-high-contrast',
    themeId: 'high-contrast',
    name: 'High Contrast',
    description: "Thème à fort contraste pour Monaco, base vs-dark, avec fond noir et couleurs saturées.",
    base: 'vs-dark',
    palette: {
      bg: '#000000', fg: '#ffffff', comment: '#8a8a8a', keyword: '#00ffff',
      string: '#ffff00', number: '#ff00ff', type: '#00ff00', func: '#ff8000',
      variable: '#ffffff', constant: '#ff00ff', operator: '#00ffff', accent: '#00ffff',
      surface: '#0a0a0a', border: '#ffffff', selection: '#003366', lineHighlight: '#1a1a1a'
    }
  },
  {
    id: 'theme-dracula',
    themeId: 'dracula',
    name: 'Dracula',
    description: "Thème Dracula pour Monaco, base vs-dark, avec violet, rose et vert électrique.",
    base: 'vs-dark',
    palette: {
      bg: '#282a36', fg: '#f8f8f2', comment: '#6272a4', keyword: '#ff79c6',
      string: '#f1fa8c', number: '#bd93f9', type: '#8be9fd', func: '#50fa7b',
      variable: '#f8f8f2', constant: '#ffb86c', operator: '#ff79c6', accent: '#8be9fd',
      surface: '#21222c', border: '#44475a', selection: '#44475a', lineHighlight: '#343746'
    }
  },
  {
    id: 'theme-night-owl',
    themeId: 'night-owl',
    name: 'Night Owl',
    description: "Thème Night Owl pour Monaco, base vs-dark, avec bleu nuit et verts doux.",
    base: 'vs-dark',
    palette: {
      bg: '#011627', fg: '#d6e2af', comment: '#7f8c98', keyword: '#82a6ff',
      string: '#7dbc69', number: '#f07178', type: '#7db6b7', func: '#82a6ff',
      variable: '#d6e2af', constant: '#ffcb6b', operator: '#7db6b7', accent: '#82a6ff',
      surface: '#0b1b2a', border: '#1b3b4d', selection: '#0b2b3b', lineHighlight: '#081726'
    }
  },
  {
    id: 'theme-palenight',
    themeId: 'palenight',
    name: 'Palenight',
    description: "Thème Palenight pour Monaco, base vs-dark, avec indigo et lavande.",
    base: 'vs-dark',
    palette: {
      bg: '#292d3e', fg: '#a9b1d6', comment: '#6b7089', keyword: '#c678dd',
      string: '#98c379', number: '#d19a66', type: '#89ddff', func: '#82aaff',
      variable: '#a9b1d6', constant: '#ffcb6b', operator: '#89ddff', accent: '#82aaff',
      surface: '#2f334d', border: '#444a68', selection: '#3e4468', lineHighlight: '#2b2f42'
    }
  },
  {
    id: 'theme-material-darker',
    themeId: 'material-darker',
    name: 'Material Darker',
    description: "Thème Material Darker pour Monaco, base vs-dark, avec gris chaud et accents cyan.",
    base: 'vs-dark',
    palette: {
      bg: '#212121', fg: '#eeffff', comment: '#8c8c8c', keyword: '#ff2ec4',
      string: '#7eeb9c', number: '#ffb86c', type: '#82aaff', func: '#7cb6d4',
      variable: '#eeffff', constant: '#ffcb6b', operator: '#89ddff', accent: '#82aaff',
      surface: '#2a2a2a', border: '#424242', selection: '#3a3a3a', lineHighlight: '#303030'
    }
  },
  {
    id: 'theme-material-ocean',
    themeId: 'material-ocean',
    name: 'Material Ocean',
    description: "Thème Material Ocean pour Monaco, base vs-dark, avec bleu marine et accents cyan.",
    base: 'vs-dark',
    palette: {
      bg: '#0f172a', fg: '#e2e8f0', comment: '#64748b', keyword: '#c084fc',
      string: '#86efac', number: '#fdba74', type: '#7dd3fc', func: '#93c5fd',
      variable: '#e2e8f0', constant: '#fca5a5', operator: '#c084fc', accent: '#7dd3fc',
      surface: '#1e293b', border: '#334155', selection: '#1e3a5f', lineHighlight: '#1b2540'
    }
  },
  {
    id: 'theme-synthwave',
    themeId: 'synthwave',
    name: 'Synthwave',
    description: "Thème Synthwave pour Monaco, base vs-dark, avec magenta, jaune et bleu électrique.",
    base: 'vs-dark',
    palette: {
      bg: '#1a1c2c', fg: '#ffffff', comment: '#6d6f8c', keyword: '#f97ade',
      string: '#f8f872', number: '#4ed4ae', type: '#8f9ffa', func: '#4ed4ae',
      variable: '#ffffff', constant: '#f97ade', operator: '#f97ade', accent: '#4ed4ae',
      surface: '#242938', border: '#6d6f8c', selection: '#3a3f5c', lineHighlight: '#22253a'
    }
  },
  {
    id: 'theme-amber',
    themeId: 'amber',
    name: 'Amber',
    description: "Thème Ambre pour Monaco, base vs-dark, avec orange chaud et fond brun sombre.",
    base: 'vs-dark',
    palette: {
      bg: '#1a120b', fg: '#ffb86c', comment: '#8a6a4a', keyword: '#ffaf00',
      string: '#ffaf87', number: '#ffaf00', type: '#ffd58f', func: '#ffaf00',
      variable: '#ffb86c', constant: '#ffaf00', operator: '#ffaf00', accent: '#ffaf00',
      surface: '#241810', border: '#4a3423', selection: '#3a281c', lineHighlight: '#21160f'
    }
  },
  {
    id: 'theme-forest',
    themeId: 'forest',
    name: 'Forest',
    description: "Thème Forest pour Monaco, base vs-dark, avec verts profonds et accents cyan.",
    base: 'vs-dark',
    palette: {
      bg: '#1b2a1f', fg: '#d8e0d0', comment: '#6b7f6b', keyword: '#99c378',
      string: '#b8d8a0', number: '#d7a86e', type: '#8fbcbb', func: '#a3be8c',
      variable: '#d8e0d0', constant: '#d7a86e', operator: '#99c378', accent: '#8fbcbb',
      surface: '#223327', border: '#3a4f3d', selection: '#2f4535', lineHighlight: '#1f2d23'
    }
  },
  {
    id: 'theme-lavender',
    themeId: 'lavender',
    name: 'Lavender',
    description: "Thème Lavender pour Monaco, base vs-dark, avec violet pâle et bleu clair.",
    base: 'vs-dark',
    palette: {
      bg: '#2a2233', fg: '#e6e6fa', comment: '#7a6b8a', keyword: '#c792ea',
      string: '#7fd1ae', number: '#f78c6c', type: '#82aaff', func: '#89ddff',
      variable: '#e6e6fa', constant: '#ffcb6b', operator: '#c792ea', accent: '#82aaff',
      surface: '#332a40', border: '#4d3f5c', selection: '#3d3248', lineHighlight: '#31293b'
    }
  },
  {
    id: 'theme-peach-blossom',
    themeId: 'peach-blossom',
    name: 'Peach Blossom',
    description: "Thème Peach Blossom pour Monaco, base vs-dark, avec saumon rose et bleu doux.",
    base: 'vs-dark',
    palette: {
      bg: '#2e1f27', fg: '#ffd7c4', comment: '#8a6b72', keyword: '#ff9db1',
      string: '#b8e0d2', number: '#ffd58f', type: '#9cd1e6', func: '#ffb4a2',
      variable: '#ffd7c4', constant: '#ffd58f', operator: '#ff9db1', accent: '#9cd1e6',
      surface: '#3a2730', border: '#5a3d46', selection: '#4a2e38', lineHighlight: '#35242b'
    }
  },
  {
    id: 'theme-solarized-light',
    themeId: 'solarized-light',
    name: 'Solarized Light',
    description: "Thème Solarized Light pour Monaco, base vs, avec crème clair et contrastes maîtrisés.",
    base: 'vs',
    palette: {
      bg: '#fdf6e3', fg: '#657b83', comment: '#93a1a1', keyword: '#859900',
      string: '#2aa198', number: '#d33682', type: '#b58900', func: '#268bd2',
      variable: '#657b83', constant: '#cb4b16', operator: '#cb4b16', accent: '#268bd2',
      surface: '#eee8d5', border: '#93a1a1', selection: '#d3d7cf', lineHighlight: '#f5efdb'
    }
  },
  {
    id: 'theme-everforest',
    themeId: 'everforest',
    name: 'Everforest',
    description: "Thème Everforest pour Monaco, base vs-dark, avec vert forêt et tonalité naturelle.",
    base: 'vs-dark',
    palette: {
      bg: '#2d3532', fg: '#d3c0aa', comment: '#7a8478', keyword: '#7ea982',
      string: '#8fbc8f', number: '#d699b6', type: '#7f9f9f', func: '#7ca5a0',
      variable: '#d3c0aa', constant: '#d699b6', operator: '#7ea982', accent: '#85a598',
      surface: '#343d39', border: '#4a5750', selection: '#3f4b45', lineHighlight: '#313a35'
    }
  }
]

const LANGUAGES = [
  {
    id: 'lang-python', languageId: 'python', name: 'Python',
    extensions: ['.py', '.pyi', '.pyw'], aliases: ['Python'],
    keywords: ['def','class','return','if','else','elif','for','while','in','is','not','and','or','None','True','False','try','except','finally','with','as','lambda','yield','pass','break','continue','import','from','global','nonlocal','assert','del','raise','async','await'],
    lineComment: '#'
  },
  {
    id: 'lang-bash', languageId: 'bash', name: 'Bash / Shell',
    extensions: ['.sh', '.bash'], aliases: ['Bash','Shell','Shell Script'],
    keywords: ['if','then','else','elif','fi','for','while','do','done','case','esac','function','return','exit','local','export','source','alias','cd','echo','test','true','false','in','in','do','done'],
    lineComment: '#'
  },
  {
    id: 'lang-c', languageId: 'c', name: 'C',
    extensions: ['.c', '.h'], aliases: ['C'],
    keywords: ['auto','break','case','char','const','continue','default','do','double','else','enum','extern','float','for','goto','if','int','long','register','return','short','signed','sizeof','static','struct','switch','typedef','union','unsigned','void','volatile','while'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-cpp', languageId: 'cpp', name: 'C++',
    extensions: ['.cpp', '.cc', '.cxx', '.hpp', '.hh', '.hxx'], aliases: ['C++','CPP'],
    keywords: ['alignas','alignof','and','asm','auto','bool','break','case','catch','char','class','const','consteval','constexpr','constinit','continue','co_await','co_return','co_yield','decltype','default','delete','do','double','dynamic_cast','else','enum','explicit','export','extern','false','float','for','friend','goto','if','inline','int','long','mutable','namespace','new','noexcept','not','nullptr','operator','or','private','protected','public','register','reinterpret_cast','return','short','signed','sizeof','static','static_cast','struct','switch','template','this','throw','true','try','typedef','typeid','typename','union','unsigned','using','virtual','void','volatile','wchar_t','while','xor'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-rust', languageId: 'rust', name: 'Rust',
    extensions: ['.rs'], aliases: ['Rust'],
    keywords: ['as','break','const','continue','crate','else','enum','extern','false','fn','for','if','impl','in','let','loop','match','mod','move','mut','pub','ref','return','self','Self','static','struct','super','trait','true','type','unsafe','use','where','while','async','await','dyn'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-go', languageId: 'go', name: 'Go',
    extensions: ['.go'], aliases: ['Go'],
    keywords: ['break','case','chan','const','continue','default','defer','else','fallthrough','for','func','go','goto','if','import','interface','map','package','range','return','select','struct','switch','type','var','true','false','nil','iota'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-typescript', languageId: 'typescript', name: 'TypeScript',
    extensions: ['.ts', '.tsx', '.mts', '.cts'], aliases: ['TypeScript','TS'],
    keywords: ['any','as','asserts','bigint','boolean','break','case','catch','class','const','constructor','continue','debugger','declare','default','delete','do','else','enum','extends','false','finally','for','from','function','get','if','implements','import','in','index','interface','keyof','let','module','namespace','never','new','null','number','object','package','private','protected','public','readonly','require','return','set','short','static','string','super','switch','symbol','this','throw','true','try','type','typeof','undefined','unique','unknown','using','var','void','while','with','yield'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-javascript', languageId: 'javascript', name: 'JavaScript',
    extensions: ['.js', '.jsx', '.mjs', '.cjs'], aliases: ['JavaScript','JS','JSX'],
    keywords: ['async','await','break','case','catch','class','const','continue','debugger','default','delete','do','else','export','extends','false','finally','for','from','function','get','if','import','in','instanceof','let','new','null','of','return','set','static','super','switch','this','throw','true','try','typeof','undefined','var','void','while','with','yield'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-sql', languageId: 'sql', name: 'SQL',
    extensions: ['.sql'], aliases: ['SQL','Structured Query Language'],
    keywords: ['select','from','where','insert','into','values','update','set','delete','create','table','alter','drop','join','left','right','inner','outer','on','group','by','order','limit','offset','and','or','not','null','true','false','as','distinct','begin','commit','rollback'],
    lineComment: '--', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-dockerfile', languageId: 'dockerfile', name: 'Dockerfile',
    extensions: ['.dockerfile'], aliases: ['Dockerfile','Docker'],
    keywords: ['FROM','RUN','COPY','ADD','ENV','WORKDIR','CMD','ENTRYPOINT','EXPOSE','VOLUME','USER','ARG','LABEL','HEALTHCHECK','STOPSIGNAL','ONBUILD','ARG','ENV'],
    lineComment: '#'
  },
  {
    id: 'lang-toml', languageId: 'toml', name: 'TOML',
    extensions: ['.toml'], aliases: ['TOML'],
    keywords: ['true','false','dot','table','array','inline','date','time','datetime','local','offset','nan','inf'],
    lineComment: '#'
  },
  {
    id: 'lang-yaml', languageId: 'yaml', name: 'YAML',
    extensions: ['.yaml', '.yml'], aliases: ['YAML'],
    keywords: ['true','false','null','yes','no','on','off','and','or','not','in','is','if','then','else','for','while','do','done'],
    lineComment: '#'
  },
  {
    id: 'lang-ini', languageId: 'ini', name: 'INI',
    extensions: ['.ini', '.cfg'], aliases: ['INI','Configuration'],
    keywords: ['true','false','yes','no','on','off','auto','enabled','disabled','default','global','local'],
    lineComment: ';'
  },
  {
    id: 'lang-makefile', languageId: 'makefile', name: 'Makefile',
    extensions: ['.mk', '.mak', '.make'], aliases: ['Makefile','Make'],
    keywords: ['all','clean','install','build','test','export','include','ifeq','ifneq','else','endif','define','endef','override','private','secret','vpath','subst','patsubst','wildcard','shell','dir','notdir','suffix','basename','addprefix','addsuffix'],
    lineComment: '#'
  },
  {
    id: 'lang-cmake', languageId: 'cmake', name: 'CMake',
    extensions: ['.cmake', '.cmake.in'], aliases: ['CMake','CMakeLists'],
    keywords: ['project','add_executable','add_library','target_include_directories','target_link_libraries','set','if','else','elseif','endif','foreach','endforeach','function','endfunction','message','find_package','include','option','define','add_definitions','add_compile_options','add_test','enable_testing'],
    lineComment: '#', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-nix', languageId: 'nix', name: 'Nix',
    extensions: ['.nix'], aliases: ['Nix'],
    keywords: ['let','in','with','rec','if','then','else','inherit','assert','using','builtins','true','false','null','throw','abort','map','filter','foldl','mapAttrs','optional','optionalElse'],
    lineComment: '#', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-lua', languageId: 'lua', name: 'Lua',
    extensions: ['.lua'], aliases: ['Lua'],
    keywords: ['local','function','end','if','then','else','elseif','for','while','do','return','break','repeat','until','and','or','not','true','false','nil','in','goto','require','table','string','math','io','os'],
    lineComment: '--', blockComment: ['--[[', '--]]']
  },
  {
    id: 'lang-zig', languageId: 'zig', name: 'Zig',
    extensions: ['.zig'], aliases: ['Zig'],
    keywords: ['pub','const','var','fn','if','else','switch','for','while','break','continue','return','struct','enum','union','error','defer','errdefer','catch','orelse','and','or','true','false','null','async','await'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-kotlin', languageId: 'kotlin', name: 'Kotlin',
    extensions: ['.kt', '.kts'], aliases: ['Kotlin','KTS'],
    keywords: ['fun','val','var','if','else','when','for','while','do','return','class','interface','object','data','sealed','enum','in','is','as','null','true','false','package','import','override','private','public','protected','internal','suspend','inline','noinline','tailrec','companion','constructor','init','typealias'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-swift', languageId: 'swift', name: 'Swift',
    extensions: ['.swift'], aliases: ['Swift'],
    keywords: ['func','var','let','if','else','switch','case','default','for','while','repeat','return','class','struct','enum','protocol','extension','import','guard','defer','do','catch','throw','try','none','some','true','false','nil','self','init','deinit','subscript','operator','associatedtype'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-dart', languageId: 'dart', name: 'Dart',
    extensions: ['.dart'], aliases: ['Dart'],
    keywords: ['void','var','final','const','if','else','for','while','switch','case','default','return','class','interface','abstract','extension','import','export','try','catch','finally','new','true','false','null','static','late','required','covariant','factory','get','set'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-elixir', languageId: 'elixir', name: 'Elixir',
    extensions: ['.ex', '.exs', '.eex'], aliases: ['Elixir','EEx'],
    keywords: ['def','defp','defmodule','defmacro','defstruct','end','do','fn','case','cond','if','else','for','with','use','import','alias','require','when','and','or','not','true','false','nil','after','catch','raise','throw','try','rescue'],
    lineComment: '#'
  },
  {
    id: 'lang-haskell', languageId: 'haskell', name: 'Haskell',
    extensions: ['.hs', '.lhs'], aliases: ['Haskell'],
    keywords: ['module','import','data','type','newtype','class','instance','where','let','in','if','then','else','case','of','true','false','Nothing','Just','return','do','deriving','qualified','as','pattern'],
    lineComment: '--', blockComment: ['{-', '-}']
  },
  {
    id: 'lang-ruby', languageId: 'ruby', name: 'Ruby',
    extensions: ['.rb', '.rake', '.gemspec'], aliases: ['Ruby','Rake','Gemspec'],
    keywords: ['def','end','class','module','if','elsif','else','unless','while','until','for','in','do','begin','rescue','ensure','return','yield','lambda','require','include','extend','attr_reader','attr_writer','attr_accessor','true','false','nil'],
    lineComment: '#', blockComment: ['=begin', '=end']
  },
  {
    id: 'lang-php', languageId: 'php', name: 'PHP',
    extensions: ['.php', '.phtml'], aliases: ['PHP'],
    keywords: ['function','class','interface','trait','namespace','use','return','if','else','elseif','foreach','as','while','for','switch','case','break','continue','echo','print','new','try','catch','finally','public','private','protected','static','array','true','false','null','match','fn'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-graphql', languageId: 'graphql', name: 'GraphQL',
    extensions: ['.graphql', '.gql'], aliases: ['GraphQL','GQL'],
    keywords: ['query','mutation','subscription','type','input','enum','schema','resolver','fragment','on','interface','union','scalar','directive','extend','implements','union','true','false','null'],
    lineComment: '#'
  },
  {
    id: 'lang-prisma', languageId: 'prisma', name: 'Prisma',
    extensions: ['.prisma'], aliases: ['Prisma','Prisma Schema'],
    keywords: ['model','datasource','generator','enum','unique','id','relation','default','findUnique','findMany','create','update','delete','upsert','include','select','where','orderBy','limit','skip','cursor','connect','disconnect','updateMany','deleteMany'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-hcl', languageId: 'hcl', name: 'HCL / Terraform',
    extensions: ['.tf', '.tfvars', '.hcl'], aliases: ['HCL','Terraform','Terraform HCL'],
    keywords: ['resource','data','variable','output','module','provider','locals','terraform','for','in','if','true','false','null','dynamic','lifecycle','depends_on','count','for_each','sensitive','validation','precondition'],
    lineComment: '#', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-nginx', languageId: 'nginx', name: 'Nginx',
    extensions: ['.nginx', '.conf'], aliases: ['Nginx','NGINX','Web Server Config'],
    keywords: ['server','location','upstream','root','index','listen','server_name','return','rewrite','if','else','http','events','worker_processes','worker_connections','include','try_files','proxy_pass','fastcgi_pass','set','global','keepalive','gzip','ssl'],
    lineComment: '#'
  },
  {
    id: 'lang-html', languageId: 'html', name: 'HTML',
    extensions: ['.html', '.htm', '.xhtml'], aliases: ['HTML','HTML5'],
    keywords: ['html','head','body','div','span','section','article','aside','header','footer','nav','main','form','input','button','a','img','ul','ol','li','table','tr','td','th','h1','h2','h3','h4','h5','h6','doctype','meta','link','script','style','title'],
    blockComment: ['<!--', '-->']
  },
  {
    id: 'lang-css', languageId: 'css', name: 'CSS',
    extensions: ['.css', '.pcss', '.postcss'], aliases: ['CSS','PCSS','PostCSS'],
    keywords: ['color','background','margin','padding','font','display','flex','grid','border','width','height','position','absolute','relative','none','auto','block','inline','solid','dashed','hidden','transform','transition','animation','justify','align','gap','overflow','z-index','calc','var'],
    blockComment: ['/*', '*/']
  },
  {
    id: 'lang-markdown', languageId: 'markdown', name: 'Markdown',
    extensions: ['.md', '.markdown', '.mdx'], aliases: ['Markdown','MD','MDX'],
    keywords: ['TODO','FIXME','NOTE','WARNING','TIP','IMPORTANT','EXAMPLE','CAUTION','SUMMARY','CONTENTS'],
  },
  {
    id: 'lang-json', languageId: 'json', name: 'JSON',
    extensions: ['.json', '.jsonc', '.jsonl'], aliases: ['JSON','JSONC','JSON Lines'],
    keywords: ['true','false','null','undefined'],
  },
  {
    id: 'lang-gleam', languageId: 'gleam', name: 'Gleam',
    extensions: ['.gleam'], aliases: ['Gleam'],
    keywords: ['pub','fn','const','let','if','case','else','for','while','use','import','type','alias','opaque','module','true','false','nil','try','ok','error','with','and','or','not','option','result'],
    lineComment: '//', blockComment: ['/*', '*/']
  },
  {
    id: 'lang-typst', languageId: 'typst', name: 'Typst',
    extensions: ['.typ'], aliases: ['Typst'],
    keywords: ['let','show','set','import','include','if','else','for','while','return','break','continue','align','text','heading','paragraph','figure','table','strong','emph','ref','cite'],
    lineComment: '//', blockComment: ['/*', '*/']
  }
]

const PACKS = [
  {
    id: 'pack-workbench',
    name: 'Cami Workbench',
    description: 'Navigation rapide entre les vues de Cami et panneaux de référence pour le quotidien.',
    commands: [
      { id: 'cmd-open-explorer', title: 'Workbench: Ouvrir l explorateur', action: 'show-explorer' },
      { id: 'cmd-open-search', title: 'Workbench: Rechercher dans le workspace', action: 'show-search' },
      { id: 'cmd-open-git', title: 'Workbench: Ouvrir Git', action: 'show-git' },
      { id: 'cmd-open-tasks', title: 'Workbench: Ouvrir les tâches', action: 'show-tasks' },
      { id: 'cmd-open-gole', title: 'Workbench: Ouvrir Gole', action: 'show-gole' },
      { id: 'cmd-toggle-terminal', title: 'Workbench: Afficher ou masquer le terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-explorer', title: 'Workbench Menu: Explorateur', command: 'cmd-open-explorer' },
      { id: 'menu-search', title: 'Workbench Menu: Recherche', command: 'cmd-open-search' },
      { id: 'menu-terminal', title: 'Workbench Menu: Terminal', command: 'cmd-toggle-terminal' }
    ],
    panels: [
      {
        id: 'panel-workbench-overview',
        title: 'Workbench Overview',
        content: [
          'CAMI WORKBENCH',
          '',
          'Vues rapides',
          '  Explorateur : arborescence et fichiers du workspace.',
          '  Recherche : recherche textuelle dans le workspace.',
          '  Git : etat, diffs, validation et branche.',
          '  Taches : taches du workspace et sortie des commandes.',
          '  Gole : assistant et actions approuvees.',
          '  Terminal : shell integre avec les droits de l utilisateur.',
          '',
          'Raccourcis',
          '  Ctrl+P ou Cmd+P : ouvrir un fichier rapidement.',
          '  Ctrl+Shift+P ou Cmd+Shift+P : palette de commandes.',
          '  Ctrl+S ou Cmd+S : enregistrer le fichier actif.',
          '  Ctrl+Alt+S ou Cmd+Alt+S : enregistrer tous les fichiers.',
          '  Ctrl+W ou Cmd+W : fermer l onglet actif.',
          '  Ctrl+B ou Cmd+B : afficher ou masquer la barre laterale.',
          '  Ctrl+J ou Cmd+J : afficher ou masquer le panneau inferieur.',
          '',
          'Confiance du workspace',
          '  Un workspace non approuve est en lecture seule pour les actions',
          '  d outils et de terminal. Approuvez-le depuis l ecran de confiance.'
        ].join('\n')
      },
      {
        id: 'panel-workbench-git',
        title: 'Workbench Git and Files',
        content: [
          'GIT AND FILES',
          '',
          'Le panneau Git affiche l etat du depot, les diff et les fichiers prepares.',
          'Utilisez l explorateur pour creer, renommer ou supprimer un fichier.',
          'La suppression vers la corbeille reste recoverable depuis le systeme.',
          '',
          'Quand un fichier est modifie',
          '  1. Enregistrez le fichier actif si le contenu doit etre conserve.',
          '  2. Verifiez le diff avant de valider un commit.',
          '  3. Utilisez des messages de commit explicites et courts.',
          '',
          'Astuce',
          '  Les fichiers non enregistres sont conserves lors d un rechargement',
          '  de fichier par Gole ; un avertissement est ajoute a la sortie.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-git-cheat-sheet',
    name: 'Git Cheat Sheet',
    description: 'Reference texte de commandes Git pour le quotidien et les opérations courantes.',
    commands: [
      { id: 'cmd-git-status', title: 'Git Cheat Sheet: Etat', action: 'show-git' },
      { id: 'cmd-git-log', title: 'Git Cheat Sheet: Journal', action: 'show-git' },
      { id: 'cmd-git-terminal', title: 'Git Cheat Sheet: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-git-status', title: 'Git Cheat Sheet Menu: Etat', command: 'cmd-git-status' },
      { id: 'menu-git-terminal', title: 'Git Cheat Sheet Menu: Terminal', command: 'cmd-git-terminal' }
    ],
    panels: [
      {
        id: 'panel-git-cheatsheet',
        title: 'Git Cheat Sheet',
        content: [
          'GIT CHEAT SHEET',
          '',
          'Inspecter',
          '  git status',
          '  git diff',
          '  git diff --staged',
          '  git log --oneline --graph --decorate',
          '',
          'Branches',
          '  git branch',
          '  git switch -c feature/nom',
          '  git switch main',
          '  git branch -d feature/nom',
          '',
          'Modifier',
          '  git add nom-du-fichier',
          '  git add -p',
          "  git commit -m 'message explicite'",
          '  git restore nom-du-fichier',
          '  git restore --staged nom-du-fichier',
          '',
          'Publier',
          '  git remote -v',
          '  git push -u origin feature/nom',
          '  git pull --rebase',
          '',
          'Depannage',
          '  git stash',
          '  git stash list',
          '  git stash pop',
          '  git bisect start',
          '',
          'Regle simple',
          '  Nommez les branches par intention, verifiez le diff, puis validez.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-regex-helper',
    name: 'Regex Helper',
    description: 'Aide texte aux expressions regulieres avec exemples et pièges courants.',
    commands: [
      { id: 'cmd-regex-search', title: 'Regex Helper: Rechercher', action: 'show-search' },
      { id: 'cmd-regex-settings', title: 'Regex Helper: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-regex-search', title: 'Regex Helper Menu: Rechercher', command: 'cmd-regex-search' }
    ],
    panels: [
      {
        id: 'panel-regex-helper',
        title: 'Regex Helper',
        content: [
          'REGEX HELPER',
          '',
          'Element',
          '  . : any character except newline',
          '  \\d : digit',
          '  \\w : word character',
          '  \\s : whitespace',
          '  [abc] : one of abc',
          '  [^abc] : not abc',
          '  ^ : start of line',
          '  $ : end of line',
          '',
          'Quantify',
          '  Asterisque : zero or more',
          '  Plus : one or more',
          '  ? : zero or one',
          '  {2,4} : between two and four',
          '',
          'Groups',
          '  (abc) : capturing group',
          '  (?:abc) : non capturing group',
          '  Groupe nomme : syntaxe de nom selon le moteur',
          '',
          'Examples',
          '  ^[A-Z][a-z]+$ : capitalized word',
          '  \\b\\w{3,8}\\b : short word',
          '  \\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3} : IPv4 shape',
          '',
          'Pitfalls',
          '  Escape literal dots and backslashes.',
          '  Anchors behave differently per line or per string.',
          '  Test on small samples before a broad replace.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-http-codes',
    name: 'HTTP Codes',
    description: 'Reference des codes de statut HTTP et des en-tetes utiles en clair.',
    commands: [
      { id: 'cmd-http-search', title: 'HTTP Codes: Rechercher', action: 'show-search' },
      { id: 'cmd-http-explorer', title: 'HTTP Codes: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-http-search', title: 'HTTP Codes Menu: Rechercher', command: 'cmd-http-search' }
    ],
    panels: [
      {
        id: 'panel-http-codes',
        title: 'HTTP Codes',
        content: [
          'HTTP CODES',
          '',
          '1xx Informational',
          '  100 Continue',
          '  101 Switching Protocols',
          '',
          '2xx Success',
          '  200 OK',
          '  201 Created',
          '  202 Accepted',
          '  204 No Content',
          '',
          '3xx Redirection',
          '  301 Moved Permanently',
          '  302 Found',
          '  304 Not Modified',
          '  307 Temporary Redirect',
          '',
          '4xx Client Errors',
          '  400 Bad Request',
          '  401 Unauthorized',
          '  403 Forbidden',
          '  404 Not Found',
          '  409 Conflict',
          '  422 Unprocessable Entity',
          '  429 Too Many Requests',
          '',
          '5xx Server Errors',
          '  500 Internal Server Error',
          '  502 Bad Gateway',
          '  503 Service Unavailable',
          '  504 Gateway Timeout',
          '',
          'Useful headers',
          '  Content-Type : media type of the body',
          '  Authorization : credentials for the request',
          '  Cache-Control : caching directive',
          '  Location : target of a redirection or created resource'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-linux-cli',
    name: 'Linux CLI',
    description: 'Commandes essentielles de l interface ligne de commande Linux en reference.',
    commands: [
      { id: 'cmd-linux-terminal', title: 'Linux CLI: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-linux-explorer', title: 'Linux CLI: Explorateur', action: 'show-explorer' },
      { id: 'cmd-linux-tasks', title: 'Linux CLI: Taches', action: 'show-tasks' }
    ],
    menus: [
      { id: 'menu-linux-terminal', title: 'Linux CLI Menu: Terminal', command: 'cmd-linux-terminal' },
      { id: 'menu-linux-tasks', title: 'Linux CLI Menu: Taches', command: 'cmd-linux-tasks' }
    ],
    panels: [
      {
        id: 'panel-linux-cli',
        title: 'Linux CLI',
        content: [
          'LINUX CLI',
          '',
          'Fichiers et dossiers',
          '  pwd : afficher le dossier courant',
          '  ls -la : lister en detail',
          '  cd chemin : changer de dossier',
          '  cp source destination : copier',
          '  mv source destination : deplacer ou renommer',
          '  rm fichier : supprimer un fichier',
          '  mkdir -p dossier : creer une arborescence',
          '',
          'Recherche',
          '  find . -name pattern : chercher par nom',
          '  grep pattern fichier : chercher dans un fichier',
          '  grep -r pattern dossier : chercher recursivement',
          '',
          'Visionner et comparer',
          '  cat fichier : afficher',
          '  less fichier : paginer',
          '  diff fichier1 fichier2 : comparer',
          '',
          'Utilisateurs et permissions',
          '  id : afficher l utilisateur courant',
          '  chmod mode fichier : modifier les permissions',
          '  chown utilisateur fichier : changer le proprietaire',
          '',
          'Systeme',
          '  ps aux : lister les processus',
          '  df -h : utiliser le disque',
          '  free -h : memoire',
          '  man commande : afficher le manuel',
          '',
          'Securite',
          '  Verifiez une commande destructive avant d lancer.',
          '  Utilisez sudo uniquement quand c est necessaire.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-python-tips',
    name: 'Python Tips',
    description: 'Conseils pratiques pour écrire et debugger du Python dans Cami.',
    commands: [
      { id: 'cmd-python-explorer', title: 'Python Tips: Explorateur', action: 'show-explorer' },
      { id: 'cmd-python-settings', title: 'Python Tips: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-python-explorer', title: 'Python Tips Menu: Explorateur', command: 'cmd-python-explorer' }
    ],
    panels: [
      {
        id: 'panel-python-tips',
        title: 'Python Tips',
        content: [
          'PYTHON TIPS',
          '',
          'Structure',
          '  Une responsabilite par fonction.',
          '  Des noms explicites plutot que courts.',
          '  Des tests pour les frontieres et les erreurs.',
          '',
          'Debutants',
          '  Utilisez with pour les ressources.',
          '  Gerez les exceptions specificces.',
          '  Evitez les imports en haut de fonction sauf besoin.',
          '',
          'Typage',
          '  Ajoutez des annotations de type pour les APIs.',
          '  La verification est locale a l outil, pas au runtime.',
          '',
          'Performance',
          '  Mesurez avant d optimiser.',
          '  Preferez des structures adequates aux boucles.',
          '  Evitez les copies inutiles de grandes donnees.',
          '',
          'Debug',
          '  Affichez des valeurs limitees pour comprendre.',
          '  Reproduisez le cas minimal avant de corriger.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-cpp-pointers',
    name: 'C++ Pointers',
    description: 'Reference sur les pointeurs, references et cycles de vie en C++.',
    commands: [
      { id: 'cmd-cpp-explorer', title: 'C++ Pointers: Explorateur', action: 'show-explorer' },
      { id: 'cmd-cpp-terminal', title: 'C++ Pointers: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-cpp-explorer', title: 'C++ Pointers Menu: Explorateur', command: 'cmd-cpp-explorer' }
    ],
    panels: [
      {
        id: 'panel-cpp-pointers',
        title: 'C++ Pointers',
        content: [
          'C++ POINTERS',
          '',
          'Valeur et reference',
          '  Une reference est un alias a un objet existant.',
          '  Un pointeur peut etre nul et reorienter.',
          '  Preferez const reference pour lire sans copier.',
          '',
          'Points',
          '  L operation * dereference un pointeur.',
          '  & recupere l adresse d un objet.',
          '  nullptr represere un pointeur vide.',
          '',
          'Duree de vie',
          '  Un pointeur ne prolonge pas la vie d un objet.',
          '  Evitez les references apres destruction.',
          '  Verifiez l appartenance avant de dereference.',
          '',
          'Conteneurs',
          '  Iterateur et pointeur ne se remplacent pas toujours.',
          '  Un vector controle sa taille et sa capacite.',
          '  Une reference dans un conteneur peut invalider.',
          '',
          'Regles',
          '  Un seul proprietaire par ressource quand c est possible.',
          '  Utilisez les types de la bibliotheque standard.',
          '  Testez les cas vides et les exceptions.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-docker-commands',
    name: 'Docker Commands',
    description: 'Commandes Docker courantes pour images, conteneurs et volume.',
    commands: [
      { id: 'cmd-docker-terminal', title: 'Docker Commands: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-docker-tasks', title: 'Docker Commands: Taches', action: 'show-tasks' },
      { id: 'cmd-docker-search', title: 'Docker Commands: Rechercher', action: 'show-search' }
    ],
    menus: [
      { id: 'menu-docker-terminal', title: 'Docker Commands Menu: Terminal', command: 'cmd-docker-terminal' },
      { id: 'menu-docker-tasks', title: 'Docker Commands Menu: Taches', command: 'cmd-docker-tasks' }
    ],
    panels: [
      {
        id: 'panel-docker-commands',
        title: 'Docker Commands',
        content: [
          'DOCKER COMMANDS',
          '',
          'Images',
          '  docker pull nom:version',
          '  docker images',
          '  docker build -t nom:version .',
          '  docker rmi nom:version',
          '',
          'Conteneurs',
          '  docker run -it --rm nom:version',
          '  docker ps',
          '  docker ps -a',
          '  docker exec -it id shell',
          '  docker stop id',
          '  docker rm id',
          '',
          'Données',
          '  docker volume ls',
          '  docker volume create nom',
          '  docker run -v nom:/data nom:version',
          '',
          'Reseau',
          '  docker network ls',
          '  docker network create nom',
          '  docker run --net=nom nom:version',
          '',
          'Debug',
          '  docker logs -f id',
          '  docker inspect id',
          '  docker stats',
          '',
          'Bon usage',
          '  Vernicultez les images et pintez les versions.',
          '  Gardez les images le plus petit possible.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-sql-quick-ref',
    name: 'SQL Quick Ref',
    description: 'Reference rapide des commandes SQL pour interroger et modifier des donnees.',
    commands: [
      { id: 'cmd-sql-terminal', title: 'SQL Quick Ref: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-sql-search', title: 'SQL Quick Ref: Rechercher', action: 'show-search' }
    ],
    menus: [
      { id: 'menu-sql-terminal', title: 'SQL Quick Ref Menu: Terminal', command: 'cmd-sql-terminal' }
    ],
    panels: [
      {
        id: 'panel-sql-quick-ref',
        title: 'SQL Quick Ref',
        content: [
          'SQL QUICK REF',
          '',
          'Lire',
          '  SELECT columns FROM table WHERE condition;',
          '  SELECT * FROM table ORDER BY column LIMIT 10;',
          '  SELECT COUNT(*) FROM table;',
          '',
          'Ajouter',
          '  INSERT INTO table (col1, col2) VALUES (val1, val2);',
          '',
          'Modifier',
          '  UPDATE table SET col1 = val1 WHERE condition;',
          '',
          'Supprimer',
          '  DELETE FROM table WHERE condition;',
          '',
          'Structure',
          '  CREATE TABLE table (id INTEGER PRIMARY KEY, name TEXT);',
          '  ALTER TABLE table ADD COLUMN col TEXT;',
          '  DROP TABLE table;',
          '',
          'Jointures',
          '  SELECT * FROM a JOIN b ON a.id = b.id;',
          '  SELECT * FROM a LEFT JOIN b ON a.id = b.id;',
          '',
          'Transaktion',
          '  BEGIN;',
          '  COMMIT;',
          '  ROLLBACK;',
          '',
          'Securite',
          '  Restreignez les conditions DELETE et UPDATE.',
          '  Utilisez des requetes parametrees.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-json-yaml-tips',
    name: 'JSON and YAML Tips',
    description: 'Conseils de structure pour JSON et YAML et erreurs de formatting courantes.',
    commands: [
      { id: 'cmd-json-explorer', title: 'JSON and YAML Tips: Explorateur', action: 'show-explorer' },
      { id: 'cmd-json-settings', title: 'JSON and YAML Tips: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-json-explorer', title: 'JSON and YAML Tips Menu: Explorateur', command: 'cmd-json-explorer' }
    ],
    panels: [
      {
        id: 'panel-json-yaml-tips',
        title: 'JSON and YAML Tips',
        content: [
          'JSON AND YAML TIPS',
          '',
          'JSON',
          '  Utilisez des cles entre guillemets doubles.',
          '  N acceptez pas de commentaires ni de virgule finale.',
          '  Verifiez les nombres et les chaines vides.',
          '  Formattez avant de commiter.',
          '',
          'YAML',
          '  L indentation doit etre consistante, sans tabulation.',
          '  Les cles sont sensibles a la casse dans certains contextes.',
          '  Les guillemets evitent l interpretation implicite.',
          '  Les listes utilisent un tiret en debut de ligne.',
          '',
          'Communs',
          '  Gardez une hierarchie peu profonde.',
          '  Nommez les champs par cle stable.',
          '  Validez le schema avant de deployer.',
          '  Evitez les valeurs ambigues comme yes et no.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-workspace-trust',
    name: 'Workspace Trust Guide',
    description: 'Comprendre la confiance du workspace et les limites du mode restreint.',
    commands: [
      { id: 'cmd-trust-settings', title: 'Workspace Trust Guide: Reglages', action: 'open-settings' },
      { id: 'cmd-trust-explorer', title: 'Workspace Trust Guide: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-trust-settings', title: 'Workspace Trust Guide Menu: Reglages', command: 'cmd-trust-settings' }
    ],
    panels: [
      {
        id: 'panel-workspace-trust',
        title: 'Workspace Trust Guide',
        content: [
          'WORKSPACE TRUST GUIDE',
          '',
          'Pourquoi',
          '  Un workspace peut contenir des scripts et des configurations.',
          '  Cami ne peut pas savoir si leur contenu est fiable.',
          '',
          'Workspace approuve',
          '  Vous pouvez utiliser le terminal, les taches, le debogueur et Gole.',
          '',
          'Workspace non approuve',
          '  L edition reste possible en lecture seule pour les outils.',
          '  Aucune tache, aucun terminal et aucun outil Gole autorise.',
          '',
          'Decision',
          '  Approuvez uniquement les projets de laquelle vous faites confiance.',
          '  La decision est memorisee par chemin de workspace.',
          '',
          'Limites',
          '  La confiance ne rend pas neutre le contenu du projet.',
          '  Un code d extension n est pas execute par Cami.',
          '  Les taches et les outils configures peuvent quand meme lancer des processus.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-markdown-guide',
    name: 'Markdown Guide',
    description: 'Guide texte de redaction Markdown pour la documentation et les notes.',
    commands: [
      { id: 'cmd-markdown-explorer', title: 'Markdown Guide: Explorateur', action: 'show-explorer' },
      { id: 'cmd-markdown-search', title: 'Markdown Guide: Rechercher', action: 'show-search' }
    ],
    menus: [
      { id: 'menu-markdown-explorer', title: 'Markdown Guide Menu: Explorateur', command: 'cmd-markdown-explorer' }
    ],
    panels: [
      {
        id: 'panel-markdown-guide',
        title: 'Markdown Guide',
        content: [
          'MARKDOWN GUIDE',
          '',
          'Structure',
          '  Un titre par niveau, sans saut inutile.',
          '  Des paragraphes courts et des listes planes.',
          '  Des liens avec un libelle explicite.',
          '',
          'Mise en forme',
          '  Gras pour l insistence, pas pour remplacer un titre.',
          '  Code inline pour un identifiant, bloc pour un exemple.',
          '  Tableaux simples pour comparer des options.',
          '',
          'Documentation',
          '  Decrivez le but, les prerequis et l usage.',
          '  Includez un exemple de commande complet.',
          '  Mentionnez les limites et le comportement attendu.',
          '',
          'Images et liens',
          '  Utilisez des chemins relatifs dans le depot.',
          '  Verifiez que les cibles existent.',
          '  Evitez les liens automatique dans le texte.',
          '',
          'Relecture',
          '  Verifiez l arborescence des titres.',
          '  Corrigez les fautes et les references.',
          '  Testez l apercu avant de valider.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-keyboard-shortcuts',
    name: 'Keyboard Shortcuts',
    description: 'Reference des raccourcis Cami sous Windows, Linux et macOS.',
    commands: [
      { id: 'cmd-shortcuts-settings', title: 'Keyboard Shortcuts: Reglages', action: 'open-settings' },
      { id: 'cmd-shortcuts-terminal', title: 'Keyboard Shortcuts: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-shortcuts-settings', title: 'Keyboard Shortcuts Menu: Reglages', command: 'cmd-shortcuts-settings' }
    ],
    panels: [
      {
        id: 'panel-keyboard-shortcuts',
        title: 'Keyboard Shortcuts',
        content: [
          'KEYBOARD SHORTCUTS',
          '',
          'Fichiers',
          '  Ctrl+P ou Cmd+P : ouvrir rapidement un fichier.',
          '  Ctrl+Shift+P ou Cmd+Shift+P : palette de commandes.',
          '  Ctrl+O ou Cmd+O : ouvrir un dossier.',
          '  Ctrl+N ou Cmd+N : nouveau fichier.',
          '  Ctrl+Shift+N ou Cmd+Shift+N : nouveau dossier.',
          '',
          'Edition',
          '  Ctrl+S ou Cmd+S : enregistrer.',
          '  Ctrl+Alt+S ou Cmd+Alt+S : enregistrer tout.',
          '  Ctrl+W ou Cmd+W : fermer l onglet actif.',
          '',
          'Navigation',
          '  Ctrl+B ou Cmd+B : afficher ou masquer la barre laterale.',
          '  Ctrl+J ou Cmd+J : afficher ou masquer le panneau inferieur.',
          '  Ctrl+Shift+accent grave ou Cmd+Shift+accent grave : afficher ou masquer le terminal.',
          '',
          'Depannage',
          '  F5 : demarrer ou continuer le debogage.',
          '  Shift+F5 : arreter le debogage.',
          '  F9 : ajouter ou retirer un point d arrebit.',
          '  F10, F11 et Shift+F11 : pas a pas, entrer, sortir.',
          '',
          'Remarque',
          '  Certains raccourcis dependent du focus ou du systeme.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-debugging-guide',
    name: 'Debugging Guide',
    description: 'Methode de debogage avec points d arrebit, pas a pas et sortie Cami.',
    commands: [
      { id: 'cmd-debug-debug', title: 'Debugging Guide: Debogage', action: 'show-debug' },
      { id: 'cmd-debug-terminal', title: 'Debugging Guide: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-debug-debug', title: 'Debugging Guide Menu: Debogage', command: 'cmd-debug-debug' }
    ],
    panels: [
      {
        id: 'panel-debugging-guide',
        title: 'Debugging Guide',
        content: [
          'DEBUGGING GUIDE',
          '',
          'Preparer',
          '  Reproduisez le probleme avec des etapes connues.',
          '  Verifiez le log et la sortie avant de mettre un point.',
          '  Choisissez un arrebit sur une ligne decisif.',
          '',
          'Inspecter',
          '  Regardez les variables et la pile d appels.',
          '  Verifiez les conditions et les limites de boucle.',
          '  Utilisez pas a pas pour comprendre le flot.',
          '',
          'Reduire',
          '  Isolez le cas minimal.',
          '  Comparez avec un cas qui fonctionne.',
          '  Changez une seule variable a la fois.',
          '',
          'Verifier',
          '  Testez le cas corrige et les cas voisins.',
          '  Ajoutez un regression test si possible.',
          '  Revoyez le diff avant de valider.',
          '',
          'Limites',
          '  Le debogueur Node et les adaptateurs DAP dependent de la config.',
          '  Sans adaptateur disponible, l execution directe reste la seule option.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-tasks-guide',
    name: 'Tasks Guide',
    description: 'Utiliser les taches Cami issue de package.json, .cami ou .vscode.',
    commands: [
      { id: 'cmd-tasks-tasks', title: 'Tasks Guide: Taches', action: 'show-tasks' },
      { id: 'cmd-tasks-settings', title: 'Tasks Guide: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-tasks-tasks', title: 'Tasks Guide Menu: Taches', command: 'cmd-tasks-tasks' }
    ],
    panels: [
      {
        id: 'panel-tasks-guide',
        title: 'Tasks Guide',
        content: [
          'TASKS GUIDE',
          '',
          'Sources',
          '  Scripts de package.json.',
          '  .cami/tasks.json.',
          '  .vscode/tasks.json.',
          '',
          'Champs utiles',
          '  label : nom affiche.',
          '  type : process ou autre type supporte.',
          '  command : executable a lancer.',
          '  args : arguments.',
          '  options : cwd, env et autres options.',
          '  group : build, test ou autre groupe.',
          '',
          'Validation',
          '  Le JSON doit etre valide.',
          '  Les champs obligatoires doivent etre presents.',
          '  L executable doit exister dans le PATH.',
          '',
          'Usage',
          '  Choisissez une tache dans le panneau Taches.',
          '  Observez la sortie dans le panneau Output.',
          '  Arretez une tache longue quand c est necessaire.',
          '',
          'Securite',
          '  Les taches lancent des processus locaux.',
          '  N ouvrez que des workspaces de confiance.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-terminal-guide',
    name: 'Terminal Guide',
    description: 'Conseils pour le terminal integre, les fichiers et le cycle de vie.',
    commands: [
      { id: 'cmd-terminal-toggle', title: 'Terminal Guide: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-terminal-tasks', title: 'Terminal Guide: Taches', action: 'show-tasks' }
    ],
    menus: [
      { id: 'menu-terminal-toggle', title: 'Terminal Guide Menu: Terminal', command: 'cmd-terminal-toggle' }
    ],
    panels: [
      {
        id: 'panel-terminal-guide',
        title: 'Terminal Guide',
        content: [
          'TERMINAL GUIDE',
          '',
          'Usage',
          '  Le terminal utilise le shell de l utilisateur.',
          '  Il a les droits du compte qui execute Cami.',
          '  Le working directory depend du workspace et de la commande.',
          '',
          'Flux',
          '  Les sorties de Gole peuvent aussi apparaitre dans Output.',
          '  Les commandes de Gole ne sont pas saisies dans le terminal.',
          '  Utilisez le terminal pour vos propres commandes.',
          '',
          'Bon usage',
          '  Verifiez le dossier courant avant une commande destructive.',
          '  Evitez les secrets en ligne de commande visible.',
          '  Arretez un processus long avec le moyen fourni par le shell.',
          '',
          'Limites',
          '  Le terminal integre ne remplace pas un shell configure.',
          '  Les variables d environnement peuvent varier selon le contexte.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-search-guide',
    name: 'Search Guide',
    description: 'Utiliser la recherche de fichiers et la recherche textuelle du workspace.',
    commands: [
      { id: 'cmd-search-open', title: 'Search Guide: Recherche', action: 'show-search' },
      { id: 'cmd-search-explorer', title: 'Search Guide: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-search-open', title: 'Search Guide Menu: Recherche', command: 'cmd-search-open' }
    ],
    panels: [
      {
        id: 'panel-search-guide',
        title: 'Search Guide',
        content: [
          'SEARCH GUIDE',
          '',
          'Rechercher un fichier',
          '  Utilisez ouvrir rapidement un fichier pour un chemin connu.',
          '  Utilisez la recherche pour un motif dans le workspace.',
          '',
          'Recherche textuelle',
          '  Verifiez le dossier et les fichiers inclus.',
          '  Distinguez la casse et les motifs reguliers selon l interface.',
          '  Examinez les resultats avant d ouvrir.',
          '',
          'Grands workspaces',
          '  La recherche peut prendre du temps et consommer de la memoire.',
          '  Restez sur un sous-dossier pour iterer plus vite.',
          '  Les performances sur de tres grands depots restent a mesurer.',
          '',
          'Resultats',
          '  Un clic ouvre le fichier a la occurrence.',
          '  Un fichier modifie peut demander un enregistrement.',
          '  Les conflits de buffer sont avertis dans Output.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-git-branching',
    name: 'Git Branching',
    description: 'Flux de travail sur les branches, les merges et les integrations.',
    commands: [
      { id: 'cmd-branch-git', title: 'Git Branching: Git', action: 'show-git' },
      { id: 'cmd-branch-terminal', title: 'Git Branching: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-branch-search', title: 'Git Branching: Rechercher', action: 'show-search' }
    ],
    menus: [
      { id: 'menu-branch-git', title: 'Git Branching Menu: Git', command: 'cmd-branch-git' },
      { id: 'menu-branch-terminal', title: 'Git Branching Menu: Terminal', command: 'cmd-branch-terminal' }
    ],
    panels: [
      {
        id: 'panel-git-branching',
        title: 'Git Branching',
        content: [
          'GIT BRANCHING',
          '',
          'Flux',
          '  Partir d une branche d actualisation.',
          '  Creer une branche d intention.',
          '  Commiter par petits etapes.',
          '  Integrer puis pousser.',
          '',
          'Commandes',
          '  git switch -c feature/nom',
          '  git switch main',
          '  git pull --rebase',
          '  git merge feature/nom',
          '  git branch -d feature/nom',
          '',
          'Conflits',
          '  Ouvrez les fichiers conflicts.',
          '  Editez les zones de conflit.',
          '  Valez le resultat puis continuez la fusion.',
          '',
          'Regles',
          '  Gardez les branches courtes et explicitees.',
          '  Ne forcez pas une branche partagee sans accord.',
          '  Verifiez les tests avant l integration.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-code-review-checklist',
    name: 'Code Review Checklist',
    description: 'Checklist texte pour relire un diff avant validation ou integration.',
    commands: [
      { id: 'cmd-review-git', title: 'Code Review Checklist: Git', action: 'show-git' },
      { id: 'cmd-review-explorer', title: 'Code Review Checklist: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-review-git', title: 'Code Review Checklist Menu: Git', command: 'cmd-review-git' }
    ],
    panels: [
      {
        id: 'panel-code-review-checklist',
        title: 'Code Review Checklist',
        content: [
          'CODE REVIEW CHECKLIST',
          '',
          'Intention',
          '  Le changement repond-il a un objectif clear ?',
          '  Y a t il un lien vers un ticket ou une issue ?',
          '',
          'Correction',
          '  Le diff est-il lisible et limite ?',
          '  Les noms sont-ils explicites ?',
          '  Les erreurs sont-elles traitees ?',
          '',
          'Tests',
          '  Les cas normaux sont-ils couverts ?',
          '  Les cas limites et d erreur sont-ils couverts ?',
          '  La suite passe-t elle completement ?',
          '',
          'Securite',
          '  Des secrets sont-ils absents du diff ?',
          '  Les entrees utilisateurs sont-elles validees ?',
          '  Les permissions et les chemins sont-ils prudentes ?',
          '',
          'Finalisation',
          '  La documentation est-elle a jour si besoin ?',
          '  Le message de commit est-il explicite ?',
          '  Le diff peut etre relu sans contexte externe ?'
        ].join('\n')
      }
    ]
  },
  {
    id: 'pack-api-cheatsheet',
    name: 'API Cheat Sheet',
    description: 'Reference des methodes HTTP, en-tetes et patterns d appel courants.',
    commands: [
      { id: 'cmd-api-search', title: 'API Cheat Sheet: Rechercher', action: 'show-search' },
      { id: 'cmd-api-explorer', title: 'API Cheat Sheet: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-api-search', title: 'API Cheat Sheet Menu: Rechercher', command: 'cmd-api-search' }
    ],
    panels: [
      {
        id: 'panel-api-cheatsheet',
        title: 'API Cheat Sheet',
        content: [
          'API CHEAT SHEET',
          '',
          'Methodes',
          '  GET : lire une ressource.',
          '  POST : creer ou envoyer des donnees.',
          '  PUT : remplacer une ressource.',
          '  PATCH : modifier partiellement.',
          '  DELETE : supprimer une ressource.',
          '',
          'En-tetes utiles',
          '  Content-Type : format du corps.',
          '  Accept : format attendu.',
          '  Authorization : identifiants ou jeton.',
          '  Idempotency-Key : eviter les doublons.',
          '  User-Agent : identification du client.',
          '',
          'Codes',
          '  200 : succes.',
          '  201 : ressource creee.',
          '  204 : succes sans corps.',
          '  400 : requete invalide.',
          '  401 : authentification requise.',
          '  403 : autorisation refusee.',
          '  404 : ressource absente.',
          '  429 : trop de requetes.',
          '  500 : erreur serveur.',
          '',
          'Bon usage',
          '  Utilisez des requetes parametrees.',
          '  Gestionez les erreurs et les délais.',
          '  Ne mettez pas de jeton dans une URL.',
          '  Verniculez les erreurs de reseau.'
        ].join('\n')
      }
    ]
  }
]

const WORKFLOWS = [
  {
    id: 'gole-quick-start',
    name: 'Gole Quick Start',
    description: 'Premiers pas avec Gole : workspace, fournisseur et premiere demande.',
    commands: [
      { id: 'cmd-gole-start', title: 'Gole Quick Start: Gole', action: 'show-gole' },
      { id: 'cmd-gole-settings', title: 'Gole Quick Start: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-gole-start', title: 'Gole Quick Start Menu: Gole', command: 'cmd-gole-start' }
    ],
    panels: [
      {
        id: 'panel-gole-quick-start',
        title: 'Gole Quick Start',
        content: [
          'GOLE QUICK START',
          '',
          '1. Ouvrez un workspace de confiance.',
          '2. Choisissez un navigateur et un fournisseur.',
          '3. Cliquez sur Appliquer avant d envoyer un message.',
          '4. Envoyez une demande courte sans effet de fichier.',
          '5. Observez les etapes d outils et la reponse.',
          '',
          'Fournisseurs',
          '  DeepSeek et Gemini utilisent le navigateur compagnon.',
          '  OpenAI compatible utilise POST chat completions sans navigateur.',
          '',
          'Securite',
          '  Chaque modification, commande ou appel demande approbation.',
          '  Refusez une action ou arretez la tache en cas de doute.',
          '',
          'Apres',
          '  Les fichiers modifiques apparaissent dans l explorateur.',
          '  Les buffers non enregistres sont conserves avec un avertissement.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'gole-approvals',
    name: 'Gole Approvals',
    description: 'Comprendre les demandes d approbation et le mode de confiance de Gole.',
    commands: [
      { id: 'cmd-gole-approval', title: 'Gole Approvals: Gole', action: 'show-gole' },
      { id: 'cmd-gole-trust', title: 'Gole Approvals: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-gole-approval', title: 'Gole Approvals Menu: Gole', command: 'cmd-gole-approval' }
    ],
    panels: [
      {
        id: 'panel-gole-approvals',
        title: 'Gole Approvals',
        content: [
          'GOLE APPROVALS',
          '',
          'Ce qui demande approbation',
          '  Modification de fichier.',
          '  Commande shell.',
          '  Lancement de sous-agent.',
          '  Appel MCP.',
          '',
          'Decision',
          '  Approuvez une action ciblee et comprehensible.',
          '  Refusez une action large ou ambiguë.',
          '  Arretez la tache si le comportement derive.',
          '',
          'Workspace',
          '  Un workspace non approuve restreint Gole et les outils.',
          '  La confiance est memorisee par chemin.',
          '',
          'Apres refus',
          '  L action n est pas executee.',
          '  La tache peut etre ajustee ou arretee.',
          '  Le journal reste visible pour comprendre.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'gole-sessions',
    name: 'Gole Sessions',
    description: 'Gérer les sessions Gole, le contexte et la reprise apres interruption.',
    commands: [
      { id: 'cmd-gole-session', title: 'Gole Sessions: Gole', action: 'show-gole' },
      { id: 'cmd-gole-terminal', title: 'Gole Sessions: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-gole-session', title: 'Gole Sessions Menu: Gole', command: 'cmd-gole-session' }
    ],
    panels: [
      {
        id: 'panel-gole-sessions',
        title: 'Gole Sessions',
        content: [
          'GOLE SESSIONS',
          '',
          'Commands',
          '  /new ou /clear pour demarrer une session vide.',
          '  /settings pour ouvrir les reglages.',
          '  /help pour l aide.',
          '',
          'Contexte',
          '  Gole peut renouveler le contexte automatiquement.',
          '  Une session expiree peut demander une reconnexion.',
          '',
          'Reprise',
          '  Gole reprend le message interrompu.',
          '  Les actions d outils deja terminees ne sont pas rejouees.',
          '  Les fichiers restent dans leur dernier etat connu.',
          '',
          'Bon usage',
          '  Decouvez les tapes longues en demande plus petite.',
          '  Verifiez le travail avant d valider.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'gole-tools-and-mcp',
    name: 'Gole Tools and MCP',
    description: 'Outils, sous-agents et serveurs MCP utilisables par Gole.',
    commands: [
      { id: 'cmd-gole-tools', title: 'Gole Tools and MCP: Gole', action: 'show-gole' },
      { id: 'cmd-gole-debug', title: 'Gole Tools and MCP: Debogage', action: 'show-debug' }
    ],
    menus: [
      { id: 'menu-gole-tools', title: 'Gole Tools and MCP Menu: Gole', command: 'cmd-gole-tools' }
    ],
    panels: [
      {
        id: 'panel-gole-tools-and-mcp',
        title: 'Gole Tools and MCP',
        content: [
          'GOLE TOOLS AND MCP',
          '',
          'Categories',
          '  Fichiers : lecture, ecriture, renommage, suppression.',
          '  Terminal : commandes shell avec droits utilisateur.',
          '  Navigation : explorer, rechercher, ouvrir des vues.',
          '  Sous-agents : taches paralleles avec approval.',
          '  MCP : serveurs configures par le workspace ou l utilisateur.',
          '',
          'Approval',
          '  Chaque action sensible est proposee.',
          '  L utilisateur peut refuser ou arreter.',
          '  Les resultats restent visibles dans Cami.',
          '',
          'MCP',
          '  Un serveur MCP peut lancer des outils externes.',
          '  Il faut le faire confiance comme un script local.',
          '  Cami n execute pas de code d extension.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'gole-prompts',
    name: 'Gole Prompts',
    description: 'Modèles de consigne pour des demandes Gole claires et sûres.',
    commands: [
      { id: 'cmd-gole-prompts', title: 'Gole Prompts: Gole', action: 'show-gole' },
      { id: 'cmd-gole-settings', title: 'Gole Prompts: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-gole-prompts', title: 'Gole Prompts Menu: Gole', command: 'cmd-gole-prompts' }
    ],
    panels: [
      {
        id: 'panel-gole-prompts',
        title: 'Gole Prompts',
        content: [
          'GOLE PROMPTS',
          '',
          'Structure',
          '  Objectif : que doit etre produit ?',
          '  Perimetre : quels fichiers ou dossiers ?',
          '  Contraintes : style, tests, limites.',
          '  Verification : comment s assurer du resultat ?',
          '',
          'Exemple',
          '  Ajoutez une validation de formulaire dans le module designe.',
          '  N modifiez pas les autres fichiers.',
          '  Ajoutez un test pour le cas vide.',
          '  Lancez les tests pertinents apres le changement.',
          '',
          'Limites',
          '  Gole peut lire et modifier des fichiers avec vos droits.',
          '  N envoyez pas d informations sensibles inutilement.',
          '  Utilisez un workspace de confiance.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'workflow-terminal',
    name: 'Terminal Workflow',
    description: 'Circuits de terminal pour devoir, tester et depanner un workspace.',
    commands: [
      { id: 'cmd-term-workflow', title: 'Terminal Workflow: Terminal', action: 'toggle-terminal' },
      { id: 'cmd-term-tasks', title: 'Terminal Workflow: Taches', action: 'show-tasks' }
    ],
    menus: [
      { id: 'menu-term-workflow', title: 'Terminal Workflow Menu: Terminal', command: 'cmd-term-workflow' }
    ],
    panels: [
      {
        id: 'panel-workflow-terminal',
        title: 'Terminal Workflow',
        content: [
          'TERMINAL WORKFLOW',
          '',
          'Demarrer',
          '  Ouvrir un workspace de confiance.',
          '  Afficher le terminal et verifier le dossier courant.',
          '  Lancer la commande de dev ou de test.',
          '',
          'Iterer',
          '  Relancer le test apres chaque changement.',
          '  Lire la sortie avant de modifier.',
          '  Utiliser les taches pour les commandes frequentes.',
          '',
          'Depanner',
          '  Verifier l executable et le PATH.',
          '  Regarder les erreurs et le code de sortie.',
          '  Isoler la commande dans un cas minimal.',
          '',
          'Terminer',
          '  Enregistrer les changements.',
          '  Valider le diff.',
          '  Arreter les processus temporaires.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'workflow-debugging',
    name: 'Debugging Workflow',
    description: 'Circulaire de debogage depuis le diagnostic jusqu a la regression.',
    commands: [
      { id: 'cmd-dbg-workflow', title: 'Debugging Workflow: Debogage', action: 'show-debug' },
      { id: 'cmd-dbg-terminal', title: 'Debugging Workflow: Terminal', action: 'toggle-terminal' }
    ],
    menus: [
      { id: 'menu-dbg-workflow', title: 'Debugging Workflow Menu: Debogage', command: 'cmd-dbg-workflow' }
    ],
    panels: [
      {
        id: 'panel-workflow-debugging',
        title: 'Debugging Workflow',
        content: [
          'DEBUGGING WORKFLOW',
          '',
          '1. Decrire le comportement attendu et observe.',
          '2. Reproduire le probleme de maniere fiable.',
          '3. Ajouter un point d arrebit ou une trace concise.',
          '4. Inspecter l etat et la pile d appels.',
          '5. Proposer une correction unique.',
          '6. Verifier le cas initial et les cas voisins.',
          '7. Ajouter un test de regression si possible.',
          '8. Valider le diff et la documentation.',
          '',
          'Outils',
          '  Le debogueur Node et les adaptateurs DAP.',
          '  Le terminal pour les commandes et les logs.',
          '  La sortie Cami pour les evenements et erreurs.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'workflow-tasks',
    name: 'Tasks Workflow',
    description: 'Circulaire de taches depuis la configuration jusqu a la execution.',
    commands: [
      { id: 'cmd-task-workflow', title: 'Tasks Workflow: Taches', action: 'show-tasks' },
      { id: 'cmd-task-settings', title: 'Tasks Workflow: Reglages', action: 'open-settings' }
    ],
    menus: [
      { id: 'menu-task-workflow', title: 'Tasks Workflow Menu: Taches', command: 'cmd-task-workflow' }
    ],
    panels: [
      {
        id: 'panel-workflow-tasks',
        title: 'Tasks Workflow',
        content: [
          'TASKS WORKFLOW',
          '',
          '1. Identifier le script ou le fichier de taches.',
          '2. Verifier le JSON et les champs obligatoires.',
          '3. Verifier que l executable est dans le PATH.',
          '4. Choisir la tache dans le panneau Taches.',
          '5. Lancer et observer la sortie.',
          '6. Corriger la configuration ou la commande.',
          '7. Relancer jusqu au succès.',
          '8. Integrer la tache dans le flux habituel.',
          '',
          'Sources',
          '  Scripts package.json, .cami/tasks.json, .vscode/tasks.json.',
          '',
          'Securite',
          '  Les taches lancent des processus locaux.',
          '  Ne lancer que des taches de workspaces de confiance.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'workflow-search',
    name: 'Search Workflow',
    description: 'Circulaire de recherche de fichiers et de contenu dans le workspace.',
    commands: [
      { id: 'cmd-search-workflow', title: 'Search Workflow: Recherche', action: 'show-search' },
      { id: 'cmd-search-explorer', title: 'Search Workflow: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-search-workflow', title: 'Search Workflow Menu: Recherche', command: 'cmd-search-workflow' }
    ],
    panels: [
      {
        id: 'panel-workflow-search',
        title: 'Search Workflow',
        content: [
          'SEARCH WORKFLOW',
          '',
          '1. Definir le cible : fichier ou contenu.',
          '2. Choisir le dossier et le perimetre.',
          '3. Lancer la recherche avec un motif simple.',
          '4. Regarder les resultats et ouvrir le pertinent.',
          '5. Affiner avec un dossier ou un motif plus precise.',
          '6. Enregistrer les modifications avant de poursuivre.',
          '7. Verifier les conflits de buffer dans Output.',
          '',
          'Limites',
          '  Les tres grands workspaces peuvent etre lents.',
          '  Les performances d indexation doivent etre mesurees.',
          '  La recherche ne remplace pas un analyseur statique.'
        ].join('\n')
      }
    ]
  },
  {
    id: 'workflow-settings-and-trust',
    name: 'Settings and Trust',
    description: 'Regler Cami et comprendre la confiance et les donnees utilisateur.',
    commands: [
      { id: 'cmd-settings-workflow', title: 'Settings and Trust: Reglages', action: 'open-settings' },
      { id: 'cmd-settings-explorer', title: 'Settings and Trust: Explorateur', action: 'show-explorer' }
    ],
    menus: [
      { id: 'menu-settings-workflow', title: 'Settings and Trust Menu: Reglages', command: 'cmd-settings-workflow' }
    ],
    panels: [
      {
        id: 'panel-workflow-settings-and-trust',
        title: 'Settings and Trust',
        content: [
          'SETTINGS AND TRUST',
          '',
          'Reglages',
          '  Themes Monaco, police, tabulations, retour a la ligne.',
          '  Minimap, numeros de ligne, ligatures et coloration.',
          '  Taille du terminal et preferences Gole.',
          '',
          'Confiance',
          '  Un workspace non approuve est en mode restreint.',
          '  Approuvez seulement les projets de confiance.',
          '  La decision est memorisee par chemin.',
          '',
          'Donnees',
          '  Les reglages Gole sont dans userData avec permissions restrictives.',
          '  Les profils de navigateur conservent cookies et donnees de site.',
          '  Cami ne stocke pas les mots de passe des fournisseurs web.',
          '',
          'Bon usage',
          '  Faisent des copies avant un changement important.',
          '  Verifiez les chemins et les actions sensibles.'
        ].join('\n')
      }
    ]
  }
]

const CATEGORIES = [
  { id: 'theme', items: THEMES, category: 'theme' },
  { id: 'language', items: LANGUAGES, category: 'language' },
  { id: 'pack', items: PACKS, category: 'pack' },
  { id: 'workflow', items: WORKFLOWS, category: 'workflow' }
]

function paletteColors(p) {
  return {
    'editor.background': p.bg,
    'editor.foreground': p.fg,
    'editorLineNumber.foreground': p.comment,
    'editorLineNumber.activeForeground': p.fg,
    'editorCursor.foreground': p.accent,
    'editor.selectionBackground': p.selection,
    'editor.inactiveSelectionBackground': p.selection,
    'editor.lineHighlightBackground': p.lineHighlight,
    'editorWidget.background': p.surface,
    'editorWidget.border': p.border,
    'editorGutter.background': p.bg,
    'sideBar.background': p.surface,
    'sideBar.foreground': p.fg,
    'activityBar.background': p.surface,
    'activityBar.foreground': p.fg,
    'activityBarBadge.background': p.accent,
    'activityBarBadge.foreground': p.bg,
    'tab.activeBackground': p.bg,
    'tab.inactiveBackground': p.surface,
    'editorGroupHeader.tabsBackground': p.surface,
    'panel.background': p.surface,
    'panel.border': p.border,
    'terminal.background': p.bg,
    'terminal.foreground': p.fg,
    'focusBorder': p.accent,
    'contrastBorder': p.border,
    'editorIndentGuide.background': p.border,
    'editorLineHighlight.background': p.lineHighlight,
    'scrollbarSlider.background': p.border,
    'scrollbarSlider.hoverBackground': p.comment,
    'scrollbarSlider.activeBackground': p.accent
  }
}

function themeRules(p) {
  return [
    { token: 'comment', foreground: p.comment, fontStyle: 'italic' },
    { token: 'keyword', foreground: p.keyword },
    { token: 'keyword.control', foreground: p.keyword },
    { token: 'string', foreground: p.string },
    { token: 'number', foreground: p.number },
    { token: 'type', foreground: p.type },
    { token: 'function', foreground: p.func },
    { token: 'variable', foreground: p.variable },
    { token: 'constant', foreground: p.constant },
    { token: 'operator', foreground: p.operator },
    { token: 'delimiter', foreground: p.fg },
    { token: 'tag', foreground: p.keyword },
    { token: 'attribute', foreground: p.type },
    { token: 'property', foreground: p.func },
    { token: 'regex', foreground: p.string }
  ]
}

function buildTheme(def) {
  return {
    id: def.themeId,
    label: def.name,
    base: def.base,
    colors: paletteColors(def.palette),
    rules: themeRules(def.palette)
  }
}

function buildLanguage(def) {
  return {
    id: def.languageId,
    extensions: def.extensions,
    aliases: def.aliases,
    keywords: def.keywords,
    ...(def.lineComment ? { lineComment: def.lineComment } : {}),
    ...(def.blockComment ? { blockComment: def.blockComment } : {}),
    brackets: BRACKETS
  }
}

function buildManifest(def) {
  const contributes = {}
  if (def.category === 'theme') contributes.themes = [buildTheme(def)]
  if (def.category === 'language') contributes.languages = [buildLanguage(def)]
  if (def.commands) contributes.commands = def.commands
  if (def.menus) contributes.menus = def.menus
  if (def.panels) contributes.panels = def.panels

  const description = def.category === 'language'
    ? def.description
      ? def.description
      : `Configuration de langage ${def.name} pour ${def.extensions.join(', ')} : mots-clés${
          def.lineComment || def.blockComment ? ', commentaires' : ''
        } et paires de crochets. Aucun serveur de langage externe n'est requis.`
    : def.description

  return {
    id: def.id,
    name: def.name,
    publisher: PUBLISHER,
    version: VERSION,
    description,
    contributes
  }
}

function assertContributionsUnique(manifest) {
  const seen = new Set()
  const contributions = [
    ...(manifest.contributes.commands ?? []),
    ...(manifest.contributes.menus ?? []),
    ...(manifest.contributes.panels ?? []),
    ...(manifest.contributes.themes ?? []),
    ...(manifest.contributes.languages ?? [])
  ]
  for (const item of contributions) {
    if (seen.has(item.id)) {
      throw new Error(`Identifiant de contribution duplique dans ${manifest.id}: ${item.id}`)
    }
    seen.add(item.id)
  }
  const commandIds = new Set((manifest.contributes.commands ?? []).map((command) => command.id))
  for (const menu of manifest.contributes.menus ?? []) {
    if (!commandIds.has(menu.command)) {
      throw new Error(`Menu de ${manifest.id} reference une commande inconnue: ${menu.command}`)
    }
  }
  for (const command of manifest.contributes.commands ?? []) {
    if (!ACTIONS.has(command.action)) {
      throw new Error(`Action non autorisee dans ${manifest.id}: ${command.action}`)
    }
  }
}

const all = [
  ...THEMES.map((def) => ({ ...def, category: 'theme' })),
  ...LANGUAGES.map((def) => ({ ...def, category: 'language' })),
  ...PACKS.map((def) => ({ ...def, category: 'pack' })),
  ...WORKFLOWS.map((def) => ({ ...def, category: 'workflow' }))
]

if (all.length !== 90) {
  throw new Error(`Le catalogue doit contenir 90 extensions, trouve ${all.length}.`)
}

const ids = new Set()
const counts = { theme: 0, language: 0, pack: 0, workflow: 0 }
for (const def of all) {
  if (ids.has(def.id)) throw new Error(`ID d extension duplique: ${def.id}`)
  ids.add(def.id)
  counts[def.category] += 1
  if (!/^[a-z0-9][a-z0-9.-]{1,63}$/.test(def.id)) {
    throw new Error(`ID invalide: ${def.id}`)
  }
}

if (counts.theme !== 25 || counts.language !== 35 || counts.pack !== 20 || counts.workflow !== 10) {
  throw new Error(`Repartition invalide: ${JSON.stringify(counts)}`)
}

fs.rmSync(extensionsRoot, { recursive: true, force: true })
fs.mkdirSync(extensionsRoot, { recursive: true })

const entries = []
for (const def of all) {
  const manifest = buildManifest(def)
  assertContributionsUnique(manifest)
  const text = `${JSON.stringify(manifest, null, 2)}\n`
  const directory = path.join(extensionsRoot, def.id)
  fs.mkdirSync(directory, { recursive: true })
  fs.writeFileSync(path.join(directory, 'manifest.json'), text, 'utf8')
  fs.writeFileSync(
    path.join(directory, 'icon.svg'),
    iconSvg({ id: def.id, category: def.category, palette: Object.values(def.palette ?? {}) }),
    'utf8'
  )
  entries.push({
    id: def.id,
    version: VERSION,
    description: manifest.description,
    manifestPath: `extensions/${def.id}/manifest.json`,
    sha256: sha256(text)
  })
}

fs.writeFileSync(registryPath, `${JSON.stringify({ version: 1, extensions: entries }, null, 2)}\n`, 'utf8')
console.log(`Genere ${entries.length} extensions: ${counts.theme} themes, ${counts.language} langages, ${counts.pack} packs, ${counts.workflow} workflows.`)
console.log(`Registry: ${registryPath}`)