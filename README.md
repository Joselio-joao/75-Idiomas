# 75 Idiomas

Plataforma web para construir uma base de dados linguística própria e apoiar a tradução entre português, inglês, francês e línguas nacionais de Angola.

## Estado inicial

- Interface em HTML, CSS e JavaScript puro.
- Catálogo inicial de línguas nacionais angolanas, com variantes e nomes alternativos documentados.
- Base de dados JSON versionada no próprio repositório.
- Pesquisa de traduções apenas quando existe um registo; o sistema não inventa traduções.
- Formulário de proposta de tradução, guardado localmente no navegador nesta primeira versão.

## Executar

Abra `index.html` num navegador ou publique a raiz do repositório com GitHub Pages.

## Estrutura

- `index.html`: aplicação.
- `css/styles.css`: estilos.
- `js/app.js`: pesquisa, seleção de idiomas e propostas locais.
- `data/languages.json`: catálogo de idiomas.
- `data/dictionary.json`: entradas validadas da base de dados.

## Qualidade dos dados

As traduções para línguas nacionais devem ser revistas por falantes competentes antes de serem publicadas como validadas. Propostas submetidas nesta versão ficam apenas no armazenamento local do dispositivo e não são partilhadas com outros utilizadores.

## Limitação técnica da versão estática

HTML, CSS e JavaScript sem servidor não oferecem uma base de dados central partilhada. O ficheiro JSON é a base de dados inicial versionada; uma próxima etapa poderá adicionar API e PostgreSQL para contas, moderação e sincronização de contribuições.
