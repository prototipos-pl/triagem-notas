// PROTÓTIPO. Dados fictícios, estado salvo só neste navegador (localStorage).
const DIA = 86400000;
const HOJE = new Date(); HOJE.setHours(0, 0, 0, 0);
const dia = (n) => new Date(HOJE.getTime() + n * DIA);

// lista: "manual" | "debito" | null (fora das listas)
// alerta: motivo para cair em Revisar mesmo estando numa lista
const NOTAS = [
  { id: "n01", fornecedor: "Solaris Inversores", contrato: "CT-2207", servico: "Manutenção preventiva de inversores, UFV Paracatu", nf: "7781", valor: 4280.00, vence: 1, chegou: -6, lista: "manual" },
  { id: "n02", fornecedor: "BioVale Resíduos Orgânicos", contrato: "CT-1940", servico: "Coleta de substrato para a usina de biogás, novembro", nf: "2231", valor: 3104.50, vence: 4, chegou: -3, lista: "manual", alerta: "Valor 38% acima da média dos últimos 3 meses" },
  { id: "n03", fornecedor: "Rocha Firme Sondagens", contrato: null, servico: "Sondagem geotécnica, lote 14", nf: "0093", valor: 9800.00, vence: 6, chegou: -1, lista: null },
  { id: "n04", fornecedor: "Link Norte Telecom", contrato: "CT-1102", servico: "Link de internet dedicado, CGH Rio Claro", nf: "558120", valor: 389.90, vence: 2, chegou: -8, lista: "debito" },
  { id: "n05", fornecedor: "Águas do Vale Saneamento", contrato: "CT-0871", servico: "Água e esgoto, escritório BH", nf: "330417", valor: 612.40, vence: 9, chegou: -4, lista: "debito" },
  { id: "n06", fornecedor: "Atalaia Seguros", contrato: "CT-0533", servico: "Seguro patrimonial, parcela 8 de 12", nf: "88012", valor: 7940.00, vence: 15, chegou: -2, lista: "debito" },
  { id: "n07", fornecedor: "Prime Locação de Máquinas", contrato: "CT-2311", servico: "Locação de retroescavadeira, 22 diárias", nf: "4410", valor: 12600.00, vence: 7, chegou: -5, lista: "manual" },
  { id: "n08", fornecedor: "TecnoSolo Topografia", contrato: "CT-2054", servico: "Levantamento planialtimétrico, UFV Unaí", nf: "1187", valor: 3150.00, vence: -2, chegou: -12, lista: "manual" },
  { id: "n09", fornecedor: "Monitora Energia", contrato: "CT-1675", servico: "Licença do sistema de monitoramento das usinas", nf: "20931", valor: 1290.00, vence: 4, chegou: -7, lista: "debito" },
  { id: "n10", fornecedor: "Guardião Vigilância", contrato: "CT-1388", servico: "Vigilância patrimonial, 3 usinas", nf: "6620", valor: 9870.00, vence: 11, chegou: -3, lista: "manual" },
  { id: "n11", fornecedor: "Solaris Inversores", contrato: "CT-2207", servico: "Manutenção preventiva de inversores, UFV Paracatu", nf: "7781", valor: 4280.00, vence: 1, chegou: -1, lista: "manual", alerta: "Mesmo número e valor da NF 7781 recebida há 6 dias. Pode ser cobrança repetida" },
  { id: "n12", fornecedor: "Ponto Limpo Facilities", contrato: "CT-1520", servico: "Limpeza do escritório, novembro", nf: "3398", valor: 2480.00, vence: 20, chegou: -2, lista: "manual" },
  { id: "n13", fornecedor: "Centro-Oeste Fretes", contrato: "CT-2290", servico: "Frete de módulos fotovoltaicos, 2 carretas", nf: "0712", valor: 6350.00, vence: 8, chegou: -1, lista: "manual", alerta: "Boleto escaneado. O vencimento lido pode estar errado" },
  { id: "n14", fornecedor: "Vox Móvel", contrato: "CT-0960", servico: "Telefonia móvel corporativa, 31 linhas", nf: "771203", valor: 1874.30, vence: 7, chegou: -4, lista: "debito" },
  { id: "n15", fornecedor: "Lumen Consultoria Ambiental", contrato: "CT-2118", servico: "Acompanhamento de licença de operação", nf: "0451", valor: 18500.00, vence: 25, chegou: -1, lista: "manual" },
];

const CHAVE = "triagem-notas-v1";
function lerEstado() {
  try { return Object.assign({ decisoes: {}, revisao: [], guiaVisto: false }, JSON.parse(localStorage.getItem(CHAVE)) || {}); }
  catch { return { decisoes: {}, revisao: [], guiaVisto: false }; }
}
function salvarEstado(e) { localStorage.setItem(CHAVE, JSON.stringify(e)); }

// Situações: revisar, manual, debito, paga, debito_ok
const SITUACAO = {
  revisar:   { rotulo: "Revisar",              pasta: "Revisar",           acao: "Abra o e-mail e decida como pagar" },
  manual:    { rotulo: "Pagar manualmente",    pasta: "Pagamento manual",  acao: "Pague e marque como paga" },
  debito:    { rotulo: "Conferir débito",      pasta: "Débito automático", acao: "Confira no extrato se o débito saiu" },
  paga:      { rotulo: "Paga",                 pasta: "Concluídas",        acao: "" },
  debito_ok: { rotulo: "Débito conferido",     pasta: "Concluídas",        acao: "" },
};

function avaliar(n, est) {
  const d = est.decisoes[n.id];
  if (d) return { situacao: d.situacao, motivo: d.motivo, quando: d.quando };
  if (n.lista === "debito" && est.revisao.includes(n.contrato))
    return { situacao: "revisar", motivo: `Contrato ${n.contrato} em revisão: um débito anterior não saiu` };
  if (n.alerta) return { situacao: "revisar", motivo: n.alerta };
  if (n.lista === "manual") return { situacao: "manual", motivo: `Contrato ${n.contrato} está na lista de pagamento manual` };
  if (n.lista === "debito") return { situacao: "debito", motivo: `Contrato ${n.contrato} está na lista de débito automático` };
  return { situacao: "revisar", motivo: "Fornecedor novo, fora das duas listas" };
}

function decidir(id, situacao, motivo, extra = {}) {
  const est = lerEstado();
  est.decisoes[id] = { situacao, motivo, quando: new Date().toISOString(), ...extra };
  if (extra.contratoRevisao && !est.revisao.includes(extra.contratoRevisao)) est.revisao.push(extra.contratoRevisao);
  salvarEstado(est);
}
function desfazer(id) {
  const est = lerEstado();
  const d = est.decisoes[id];
  if (d && d.contratoRevisao) est.revisao = est.revisao.filter((c) => c !== d.contratoRevisao);
  delete est.decisoes[id];
  salvarEstado(est);
}
function reiniciar() { localStorage.removeItem(CHAVE); }

const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ddmm = (n) => dia(n).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const hora = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function prazo(n) {
  if (n < -1) return `venceu há ${-n} dias`;
  if (n === -1) return "venceu ontem";
  if (n === 0) return "vence hoje";
  if (n === 1) return "vence amanhã";
  return `em ${n} dias`;
}
const remetente = (n) => "financeiro@" + n.fornecedor.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") + ".exemplo";

const ICONE = {
  revisar: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 14.2 8 8 14.2 1.8 8Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 5v3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="10.8" r=".9" fill="currentColor"/></svg>',
  manual: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  debito: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12.2 1.8v3h-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  paga: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
ICONE.debito_ok = ICONE.paga;
