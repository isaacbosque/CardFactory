# Card Factory (Forja de Cartas)

Aplicação local que monta cartas de cardgame em PNG transparente. Você fornece os dados (JSON), as artes, as molduras e as fontes; o app compõe cada carta nas versões **Normal** e **Full Art**, uma a uma ou em lote.

Roda no navegador, com um pequeno servidor Node.js que lê e grava os arquivos nas pastas do projeto. Não tem dependências externas nem etapa de build.

## Sumário

1. [Como iniciar](#como-iniciar)
2. [Onde colocar cada coisa](#onde-colocar-cada-coisa)
3. [Primeiro uso, passo a passo](#primeiro-uso-passo-a-passo)
4. [Dados das cartas (JSON)](#dados-das-cartas-json)
5. [Artes](#artes)
6. [Templates (molduras)](#templates-molduras)
7. [Fontes](#fontes)
8. [A interface](#a-interface)
9. [Layout e presets](#layout-e-presets)
10. [Exportação e geração em lote](#exportação-e-geração-em-lote)
11. [Cuidados e limitações](#cuidados-e-limitações)
12. [Problemas comuns](#problemas-comuns)
13. [Para desenvolvedores](#para-desenvolvedores)

## Como iniciar

Requisito: **Node.js 16 ou superior**. Não é preciso rodar `npm install`.

| Sistema | Como rodar |
| --- | --- |
| Windows | Dois cliques em `iniciar.bat` |
| Linux / macOS | `./iniciar.sh` |
| Qualquer um | `node server.js` ou `npm start` |

Abra `http://localhost:3000` (os atalhos `.bat` e `.sh` tentam abrir sozinhos). Para encerrar, use `Ctrl+C` no terminal.

Para mudar a porta: `PORT=4000 node server.js` (no PowerShell: `$env:PORT=4000; node server.js`). Os atalhos continuam abrindo a porta 3000, então abra o novo endereço manualmente.

Por padrão o servidor só aceita conexões do próprio computador (`127.0.0.1`). A variável `HOST` muda isso, mas o app não tem autenticação: não o exponha em redes que você não controla.

## Onde colocar cada coisa

```text
forja-de-cartas/
├── input/                  ← VOCÊ coloca arquivos aqui
│   ├── data/               → JSON das cartas
│   ├── artes/              → artes limpas (.png .jpg .jpeg .webp)
│   ├── templates/
│   │   ├── normal/         → molduras PNG transparentes, versão Normal
│   │   └── fullart/        → molduras PNG transparentes, versão Full Art
│   └── fontes/             → .ttf .otf .woff .woff2
├── output/                 ← o APP grava aqui
│   ├── normal/             → cartas prontas (Normal)
│   └── fullart/            → cartas prontas (Full Art)
├── presets/                → layouts salvos (.json)
├── public/                 → código da interface
├── server.js               → servidor e API de arquivos
├── iniciar.bat / iniciar.sh
└── package.json
```

Se você adicionar arquivos com o app aberto, vá em **Templates & Fontes → Reescanear pastas**.

## Primeiro uso, passo a passo

1. Coloque o JSON das cartas em `input/data/`. Já existe um `cartas_exemplo.json` para testar.
2. Coloque ao menos uma moldura em `input/templates/normal/` (e em `fullart/`, se for usar).
3. Coloque as artes em `input/artes/`, com o ID da carta no nome.
4. Opcional: coloque fontes em `input/fontes/`.
5. Inicie o servidor e abra o app.
6. Selecione uma carta e ajuste as caixas de texto e da arte sobre o preview.
7. Salve o layout como preset.
8. Clique em **Verificar (sem gerar)** e depois em **Gerar TODAS as cartas**.

O projeto não vem com artes, molduras nem fontes; essas pastas começam vazias.

## Dados das cartas (JSON)

### Formatos aceitos

- Lote: `{ "cartas": [ ... ] }` (ou `"cards"`)
- Lista: `[ {...}, {...} ]`
- Uma única carta: `{ ... }`

Ao abrir, o app carrega um arquivo terminado em `cartas.json` (por exemplo, `Cartas.json`). Se não houver, carrega o primeiro da lista. Também dá para importar um arquivo ou colar o JSON pela interface.

### Exemplo

```json
{
  "cartas": [
    {
      "id_interno": "CV-CR-001",
      "nome": "Esporão de Seiva Viva",
      "faccao": "Círculo de Verdelume",
      "raridade": "Comum",
      "tipo": "Criatura",
      "subtipo": "Fera",
      "custo_mana": 1,
      "ataque": 2,
      "vida_integridade": 1,
      "texto_regra": "Investida.",
      "lore_e_relacoes": { "gancho_lore": "Predador ágil das margens alagadas." }
    }
  ]
}
```

### Campos

Acentos, maiúsculas, espaços e `_` no nome do campo são ignorados.

| Dado | Nomes aceitos | Se faltar |
| --- | --- | --- |
| ID | `id_interno`, `id`, `codigo`, `code` | `CARTA-001`, `CARTA-002`… |
| Nome | `nome`, `name`, `titulo` | vazio |
| Custo | `custo_mana`, `custo`, `cost`, `mana` | vazio |
| Ataque | `ataque`, `atk`, `attack`, `poder` | vazio |
| Vida/Defesa | `vida_integridade`, `defesa`, `def`, `defense`, `vida`, `resistencia`, `integridade` | vazio |
| Tipo | `tipo`, `type`, `tipo_de_carta` | criatura |
| Subtipo | `subtipo`, `subtype` | vazio |
| Raridade | `raridade`, `tier`, `rarity` | comum |
| Facção | `faccao`, `faction` | neutro |
| Texto de regra | `texto_regra`, `texto`, `efeito`, `texto_efeito`, `texto_de_efeito`, `effect`, `regra`, `text` | vazio |
| Flavor | `flavor`, `flavor_text`, `texto_flavor`, `texto_sabor`, `lore_e_relacoes.gancho_lore` | vazio |

Campos vazios não são desenhados. O flavor ganha aspas automaticamente. A linha de tipo vira `Tipo — Subtipo`, e o rodapé vira `ID • RARIDADE • FACÇÃO`.

### Valores reconhecidos

| Categoria | Valores |
| --- | --- |
| Tipo | Criatura, Feitiço (ou Magia), Estrutura, Artefato, Território (ou Terreno), Extra |
| Raridade | Comum, Incomum, Raro, Épico, Lendário |
| Facção | Círculo de Verdelume, Conclave Ferrúneo, Neutra |

Um valor fora da lista não gera erro: para escolher o template, o app assume o padrão da tabela de campos. Confira a grafia se uma carta pegar a moldura errada.

## Artes

Salve em `input/artes/` (subpastas são lidas). O nome precisa conter o **ID da carta** como um bloco separado por `-`, `_` ou espaço.

| Arquivo | Carta `CV-CR-001` |
| --- | --- |
| `CV-CR-001.png` | encontra |
| `CV_CR_001_ArteLimpa.png` | encontra |
| `set1 CV-CR-001 v2.webp` | encontra |
| `CVCR001.png` | não encontra |

Se houver várias artes para o mesmo ID, vence a que tiver `limpa` ou `clean` no nome; senão, a primeira em ordem alfabética. Sem correspondência por ID, o app tenta o nome da carta.

A mesma arte é usada nas versões Normal e Full Art, cada uma com seu enquadramento.

Também dá para arrastar uma imagem para o app ou colar com `Ctrl+V`. Ela só fica gravada em disco se você clicar em **Salvar em input/artes/**, que a renomeia com o ID da carta.

## Templates (molduras)

São PNGs **com transparência** na área onde a arte deve aparecer. A carta é montada em três camadas:

1. Arte, recortada pela caixa `arte`.
2. Template, por cima.
3. Textos, no topo.

A pasta define a versão: `normal/` ou `fullart/`. Evite `fa` ou `fullart` como palavra no nome de um arquivo da pasta `normal/`, porque ele será tratado como Full Art.

### Nomes

```text
{tipo}_{raridade}_{faccao}.png
```

- **tipo:** `criatura`, `feitico` ou `magia`, `estrutura`, `artefato`, `territorio`, `extra`
- **raridade:** `comum`, `incomum`, `raro`, `epico`, `lendario`
- **facção:** `verdelume`, `ferruneo`, `neutro`

Uma parte omitida vira coringa:

| Arquivo | Serve para |
| --- | --- |
| `criatura_lendario_verdelume.png` | só criaturas lendárias de Verdelume |
| `lendario_verdelume.png` | qualquer lendária de Verdelume |
| `criatura.png` | qualquer criatura |
| `moldura.png` | qualquer carta |

Vence o template com mais partes coincidentes. Em caso de empate, vale o primeiro encontrado na leitura da pasta, então evite dois templates igualmente específicos para a mesma carta.

Na aba **Templates & Fontes** você pode corrigir o mapeamento de um template sem renomear o arquivo.

### Tamanho

A carta sai com a proporção do template e largura mínima de 1200 px (templates maiores mantêm a largura original). Sem template, o canvas é 1500 × 2100. Use a mesma proporção em todas as molduras de uma versão, para o layout se encaixar igual em todas.

## Fontes

Coloque os arquivos em `input/fontes/` ou envie pela aba **Templates & Fontes**. O nome na lista é o nome do arquivo sem extensão, com `_` e `-` trocados por espaço (`Minha-Fonte_Bold.ttf` → `Minha Fonte Bold`).

As fontes padrão, **Grenze** e **Alegreya**, vêm do Google Fonts. Sem internet, o app usa uma fonte substituta, a menos que você instale ou adicione os arquivos.

## A interface

| Coluna | Conteúdo |
| --- | --- |
| Esquerda | Lote JSON, busca e filtros, arte e editor de textos |
| Centro | Versão Normal/Full Art, preview, exportação e lote |
| Direita | Abas Layout & Cores, Presets, Templates & Fontes |

### Controles do preview

| Ação | Como |
| --- | --- |
| Mover uma caixa de texto | Arrastar, com as guias ligadas |
| Redimensionar | Selecionar o campo e puxar uma das 8 alças |
| Ajuste fino | Setas (0,2%); `Shift` + setas (1%) |
| Mover a arte | Arrastar fora das caixas de texto (com as guias desligadas, em qualquer ponto) |
| Zoom da arte | Scroll sobre o preview (0,25× a 4×) |

A caixa da arte é redimensionada pelas alças depois de selecionar **Área da Arte** no painel. O botão **Ajustar caixa da arte aos limites do template** usa o contorno externo da parte visível da moldura, não a janela transparente interna. Confira o resultado.

### Editor de textos

As alterações aparecem na hora. **Restaurar textos originais** desfaz as da carta atual. Para gravar no disco, use **Salvar JSON em input/data/**.

## Layout e presets

Posições e tamanhos são **percentuais** da carta, e há um layout para cada versão. Cada campo pode ter fonte, tamanho máximo, peso, itálico, caixa alta, alinhamento, entrelinha, espaçamento, cor, opacidade, contorno e sombra. Quando o texto não cabe, a fonte diminui automaticamente; se ainda assim estourar, o app avisa.

O layout em uso é salvo automaticamente **no navegador** (localStorage). Trocar de navegador ou limpar os dados perde o layout, então **salve como preset**.

- **Salvar em presets/** cria um arquivo a partir do layout atual.
- **Carregar** aplica o preset escolhido.
- **Atualizar** sobrescreve o preset selecionado.
- **Baixar / Importar** serve para levar um preset a outra máquina.

Os presets `padrao_normal` e `padrao_fullart` não são aplicados sozinhos ao abrir. **Restaurar layout padrão** usa os valores definidos em `public/js/config.js`, e não os arquivos de `presets/`.

## Exportação e geração em lote

### Uma carta

- **Salvar PNG em output/:** grava a versão em tela.
- **Salvar Normal + Full Art:** grava as duas.
- **Baixar PNG:** baixa pelo navegador.

Os nomes seguem o padrão `cv-cr-001_normal.png` e `cv-cr-001_fullart.png`. **Arquivos com o mesmo nome são sobrescritos.**

**Aparar margens transparentes (trim)** corta as bordas vazias. Desligue se todas as cartas precisarem ter exatamente o mesmo tamanho.

### Lote

1. Marque Normal e/ou Full Art.
2. Opcional: limite às cartas filtradas na lista.
3. Clique em **Verificar (sem gerar)**.
4. Clique em **Gerar TODAS as cartas**.

| Situação | Verificar | Gerar |
| --- | --- | --- |
| Carta sem arte | lista | lista e **pula a carta** |
| Sem template para uma versão | lista | lista e pula essa versão |
| Texto estourando | **não detecta** | gera o PNG e lista no relatório |

No lote, o app só usa artes de `input/artes/`.

## Cuidados e limitações

- **O lote ignora o enquadramento manual.** Todas as artes saem centralizadas, com zoom 1. Para uma carta com enquadramento específico, exporte-a individualmente depois do lote.
- **O enquadramento passa de uma carta para outra.** Ao trocar de carta, zoom e posição não são zerados. Use **Recentralizar**.
- **Template escolhido manualmente vale para todas as cartas**, inclusive no lote. Volte para **Automático** antes de gerar.
- **Salvar JSON sobrescreve o arquivo carregado**, sem backup.
- **Nem toda edição vai para o JSON.** Linha de Tipo/Subtipo, Selo e Rodapé são recalculados ao reabrir.
- **A Linha de Tipo não se atualiza** ao trocar o Tipo no editor; ajuste o texto à mão.
- **Envios e presets com nome repetido substituem o anterior.**

## Problemas comuns

| Sintoma | O que verificar |
| --- | --- |
| `Node.js não encontrado` | Instale o Node.js LTS e reabra o terminal |
| `EADDRINUSE` | A porta 3000 está em uso; feche a outra instância ou mude `PORT` |
| Arte não carrega | O ID está no nome do arquivo, com os separadores certos? Reescaneie |
| Template não aparece | Precisa ser `.png` e estar em `normal/` ou `fullart/`; reescaneie |
| Moldura errada | Confira a grafia no JSON, o nome do template e se há escolha manual |
| Arte escondida | O template precisa ter área transparente |
| Fonte diferente do esperado | Sem internet ou arquivo não carregado; veja o console do navegador (F12) |

## Para desenvolvedores

| Arquivo | Responsabilidade |
| --- | --- |
| `server.js` | Arquivos estáticos e API |
| `public/js/app.js` | Interface, exportação e lote |
| `public/js/config.js` | Tipos, raridades, facções e layouts padrão |
| `public/js/parser.js` | Leitura e regravação do JSON |
| `public/js/renderer.js` | Desenho no canvas e recorte do PNG |
| `public/js/state.js` | Estado, localStorage e escolha de template |
| `public/js/interactions.js` | Mouse, scroll e teclado |
| `public/js/api.js` | Chamadas ao servidor |

Para criar uma facção, raridade ou tipo novo, edite em `config.js` o dicionário (`FACS`, `TIERS` ou `TIPOS`) e a função de detecção correspondente (`detectFac`, `detectTier` ou `detectTipo`). Para facções, inclua também a cor em `ACENTO`.

### API

| Método e rota | Função |
| --- | --- |
| `GET /api/scan` | Lista o conteúdo das pastas |
| `GET /api/data?file=` | Lê um JSON |
| `POST /api/data` | Grava um JSON |
| `POST /api/upload/arte`, `/template`, `/fonte` | Envia arquivos |
| `GET`, `POST /api/presets` | Lista e salva presets |
| `DELETE /api/presets/:id` | Exclui um preset |
| `POST /api/export` | Grava um PNG em `output/` |

O limite por requisição é de 60 MB.
