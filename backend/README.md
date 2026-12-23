# Backend — 75 Idiomas

API Node.js 22 + PostgreSQL. A aplicação não tem contas de utilizadores finais, registo, login, sessões ou recuperação de palavra-passe. A revisão editorial é uma função administrativa separada, protegida por token exclusivamente no servidor.

## Desenvolvimento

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

## Variáveis de ambiente

- `DATABASE_URL`: URL PostgreSQL privada.
- `NODE_ENV=production`: activa verificações estritas de produção.
- `CORS_ORIGINS`: origens exactas autorizadas.
- `TRUST_PROXY=1`: configuração para o proxy Render.
- `PGSSLMODE=require`: exige TLS para PostgreSQL quando aplicável.
- `ADMIN_TOKEN`: token administrativo interno opcional. Nunca colocar no frontend, no repositório ou em mensagens.

## Dados linguísticos

- `data/languages.json` contém o catálogo e o estado de disponibilidade. Umbundu, Kimbundu, Kikongo e Cokwe estão disponíveis como catálogos com dados em revisão; Ngangela, Kwanyama, Nyaneka, Fiote, Luvale e Mbunda permanecem em preparação.
- `data/dictionary.json` contém entradas com pelo menos dois idiomas, fonte e estado editorial.
- `npm run seed` actualiza os idiomas e insere apenas entradas lexicais com IDs ainda inexistentes. Não substitui entradas existentes nem altera o estado editorial já guardado.
- A API marca línguas em preparação e bloqueia a pesquisa e a submissão de propostas para essas línguas.
- A pesquisa pública devolve apenas entradas com estado `validated` e referência de fonte. O estado `available` indica que existem dados no catálogo, não que já existam traduções confirmadas.
- Propostas e candidatos não são traduções confirmadas; exigem revisão linguística humana.

## Segurança HTTP e dados

- HTTPS obrigatório atrás do proxy Render; HSTS e cabeçalhos de segurança.
- CORS por allowlist exacta.
- JSON obrigatório, corpo limitado a 32 KiB e limites de pedidos.
- Validação no servidor e consultas SQL parametrizadas.
- Eventos de segurança sem guardar tokens ou palavras-passe.
- Não existem rotas públicas de conta, upload ou pagamento nesta versão.

## Operação

Executar migrações e seed apenas no ambiente pretendido, depois de confirmar a branch e a base de dados. O seed não faz deploy nem altera o código publicado. Não executar migrações ou comandos contra a base de produção sem autorização específica.

## Testes

`npm test` executa os testes da API. `npm run audit` verifica vulnerabilidades conhecidas nas dependências. Antes de produção, executar também testes com PostgreSQL real e validar a configuração do serviço.
