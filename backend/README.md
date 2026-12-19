# Backend — 75 Idiomas

API em Node.js 22 (sem framework) + PostgreSQL. Só publica traduções validadas e com fonte; propostas ficam pendentes até revisão humana.

## Executar localmente

```bash
cd backend
npm install
docker compose up -d
cp .env.example .env
npm run migrate
npm run seed
npm test
npm start
```

## Render

Root Directory: `backend`; Runtime: Node; Build: `npm install`; Start: `npm start`; Health check: `/health`.

Variáveis do serviço:
- `DATABASE_URL`: Internal Database URL do PostgreSQL Render.
- `ADMIN_TOKEN`: segredo longo gerado fora do repositório.
- `CORS_ORIGINS=https://joselio-joao.github.io`
- `TRUST_PROXY=1`

Executar uma vez, após API e base estarem prontas: `npm run migrate && npm run seed`. Não executar o seed em cada arranque.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | `/health` | Público |
| GET | `/api/v1/languages` | Público |
| GET | `/api/v1/translate?from=pt&to=umbundu&q=texto` | Público |
| POST | `/api/v1/proposals` | Público, limitado por IP |
| GET | `/api/v1/admin/proposals` | Bearer token |
| POST | `/api/v1/admin/proposals/:id/accept` | Bearer token |
| POST | `/api/v1/admin/proposals/:id/reject` | Bearer token |
| POST | `/api/v1/admin/entries/:id/review` | Bearer token |

## Garantias

- A base rejeita `validated` sem referência de fonte.
- Contactos de proponentes não são devolvidos pela API pública.
- O token administrativo nunca deve estar no frontend.
- Propostas aceites criam entradas `proposed`; validação editorial é etapa separada.

> Atenção: a base PostgreSQL do plano gratuito Render expira em 30 dias. Migrar para um plano persistente antes da data de expiração mostrada no painel.
