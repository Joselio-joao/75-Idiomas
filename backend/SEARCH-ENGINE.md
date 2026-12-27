# Motor de pesquisa autónomo — 75 Línguas

Este módulo é um crawler e índice de pesquisa próprios. Não chama Google Tradutor, DeepL, Microsoft Translator, motores de busca externos nem APIs comerciais de tradução.

## Funcionamento

1. Um administrador fornece URLs públicas iniciais (sementes) à rota protegida de recolha.
2. O crawler visita páginas HTML/texto, respeita `robots.txt`, limita tamanho, páginas e profundidade, e só segue ligações do mesmo domínio.
3. O conteúdo é guardado no PostgreSQL do projeto.
4. A rota pública de pesquisa consulta exclusivamente esse índice local.
5. Resultados são páginas candidatas, não traduções automaticamente validadas. Não devem ser apresentados como tradução confirmada sem revisão linguística.

## Rotas

- `GET /api/v1/lexicon/search?q=...`: procura um termo em qualquer idioma registado e devolve todas as línguas presentes no mesmo registo lexical, incluindo candidatos em revisão.
- `GET /api/v1/search?q=...`: pesquisa o índice próprio de documentos públicos.
- `POST /api/v1/admin/search/crawl`: inicia recolha; requer `Authorization: Bearer <ADMIN_TOKEN>`. Corpo: `{"seeds":["https://exemplo.org/dicionario"],"maxPages":20,"maxDepth":1}`.

## Limites e segurança

- A recolha só ocorre quando um administrador fornece sementes; não existe descoberta mágica de toda a Internet.
- São aceites apenas HTTP/HTTPS; destinos localhost e endereços privados literais são rejeitados.
- Redirecionamentos para outro domínio são ignorados.
- O crawler respeita as regras de exclusão de `robots.txt`, limita cada resposta a 1 MB e tem timeout por pedido.
- O índice depende do PostgreSQL do próprio projeto. Depois de recolhido, o conteúdo fica pesquisável sem voltar ao site de origem.
- A disponibilidade da API e do PostgreSQL continua a depender da infraestrutura onde o projeto está alojado.

## Ligação da interface web

A interface lê o endereço da API no elemento `meta[name="75idiomas-api-base"]` do `index.html`. Define o atributo `content` com a origem HTTPS do serviço (sem `/api/v1` no final). Se ficar vazio, a pesquisa local continua funcional e a interface informa que a pesquisa online ainda não foi configurada. Os resultados do índice são mostrados separadamente e nunca são injectados no campo de tradução como se fossem traduções validadas.

## Próxima etapa operacional

Configurar `ADMIN_TOKEN` no serviço de backend, depois enviar uma lista de fontes linguísticas públicas cujos termos permitam recolha. O crawler não deve ser apontado indiscriminadamente para sites sem verificar permissões e qualidade linguística.

## Pesquisa lexical multilingue

A rota lexical procura a expressão em todos os campos linguísticos da base de dados. Quando encontra um registo, devolve em conjunto todas as traduções/variantes que esse registo contém, com o código e o nome de cada idioma. A interface também pesquisa a base linguística incluída no dispositivo, pelo que esta correspondência continua disponível offline. Apenas idiomas com conteúdo guardado no registo devolvem texto; o catálogo pode conter línguas em preparação sem vocabulário ainda disponível. O estado de validação acompanha cada resultado e candidatos não são apresentados como traduções confirmadas.
