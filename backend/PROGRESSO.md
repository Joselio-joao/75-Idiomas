# Progresso do backend

## Implementado no repositório
- [x] Esquema PostgreSQL para idiomas, aliases, entradas, traduções, revisões e propostas.
- [x] API de pesquisa limitada a traduções validadas com fonte.
- [x] Administração interna protegida por Bearer token, sem contas de utilizadores finais.
- [x] Seed do catálogo de idiomas.
- [x] Importação lexical idempotente: insere novos IDs sem substituir entradas existentes.
- [x] Corpus versionado com 340 candidatos lexicais, todos em estado `proposed`.
- [x] 116 candidatos Umbundu baseados em Sanders & Fay (1885).
- [x] 53 candidatos Kikongo/Kongo baseados em Bentley (1887).
- [x] 9 candidatos do lote inicial em Cokwe, Kimbundu, Kikongo e Umbundu.
- [x] 162 candidatos ASJP CC BY 4.0: 69 Cokwe e 93 Kimbundu, com atribuição e proveniência por registo.
- [x] Cada candidato inclui equivalentes inglês/português, forma original, variante e referência documental.

## Disponibilidade do catálogo
- [x] Disponíveis com dados em revisão: Umbundu (119), Kimbundu (95), Kikongo (55) e Cokwe (71).
- [x] Em preparação: Ngangela, Kwanyama, Nyaneka, Fiote, Luvale e Mbunda.
- [x] Selectores da interface desactivam as línguas em preparação.
- [x] API identifica e bloqueia pedidos de tradução e propostas para línguas em preparação.
- [x] O rótulo de disponibilidade não altera o estado editorial dos registos: todos continuam `proposed`.

## Validação pendente
- [ ] Revisão linguística humana de todas as entradas históricas e transcrições ASJP.
- [ ] Normalizar ortografia apenas após validação por falantes competentes.
- [ ] Confirmar grafias modernas, pronúncia, contexto e variantes regionais.
- [x] Mapear fontes bibliográficas de Kimbundu e Cokwe e documentar limites de reutilização em `data/PESQUISA-FONTES-KIMBUNDU-COKWE.md`.
- [x] Incorporar listas abertas ASJP v21 sob CC BY 4.0, preservando a atribuição e as fontes originais.
- [ ] Confirmar que a licença do conjunto cobre a reutilização pretendida de cada forma e resolver qualquer restrição específica das fontes originais.
- [ ] Procurar fontes reutilizáveis para as restantes línguas do catálogo.
- [ ] Executar seed e testes de integração SQL num PostgreSQL de teste/Render autorizado.
- [ ] Confirmar health check e CORS no serviço publicado.
- [ ] Testar instalação e armazenamento local em Safari/iOS e Android.

## Nota operacional
O seed não faz deploy nem altera o código publicado. Não executar migrações ou comandos contra a base de produção sem autorização específica. Os registos `proposed` não aparecem nos resultados públicos de tradução.
