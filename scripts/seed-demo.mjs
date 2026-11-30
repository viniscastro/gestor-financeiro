// Popula um banco LOCAL com um usuário de demonstração e ~6 meses de dados,
// para testar o visual do app. Recusa qualquer banco fora de localhost.
//
// Uso (PowerShell):
//   $env:DATABASE_URL = "postgresql://postgres@localhost:5433/gestor"
//   node scripts/seed-demo.mjs
//
// Login criado: demo@gestor.local / demo1234
import { randomUUID } from 'node:crypto'
import pg from 'pg'
import bcrypt from 'bcryptjs'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Defina DATABASE_URL')
const host = new URL(url).hostname
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  throw new Error(`Seed recusado: DATABASE_URL aponta para "${host}". Use apenas um banco local.`)
}

const db = new pg.Client({ connectionString: url })
await db.connect()

const id = () => randomUUID().replace(/-/g, '').slice(0, 25)
const now = new Date()
const ts = now.toISOString()

const columnCache = new Map()
async function columnsOf(table) {
  if (!columnCache.has(table)) {
    const { rows } = await db.query('SELECT column_name FROM information_schema.columns WHERE table_name = $1', [table])
    columnCache.set(table, new Set(rows.map((r) => r.column_name)))
  }
  return columnCache.get(table)
}

// Insere só as colunas que existem na tabela (nem todo modelo tem updatedAt etc.).
async function insert(table, data) {
  const known = await columnsOf(table)
  const row = Object.fromEntries(Object.entries(data).filter(([k]) => known.has(k)))
  const cols = Object.keys(row)
  const vals = Object.values(row)
  await db.query(
    `INSERT INTO "${table}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`,
    vals
  )
}

const EMAIL = 'demo@gestor.local'
await db.query('DELETE FROM "User" WHERE email = $1', [EMAIL])

const userId = id()
await insert('User', {
  id: userId,
  name: 'Vinícius Demo',
  email: EMAIL,
  password: await bcrypt.hash('demo1234', 10),
  role: 'ADMIN',
  theme: 'light',
  emailVerified: ts,
  createdAt: ts,
  updatedAt: ts,
})

const accounts = [
  { name: 'Nubank', type: 'CONTA_CORRENTE', color: '#8b5cf6', initialBalance: 420000 },
  { name: 'Itaú', type: 'CONTA_CORRENTE', color: '#f97316', initialBalance: 185000 },
  { name: 'Carteira', type: 'CARTEIRA', color: '#10b981', initialBalance: 35000 },
  { name: 'Investimentos', type: 'INVESTIMENTO', color: '#0ea5e9', initialBalance: 1250000 },
].map((a, i) => ({ id: id(), ...a, position: i }))
for (const a of accounts) await insert('Account', { ...a, userId, createdAt: ts, updatedAt: ts })

const cat = (name, type, color, icon) => ({ id: id(), name, type, color, icon })
const categories = {
  salario: cat('Salário', 'INCOME', '#10b981', 'briefcase'),
  freela: cat('Freelas', 'INCOME', '#0ea5e9', 'laptop'),
  mercado: cat('Mercado', 'EXPENSE', '#f59e0b', 'shopping-cart'),
  restaurantes: cat('Restaurantes', 'EXPENSE', '#f43f5e', 'utensils'),
  moradia: cat('Moradia', 'EXPENSE', '#8b5cf6', 'home'),
  transporte: cat('Transporte', 'EXPENSE', '#06b6d4', 'car'),
  saude: cat('Saúde', 'EXPENSE', '#ec4899', 'heart-pulse'),
  lazer: cat('Lazer', 'EXPENSE', '#6366f1', 'gamepad-2'),
  educacao: cat('Educação', 'EXPENSE', '#14b8a6', 'graduation-cap'),
  contas: cat('Contas da casa', 'EXPENSE', '#64748b', 'receipt'),
}
let pos = 0
for (const c of Object.values(categories)) {
  await insert('Category', { ...c, userId, position: pos++, createdAt: ts, updatedAt: ts })
}

// Gerador determinístico para os valores variarem sem mudar a cada execução.
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const between = (min, max) => Math.round(min + rand() * (max - min))

const [nubank, itau, carteira] = accounts
async function tx(type, description, amount, date, account, category) {
  await insert('Transaction', {
    id: id(),
    transactionType: type,
    description,
    amount,
    date: date.toISOString(),
    userId,
    accountId: account.id,
    categoryId: category?.id ?? null,
    createdAt: ts,
    updatedAt: ts,
  })
}

