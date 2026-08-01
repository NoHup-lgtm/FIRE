# 💰 MeuFin — Controle Financeiro Pessoal

SaaS completo para controle financeiro pessoal. Gerencie receitas, despesas, metas de economia e acompanhe seus relatórios.

## ✨ Funcionalidades

- **Dashboard** — Resumo financeiro com gráficos de tendências e gastos por categoria
- **Transações** — Cadastro de receitas e despesas com categorias e filtros por mês
- **Metas de Economia** — Crie metas com progresso visual e faça depósitos
- **Relatórios** — Gráficos de barras e pizza com análise detalhada
- **Categorias** — Crie categorias personalizadas com cores
- **Autenticação** — Login/registro seguro com JWT

## 🚀 Tecnologias

- **Next.js 16** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Prisma 7** + SQLite (better-sqlite3)
- **NextAuth v5** (credentials provider)
- **Recharts** (gráficos)
- **Zod** (validação)
- **bcryptjs** (hash de senhas)

## 🛠️ Como rodar

```bash
# Instalar dependências
npm install

# Rodar migrações do banco
npx prisma migrate dev

# Iniciar em desenvolvimento
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

## 📁 Estrutura

```
src/
├── app/
│   ├── (auth)/          # Login e Registro
│   ├── (dashboard)/     # Dashboard, Transações, Metas, Relatórios, Categorias
│   └── api/             # API Routes (REST)
├── components/
│   ├── ui/              # Button, Input, Select, Modal, Toast, Card
│   └── layout/          # Sidebar
└── lib/
    ├── auth.ts          # NextAuth config
    ├── prisma.ts        # Prisma Client singleton
    └── utils.ts         # formatCurrency, formatDate, cn, ...
```

## 🔐 Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="sua-chave-secreta-aqui"
NEXTAUTH_URL="http://localhost:3000"
```

# FIRE
