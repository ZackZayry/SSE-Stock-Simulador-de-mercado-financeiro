const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());

// ── Dados iniciais das ações ──────────────────────────────────────────────────
const acoes = {
  PETR4: { nome: 'Petrobras',     preco: 38.42,  setor: 'Energia'     },
  VALE3: { nome: 'Vale',          preco: 62.10,  setor: 'Mineração'   },
  ITUB4: { nome: 'Itaú Unibanco', preco: 34.87,  setor: 'Financeiro'  },
  BBDC4: { nome: 'Bradesco',      preco: 14.23,  setor: 'Financeiro'  },
  MGLU3: { nome: 'Magazine Luiza',preco:  4.55,  setor: 'Varejo'      },
  WEGE3: { nome: 'WEG',           preco: 51.30,  setor: 'Indústria'   },
  ABEV3: { nome: 'Ambev',         preco: 12.98,  setor: 'Consumo'     },
  BBAS3: { nome: 'Banco do Brasil',preco:26.74,  setor: 'Financeiro'  },
};

// Histórico de preços (últimos 60 pontos)
const historico = {};
Object.keys(acoes).forEach(ticker => {
  historico[ticker] = Array.from({ length: 60 }, () =>
    +(acoes[ticker].preco * (0.95 + Math.random() * 0.1)).toFixed(2)
  );
  historico[ticker][59] = acoes[ticker].preco;
});

// ── Simulação de mercado ───────────────────────────────────────────────────────
function variacaoAleatoria(preco) {
  const volatilidade = 0.004; // 0.4% por tick
  const fator = 1 + (Math.random() - 0.5) * 2 * volatilidade;
  return +(preco * fator).toFixed(2);
}

function atualizarMercado() {
  Object.keys(acoes).forEach(ticker => {
    const precoAnterior = acoes[ticker].preco;
    const novoPreco = variacaoAleatoria(precoAnterior);
    acoes[ticker].preco = novoPreco;
    historico[ticker].push(novoPreco);
    if (historico[ticker].length > 60) historico[ticker].shift();
  });
}

// ── Gerenciamento de clientes SSE ─────────────────────────────────────────────
const clientes = new Set();
let contadorEventos = 0;

function enviarParaTodos(tipo, dados) {
  contadorEventos++;
  const payload = `id: ${contadorEventos}\nevent: ${tipo}\ndata: ${JSON.stringify(dados)}\n\n`;
  clientes.forEach(res => {
    try { res.write(payload); } catch (_) {}
  });
}

// ── Tick do mercado ───────────────────────────────────────────────────────────
setInterval(() => {
  atualizarMercado();

  const snapshot = Object.entries(acoes).map(([ticker, info]) => {
    const hist = historico[ticker];
    const abertura = hist[0];
    const variacao = +(((info.preco - abertura) / abertura) * 100).toFixed(2);
    return {
      ticker,
      nome: info.nome,
      setor: info.setor,
      preco: info.preco,
      abertura,
      variacao,
      historico: hist.slice(-20),  // apenas últimos 20 para o mini-gráfico
    };
  });

  enviarParaTodos('cotacoes', {
    timestamp: new Date().toISOString(),
    acoes: snapshot,
  });
}, 1500);

// Notícias aleatórias a cada ~15 s
const noticias = [
  'Ibovespa abre em alta após dados de inflação',
  'Petróleo sobe com tensões geopolíticas',
  'Copom mantém Selic em 10,75% ao ano',
  'Dólar recua frente ao real após balanços positivos',
  'Temporada de resultados supera expectativas do mercado',
  'Setor bancário registra lucro recorde no trimestre',
  'Minério de ferro avança na bolsa de Xangai',
  'Aneel aprova reajuste para distribuidoras de energia',
  'Magazine Luiza anuncia expansão de marketplace',
  'WEG reporta crescimento de 18% na receita líquida',
];

setInterval(() => {
  const noticia = noticias[Math.floor(Math.random() * noticias.length)];
  enviarParaTodos('noticia', {
    texto: noticia,
    hora: new Date().toLocaleTimeString('pt-BR'),
  });
}, 12000 + Math.random() * 6000);

// ── Rotas ─────────────────────────────────────────────────────────────────────
app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  clientes.add(res);
  console.log(`[SSE] Cliente conectado. Total: ${clientes.size}`);

  // Envia snapshot imediato ao conectar
  const snapshot = Object.entries(acoes).map(([ticker, info]) => {
    const hist = historico[ticker];
    const abertura = hist[0];
    const variacao = +(((info.preco - abertura) / abertura) * 100).toFixed(2);
    return { ticker, nome: info.nome, setor: info.setor, preco: info.preco, abertura, variacao, historico: hist.slice(-20) };
  });
  res.write(`event: cotacoes\ndata: ${JSON.stringify({ timestamp: new Date().toISOString(), acoes: snapshot })}\n\n`);

  req.on('close', () => {
    clientes.delete(res);
    console.log(`[SSE] Cliente desconectado. Total: ${clientes.size}`);
    res.end();
  });
});

app.get('/health', (_, res) => res.json({ status: 'ok', clientes: clientes.size }));

app.listen(3001, () => console.log('🚀 Servidor SSE rodando em http://localhost:3001'));
