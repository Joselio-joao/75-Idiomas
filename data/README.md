# Base de dados do 75 Idiomas

O GitHub é, nesta fase, a fonte central e versionada dos dados.

- `languages.json`: catálogo de idiomas e metadados de identificação.
- `dictionary.json`: entradas editoriais publicadas.
- Issues com o título `[75 Idiomas] Proposta linguística`: fila central de contribuições pendentes.

## Fluxo de uma contribuição

1. A aplicação abre uma Issue no repositório com os campos preenchidos.
2. A proposta fica registada no GitHub, com data, autor e histórico.
3. A equipa revê grafia, contexto, variante e fonte.
4. Só uma alteração revista e aprovada pode ser acrescentada a `dictionary.json`.
5. A validação automática verifica a integridade dos ficheiros antes da integração.

As propostas em Issues não são automaticamente traduções oficiais. A aplicação não contém token de escrita; o utilizador confirma a submissão no GitHub e precisa de uma conta GitHub para criar a Issue.

## Limites desta fase

O catálogo e o dicionário são públicos porque o repositório é público. As Issues também são públicas. Não submeter dados pessoais, informação sensível ou conteúdo confidencial. A API pública do GitHub tem limites de utilização e a leitura pode ficar temporariamente indisponível.
