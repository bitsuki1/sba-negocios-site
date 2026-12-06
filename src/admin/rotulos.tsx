import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Linha } from "./dados";

// ============================================================================
// Rótulos humanos da área administrativa: o que cada código do banco quer
// dizer, em palavras, com a cor da etiqueta e a explicação da legenda.
// O banco guarda o texto do Cadastro e das réguas como está; aqui só se
// traduz para a tela (nada de régua nova: a etapa e a situação vêm do banco).
// ============================================================================

export type Tom = "verde" | "azul" | "ambar" | "vermelho" | "cinza" | "dourado" | "violeta";

const COR: Record<Tom, string> = {
  verde: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  azul: "bg-blue-50 text-blue-800 ring-blue-600/20",
  ambar: "bg-amber-50 text-amber-900 ring-amber-600/25",
  vermelho: "bg-red-50 text-red-800 ring-red-600/20",
  cinza: "bg-slate-100 text-slate-700 ring-slate-500/20",
  dourado: "bg-yellow-50 text-yellow-900 ring-yellow-600/25",
  violeta: "bg-violet-50 text-violet-800 ring-violet-600/20",
};

const PONTO: Record<Tom, string> = {
  verde: "bg-emerald-500",
  azul: "bg-blue-500",
  ambar: "bg-amber-500",
  vermelho: "bg-red-500",
  cinza: "bg-slate-400",
  dourado: "bg-yellow-500",
  violeta: "bg-violet-500",
};

export interface Rotulo {
  rotulo: string;
  tom: Tom;
  explica: string;
}

export function Etiqueta({ r, title }: { r: Rotulo; title?: string }) {
  return (
    <span
      title={title ?? r.explica}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-medium ring-1 ring-inset",
        COR[r.tom],
        r.rotulo === "Perdida" && "line-through decoration-red-400/60",
        r.rotulo === "Etapa não anotada" && "border border-dashed border-slate-400 ring-0",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", PONTO[r.tom])} aria-hidden />
      {r.rotulo}
    </span>
  );
}

