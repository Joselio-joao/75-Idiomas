# Motor de pesquisa autónomo — 75 Línguas

Este módulo é um crawler e índice de pesquisa próprios. Não chama Google Tradutor, DeepL, Microsoft Translator, motores de busca externos nem APIs comerciais de tradução.

## Funcionamento

1. Um administrador fornece URLs públicas iniciais (sementes) à rota protegida de recolha.
2. O crawler visita páginas HTML/texto, respeita `robots.txt`, limita tamanho, páginas e profundidade, e só segue ligações do mesmo domínio.
3. O conteúdo é guardado no PostgreSQL do projeto.
4. A rota pública de pesquisa consulta exclusivamente esse índice local.
5. Resultados são páginas candidatas, não traduções automaticamente validadas. Não devem ser apresentados como tradução confirmada sem revisão linguística.

## Rotas

- `GET /api/v1/search?q=...`: pesquisa o índice próprio.
- `POST /api/v1/admin/search/crawl`: inicia recolha; requer `Authorization: Bearer <ADMIN_TOKEN>`. Corpo: `{"seeds":["https://exemplo.org/dicionario"],"maxPages":20,"maxDepth":1}`.

## Limites e segurança

- A recolha só ocorre quando um administrador fornece sementes; não existe descoberta mágica de toda a Internet.
- São aceites apenas HTTP/HTTPS; destinos localhost e endereços privados literais são rejeitados.
- Redirecionamentos para outro domínio são ignorados.
- O crawler respeita as regras de exclusão de `robots.txt`, limita cada resposta a 1 MB e tem timeout por pedido.
- O índice depende do PostgreSQL do próprio projeto. Depois de recolhido, o conteúdo fica pesquisável sem voltar ao site de origem.
- A disponibilidade da API e do PostgreSQL continua a depender da infraestrutura onde o projeto está alojado.

## Próxima etapa operacional

Configurar `ADMIN_TOKEN` no serviço de backend, depois enviar uma lista de fontes linguísticas públicas cujos termos permitam recolha. O crawler não deve ser apontado indiscriminadamente para sites sem verificar permissões e qualidade linguística.
