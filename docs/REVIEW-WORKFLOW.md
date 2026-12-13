# Fluxo de revisão e publicação de propostas

## Princípio

Uma Issue é apenas uma proposta pública. Não é uma tradução aprovada e nunca entra directamente no dicionário. A revisão linguística deve confirmar a grafia, o significado, a variante, o contexto e a fonte com pessoas competentes.

## Consultar propostas

1. Abre [as propostas no GitHub](https://github.com/Joselio-joao/75-Idiomas/issues).
2. Confirma a palavra, os idiomas, o contexto e a fonte apresentada.
3. Solicita esclarecimentos ao autor, se necessário. Não publiques dados pessoais.
4. Só prepara uma entrada quando a proposta estiver linguisticamente confirmada.

## Preparar publicação sem editar o ficheiro manualmente

Um mantenedor com permissão de escrita no repositório pode usar o fluxo **Actions → Publish reviewed dictionary entry → Run workflow**.

- **Issue number:** número da Issue de origem.
- **Entry JSON:** objecto JSON completo, por exemplo:

```json
{
  "id": "exemplo-001",
  "translations": {
    "pt": "exemplo",
    "umbundu": "forma confirmada"
  },
  "context": "Contexto de uso confirmado.",
  "variant": "Variante, se aplicável.",
  "source": {
    "reference": "Referência documental ou registo de validação verificável"
  },
  "status": "validated"
}
```

O fluxo rejeita JSON inválido, IDs repetidos, idiomas ausentes do catálogo, traduções vazias, estado diferente de `validated` ou ausência de referência de fonte. Depois executa os testes e abre um pull request que altera apenas `data/dictionary.json`.

## Publicação final

A entrada só fica disponível no site depois de um mantenedor rever o PR e o integrar em `main`. O fluxo não faz merge nem deploy. A Issue de origem deve ser ligada ao PR para manter o histórico.

## Segurança e limites

- Não existe token de escrita no JavaScript público nem no navegador.
- Só pessoas com permissão de escrita conseguem executar o fluxo manual.
- O fluxo usa o token temporário do GitHub Actions com permissões limitadas a conteúdos e pull requests.
- Não introduzas informação pessoal, privada ou confidencial nas Issues.
- A validação automática verifica a estrutura dos dados; não substitui a validação linguística humana.
