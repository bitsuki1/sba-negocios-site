import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Linha } from "./dados";

// ============================================================================
// Rótulos humanos da área administrativa: o que cada código do banco quer
// dizer, em palavras, com a cor da etiqueta e a explicação da legenda.
// O banco guarda o texto do Cadastro e das réguas como está; aqui só se
// traduz para a tela (nada de régua nova: a etapa e a situação vêm do banco).
// ============================================================================

export type Tom = "verde" | "azul" | "ambar" | "vermelho" | "cinza" | "dourado";

const COR: Record<Tom, string> = {
  verde: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  azul: "bg-blue-50 text-blue-800 ring-blue-600/20",
  ambar: "bg-amber-50 text-amber-900 ring-amber-600/25",
  vermelho: "bg-red-50 text-red-800 ring-red-600/20",
  cinza: "bg-slate-100 text-slate-700 ring-slate-500/20",
  dourado: "bg-yellow-50 text-yellow-900 ring-yellow-600/25",
};

const PONTO: Record<Tom, string> = {
  verde: "bg-emerald-500",
  azul: "bg-blue-500",
  ambar: "bg-amber-500",
  vermelho: "bg-red-500",
  cinza: "bg-slate-400",
  dourado: "bg-yellow-500",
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
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        COR[r.tom],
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
        O que quer dizer cada etiqueta
      </summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.titulo}</p>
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

// ── Etapa do CRM (coluna «Status CRM» do Cadastro do dono) ───────────────────
const ETAPAS: [RegExp, Rotulo][] = [
  [/^aguad?ando estudo$/i, { rotulo: "Aguardando estudo", tom: "dourado", explica: "O parceiro pediu e o estudo ainda vai ser feito." }],
  [/^follow ?up ?1$/i, { rotulo: "1º retorno", tom: "azul", explica: "Proposta entregue; primeiro retorno ao cliente («Follow Up 1» no Cadastro)." }],
  [/^follow ?up ?2$/i, { rotulo: "2º retorno", tom: "azul", explica: "Segundo retorno ao cliente («Follow Up 2» no Cadastro)." }],
  [/^follow ?up ?3$/i, { rotulo: "3º retorno", tom: "azul", explica: "Terceiro retorno ao cliente («Follow Up 3» no Cadastro)." }],
  [/^sem parceiro$/i, { rotulo: "Sem parceiro", tom: "cinza", explica: "Há estudo, mas nenhum parceiro está levando a cidade." }],
  [/^perdid[oa]$/i, { rotulo: "Perdida", tom: "vermelho", explica: "Negociação encerrada sem contrato." }],
];
export const SEM_ETAPA: Rotulo = { rotulo: "Sem etapa", tom: "cinza", explica: "A cidade não tem etapa preenchida no Cadastro." };
/** Ordem de leitura das etapas (do começo ao fim da venda). */
export const ORDEM_ETAPAS = ["Aguardando estudo", "1º retorno", "2º retorno", "3º retorno", "Sem parceiro", "Perdida", "Sem etapa"];
/** Etapas que contam como «em negociação». */
export const EM_NEGOCIACAO = ["Aguardando estudo", "1º retorno", "2º retorno", "3º retorno"];

export function etapa(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim();
  if (!s) return SEM_ETAPA;
  for (const [re, r] of ETAPAS) if (re.test(s)) return r;
  return { rotulo: s, tom: "cinza", explica: `Como está escrito no Cadastro: «${s}».` };
}
export const LEGENDA_ETAPAS: Rotulo[] = [...ETAPAS.map(([, r]) => r), SEM_ETAPA];

