// Applies the small edits the liquid theme needs to files you already have.
//   node scripts/applyLiquidTheme.mjs
// It is safe to run twice: edits that are already done are skipped.
// Anything it cannot find is listed at the end, so nothing fails silently.
// Commit first (git status clean) so you can undo with: git checkout .
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const cache = new Map()
const counts = { changed: 0, done: 0, missing: 0 }
const problems = []

function load(file) {
  if (!cache.has(file)) {
    const path = join(root, file)
    if (!existsSync(path)) return null
    cache.set(file, { path, text: readFileSync(path, 'utf8'), touched: false })
  }
  return cache.get(file)
}

function edit(file, find, replace) {
  const entry = load(file)
  if (!entry) {
    counts.missing += 1
    problems.push(`${file}: file not found`)
    return
  }
  const eol = entry.text.includes('\r\n') ? '\r\n' : '\n'
  const next = replace.replace(/\n/g, eol)

  if (entry.text.includes(next)) {
    counts.done += 1
    return
  }
  const found = typeof find === 'string' ? entry.text.includes(find) : find.test(entry.text)
  if (!found) {
    counts.missing += 1
    problems.push(`${file}: could not find  ${String(find).slice(0, 80)}`)
    return
  }
  entry.text = entry.text.replace(find, () => next)
  entry.touched = true
  counts.changed += 1
}

// ---------------------------------------------------------------- home page
edit('src/components/home/HeroSection.jsx', '<section className="bg-navy">', '<section className="hero-liquid">')
edit(
  'src/components/home/HeroSection.jsx',
  '<div className="rounded-3xl border border-gold/40 bg-white/5 p-6 sm:p-8">',
  '<div className="glass-dark rounded-3xl p-6 sm:p-8">',
)
edit(
  'src/components/home/HeroSection.jsx',
  /<Button\s+to="\/assistant"[\s\S]*?<\/Button>/,
  '<AiButton className="mt-6 w-full" />',
)
edit(
  'src/components/home/HeroSection.jsx',
  "import Button from '../ui/Button'",
  "import Button from '../ui/Button'\nimport AiButton from '../ui/AiButton'",
)

edit(
  'src/components/home/AiPromoSection.jsx',
  /<Button\s+to="\/assistant"[\s\S]*?<\/Button>/,
  '<AiButton className="mt-7" />',
)
edit('src/components/home/AiPromoSection.jsx', "import Button from '../ui/Button'", "import AiButton from '../ui/AiButton'")
edit(
  'src/components/home/AiPromoSection.jsx',
  '<div className="rounded-3xl bg-cream p-6 sm:p-8">',
  '<div className="bg-surface rounded-3xl border border-taupe p-6 sm:p-8">',
)

edit('src/components/layout/Footer.jsx', '<footer className="bg-navy text-white/85">', '<footer className="hero-liquid text-white/85">')
edit(
  'src/components/home/CtaSection.jsx',
  '<div className="rounded-3xl bg-navy px-6 py-12 text-center sm:px-12">',
  '<div className="hero-liquid rounded-3xl px-6 py-12 text-center sm:px-12">',
)

// every card on the home page lifts when you hover it
const homeDir = 'src/components/home'
if (existsSync(join(root, homeDir))) {
  for (const name of readdirSync(join(root, homeDir)).filter((n) => n.endsWith('.jsx'))) {
    const file = `${homeDir}/${name}`
    // only files that actually contain a card
    if (load(file)?.text.includes('rounded-2xl border border-taupe bg-surface')) {
      edit(file, 'rounded-2xl border border-taupe bg-surface', 'lift rounded-2xl border border-taupe bg-surface')
    }
  }
}

