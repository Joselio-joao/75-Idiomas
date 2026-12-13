# Modelo de dados linguísticos

Este documento define o formato inicial da base de dados do 75 Idiomas.

## Catálogo — `data/languages.json`

Cada idioma é um objecto com:

| Campo | Finalidade |
|---|---|
| `code` | Identificador estável usado internamente pela aplicação. |
| `name` | Nome apresentado na interface. |
| `group` | `base` para português/inglês/francês ou `national` para o catálogo angolano. |
| `aliases` | Outras designações e grafias conhecidas, ainda sujeitas a validação. |
| `identifierType` | Distingue códigos ISO confirmados de identificadores internos. |
| `iso639` | Código normalizado, apenas quando documentalmente confirmado. |
| `validationStatus` | Estado de validação do registo. |
| `validationLabel` | Rótulo curto para a interface. |
| `scope` | Âmbito territorial do registo. |

Os registos nacionais actuais são candidatos de trabalho, não uma lista oficial completa. Não converter identificadores internos em códigos ISO por suposição.

## Dicionário — `data/dictionary.json`

Cada entrada futura deverá seguir esta estrutura:

```json
{
  "id": "identificador-unico",
  "translations": {
    "pt": "texto de origem",
    "umbundu": "texto na língua de destino"
  },
  "context": "contexto de utilização",
  "variant": null,
  "source": {
    "type": "community-review",
    "reference": "referência verificável"
  },
  "status": "proposed",
  "review": {
    "reviewedBy": [],
    "reviewedAt": null,
    "notes": ""
  }
}
```

## Estados

- `proposed`: submetido, ainda não revisto.
- `reviewed`: revisto, mas ainda sem validação editorial final.
- `validated`: validado segundo o processo editorial do projecto.

As propostas submetidas pela aplicação são registadas como Issues públicas no repositório GitHub. As Issues formam a fila central de revisão; não são automaticamente entradas do dicionário nem traduções validadas. O dicionário publicado continua em `data/dictionary.json`, com histórico de versões no Git. A aplicação não guarda tokens de escrita.

## Regras editoriais

1. Não publicar traduções sem fonte e revisão.
2. Guardar contexto, variantes e diferenças de grafia.
3. Não tratar automaticamente duas designações como línguas distintas ou como sinónimos.
4. Documentar a proveniência e as alterações dos registos.
5. Quando houver divergência entre falantes ou fontes, conservar a nota de divergência em vez de a apagar.
