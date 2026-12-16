# Forja de Cartas

Compositor local modular para gerar cartas PNG transparentes a partir de artes limpas, molduras (Normal e Full Art), fontes `.ttf` e arquivos JSON em lote.

## Como iniciar

Requisito: **Node.js 16+** (não precisa rodar `npm install` — zero dependências externas).

- **Windows:** dê dois cliques em `iniciar.bat` (ou rode `node server.js` no terminal).
- **Linux / macOS:** rode `./iniciar.sh` ou `node server.js`.
- Acesse `http://localhost:3000`.

## Estrutura de pastas

```text
forja-de-cartas/
├── server.js                    # Servidor local HTTP + API de arquivos
├── iniciar.bat / iniciar.sh     # Atalhos para iniciar e abrir o app
├── input/
│   ├── data/                    # Coloque aqui o seu Cartas.json (lote completo)
│   ├── artes/                   # Artes limpas (.png, .jpg, .webp). Ex: CV-CR-001.png
│   ├── templates/
│   │   ├── normal/              # Molduras PNG transparentes (versão Normal)
│   │   └── fullart/             # Molduras PNG transparentes (versão Full Art)
│   └── fontes/                  # Fontes .ttf, .otf, .woff ou .woff2
├── presets/                     # Presets de posicionamento e cores (.json)
├── output/
│   ├── normal/                  # Cartas PNG transparentes exportadas (Normal)
│   └── fullart/                 # Cartas PNG transparentes exportadas (Full Art)
└── public/                      # Frontend modular (HTML, CSS e ES Modules)
```

## Como funciona o sistema de camadas

1. **Camada 1 (Base):** Arte limpa recortada exatamente pela caixa `arte` (redimensionável no preview com opção de cantos arredondados).
2. **Camada 2 (Meio):** Template PNG transparente aplicado diretamente por cima da arte.
3. **Camada 3 (Topo):** Textos da carta (sem contorno branco automático; contorno e sombra são opcionais por campo).

## Dicas rápidas

- **Auto-match de arte:** salve suas artes em `input/artes/` contendo o ID da carta no nome (ex.: `CV-CR-001.png`) para que a arte carregue automaticamente ao clicar na carta no lote.
- **Auto-match de template:** nomeie seus templates com tipo/raridade/facção (ex.: `criatura_lendario_verdelume.png` ou apenas `comum_verdelume.png`) dentro de `input/templates/normal/` e `input/templates/fullart/`.
- **Exportação transparente:** use **Salvar PNG em output/** para gravar direto no disco com recorte automático de margens transparentes (`trim`).

## Geração automática em lote

No painel de exportação, use **Verificar (sem gerar)** para listar cartas sem arte, sem template ou com texto estourando, e **Gerar TODAS as cartas** para exportar Normal + Full Art de todo o JSON para `output/`.

### Nome dos templates

`{tipo}_{raridade}_{faccao}.png`, dentro de `input/templates/normal/` ou `input/templates/fullart/` (a pasta define a versão).

- tipo: `criatura`, `feitico` (ou `magia`), `estrutura`, `artefato`, `territorio`, `extra`
- raridade: `comum`, `incomum`, `raro`, `epico`, `lendario`
- faccao: `verdelume`, `ferruneo`, `neutro`
- Omitir uma parte a torna coringa (ex.: `criatura_comum.png` serve para todas as facções). O template mais específico vence.

### Nome das artes

`{id_interno}.png` em `input/artes/` (ex.: `CV-CR-001.png`).
