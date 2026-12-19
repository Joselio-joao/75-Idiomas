# Backend — 75 Idiomas

API Node.js 22 + PostgreSQL. O serviço mantém a revisão humana das propostas e oferece autenticação de contas, sessões e recuperação de palavra-passe.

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

- `DATABASE_URL`: URL PostgreSQL privada do Render.
- `NODE_ENV=production`: activa as verificações estritas de produção.
- `CORS_ORIGINS`: lista exacta de origens autorizadas, separadas por vírgula.
- `TRUST_PROXY=1`: obrigatório no Render para reconhecer HTTPS e IP encaminhado.
- `ADMIN_EMAIL` e `ADMIN_PASSWORD`: criam/promovem a conta administrativa no arranque. A palavra-passe deve ter 12–128 caracteres, maiúsculas, minúsculas e números.
- `RESEND_API_KEY`, `EMAIL_FROM`, `PUBLIC_APP_URL`: necessários para enviar links de recuperação. O token expira em 30 minutos e é de utilização única.

Não guardar segredos no repositório, no frontend, em issues ou em logs. Configurar os valores no painel Render.

## Autenticação

| Método | Rota | Acesso |
|---|---|---|
| POST | `/api/v1/auth/register` | Público, limitado por IP |
| POST | `/api/v1/auth/login` | Público, limitado por IP |
| GET | `/api/v1/auth/me` | Sessão |
| POST | `/api/v1/auth/logout` | Sessão + CSRF |
| POST | `/api/v1/auth/password/forgot` | Público, limitado por IP |
| POST | `/api/v1/auth/password/reset` | Token de utilização única |
| GET | `/api/v1/admin/proposals` | Conta com role admin |
| POST | `/api/v1/admin/*` | Conta admin + CSRF |

Palavras-passe são armazenadas com scrypt e salt individual. As sessões usam tokens aleatórios, guardados na base apenas como hashes, cookies HttpOnly/Secure e protecção CSRF. A redefinição invalida as sessões existentes. A conta inicial de administração é configurada por variáveis de ambiente.

## Segurança HTTP e dados

- HTTPS obrigatório atrás do proxy Render; HSTS, CSP restritiva, X-Frame-Options, Referrer-Policy, Permissions-Policy e nosniff.
- CORS por allowlist exacta, com credenciais apenas para origens autorizadas.
- JSON obrigatório, corpo limitado a 32 KiB, timeout de pedidos e rate limit geral e por operação.
- Validação no servidor; consultas SQL parametrizadas.
- Eventos de segurança registados sem guardar palavras-passe ou tokens.
- Não existe endpoint de upload nem de pagamento nesta versão; essas superfícies não são abertas sem requisitos e validação próprios.

## Operação no Render

Configurar os segredos em Environment. Para activar a recuperação de palavra-passe, configurar Resend e a URL pública. Confirmar que o serviço usa a branch aprovada e que as migrações foram executadas antes de iniciar a versão nova.

O administrador deve ser criado com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Não usar `ADMIN_TOKEN` no frontend. Tokens Bearer antigos estão desactivados por padrão.

## Testes

`npm test` executa testes de API e autenticação. `npm run audit` verifica vulnerabilidades conhecidas nas dependências instaladas. Antes de produção, executar também testes com PostgreSQL real e validar os segredos e a configuração no painel Render.
