# O Reino

Jogo de tabuleiro medieval para navegador (desktop), de 1 a 3 jogadores. Três poderes — Militar, Econômico e Social — disputam as mesmas terras: cada vizinhança entre construções soma ou tira um ponto de um poder, e cada jogador luta em segredo por um deles.

- **Solo:** escolha um poder e busque o recorde até o reino se completar.
- **Online (2 ou 3):** salões com código de 4 números, lista pública ao vivo, sala privada, bots em quatro níveis.

## Stack

- Um único Cloudflare Worker com static assets (`/public`) e API em TypeScript (`/src`).
- Durable Objects com SQLite e WebSockets com hibernação: um objeto por salão (`Room`) e um saguão (`Lobby`) que reserva códigos e mantém a lista pública.
- Sem banco de dados: nada precisa ser guardado no servidor. O recorde solo fica no `localStorage`.
- Front em HTML, CSS e JavaScript puros. Toda a arte é SVG feito em código; toda a música e os efeitos são sintetizados com Web Audio.

## Estrutura

| Caminho | O que tem |
|---|---|
| `public/js/engine.js` | Regras e pontuação (compartilhado entre navegador e servidor) |
| `public/js/bot.js` | Bots: Ruim, Normal, Bom e Mestre |
| `public/js/config.js` | Leis da mesa (configurações e predefinições) |
| `public/js/art.js`, `scene.js` | Arte SVG: peças, mapa, selos, tronos, mesa |
| `public/js/audio.js` | Menestrel (3 faixas) e efeitos sonoros |
| `public/js/app.js` | Telas, tabuleiro, salões e partida solo |
| `public/js/howto.js` | "Como se joga" com cenas vivas |
| `src/` | Worker, `Lobby` e `Room` |
| `test/` | `quick.mjs` (regras) e `sim.mjs` (bots) |

## Desenvolvimento

```bash
npm install
npm run dev          # wrangler dev em http://localhost:8787
node test/quick.mjs  # testes das regras
npm run sim -- 150   # partidas simuladas entre níveis de bot
```

## Deploy

O deploy é automático pelo Workers Builds a cada push na `main` (comando de deploy `npx wrangler deploy`). Para publicar manualmente: `npm run deploy`.

Não há segredos nem variáveis de ambiente.
