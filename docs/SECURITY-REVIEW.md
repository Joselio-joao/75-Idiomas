# Revisão de segurança — 75 Idiomas

Estado desta revisão: implementação preparada em branch isolada; não representa ainda uma certificação nem uma validação em produção.

## Controlos implementados

| Área | Resultado |
|---|---|
| Autenticação | Registo, login, sessão, logout e recuperação por token de uso único |
| Palavras-passe | scrypt com salt individual; nunca armazenar palavras-passe em texto simples |
| Sessões | Token aleatório, hash na base de dados, cookie HttpOnly/Secure e expiração de 7 dias |
| CSRF | Cookie CSRF + cabeçalho verificado em operações autenticadas |
| Administração | Role admin obrigatório; token Bearer legado desactivado por padrão |
| Banco de dados | PostgreSQL; consultas parametrizadas; tabelas de utilizadores, sessões e auditoria; TLS com validação de certificado no serviço e nas migrações |
| HTTPS | Redireccionamento para HTTPS atrás do proxy Render e HSTS em produção |
| CORS | Lista exacta de origens permitidas e credenciais apenas para essas origens |
| Validação | JSON obrigatório, corpo limitado, validação no servidor e limites de campos |
| XSS | Interface usa textContent e criação de nós; não foram encontrados sinks directos innerHTML/eval no app.js revisto |
| Rate limiting | Limite geral e limites específicos para login, registo, recuperação e propostas; pesquisa de tradução limitada a 30 pedidos por minuto por IP |
| Monitorização | Eventos de login, falhas, registo, logout e redefinição; consulta restrita a administradores |
| Cabeçalhos | CSP, nosniff, frame deny, Referrer-Policy e Permissions-Policy |
| Segredos | Gitleaks configurado para varrer o histórico Git completo |
| Dependências | npm audit no CI e Dependabot semanal |

## Resultados automatizados

Os resultados dos workflows são publicados no Pull Request associado. A auditoria de dependências executa `npm audit --omit=dev`; os testes cobrem API, hash, autenticação, sessões, CSRF, recuperação e autorização administrativa.

O histórico contém uma correspondência Gitleaks revista como falso positivo: `75idiomas-proposals-v1`, uma antiga chave de namespace do localStorage, sem função de credencial. A excepção está limitada a essa cadeia exacta.

## Configuração ainda necessária no Render

- Definir `ADMIN_EMAIL` e `ADMIN_PASSWORD` para criar a conta administrativa inicial.
- Definir `RESEND_API_KEY`, `EMAIL_FROM` e `PUBLIC_APP_URL` para envio real dos links de recuperação.
- Confirmar que o serviço Render usa a branch `main` após a integração.
- `PGSSLMODE=require` está declarado no blueprint; confirmar no primeiro arranque que o certificado TLS do PostgreSQL é validado sem erros.
- Confirmar a execução das migrações e testar as operações com PostgreSQL real.
- Testar sessões em Safari/iOS e browsers Android; a origem GitHub Pages e a API Render são sites diferentes, pelo que o comportamento de cookies de terceiros deve ser validado. Um domínio próprio da API sob o mesmo site é preferível.

## Limitações conhecidas

- O limitador de pedidos é em memória por instância. Para várias instâncias, substituir por armazenamento partilhado.\n- O endpoint de tradução aplica 30 pesquisas por minuto por IP, valida idiomas diferentes e limita o texto a 500 caracteres; este limite também depende de armazenamento partilhado quando houver várias instâncias.
- Não há endpoints de upload nem de pagamento; continuam indisponíveis.
- A recuperação de palavra-passe não envia email até o serviço Resend e as variáveis correspondentes estarem configurados.
- Não foi possível verificar a configuração real de segredos, TLS, backups, permissões ou firewall no painel Render a partir do repositório.
- Nenhum segredo foi revogado: a correspondência histórica examinada era um identificador público de armazenamento local, não uma chave. Se surgirem outros resultados, devem ser confirmados e revogados no fornecedor correspondente.
- Não foi executado deploy nem merge nesta revisão.
