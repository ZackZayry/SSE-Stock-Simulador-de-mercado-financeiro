# StockSSE — Simulador de Mercado Financeiro com SSE

Aplicação demonstrando **Server-Sent Events (SSE)** com simulação de preços de ações em tempo real.

## Estrutura

```
stock-sse/
├── docker-compose.yml
├── server/
│   ├── Dockerfile
│   ├── package.json
│   └── index.js          # Express + SSE
└── client/
    ├── Dockerfile
    ├── nginx.conf
    └── index.html        # Dashboard (HTML/CSS/JS puro)
```

## Como rodar

```bash
docker compose up --build
```

Acesse **http://localhost:8080** no navegador.

## Eventos SSE emitidos pelo servidor

| Evento      | Frequência | Descrição                                |
|-------------|-----------|------------------------------------------|
| `cotacoes`  | 1.5 s     | Snapshot de todas as ações com histórico |
| `noticia`   | ~15 s     | Notícia aleatória do mercado             |

## Endpoints

| Rota      | Descrição                        |
|-----------|----------------------------------|
| `GET /events` | Stream SSE                   |
| `GET /health` | Healthcheck (JSON)           |

## Ações simuladas

PETR4, VALE3, ITUB4, BBDC4, MGLU3, WEGE3, ABEV3, BBAS3

## Conceitos de SSE aplicados

- `Content-Type: text/event-stream`
- Campos `id:`, `event:`, `data:`
- Eventos nomeados (`cotacoes`, `noticia`)
- Limpeza de recursos no `req.on('close')`
- Reconexão automática com backoff exponencial no cliente
- API `EventSource` nativa do browser
- Broadcast para múltiplos clientes via `Set`