// ---------------------------------------------------------------- listing details page
const details = 'src/pages/ListingDetails.jsx'
edit(details, "available: 'bg-navy/10 text-ink',", "available: 'chip chip-ok',")
edit(details, "limited: 'bg-gold/40 text-ink',", "limited: 'chip chip-warn',")
edit(
  details,
  "full: 'bg-taupe text-charcoal',",
  "full: 'chip chip-bad',\n  reserved: 'chip chip-violet',\n  rented: 'chip chip-neutral',",
)
edit(
  details,
  '<span className="inline-flex items-center gap-1 rounded-full bg-gold/30 px-3 py-1 text-xs font-semibold text-ink">',
  '<span className="chip chip-ok">',
)
edit(details, '<span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">', '<span className="chip chip-info">')
edit(details, '<span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-navy">', '<span className="chip chip-accent">')

// ---------------------------------------------------------------- reservations
const owner = 'src/components/reservations/OwnerReservations.jsx'
edit(owner, "<Button onClick={() => onAction('accept', reservation)}>Accept Request</Button>", "<Button variant=\"success\" onClick={() => onAction('accept', reservation)}>Accept Request</Button>")
edit(owner, "<Button variant=\"outline\" onClick={() => onAction('reject', reservation)}>", "<Button variant=\"dangerOutline\" onClick={() => onAction('reject', reservation)}>")
edit(owner, "<Button onClick={() => onAction('complete', reservation)}>Mark as Rented</Button>", "<Button variant=\"success\" onClick={() => onAction('complete', reservation)}>Mark as Rented</Button>")
edit(owner, "<Button variant=\"outline\" onClick={() => onAction('cancel', reservation)}>", "<Button variant=\"dangerOutline\" onClick={() => onAction('cancel', reservation)}>")
edit(owner, '<span className="text-xs font-semibold text-ink">{timeLeft(reservation.expiresAt, now)}</span>', '<HoldRing reservation={reservation} now={now} />')
edit(owner, "import { closureNote, isOpen, isPastExpiry, timeLeft } from '../../utils/reservationHelpers'", "import { closureNote, isOpen, isPastExpiry } from '../../utils/reservationHelpers'")
edit(owner, "import ContactInfo from './ContactInfo'", "import ContactInfo from './ContactInfo'\nimport HoldRing from './HoldRing'\nimport LivePill from '../ui/LivePill'")
edit(owner, 'confirmLabel={current?.confirmLabel}', "confirmLabel={current?.confirmLabel}\n        confirmVariant={dialog && ['reject', 'cancel'].includes(dialog.kind) ? 'danger' : 'success'}")
edit(
  owner,
  /<h2 id="reservations-heading" className="text-2xl">\s*Reservations\s*<\/h2>/,
  '<h2 id="reservations-heading" className="flex flex-wrap items-center gap-3 text-2xl">\n        Reservations\n        <LivePill />\n      </h2>',
)

const mine = 'src/pages/MyReservations.jsx'
edit(mine, '<Button variant="outline" disabled={busy} onClick={() => setConfirming(true)}>', '<Button variant="dangerOutline" disabled={busy} onClick={() => setConfirming(true)}>')
edit(mine, '<span className="text-xs font-semibold text-ink">Expires in: {timeLeft(reservation.expiresAt, now)}</span>', '<HoldRing reservation={reservation} now={now} />')
edit(mine, "import { closureNote, isOpen, isPastExpiry, timeLeft } from '../utils/reservationHelpers'", "import { closureNote, isOpen, isPastExpiry } from '../utils/reservationHelpers'")
edit(mine, "import ContactInfo from '../components/reservations/ContactInfo'", "import ContactInfo from '../components/reservations/ContactInfo'\nimport HoldRing from '../components/reservations/HoldRing'\nimport LivePill from '../components/ui/LivePill'")
edit(mine, 'confirmLabel="Yes, cancel it"', 'confirmLabel="Yes, cancel it"\n        confirmVariant="danger"')
edit(mine, '<h1 className="text-3xl">My reservations</h1>', '<h1 className="flex flex-wrap items-center gap-3 text-3xl">\n        My reservations\n        <LivePill />\n      </h1>')

