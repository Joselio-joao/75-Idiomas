# 75 Idiomas

**Uma independência, muitas línguas, uma identidade.**

O 75 Idiomas é um projecto digital dedicado exclusivamente às línguas de Angola. O número 75 homenageia 1975, ano da proclamação da Independência Nacional, a 11 de Novembro.

## 1. Objectivo

Construir uma plataforma para documentar, pesquisar e futuramente apoiar a tradução entre:

- **Idiomas de partida:** português, inglês e francês.
- **Idiomas de destino:** línguas nacionais de Angola, com nomes, variedades e grafias documentados de forma responsável. Nesta fase, Umbundu, Kimbundu, Kikongo e Cokwe estão disponíveis no catálogo com dados em revisão; Ngangela, Kwanyama, Nyaneka, Fiote, Luvale e Mbunda permanecem em preparação.

O nome do projecto não representa uma contagem oficial de línguas. O catálogo actual é provisório e não deve ser interpretado como inventário linguístico completo.

## 2. Princípios do produto

1. **Angola como âmbito exclusivo.** Não incluir línguas de outros países como catálogo-alvo.
2. **Dados antes de promessas.** A aplicação só apresenta traduções que existam na base de dados.
3. **Validação humana.** Propostas não são traduções validadas. A publicação exige revisão por pessoas competentes e registo de fonte.
4. **Transparência linguística.** Distinguir língua, variedade, nome alternativo, grafia e código interno. Não inventar códigos ISO.
5. **Respeito pelas comunidades.** Registar contexto, variante, região e fonte quando essa informação for confirmada.
6. **Acessibilidade e baixo consumo.** Interface responsiva, sem frameworks e sem dependências obrigatórias de terceiros.

## 3. Experiência da aplicação

A navegação principal contém cinco áreas:

- **Início:** apresentação, acesso rápido e princípios de qualidade.
- **Traduzir:** pesquisa exacta entre idiomas seleccionados.
- **Idiomas:** catálogo pesquisável das línguas nacionais em documentação.
- **Contribuir:** formulário ligado à fila pública de propostas no GitHub.
- **Projeto:** missão, origem do nome e etapas de desenvolvimento.

Em ecrãs pequenos, a navegação usa uma barra inferior flutuante de três destinos: Traduzir, Idiomas e Contribuir. Mantém ícones SVG, estado activo, foco acessível e respeito pela área segura do dispositivo. Em ecrãs maiores, mantém-se a navegação lateral. A estrutura modular e a separação entre interface, dados e lógica inspiram-se no EarthTrend AI.

## 4. Arquitectura actual

Tecnologias: HTML5, CSS3 e JavaScript puro.

```text
75-Idiomas/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── data/
│   ├── languages.json
│   └── dictionary.json
├── docs/
│   └── DATA-MODEL.md
├── scripts/
│   └── validate-data.mjs
└── .github/
    └── workflows/
        └── quality.yml
```

### Dados

- `data/languages.json`: catálogo e metadados dos idiomas, incluindo `availabilityStatus` (`available` ou `preparing`) e quantidade de registos lexicais.
- `data/dictionary.json`: registos de tradução.
- Os identificadores das línguas nacionais são internos até existir confirmação documental de um código normalizado.

### Propostas

O GitHub funciona como base de dados inicial: `languages.json` e `dictionary.json` são os registos centrais versionados; cada proposta enviada pela aplicação abre uma Issue pública no repositório. A aplicação consulta a API pública do GitHub para mostrar as propostas mais recentes. A submissão final é confirmada no GitHub pelo utilizador; não existe token privado no navegador. Como o repositório é público, as Issues e os dados versionados podem ser vistos e reutilizados por terceiros. As propostas permanecem pendentes até revisão humana.

## 5. Qualidade e segurança dos dados

- Não preencher lacunas com traduções inventadas.
- Cada entrada publicada deve indicar idioma, texto, contexto, variante quando aplicável, fonte e estado de revisão.
- Distinguir estados `proposed`, `reviewed` e `validated`.
- Registar alterações de grafia e variantes sem apagar a forma anteriormente documentada.
- Rever o inventário com documentação linguística e participação de falantes.

## 6. Executar localmente

Como a aplicação carrega ficheiros JSON com `fetch`, deve ser aberta através de um servidor local, e não directamente por `file://`.

Com Python instalado:

```bash
python -m http.server 8000
```

Depois abrir `http://localhost:8000`.

## 7. Validação

Executar:

```bash
node scripts/validate-data.mjs
```

O validador verifica a estrutura JSON, identificadores duplicados, idiomas de referência e integridade básica das entradas do dicionário.

## 8. Roteiro

1. Estrutura funcional, navegação e modelo de dados.
2. Inventário linguístico documentado e revisto.
3. Dicionário inicial com entradas verificadas.
4. Evoluir o fluxo de revisão e, quando necessário, migrar para uma API e PostgreSQL para contas e dados privados.
5. Áudio, pronúncia, pesquisa avançada e ferramentas de aprendizagem.

## Estado actual

A aplicação é uma fundação funcional de front-end. Quatro línguas nacionais têm registos lexicais no catálogo, mas todos permanecem em revisão (`proposed`); a pesquisa pública só apresenta traduções com estado `validated` e fonte. As outras seis línguas nacionais estão marcadas como `preparing` e não podem ser seleccionadas para tradução nem receber propostas nesta fase.


## 12. Backend próprio e funcionamento independente

O backend oficial é mantido pelo projecto 75 Línguas e usa Node.js e PostgreSQL. O motor de tradução não chama serviços externos de tradução: consulta apenas os registos linguísticos do próprio projecto. A pesquisa documental online é um módulo separado e não substitui traduções validadas.

A aplicação web inclui uma base linguística distribuída com os ficheiros estáticos e uma cache PWA. Assim, a consulta local continua disponível sem ligação à Internet; o backend é usado para sincronização de dados, propostas, revisão e pesquisa no índice próprio quando existe ligação. A disponibilidade offline depende dos dados que já foram instalados ou guardados no dispositivo.

O serviço de produção deve acompanhar a branch `main`. As migrações PostgreSQL usam a mesma configuração TLS da ligação da aplicação para evitar falhas de arranque no Render.

## 9. Termos, privacidade e cookies

A aplicação inclui páginas informativas de Termos e Condições, Privacidade e Política de Cookies. Nesta versão não existem cookies de publicidade, análise ou rastreamento. O aviso de cookies guarda apenas a preferência de fecho em localStorage; as propostas linguísticas são registadas como Issues públicas no GitHub. Estas páginas descrevem o comportamento técnico actual e devem ser revistas juridicamente antes de uma utilização institucional ou comercial.

## 10. Revisão e publicação de propostas

O procedimento de revisão humana e publicação assistida do dicionário está documentado em [docs/REVIEW-WORKFLOW.md](docs/REVIEW-WORKFLOW.md). A publicação gera um pull request; não altera directamente a versão principal nem faz deploy.

## 11. Verificações automáticas

Antes de integrar alterações, executar com Node.js 22:

```bash
node scripts/validate-data.mjs
node --check js/app.js
node --test scripts/test-quality.mjs
```

O GitHub Actions executa as mesmas verificações em pull requests para `main`. Os testes verificam a integridade do catálogo e do dicionário, colisões de nomes/aliases, estados de revisão, referências de origem e destinos da navegação. Uma tradução só é apresentada pelo tradutor quando está marcada como `validated` e tem uma referência de fonte.