for (let m = 5; m >= 0; m--) {
  const y = now.getFullYear()
  const mo = now.getMonth() - m
  const day = (d) => new Date(y, mo, d, 12)
  const upTo = (d) => m > 0 || d <= now.getDate()

  if (upTo(5)) await tx('INCOME', 'Salário', 980000, day(5), nubank, categories.salario)
  if (upTo(18) && m % 2 === 0) await tx('INCOME', 'Projeto freelance', between(150000, 320000), day(18), itau, categories.freela)
  if (upTo(8)) await tx('EXPENSE', 'Aluguel', 280000, day(8), nubank, categories.moradia)
  if (upTo(10)) await tx('EXPENSE', 'Energia + internet', between(28000, 36000), day(10), itau, categories.contas)
  if (upTo(15)) await tx('EXPENSE', 'Plano de saúde', 62000, day(15), nubank, categories.saude)
  if (upTo(12)) await tx('EXPENSE', 'Curso de inglês', 35000, day(12), itau, categories.educacao)
  for (const d of [3, 11, 19, 26]) {
    if (upTo(d)) await tx('EXPENSE', 'Supermercado', between(32000, 68000), day(d), nubank, categories.mercado)
  }
  for (const d of [6, 14, 21, 28]) {
    if (upTo(d)) await tx('EXPENSE', ['iFood', 'Restaurante', 'Padaria', 'Bar com amigos'][d % 4], between(4500, 16000), day(d), carteira, categories.restaurantes)
  }
  for (const d of [2, 16]) {
    if (upTo(d)) await tx('EXPENSE', 'Combustível', between(18000, 26000), day(d), itau, categories.transporte)
  }
  if (upTo(22)) await tx('EXPENSE', 'Cinema e streaming', between(8000, 19000), day(22), nubank, categories.lazer)
}

// Recorrências já "geradas" no mês atual, para não duplicar as transações acima.
const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
const recurring = [
  { description: 'Salário', amountCents: 980000, type: 'INCOME', categoryId: categories.salario.id, accountId: nubank.id, dayOfMonth: 5 },
  { description: 'Aluguel', amountCents: 280000, type: 'EXPENSE', categoryId: categories.moradia.id, accountId: nubank.id, dayOfMonth: 8 },
  { description: 'Plano de saúde', amountCents: 62000, type: 'EXPENSE', categoryId: categories.saude.id, accountId: nubank.id, dayOfMonth: 15 },
  { description: 'Curso de inglês', amountCents: 35000, type: 'EXPENSE', categoryId: categories.educacao.id, accountId: itau.id, dayOfMonth: 12 },
]
for (const [i, r] of recurring.entries()) {
  await insert('RecurringRule', {
    id: id(),
    userId,
    kind: 'TRANSACTION',
    active: true,
    notifyDaysBefore: 3,
    lastMaterializedMonth: thisMonth,
    position: i,
    createdAt: ts,
    updatedAt: ts,
    ...r,
  })
}

await insert('Budget', { id: id(), userId, categoryId: categories.restaurantes.id, amountCents: 30000, createdAt: ts, updatedAt: ts })
await insert('Budget', { id: id(), userId, categoryId: categories.mercado.id, amountCents: 220000, createdAt: ts, updatedAt: ts })

await insert('SavingsGoal', { id: id(), userId, name: 'Reserva de emergência', icon: 'piggy-bank', targetAmount: 3000000, currentAmount: 1840000, createdAt: ts, updatedAt: ts })
await insert('SavingsGoal', { id: id(), userId, name: 'Viagem para o Japão', icon: 'plane', targetAmount: 2500000, currentAmount: 620000, createdAt: ts, updatedAt: ts })

const cardId = id()
await insert('CreditCard', { id: cardId, userId, name: 'Nubank Ultravioleta', last4: '4821', creditLimit: 1500000, closingDay: 3, dueDay: 10, color: '#7c3aed', position: 0, createdAt: ts, updatedAt: ts })
for (let k = 0; k < 14; k++) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - k * 3, 12)
  await insert('Transaction', {
    id: id(),
    transactionType: 'EXPENSE',
    description: ['Amazon', 'Uber', 'Spotify', 'Farmácia', 'Mercado Livre', 'Posto Shell', 'Netflix'][k % 7],
    amount: between(2500, 42000),
    date: d.toISOString(),
    userId,
    accountId: null,
    creditCardId: cardId,
    categoryId: [categories.lazer, categories.transporte, categories.lazer, categories.saude, categories.mercado, categories.transporte, categories.lazer][k % 7].id,
    createdAt: ts,
    updatedAt: ts,
  })
}

await db.end()
console.log(`Pronto. Login: ${EMAIL} / demo1234`)