// ── Situação da cidade (régua do controle) ───────────────────────────────────
const SITUACOES: Record<string, Rotulo> = {
  pronta: { rotulo: "Pronta", tom: "verde", explica: "Estudo aprovado e em dia: pode seguir para o cliente." },
  "pronta-com-ressalva": { rotulo: "Pronta com ressalva", tom: "ambar", explica: "Pode seguir, com um aviso escrito junto (ex.: poucos anos de dados)." },
  "aguarda-pedido": { rotulo: "Aguardando pedido", tom: "dourado", explica: "Parada até o parceiro pedir uma atualização." },
  "na-fila": { rotulo: "Na fila de estudo", tom: "azul", explica: "Ainda sem estudo; está na fila para ser estudada." },
  "fora-do-cadastro": { rotulo: "Fora do Cadastro", tom: "cinza", explica: "Tem estudo, mas não está no Cadastro do dono." },
  "sem-recuperacao": { rotulo: "Sem valor a recuperar", tom: "vermelho", explica: "O estudo não achou valor a recuperar." },
};
export function situacao(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim();
  if (!s) return { rotulo: "Sem situação", tom: "cinza", explica: "A situação não veio do banco." };
  return SITUACOES[s] ?? { rotulo: s, tom: "cinza", explica: `Como está no banco: «${s}».` };
}
export const LEGENDA_SITUACOES = Object.values(SITUACOES);

// ── Pode enviar? (coluna da planilha do dono) ────────────────────────────────
const ENVIO: Record<string, Rotulo> = {
  SIM: { rotulo: "Pode enviar", tom: "verde", explica: "O estudo pode ir ao cliente hoje." },
  "COM RESSALVA": { rotulo: "Com ressalva", tom: "ambar", explica: "Pode ir, mas com o aviso da ressalva junto." },
  "NÃO": { rotulo: "Não enviar", tom: "vermelho", explica: "Não mandar: congelada, reprovada ou com o estudo vencido." },
  "SEM ESTUDO": { rotulo: "Sem estudo", tom: "cinza", explica: "A cidade ainda não tem estudo." },
};
export function podeEnviar(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v).trim().toUpperCase();
  if (!s) return ENVIO["SEM ESTUDO"];
  return ENVIO[s] ?? { rotulo: String(v), tom: "cinza", explica: `Como está no banco: «${v}».` };
}
export const LEGENDA_ENVIO = Object.values(ENVIO);

// ── Selo do estudo ───────────────────────────────────────────────────────────
const SELOS: [RegExp, Rotulo][] = [
  [/APROVADA-PARA-USO/, { rotulo: "Aprovado", tom: "verde", explica: "O estudo passou em todas as conferências e pode ir ao cliente." }],
  [/APROVADA-COM-RESSALVA/, { rotulo: "Aprovado com ressalva", tom: "ambar", explica: "Aprovado, mas com um ponto a avisar ao cliente ou a revisar antes." }],
  [/REPROVADA-COBERTURA/, { rotulo: "Reprovado: faltam dados", tom: "vermelho", explica: "A fonte não cobre anos ou pagamentos suficientes; não usar em peça comercial." }],
  [/REPROVADA/, { rotulo: "Reprovado na conferência", tom: "vermelho", explica: "Um número não fechou na conferência; não usar em peça comercial." }],
];
export const SEM_SELO: Rotulo = { rotulo: "Sem estudo", tom: "cinza", explica: "Ainda não há estudo, então não há selo." };
export function selo(v: unknown): Rotulo {
  const s = v === null || v === undefined ? "" : String(v);
  if (!s) return SEM_SELO;
  for (const [re, r] of SELOS) if (re.test(s)) return r;
  return { rotulo: s, tom: "cinza", explica: `Como está no banco: «${s}».` };
}
export const LEGENDA_SELOS = [...SELOS.map(([, r]) => r), SEM_SELO];

// ── Parceiro ─────────────────────────────────────────────────────────────────
export const SEM_PARCEIRO = "Sem parceiro";
/** O nome do parceiro como aparece na tela ("Sem parceiro" quando o campo está vazio). */
export function nomeParceiro(l: Linha, campo = "parceiro"): string {
  const v = l[campo];
  return v === null || v === undefined || String(v).trim() === "" ? SEM_PARCEIRO : String(v).trim();
}
/** Sem parceiro = campo vazio OU etapa «SEM PARCEIRO» no Cadastro. */
export function semParceiro(l: Linha): boolean {
  return nomeParceiro(l) === SEM_PARCEIRO || etapa(l.status_crm).rotulo === "Sem parceiro";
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
