# Base de dados do 75 Idiomas

A base linguística é versionada no GitHub e importada para PostgreSQL pelo processo de seed.

- `languages.json`: catálogo de idiomas e metadados de identificação.
- `dictionary.json`: entradas lexicais com equivalentes em português e inglês, forma na língua nacional, contexto, variante, fonte e estado editorial.

## Disponibilidade do catálogo

- **Disponíveis com dados em revisão:** Umbundu (119), Kimbundu (95), Kikongo (55) e Cokwe (71).
- **Em preparação:** Ngangela, Kwanyama, Nyaneka, Fiote, Luvale e Mbunda.

O estado `available` indica que existem registos no corpus e que a língua pode ser escolhida na interface. Não significa que as traduções estejam confirmadas: os 340 registos permanecem `proposed` e não são devolvidos pela pesquisa pública até validação. As línguas em preparação ficam desactivadas nos selectores e são bloqueadas também pela API.

## Corpus histórico inicial

O dicionário contém agora 340 candidatos lexicais, todos com estado `proposed`:
- 119 candidatos de Umbundu, incluindo 116 a partir da secção English–Umbundu de Sanders e Fay (1885), que descreve vocabulário usado em Bailundo, Bié e regiões vizinhas.
- 55 candidatos de Kikongo/Kongo, incluindo 53 a partir da secção English–Kongo de W. Holman Bentley (1887), referente à variedade descrita para São Salvador/Mbanza Kongo.
- 9 candidatos do lote documental inicial, distribuídos por Cokwe, Kimbundu, Kikongo e Umbundu.
- 162 candidatos adicionais a partir do ASJP Database v21, conjunto de dados com licença CC BY 4.0: 69 Cokwe e 93 Kimbundu, preservando as listas e referências de origem.

As duas obras históricas estão disponíveis em colecções digitais institucionais. A Library of Congress indica que o vocabulário Umbundu de 1885 está em domínio público e é livre para reutilização nos EUA; para a obra Kongo de 1887, a Library of Congress informa que não conhece restrições de direitos e que os materiais da colecção podem ser reutilizados. As referências são mantidas nas entradas:
- Sanders & Fay (1885): https://www.loc.gov/item/44038083/ e https://archive.org/details/vocabularyofumbu00sand
- Bentley (1887): https://www.loc.gov/item/44017616/ e https://archive.org/details/dictionarygramma00bent

## Conjunto aberto ASJP (CC BY 4.0)

Foram adicionados 162 candidatos lexicais do ASJP Database v21 (2025), distribuído sob Creative Commons Attribution 4.0 International. As formas são mantidas como transcrições simplificadas do conjunto ASJP; não devem ser tratadas como ortografia oficial sem validação. Foram preservadas a atribuição do conjunto, a referência original, o identificador da lista e o identificador da forma em cada registo.

- Conjunto e licença: https://github.com/lexibank/asjp/tree/v21 e https://creativecommons.org/licenses/by/4.0/
- Versão arquivada: https://doi.org/10.5281/zenodo.16736409
- Cokwe: lista ASJP baseada em Martins (1990) e lista adicional identificada pelo recurso lexical do AfricaMuseum.
- Kimbundu: lista associada ao dialecto Omumbuim/Gabela-Amboim (Maia, 1964) e lista histórica de Koelle (1854).

## Limites e revisão linguística

Estas entradas são candidatos históricos, não traduções modernas confirmadas. As glosas portuguesas foram preparadas a partir dos equivalentes ingleses das obras; a grafia pode reflectir ortografia antiga, OCR ou uma variedade regional. Todas permanecem fora dos resultados públicos até revisão.

Antes de validar cada entrada, confirmar:
1. grafia e pronúncia actuais;
2. classe gramatical e forma de citação;
3. sentido exacto e exemplos de uso;
4. região/variante e diferenças face a outras variedades;
5. equivalência em português sem depender apenas da tradução inglesa intermédia.

Não misturar automaticamente a variedade histórica de São Salvador com todas as variedades de Kikongo faladas em Angola. O mesmo cuidado aplica-se às formas históricas de Umbundu.

## Regras de edição

1. Não marcar uma tradução como validada apenas porque aparece numa fonte histórica.
2. Registar a fonte exacta em cada entrada.
3. Preservar variantes e diferenças de grafia.
4. Não inventar equivalências quando uma palavra não estiver documentada.
5. Não converter transcrições ASJP em grafias correntes sem validação linguística.
6. Registos propostos ou revistos não são apresentados como traduções confirmadas.
7. Usar fontes com direitos de reutilização claros ou obter autorização antes de incorporar obras modernas.

## Importação para PostgreSQL

Executar `cd backend && npm run seed`. O seed actualiza o catálogo de idiomas e insere apenas entradas lexicais ainda inexistentes. IDs já presentes na base de dados são preservados, para não substituir edições humanas. O processo é idempotente e não faz deploy.

## Próximas fontes

- Kimbundu: foram identificados o vocabulário de Warmenhoven (1975–1976/1994) e o dicionário de António da Silva Maia (1964); direitos de reutilização ainda não confirmados.
- Cokwe: foi identificado o dicionário Cokwe–Português de Adriano C. Barbosa (1989), além de pistas bibliográficas de 1962 e 1987–1990; direitos de reutilização ainda não confirmados.
- Levantamento detalhado e decisões editoriais: `data/PESQUISA-FONTES-KIMBUNDU-COKWE.md`.
- Nyaneka, Ngangela, Kwanyama, Luvale, Mbunda e Fiote: procurar fontes institucionais, materiais comunitários com autorização e corpora abertos.

A base actual não representa uma lista oficial completa nem um retrato exaustivo das línguas de Angola.
