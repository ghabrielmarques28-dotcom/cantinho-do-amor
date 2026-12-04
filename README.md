# 💌 Nosso Cantinho — Plataforma Romântica para Casais

Plataforma completa em **React + TypeScript + Tailwind CSS**, **Node.js + Express** e **PostgreSQL + Prisma**, projetada para cada casal viver seu próprio espaço privado (`/casal/ana-e-pedro`), com cartas de amor, IA afetiva, galeria, datas importantes, linha do tempo, cápsula do tempo, personalização e painel administrativo.

## Pré-requisitos
- Node.js 20+
- PostgreSQL 14+

## Configuração Rápida

1. Instale todas as dependências:
```bash
npm run install:all
```

2. Crie o arquivo `server/.env` a partir de `server/.env.example`:
```env
DATABASE_URL="postgresql://postgres:SUA_SENHA@localhost:5432/nosso_cantinho?schema=public"
JWT_SECRET="uma-chave-secreta-forte"
```
Opcionalmente, adicione `GEMINI_API_KEY` ou `OPENAI_API_KEY` para geração com LLM externo (caso não configure, o backend utiliza o compositor contextual personalizado nativo).

3. Crie o banco de dados no PostgreSQL (`nosso_cantinho`), gere o Prisma Client, aplique o schema e popule os dados iniciais:
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

4. Inicie frontend e backend juntos:
```bash
npm run dev
```

- Web: `http://localhost:5173`
- API: `http://localhost:4000`
- Painel Administrativo: `http://localhost:5173/admin/login`
  - E-mail padrão do seed: `admin@nossocantinho.com.br`
  - Senha padrão do seed: `Admin@NossoCantinho2026`
- Casal demonstração do seed:
  - URL exclusiva: `/casal/ana-e-pedro`
  - Código de convite: `AMOR2025`
  - Login: `ana@nossocantinho.com.br` / `Amor@2026`
