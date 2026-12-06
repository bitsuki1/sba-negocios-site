import type { Linha } from "./dados";
import { EM_NEGOCIACAO, ETAPAS, PERDIDA, etapaDaPlanilha, etapaDoCodigo, nomeParceiro, type Rotulo } from "./rotulos";

// ============================================================================
// UMA definição só para cada número do painel. Toda tela que mostra «sem
// parceiro», «prontas», «em negociação» ou «total» conta por aqui — senão a
// visão geral diz 111 e a página de parceiros diz 41 (achado da banca, 06/12).
//
// A base é SEMPRE o controle inteiro (todas as cidades). O funil e as etapas
// da venda contam só as cidades da sua planilha (Cadastro), porque etapa de
// venda só existe para quem está nela.
// ============================================================================

const sv = (l: Linha, k: string) => (l[k] === null || l[k] === undefined ? "" : String(l[k]));
const valor = (l: Linha, k = "valor_conservador") => Number(l[k]) || 0;
export const somar = (l: Linha[], k = "valor_conservador") => l.reduce((a, x) => a + valor(x, k), 0);

// ── PARCEIRO: três classes, num lugar só ─────────────────────────────────────
// DECISÃO PENDENTE DO DONO (06/12): o parceiro «SBA» quer dizer «a SBA leva sozinha» ou «ninguém leva»?
// Até ele responder, a cidade com parceiro «SBA» é um grupo À PARTE: «SBA (sem parceiro externo)» — fora de
// «sem parceiro» e fora dos parceiros externos. Para trocar a regra, mude SÓ esta função.
export type ClasseParceiro = "externo" | "sba" | "vazio";
export const ROTULO_SBA = "SBA (sem parceiro externo)";

export function classeParceiro(l: Linha): ClasseParceiro {
  const p = nomeParceiro(l);
  if (p === "Sem parceiro") return "vazio";
  if (/^sba$/i.test(p)) return "sba";
  return "externo";
}

/** O nome do grupo de parceiro na tela (as cidades «SBA» viram «SBA (sem parceiro externo)»). */
export function grupoParceiro(l: Linha): string {
  const c = classeParceiro(l);
  return c === "sba" ? ROTULO_SBA : nomeParceiro(l);
}

// ── PRONTAS para mandar ao cliente ───────────────────────────────────────────
export const REGRA_PRONTAS =
  "Estudo pronto (ou pronto com aviso) e «Pode enviar» = sim, fora as cidades perdidas e as que esperam o parceiro pedir.";

export function estaPronta(l: Linha, etapaViva?: Rotulo): boolean {
  const sit = sv(l, "situacao");
  if (sit !== "pronta" && sit !== "pronta-com-ressalva") return false;
  if (sv(l, "pode_enviar").toUpperCase() !== "SIM") return false;
  if ((etapaViva ?? etapaDaPlanilha(l)).rotulo === PERDIDA) return false;
  return true;
}

// ── a etapa VIVA: a do CRM quando ele existe para a cidade; senão a da planilha ──
export type MapaCrm = Map<string, Linha>;
export function mapaCrm(alvos: Linha[] | undefined): MapaCrm {
  return new Map((alvos ?? []).filter((a) => a.produto === "t1130" && a.chave_1130).map((a) => [String(a.chave_1130), a]));
}
export function etapaViva(l: Linha, crm?: MapaCrm): Rotulo {
  const a = crm?.get(sv(l, "chave"));
  if (a) return etapaDoCodigo(a.etapa);
  return etapaDaPlanilha(l);
}

// ── AS CONTAS ────────────────────────────────────────────────────────────────
export interface Contas {
  todas: Linha[];
  comEstudo: Linha[];
  naPlanilha: Linha[];
  foraDaPlanilha: Linha[];
  prontas: Linha[];
  esperandoParceiro: Linha[];
  comConcorrente: Linha[];
  porClasse: Record<ClasseParceiro, Linha[]>;
  /** só cidades da planilha, uma lista por rótulo de etapa */
  porEtapa: Map<string, Linha[]>;
  /** só os retornos (1º, 2º e 3º) */
  emNegociacao: Linha[];
  perdidas: Linha[];
}

