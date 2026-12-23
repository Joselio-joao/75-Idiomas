# Base de dados do 75 Idiomas

A base linguística é versionada no GitHub e importada para PostgreSQL pelo processo de seed.

- `languages.json`: catálogo de idiomas e metadados de identificação.
- `dictionary.json`: entradas lexicais com traduções, contexto, fonte e estado editorial.

## Primeiro lote lexical

`dictionary.json` contém 9 candidatos bilingues (Português–Cokwe, Português–Kimbundu, Português–Kikongo e Português–Umbundu), transcritos de uma publicação linguística identificada em cada entrada. Todos permanecem com estado `proposed`. A API e a cópia local só devem apresentar registos `validated` com fonte. A validação automática confirma a estrutura, não a exactidão linguística.

Fonte do lote inicial: *Revista Ipsis Verbis*, p. 88, reprodução digital: https://fliphtml5.com/izdbe/xmej/Revista_IPSIS_VERBIS/88/ . Antes da publicação, confirmar grafia, variante, classe gramatical, significado e contexto com falantes competentes.

## Regras de edição

1. Não marcar uma tradução como validada apenas porque aparece numa fonte.
2. Registar a fonte exacta em cada entrada.
3. Preservar variantes e diferenças de grafia.
4. Não inventar equivalências quando uma palavra não estiver documentada.
5. Registos propostos ou revistos não são apresentados como traduções confirmadas.

## Importação para PostgreSQL

Executar `cd backend && npm run seed`. O seed actualiza o catálogo de idiomas e insere apenas entradas lexicais ainda inexistentes. IDs já presentes na base de dados são preservados, para não substituir edições humanas. O processo é idempotente e não faz deploy.

## Limites

A base de dados do projecto não foi alterada directamente nesta etapa. A importação efectiva no Render depende da execução do seed no ambiente autorizado. O catálogo actual é um ponto de partida e não representa uma lista oficial completa de todas as línguas de Angola.