/** Legenda recolhível com o significado de cada etiqueta. */
export function Legenda({ grupos }: { grupos: { titulo: string; itens: Rotulo[] }[] }) {
  return (
    <details className="group rounded-xl border border-border bg-card px-4 py-3 text-sm">
      <summary className="cursor-pointer select-none font-medium text-primary-dark marker:text-muted-foreground">
        O que significa cada cor
      </summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">{g.titulo}</p>
            <ul className="space-y-2">
              {g.itens.map((r) => (
                <li key={r.rotulo} className="flex flex-col gap-1">
                  <span>
                    <Etiqueta r={r} />
                  </span>
                  <span className="text-muted-foreground">{r.explica}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

// ── Etapa da venda: as 9 etapas do funil (tools/funil_comercial.py, na unidade) ──
// O banco guarda o código («6 · Follow Up1»); a tela mostra o nome de gente. A régua (Status, Status CRM) da sua
// planilha é a mesma do banco (crm.etapa_de) — UMA lista só, aqui e lá.
export interface Etapa extends Rotulo {
  codigo: string;
  /** cor da barra do funil */
  barra: string;
}
export const ETAPAS: Etapa[] = [
  { codigo: "1 · Sem estudo", rotulo: "Sem estudo", tom: "cinza", barra: "bg-slate-300", explica: "Está na sua planilha, mas ainda não tem estudo." },
  { codigo: "2 · Estudo concluído, sem peça", rotulo: "Estudo pronto, sem documento", tom: "violeta", barra: "bg-violet-300", explica: "O estudo está pronto; a proposta ainda não foi gerada." },
  { codigo: "3 · Peça gerada · CRM diz «Aguadando Estudo»", rotulo: "Aguardando estudo", tom: "violeta", barra: "bg-violet-500", explica: "O parceiro pediu e o estudo ainda vai ser refeito." },
  { codigo: "4 · Peça gerada · sem movimento no CRM", rotulo: "Proposta pronta, sem contato", tom: "cinza", barra: "bg-slate-400", explica: "A proposta está pronta, mas ninguém anotou contato com a prefeitura." },
  { codigo: "5 · Peça gerada · SEM PARCEIRO", rotulo: "Sem parceiro", tom: "cinza", barra: "bg-slate-500", explica: "A proposta está pronta, mas nenhum parceiro está vendendo esta cidade." },
  { codigo: "6 · Follow Up1", rotulo: "1º retorno", tom: "azul", barra: "bg-blue-300", explica: "Proposta entregue; 1º contato de retorno com a prefeitura." },
  { codigo: "7 · Follow Up2", rotulo: "2º retorno", tom: "azul", barra: "bg-blue-500", explica: "2º contato de retorno com a prefeitura." },
  { codigo: "8 · Follow Up3", rotulo: "3º retorno", tom: "azul", barra: "bg-blue-700", explica: "3º contato de retorno com a prefeitura." },
  { codigo: "9 · Perdido (fora do funil ativo)", rotulo: "Perdida", tom: "vermelho", barra: "bg-red-400", explica: "Negociação encerrada sem contrato." },
];
export const FORA_DA_PLANILHA: Rotulo = { rotulo: "Fora da planilha", tom: "cinza", explica: "A cidade não está na sua planilha (Cadastro), então não tem etapa da venda." };
export const SEM_ETAPA: Rotulo = { rotulo: "Etapa não anotada", tom: "cinza", explica: "Ninguém anotou ainda em que etapa está." };
/** Ordem de leitura das etapas (do começo ao fim da venda). */
export const ORDEM_ETAPAS = [...ETAPAS.map((e) => e.rotulo), SEM_ETAPA.rotulo, FORA_DA_PLANILHA.rotulo];
/** «Em negociação» = só os retornos (1º, 2º e 3º). «Aguardando estudo» NÃO entra. */
export const EM_NEGOCIACAO = ["1º retorno", "2º retorno", "3º retorno"];
export const PERDIDA = "Perdida";

/** A régua da planilha (Status, Status CRM) → código da etapa — a mesma do banco (crm.etapa_de). */
export function codigoEtapaPlanilha(status: unknown, crm: unknown): string | null {
  const st = status == null ? "" : String(status).trim();
  const cr = crm == null ? "" : String(crm).trim();
  const k = `${st} | ${cr}`;
  const mapa: Record<string, string> = {
    "Sem estudo | ": ETAPAS[0].codigo,
    "Estudo concluído | ": ETAPAS[1].codigo,
    "Proposta gerada | Aguadando Estudo": ETAPAS[2].codigo,
    "Proposta gerada | ": ETAPAS[3].codigo,
    "Proposta gerada | SEM PARCEIRO": ETAPAS[4].codigo,
    "Proposta gerada | Follow Up1": ETAPAS[5].codigo,
    "Proposta gerada | Follow Up2": ETAPAS[6].codigo,
    "Proposta gerada | Follow Up3": ETAPAS[7].codigo,
    "Proposta gerada | Perdido": ETAPAS[8].codigo,
  };
  if (!st && !cr) return null;
  return mapa[k] ?? `? · ${st || "(vazio)"} · ${cr || "(vazio)"}`;
}

/** O rótulo de uma etapa a partir do código do banco (CRM) — nulo vira «Etapa não anotada». */
export function etapaDoCodigo(codigo: unknown): Rotulo {
  const c = codigo == null ? "" : String(codigo).trim();
  if (!c) return SEM_ETAPA;
  const e = ETAPAS.find((x) => x.codigo === c || x.rotulo === c);
  if (e) return e;
  return { rotulo: c.replace(/^\? · /, ""), tom: "cinza", explica: `Anotado assim: «${c}».` };
}

/** A etapa de uma cidade do controle pela planilha (fora da planilha não tem etapa). */
export function etapaDaPlanilha(l: Linha): Rotulo {
  if (l.no_cadastro === false) return FORA_DA_PLANILHA;
  return etapaDoCodigo(codigoEtapaPlanilha(l.status_cadastro, l.status_crm));
}

/** Para quem só tem o «Status CRM» (sem o Status): mesmos nomes de gente. */
export function etapa(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim();
  if (!s) return SEM_ETAPA;
  if (/^aguad?ando estudo$/i.test(s)) return ETAPAS[2];
  if (/^sem parceiro$/i.test(s)) return ETAPAS[4];
  const f = s.match(/^follow ?up ?([123])$/i);
  if (f) return ETAPAS[4 + Number(f[1])];
  if (/^perdid[oa]$/i.test(s)) return ETAPAS[8];
  return etapaDoCodigo(s);
}
export const LEGENDA_ETAPAS: Rotulo[] = [...ETAPAS, SEM_ETAPA, FORA_DA_PLANILHA];

// ── Situação da cidade (régua do controle) ───────────────────────────────────
const SITUACOES: Record<string, Rotulo> = {
  pronta: { rotulo: "Pronta", tom: "verde", explica: "Estudo aprovado e em dia: pode seguir para o cliente." },
  "pronta-com-ressalva": { rotulo: "Pronta, com aviso", tom: "ambar", explica: "Pode ir, mas com um aviso junto (por exemplo: poucos anos de dados)." },
  "aguarda-pedido": { rotulo: "Esperando o parceiro", tom: "dourado", explica: "Só anda quando o parceiro pedir uma atualização." },
  "na-fila": { rotulo: "Na fila de estudo", tom: "azul", explica: "Ainda sem estudo; está na fila para ser estudada." },
  "fora-do-cadastro": { rotulo: "Fora da planilha", tom: "cinza", explica: "Tem estudo, mas não está na sua planilha (Cadastro)." },
  "sem-recuperacao": { rotulo: "Sem valor a recuperar", tom: "vermelho", explica: "O estudo não achou valor a recuperar." },
};
export function situacao(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim();
  if (!s) return { rotulo: "Sem informação", tom: "cinza", explica: "Ainda não informado." };
  return SITUACOES[s] ?? { rotulo: s, tom: "cinza", explica: `Anotado assim: «${s}».` };
}
export const LEGENDA_SITUACOES = Object.values(SITUACOES);

// ── Pode enviar? (coluna da planilha do dono) ────────────────────────────────
const ENVIO: Record<string, Rotulo> = {
  SIM: { rotulo: "Pode enviar", tom: "verde", explica: "O estudo pode ir ao cliente hoje." },
  "COM RESSALVA": { rotulo: "Com aviso", tom: "ambar", explica: "Pode ir, mas com o aviso junto." },
  "NÃO": { rotulo: "Não enviar", tom: "vermelho", explica: "Não mandar: pausada, reprovada ou com o estudo vencido." },
  "SEM ESTUDO": { rotulo: "Sem estudo", tom: "cinza", explica: "A cidade ainda não tem estudo." },
};
export function podeEnviar(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim().toUpperCase();
  if (!s) return ENVIO["SEM ESTUDO"];
  return ENVIO[s] ?? { rotulo: String(v), tom: "cinza", explica: `Anotado assim: «${v}».` };
}
export const LEGENDA_ENVIO = Object.values(ENVIO);

// ── Aprovação do estudo (o «selo» da conferência) ───────────────────────────────────────────────────────────
const SELOS: [RegExp, Rotulo][] = [
  [/APROVADA-PARA-USO/, { rotulo: "Aprovado", tom: "verde", explica: "O estudo passou em todas as conferências e pode ir ao cliente." }],
  [/APROVADA-COM-RESSALVA/, { rotulo: "Aprovado, com aviso", tom: "ambar", explica: "Aprovado, mas com um ponto a avisar ao cliente ou a revisar antes." }],
  [/REPROVADA-COBERTURA/, { rotulo: "Reprovado: faltam dados", tom: "vermelho", explica: "A fonte não cobre anos ou pagamentos suficientes; não usar com o cliente." }],
  [/REPROVADA/, { rotulo: "Reprovado: a conta não fechou", tom: "vermelho", explica: "Um número não fechou na revisão; não usar com o cliente." }],
];
export const SEM_SELO: Rotulo = { rotulo: "Sem estudo", tom: "cinza", explica: "Ainda não há estudo, então não há aprovação." };
export function selo(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v);
  if (!s) return SEM_SELO;
  for (const [re, r] of SELOS) if (re.test(s)) return r;
  return { rotulo: s, tom: "cinza", explica: `Anotado assim: «${s}».` };
}
export const LEGENDA_SELOS = [...SELOS.map(([, r]) => r), SEM_SELO];

// ── Parceiro ─────────────────────────────────────────────────────────────────
export const SEM_PARCEIRO = "Sem parceiro";
/** O nome do parceiro como aparece na tela ("Sem parceiro" quando o campo está vazio). */
export function nomeParceiro(l: Linha, campo = "parceiro"): string {
  const v = l[campo];
  return v === null || v === undefined || String(v).trim() === "" ? SEM_PARCEIRO : String(v).trim();
}
export function slugParceiro(nome: string): string {
  return encodeURIComponent(nome === SEM_PARCEIRO ? "sem-parceiro" : nome);
}
export function nomeDoSlug(slug: string): string {
  const n = decodeURIComponent(slug);
  return n === "sem-parceiro" ? SEM_PARCEIRO : n;
}

export function Ajuda({ children }: { children: ReactNode }) {
  return <p className="max-w-3xl text-[15px] leading-relaxed text-muted-foreground">{children}</p>;
}
