# Progresso do backend

## Implementado no repositório
- [x] Esquema PostgreSQL para idiomas, aliases, entradas, traduções, revisões e propostas.
- [x] API de pesquisa limitada a traduções validadas com fonte.
- [x] Administração interna protegida por Bearer token, sem contas de utilizadores finais.
- [x] Seed do catálogo de idiomas.
- [x] Importação lexical idempotente: insere novos IDs sem substituir entradas existentes.
- [x] Primeiro lote versionado com 8 candidatos lexicais e referência por entrada.
- [x] Testes da API com repositório em memória.

## Validação pendente
- [ ] Executar migrações e seed no PostgreSQL Render.
- [ ] Executar teste de integração SQL contra PostgreSQL real.
- [ ] Confirmar health check e CORS no serviço publicado.
- [ ] Rever linguisticamente os 8 candidatos com falantes competentes.
- [ ] Reunir fontes licenciadas/redistribuíveis para aumentar o corpus.
- [ ] Exportar apenas entradas aprovadas para o dicionário publicado.
- [ ] Pesquisa por prefixo, variantes e áudio.
