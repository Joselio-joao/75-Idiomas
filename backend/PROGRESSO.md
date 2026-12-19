# Progresso do backend

## Implementado
- [x] Esquema PostgreSQL para idiomas, aliases, entradas, traduções, revisões e propostas.
- [x] API pública e rotas administrativas protegidas por Bearer token.
- [x] Seed a partir de data/languages.json e data/dictionary.json.
- [x] Nove testes da API com repositório em memória.
- [x] Integração do frontend com catálogo, pesquisa e propostas via API.

## Validação pendente
- [ ] Executar migrações e seed no PostgreSQL Render.
- [ ] Executar teste de integração SQL contra PostgreSQL real.
- [ ] Confirmar health check e CORS no serviço publicado.
- [ ] Criar fluxo administrativo com gestão segura de credenciais.
- [ ] Exportar entradas validadas para o dicionário versionado.
- [ ] Pesquisa por prefixo, variantes e áudio.