const reserve = 'src/components/reservations/ReserveForViewing.jsx'
edit(reserve, '<span className="text-xs font-semibold text-ink">Expires in: {timeLeft(active.expiresAt, now)}</span>', '<HoldRing reservation={active} now={now} />')
edit(reserve, '<Button variant="outline" disabled={busy} onClick={() => setConfirmCancel(true)} className="w-full">', '<Button variant="dangerOutline" disabled={busy} onClick={() => setConfirmCancel(true)} className="w-full">')
edit(reserve, "import { closureNote, isOpen, isPastExpiry, timeLeft, statusLabel } from '../../utils/reservationHelpers'", "import { closureNote, isOpen, isPastExpiry, statusLabel } from '../../utils/reservationHelpers'")
edit(reserve, "import ContactInfo from './ContactInfo'", "import ContactInfo from './ContactInfo'\nimport HoldRing from './HoldRing'")
edit(reserve, 'confirmLabel="Yes, cancel it"', 'confirmLabel="Yes, cancel it"\n          confirmVariant="danger"')

// ---------------------------------------------------------------- owner pages
const row = 'src/components/owner/OwnerListingRow.jsx'
edit(row, "<Button variant=\"outline\" disabled={busy} onClick={() => setConfirm('deactivate')}>", "<Button variant=\"dangerOutline\" disabled={busy} onClick={() => setConfirm('deactivate')}>")
edit(row, '<span className="rounded-full bg-gold/40 px-2.5 py-0.5 text-xs font-semibold text-ink">', '<span className="chip chip-violet">')
edit(row, '<span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-white dark:bg-gold dark:text-navy">', '<span className="chip chip-neutral">')
edit(row, 'confirmLabel="Archive listing"', 'confirmLabel="Archive listing"\n        confirmVariant="danger"')
edit(row, 'confirmLabel="Deactivate listing"', 'confirmLabel="Deactivate listing"\n        confirmVariant="danger"')

const dash = 'src/pages/OwnerDashboard.jsx'
edit(
  dash,
  /export default function OwnerDashboard\(\) \{/,
  "const tileTone = {\n  Live: 'text-ok',\n  'In review': 'text-warn',\n  Drafts: 'text-charcoal',\n  'Need attention': 'text-danger',\n}\n\nexport default function OwnerDashboard() {",
)
edit(
  dash,
  "<dd className=\"mt-1 text-2xl font-bold text-ink\">{loading ? '–' : tile.value}</dd>",
  '<dd className={`mt-1 flex items-center gap-2 text-2xl font-bold ${tileTone[tile.label]}`}>{tile.label === \'Live\' && !loading && tile.value > 0 && <i className="dot dot-live" aria-hidden="true" />}{loading ? \'–\' : tile.value}</dd>',
)

// ---------------------------------------------------------------- messages
const messages = 'src/pages/Messages.jsx'
edit(messages, '<h1 className="text-3xl">Messages</h1>', '<h1 className="flex flex-wrap items-center gap-3 text-3xl">\n        Messages\n        <LivePill />\n      </h1>')
edit(messages, "import ChatThread from '../components/chat/ChatThread'", "import ChatThread from '../components/chat/ChatThread'\nimport LivePill from '../components/ui/LivePill'")
edit(messages, '<span className="mt-1 inline-block rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-navy">', '<span className="chip chip-accent mt-1">')

// ---------------------------------------------------------------- save and report
for (const entry of cache.values()) {
  if (entry.touched) writeFileSync(entry.path, entry.text)
}
console.log(`\nEdits applied: ${counts.changed}   already done: ${counts.done}   not found: ${counts.missing}`)
if (problems.length > 0) {
  console.log('\nThese could not be applied (send them to me if you are unsure):')
  problems.forEach((p) => console.log('  - ' + p))
}