export function contas(linhas: Linha[], crm?: MapaCrm): Contas {
  const naPlanilha = linhas.filter((l) => l.no_cadastro !== false);
  const porEtapa = new Map<string, Linha[]>();
  for (const l of naPlanilha) {
    const e = etapaViva(l, crm).rotulo;
    porEtapa.set(e, [...(porEtapa.get(e) ?? []), l]);
  }
  const porClasse: Record<ClasseParceiro, Linha[]> = { externo: [], sba: [], vazio: [] };
  for (const l of linhas) porClasse[classeParceiro(l)].push(l);
  return {
    todas: linhas,
    comEstudo: linhas.filter((l) => l.valor_conservador !== null && l.valor_conservador !== undefined),
    naPlanilha,
    foraDaPlanilha: linhas.filter((l) => l.no_cadastro === false),
    prontas: linhas.filter((l) => estaPronta(l, etapaViva(l, crm))),
    esperandoParceiro: linhas.filter((l) => sv(l, "situacao") === "aguarda-pedido"),
    comConcorrente: linhas.filter((l) => !!l.tem_concorrente),
    porClasse,
    porEtapa,
    emNegociacao: EM_NEGOCIACAO.flatMap((e) => porEtapa.get(e) ?? []),
    perdidas: porEtapa.get(PERDIDA) ?? [],
  };
}

/** As etapas do funil ativo, na ordem (Perdida fica de fora, embaixo). */
export const ETAPAS_ATIVAS = ETAPAS.filter((e) => e.rotulo !== PERDIDA);

// ── PARCEIROS agrupados (a mesma conta em todas as telas) ────────────────────
export interface Parceiro extends Linha {
  nome: string;
  classe: ClasseParceiro;
  subs: string[];
  cidades: number;
  valor: number;
  provavel: number;
  prontas: number;
  negociacao: number;
  perdidas: number;
  concorrente: number;
  etapas: Record<string, number>;
}

export function agruparParceiros(linhas: Linha[], crm?: MapaCrm): Parceiro[] {
  const m = new Map<string, Parceiro>();
  for (const l of linhas) {
    const nome = grupoParceiro(l);
    const p =
      m.get(nome) ??
      ({ nome, classe: classeParceiro(l), subs: [], cidades: 0, valor: 0, provavel: 0, prontas: 0, negociacao: 0, perdidas: 0, concorrente: 0, etapas: {} } as Parceiro);
    const ev = etapaViva(l, crm);
    p.cidades += 1;
    p.valor += valor(l);
    p.provavel += valor(l, "valor_provavel");
    if (estaPronta(l, ev)) p.prontas += 1;
    if (l.tem_concorrente) p.concorrente += 1;
    p.etapas[ev.rotulo] = (p.etapas[ev.rotulo] ?? 0) + 1;
    if (EM_NEGOCIACAO.includes(ev.rotulo)) p.negociacao += 1;
    if (ev.rotulo === PERDIDA) p.perdidas += 1;
    const sub = sv(l, "sub_parceiro").trim();
    if (sub && !p.subs.includes(sub)) p.subs.push(sub);
    m.set(nome, p);
  }
  return [...m.values()].sort((a, b) => b.valor - a.valor);
}

/** «17 parceiros externos + SBA (sem parceiro externo) + cidades sem parceiro» — «Sem parceiro» nunca conta como parceiro. */
export function rodapeParceiros(lista: Parceiro[]): string {
  const ext = lista.filter((p) => p.classe === "externo").length;
  const partes = [`${ext} ${ext === 1 ? "parceiro externo" : "parceiros externos"}`];
  if (lista.some((p) => p.classe === "sba")) partes.push(ROTULO_SBA);
  if (lista.some((p) => p.classe === "vazio")) partes.push("cidades sem parceiro");
  return partes.join(" + ");
}

// ── datas do CRM ─────────────────────────────────────────────────────────────
export function hojeISO(d = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function somarDias(dias: number, d = new Date()): string {
  const x = new Date(d);
  x.setDate(x.getDate() + dias);
  return hojeISO(x);
}
/** Dias de hoje até a data (negativo = já passou). */
export function diasAte(iso: unknown): number | null {
  if (!iso) return null;
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const alvo = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const h = new Date();
  const hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  return Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
}
/** Dias desde uma data/hora (para «último contato há N dias»). */
export function diasDesde(iso: unknown): number | null {
  const d = diasAte(iso);
  return d === null ? null : -d;
}
export function quandoTexto(iso: unknown): string {
  const d = diasAte(iso);
  if (d === null) return "sem data";
  if (d === 0) return "hoje";
  if (d === 1) return "amanhã";
  if (d === -1) return "ontem";
  if (d < 0) return `venceu há ${-d} dias`;
  return `em ${d} dias`;
}

// ── produtos do CRM ──────────────────────────────────────────────────────────
export const PRODUTOS: { codigo: string; nome: string }[] = [
  { codigo: "t1130", nome: "Tema 1130" },
  { codigo: "residuos", nome: "Resíduos & Energia" },
  { codigo: "homebiogas", nome: "HomeBiogás" },
  { codigo: "estabilizador", nome: "Estabilizador de Solo" },
];
export function nomeProduto(c: unknown): string {
  return PRODUTOS.find((p) => p.codigo === c)?.nome ?? String(c ?? "");
}
