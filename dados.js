// PROTÓTIPO. Dados fictícios, estado salvo só neste navegador (localStorage).
const DIA = 86400000;
const HOJE = new Date(); HOJE.setHours(0, 0, 0, 0);
const dia = (n) => new Date(HOJE.getTime() + n * DIA);

// lista: "manual" | "debito" | null (fora das listas)
// alerta: motivo para cair em Revisar mesmo estando numa lista
const NOTAS = [
  { id: "n01", fornecedor: "Solaris Inversores", contrato: "CT-2207", servico: "Manutenção preventiva de inversores, UFV Paracatu", nf: "7781", valor: 4280.00, vence: 1, chegou: -6, lista: "manual" },
  { id: "n02", fornecedor: "BioVale Resíduos Orgânicos", contrato: "CT-1940", servico: "Coleta de substrato para a usina de biogás, novembro", nf: "2231", valor: 3104.50, vence: 4, chegou: -3, lista: "manual", tipo: "valor", alerta: "Valor 38% acima da média dos últimos 3 meses" },
  { id: "n03", fornecedor: "Rocha Firme Sondagens", contrato: null, servico: "Sondagem geotécnica, lote 14", nf: "0093", valor: 9800.00, vence: 6, chegou: -1, lista: null },
  { id: "n04", fornecedor: "Link Norte Telecom", contrato: "CT-1102", servico: "Link de internet dedicado, CGH Rio Claro", nf: "558120", valor: 389.90, vence: 2, chegou: -8, lista: "debito" },
  { id: "n05", fornecedor: "Águas do Vale Saneamento", contrato: "CT-0871", servico: "Água e esgoto, escritório BH", nf: "330417", valor: 612.40, vence: 9, chegou: -4, lista: "debito" },
  { id: "n06", fornecedor: "Atalaia Seguros", contrato: "CT-0533", servico: "Seguro patrimonial, parcela 8 de 12", nf: "88012", valor: 7940.00, vence: 15, chegou: -2, lista: "debito" },
  { id: "n07", fornecedor: "Prime Locação de Máquinas", contrato: "CT-2311", servico: "Locação de retroescavadeira, 22 diárias", nf: "4410", valor: 12600.00, vence: 7, chegou: -5, lista: "manual" },
  { id: "n08", fornecedor: "TecnoSolo Topografia", contrato: "CT-2054", servico: "Levantamento planialtimétrico, UFV Unaí", nf: "1187", valor: 3150.00, vence: -2, chegou: -12, lista: "manual" },
  { id: "n09", fornecedor: "Monitora Energia", contrato: "CT-1675", servico: "Licença do sistema de monitoramento das usinas", nf: "20931", valor: 1290.00, vence: 4, chegou: -7, lista: "debito" },
  { id: "n10", fornecedor: "Guardião Vigilância", contrato: "CT-1388", servico: "Vigilância patrimonial, 3 usinas", nf: "6620", valor: 9870.00, vence: 11, chegou: -3, lista: "manual" },
  { id: "n11", fornecedor: "Solaris Inversores", contrato: "CT-2207", servico: "Manutenção preventiva de inversores, UFV Paracatu", nf: "7781", valor: 4280.00, vence: 1, chegou: -1, lista: "manual", tipo: "duplicada", dupDe: "n01", alerta: "Mesmo número e valor da NF 7781 recebida há 6 dias. Pode ser cobrança repetida" },
  { id: "n12", fornecedor: "Ponto Limpo Facilities", contrato: "CT-1520", servico: "Limpeza do escritório, novembro", nf: "3398", valor: 2480.00, vence: 20, chegou: -2, lista: "manual" },
  { id: "n13", fornecedor: "Centro-Oeste Fretes", contrato: "CT-2290", servico: "Frete de módulos fotovoltaicos, 2 carretas", nf: "0712", valor: 6350.00, vence: 8, chegou: -1, lista: "manual", tipo: "boleto", alerta: "Boleto escaneado. Confira o vencimento no anexo" },
  { id: "n14", fornecedor: "Vox Móvel", contrato: "CT-0960", servico: "Telefonia móvel corporativa, 31 linhas", nf: "771203", valor: 1874.30, vence: 7, chegou: -4, lista: "debito" },
  { id: "n15", fornecedor: "Lumen Consultoria Ambiental", contrato: "CT-2118", servico: "Acompanhamento de licença de operação", nf: "0451", valor: 18500.00, vence: 25, chegou: -1, lista: "manual" },
];

const CHAVE = "triagem-notas-v1";
function lerEstado() {
  try { return Object.assign({ decisoes: {}, revisao: [], guiaVisto: false }, JSON.parse(localStorage.getItem(CHAVE)) || {}); }
  catch { return { decisoes: {}, revisao: [], guiaVisto: false }; }
}
function salvarEstado(e) { localStorage.setItem(CHAVE, JSON.stringify(e)); }

// Situações: revisar, manual, debito, paga, debito_ok, descartada
const SITUACAO = {
  revisar:   { rotulo: "Revisar",              pasta: "Revisar",           acao: "Abra o e-mail e decida como pagar" },
  manual:    { rotulo: "Pagar manualmente",    pasta: "Pagamento manual",  acao: "Pague e marque como paga" },
  debito:    { rotulo: "Conferir débito",      pasta: "Débito automático", acao: "Confira no extrato se o débito saiu" },
  paga:      { rotulo: "Paga",                 pasta: "Concluídas",        acao: "" },
  debito_ok: { rotulo: "Débito conferido",     pasta: "Concluídas",        acao: "" },
  descartada:{ rotulo: "Descartada",           pasta: "Concluídas",        acao: "" },
};

