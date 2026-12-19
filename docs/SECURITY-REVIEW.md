# Revisão de segurança — 75 Idiomas

Estado desta revisão: implementação preparada em branch isolada; não representa ainda uma certificação nem uma validação em produção.

## Controlos implementados

| Área | Resultado |
|---|---|
| Contas de utilizador | Não existem contas públicas, registo, login, sessões ou recuperação de palavra-passe |
| Credenciais de utilizador | Não são recolhidas nem armazenadas |
| Identidade local | Identificador aleatório por instalação, guardado no dispositivo; não identifica uma pessoa nem cria uma conta |
| Administração | Rotas de revisão protegidas por token de operador no servidor; não existe autenticação de utilizadores finais |
| Administração | Role admin obrigatório; token Bearer legado desactivado por padrão |
| Banco de dados | PostgreSQL; consultas parametrizadas; tabelas de utilizadores, sessões e auditoria; TLS com validação de certificado no serviço e nas migrações |
| HTTPS | Redireccionamento para HTTPS atrás do proxy Render e HSTS em produção |
| CORS | Lista exacta de origens permitidas e credenciais apenas para essas origens |
| Validação | JSON obrigatório, corpo limitado, validação no servidor e limites de campos |
| XSS | Interface usa textContent e criação de nós; não foram encontrados sinks directos innerHTML/eval no app.js revisto |
| Rate limiting | Limite geral, propostas e pesquisa de tradução (30 pedidos por minuto por IP); sem endpoints de login ou registo |
| Monitorização | Eventos operacionais e de segurança; consulta restrita ao operador administrativo |
| Cabeçalhos | CSP, nosniff, frame deny, Referrer-Policy e Permissions-Policy |
| Segredos | Gitleaks configurado para varrer o histórico Git completo |
| Dependências | npm audit no CI e Dependabot semanal |

## Resultados automatizados

Os resultados dos workflows são publicados no Pull Request associado. A auditoria de dependências executa `npm audit --omit=dev`; os testes cobrem API pública, validação, rate limiting, propostas e autorização administrativa. A aplicação não recolhe emails nem palavras-passe de utilizadores finais.

O histórico contém uma correspondência Gitleaks revista como falso positivo: `75idiomas-proposals-v1`, uma antiga chave de namespace do localStorage, sem função de credencial. A excepção está limitada a essa cadeia exacta.

## Configuração ainda necessária no Render

- Definir `ADMIN_TOKEN` apenas se for necessário operar as rotas privadas de revisão linguística. Este token é exclusivo da equipa e nunca é entregue à aplicação pública.
- Confirmar que o serviço Render usa a branch `main` após a integração.
- `PGSSLMODE=require` está declarado no blueprint; confirmar no primeiro arranque que o certificado TLS do PostgreSQL é validado sem erros.
- Confirmar a execução das migrações e testar as operações com PostgreSQL real.
- Testar a instalação PWA e o armazenamento local em Safari/iOS e browsers Android. O identificador local não é uma conta e pode ser perdido se os dados da aplicação forem apagados.

## Limitações conhecidas

- O limitador de pedidos é em memória por instância. Para várias instâncias, substituir por armazenamento partilhado.\n- O endpoint de tradução aplica 30 pesquisas por minuto por IP, valida idiomas diferentes e limita o texto a 500 caracteres; este limite também depende de armazenamento partilhado quando houver várias instâncias.
- Não há endpoints de upload nem de pagamento; continuam indisponíveis.
- Não foi possível verificar a configuração real de segredos, TLS, backups, permissões ou firewall no painel Render a partir do repositório.
- Nenhum segredo foi revogado: a correspondência histórica examinada era um identificador público de armazenamento local, não uma chave. Se surgirem outros resultados, devem ser confirmados e revogados no fornecedor correspondente.
- Não foi executado deploy nem merge nesta revisão.