function avaliar(n, est) {
  const d = est.decisoes[n.id];
  if (d) return { situacao: d.situacao, motivo: d.motivo, quando: d.quando };
  if (n.lista === "debito" && est.revisao.includes(n.contrato))
    return { situacao: "revisar", motivo: `Contrato ${n.contrato} em revisão: um débito anterior não saiu` };
  if (n.alerta) return { situacao: "revisar", motivo: n.alerta, causa: n.tipo };
  // padrao: caminho normal da lista, sem nada a explicar na linha
  if (n.lista === "manual") return { situacao: "manual", motivo: `Contrato ${n.contrato} está na lista de pagamento manual`, padrao: true };
  if (n.lista === "debito") return { situacao: "debito", motivo: `Contrato ${n.contrato} está na lista de débito automático`, padrao: true };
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

// Ícones: Phosphor Icons, peso regular (MIT, phosphoricons.com)
const ICONE = {
  revisar: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M128,72a8,8,0,0,1,8,8v56a8,8,0,0,1-16,0V80A8,8,0,0,1,128,72ZM116,172a12,12,0,1,0,12-12A12,12,0,0,0,116,172Zm124-44a15.85,15.85,0,0,1-4.67,11.28l-96.05,96.06a16,16,0,0,1-22.56,0h0l-96-96.06a16,16,0,0,1,0-22.56l96.05-96.06a16,16,0,0,1,22.56,0l96.05,96.06A15.85,15.85,0,0,1,240,128Zm-16,0L128,32,32,128,128,224h0Z"/></svg>',
  manual: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M230.33,141.06a24.43,24.43,0,0,0-21.24-4.23l-41.84,9.62A28,28,0,0,0,140,112H89.94a31.82,31.82,0,0,0-22.63,9.37L44.69,144H16A16,16,0,0,0,0,160v40a16,16,0,0,0,16,16H120a7.93,7.93,0,0,0,1.94-.24l64-16a6.94,6.94,0,0,0,1.19-.4L226,182.82l.44-.2a24.6,24.6,0,0,0,3.93-41.56ZM16,160H40v40H16Zm203.43,8.21-38,16.18L119,200H56V155.31l22.63-22.62A15.86,15.86,0,0,1,89.94,128H140a12,12,0,0,1,0,24H112a8,8,0,0,0,0,16h32a8.32,8.32,0,0,0,1.79-.2l67-15.41.31-.08a8.6,8.6,0,0,1,6.3,15.9ZM164,96a36,36,0,0,0,5.9-.48,36,36,0,1,0,28.22-47A36,36,0,1,0,164,96Zm60-12a20,20,0,1,1-20-20A20,20,0,0,1,224,84ZM164,40a20,20,0,0,1,19.25,14.61,36,36,0,0,0-15,24.93A20.42,20.42,0,0,1,164,80a20,20,0,0,1,0-40Z"/></svg>',
  debito: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71,8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z"/></svg>',
  paga: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"/></svg>',
  descartada: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm88,104a87.56,87.56,0,0,1-20.41,56.28L71.72,60.4A88,88,0,0,1,216,128ZM40,128A87.56,87.56,0,0,1,60.41,71.72L184.28,195.6A88,88,0,0,1,40,128Z"/></svg>',
  caixa: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,16V152h-28.7A15.86,15.86,0,0,0,168,156.69L148.69,176H107.31L88,156.69A15.86,15.86,0,0,0,76.69,152H48V48Zm0,160H48V168H76.69L96,187.31A15.86,15.86,0,0,0,107.31,192h41.38A15.86,15.86,0,0,0,160,187.31L179.31,168H208v40Z"/></svg>',
  atencao: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z"/></svg>',
  pdf: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M224,152a8,8,0,0,1-8,8H192v16h16a8,8,0,0,1,0,16H192v16a8,8,0,0,1-16,0V152a8,8,0,0,1,8-8h32A8,8,0,0,1,224,152ZM92,172a28,28,0,0,1-28,28H56v8a8,8,0,0,1-16,0V152a8,8,0,0,1,8-8H64A28,28,0,0,1,92,172Zm-16,0a12,12,0,0,0-12-12H56v24h8A12,12,0,0,0,76,172Zm88,8a36,36,0,0,1-36,36H112a8,8,0,0,1-8-8V152a8,8,0,0,1,8-8h16A36,36,0,0,1,164,180Zm-16,0a20,20,0,0,0-20-20h-8v40h8A20,20,0,0,0,148,180ZM40,112V40A16,16,0,0,1,56,24h96a8,8,0,0,1,5.66,2.34l56,56A8,8,0,0,1,216,88v24a8,8,0,0,1-16,0V96H152a8,8,0,0,1-8-8V40H56v72a8,8,0,0,1-16,0ZM160,80h28.69L160,51.31Z"/></svg>',
  imagem: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M110.66,147.56a8,8,0,0,0-13.32,0L76.49,178.85l-9.76-15.18a8,8,0,0,0-13.46,0l-36,56A8,8,0,0,0,24,232H152a8,8,0,0,0,6.66-12.44ZM38.65,216,60,182.79l9.63,15a8,8,0,0,0,13.39.11l21-31.47L137.05,216Zm175-133.66-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40v88a8,8,0,0,0,16,0V40h88V88a8,8,0,0,0,8,8h48V216h-8a8,8,0,0,0,0,16h8a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160Z"/></svg>',
  envelope: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z"/></svg>',
  marca: '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M200,136a8,8,0,0,1-8,8H64a8,8,0,0,1,0-16H192A8,8,0,0,1,200,136Zm32-56H24a8,8,0,0,0,0,16H232a8,8,0,0,0,0-16Zm-80,96H104a8,8,0,0,0,0,16h48a8,8,0,0,0,0-16Z"/></svg>',
};
ICONE.debito_ok = ICONE.paga;
