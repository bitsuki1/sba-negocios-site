import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Coluna, Filtro } from "./Tabela";
import { data, dataOrdem, numero, reais, texto, type Linha } from "./dados";
import {
  EM_NEGOCIACAO,
  Etiqueta,
  ORDEM_ETAPAS,
  SEM_PARCEIRO,
  etapa,
  nomeParceiro,
  podeEnviar,
  selo,
  semParceiro,
  situacao,
  slugParceiro,
} from "./rotulos";

// ============================================================================
// Peças comuns: as colunas e filtros de «uma cidade por linha», a conta dos
// parceiros, os cartões de número grande e os blocos da página da cidade.
// Tudo é montado no navegador a partir das funções do banco (nada novo lá).
// ============================================================================

export const s = (l: Linha, k: string) => (l[k] === null || l[k] === undefined ? "" : String(l[k]));
export const n = (l: Linha, k: string) => {
  const v = Number(l[k]);
  return l[k] === null || l[k] === undefined || l[k] === "" || !Number.isFinite(v) ? null : v;
};

export function caminhoCidade(chave: string) {
  return `/admin/cidade/${encodeURIComponent(chave)}`;
}
export function caminhoParceiro(base: string, nome: string) {
  return `${base}/parceiros/${slugParceiro(nome)}`;
}

/** Nome dos concorrentes a partir do identificador (o controle guarda o identificador; a lista de concorrentes, o nome). */
export function useNomesConcorrentes(concorrentes: Linha[] | undefined) {
  return useMemo(() => new Map((concorrentes ?? []).map((c) => [s(c, "slug"), s(c, "nome")])), [concorrentes]);
}

export function nomesConcorrentes(l: Linha, nomes: Map<string, string>): string {
  const lista = Array.isArray(l.concorrentes) ? (l.concorrentes as string[]) : [];
  if (!lista.length) return l.tem_concorrente ? "sim" : "";
  return lista.map((x) => nomes.get(x) || x.replace(/-/g, " ")).join(", ");
}

export function LinkExterno({ href, children, className }: { href: unknown; children: ReactNode; className?: string }) {
  if (!href) return <span className="text-muted-foreground">—</span>;
  return (
    <a
      href={String(href)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn("inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline", className)}
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

function NomeCidade({ l }: { l: Linha }) {
  return (
    <Link
      to={caminhoCidade(s(l, "chave") || s(l, "pasta"))}
      onClick={(e) => e.stopPropagation()}
      className="font-medium text-primary-dark hover:text-primary hover:underline"
    >
      {s(l, "nome") || s(l, "pasta")}
    </Link>
  );
}

const vazio = <span className="text-muted-foreground">—</span>;

/** As colunas de «uma cidade por linha» (controle). As 10 primeiras aparecem; as outras, pelo seletor. */
export function colunasCidade(nomes: Map<string, string>, opcoes: { semParceiro?: boolean } = {}): Coluna[] {
  const c: Coluna[] = [
    { chave: "nome", titulo: "Cidade", render: (l) => <NomeCidade l={l} />, csv: (l) => s(l, "nome") },
    { chave: "uf", titulo: "UF" },
    {
      chave: "parceiro",
      titulo: "Parceiro",
      render: (l) => {
        const p = nomeParceiro(l);
        return p === SEM_PARCEIRO ? <span className="whitespace-nowrap text-muted-foreground">sem parceiro</span> : <span className="whitespace-nowrap">{p}</span>;
      },
      csv: (l) => s(l, "parceiro"),
      ordenarPor: (l) => s(l, "parceiro") || null,
    },
    {
      chave: "status_crm",
      titulo: "Etapa do CRM",
      render: (l) => <Etiqueta r={etapa(l.status_crm)} />,
      csv: (l) => etapa(l.status_crm).rotulo,
      ordenarPor: (l) => ORDEM_ETAPAS.indexOf(etapa(l.status_crm).rotulo),
    },
    { chave: "valor_conservador", titulo: "Valor conservador", direita: true, render: (l) => reais(l.valor_conservador), ordenarPor: (l) => n(l, "valor_conservador"), soma: "reais" },
    { chave: "valor_provavel", titulo: "Valor provável", direita: true, render: (l) => reais(l.valor_provavel), ordenarPor: (l) => n(l, "valor_provavel"), soma: "reais" },
    { chave: "situacao", titulo: "Situação", render: (l) => <Etiqueta r={situacao(l.situacao)} />, csv: (l) => situacao(l.situacao).rotulo },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta r={podeEnviar(l.pode_enviar)} />, csv: (l) => podeEnviar(l.pode_enviar).rotulo },
    {
      chave: "concorrentes",
      titulo: "Concorrente",
      render: (l) => {
        const t = nomesConcorrentes(l, nomes);
        return t ? <span className="line-clamp-2 max-w-[14rem] text-red-800">{t}</span> : vazio;
      },
      csv: (l) => nomesConcorrentes(l, nomes),
      ordenarPor: (l) => nomesConcorrentes(l, nomes) || null,
    },
    { chave: "data_significativa", titulo: "Data significativa", render: (l) => data(l.data_significativa), ordenarPor: (l) => dataOrdem(l.data_significativa) },
    // escondidas no começo
    { chave: "sub_parceiro", titulo: "Sub-parceiro", oculta: true, render: (l) => texto(l.sub_parceiro) },
    { chave: "responsavel", titulo: "Responsável na SBA", oculta: true, render: (l) => texto(l.responsavel) },
    { chave: "status_cadastro", titulo: "Andamento no Cadastro", oculta: true, render: (l) => texto(l.status_cadastro) },
    { chave: "selo_classe", titulo: "Selo do estudo", oculta: true, render: (l) => <Etiqueta r={selo(l.selo_classe)} />, csv: (l) => selo(l.selo_classe).rotulo },
    { chave: "anos", titulo: "Anos estudados", oculta: true, render: (l) => anosTexto(l.anos), csv: (l) => anosTexto(l.anos) },
    { chave: "data_run", titulo: "Data do estudo", oculta: true, render: (l) => data(l.data_run), ordenarPor: (l) => dataOrdem(l.data_run) },
    { chave: "o_que_falta", titulo: "O que falta", oculta: true, larga: true, render: (l) => texto(l.o_que_falta) },
    { chave: "motivo", titulo: "Por que está assim", oculta: true, larga: true, render: (l) => texto(l.motivo) },
    { chave: "contrato_sba", titulo: "Contrato com a SBA", oculta: true, larga: true, render: (l) => texto(l.contrato_sba) },
    { chave: "observacao_cadastro", titulo: "Observação do Cadastro", oculta: true, larga: true, render: (l) => texto(l.observacao_cadastro) },
    { chave: "congelada", titulo: "Congelada?", oculta: true, render: (l) => (l.congelada ? "sim" : "não"), csv: (l) => (l.congelada ? "sim" : "não") },
    { chave: "sistema_fonte", titulo: "Sistema da prefeitura", oculta: true, render: (l) => texto(l.sistema_fonte) },
    { chave: "pecas_no_banco", titulo: "Peças guardadas", oculta: true, direita: true, render: (l) => numero(l.pecas_no_banco), ordenarPor: (l) => n(l, "pecas_no_banco"), soma: "numero" },
    { chave: "drive_link", titulo: "Pasta no Drive", oculta: true, render: (l) => <LinkExterno href={l.drive_link}>abrir</LinkExterno>, csv: (l) => s(l, "drive_link") },
  ];
  return opcoes.semParceiro ? c.filter((x) => x.chave !== "parceiro") : c;
}

export function anosTexto(v: unknown): string {
  if (!Array.isArray(v) || !v.length) return "—";
  const a = (v as number[]).map(Number).sort((x, y) => x - y);
  return a.length > 2 && a[a.length - 1] - a[0] === a.length - 1 ? `${a[0]} a ${a[a.length - 1]} (${a.length} anos)` : a.join(", ");
}

/** Filtros de «uma cidade por linha». As chaves são as que a visão geral usa no endereço (?envio=…). */
export const FILTROS_CIDADE: Filtro[] = [
  { chave: "uf", titulo: "UF" },
  { chave: "parceiro", titulo: "Parceiro", valor: (l) => nomeParceiro(l) },
  { chave: "etapa", titulo: "Etapa do CRM", valor: (l) => etapa(l.status_crm).rotulo, ordem: ORDEM_ETAPAS },
  { chave: "situacao", titulo: "Situação", valor: (l) => situacao(l.situacao).rotulo },
  { chave: "envio", titulo: "Pode enviar?", valor: (l) => podeEnviar(l.pode_enviar).rotulo },
  { chave: "concorrente", titulo: "Concorrente?", valor: (l) => (l.tem_concorrente ? "com concorrente" : "sem concorrente") },
  { chave: "tem_parceiro", titulo: "Tem parceiro?", valor: (l) => (semParceiro(l) ? "sem parceiro" : "com parceiro") },
];
export const BUSCA_CIDADE = ["nome", "uf", "chave", "parceiro", "sub_parceiro", "responsavel", "status_crm", "situacao", "motivo", "o_que_falta", "contrato_sba", "observacao_cadastro"];

// ── a conta dos parceiros ────────────────────────────────────────────────────
export interface Parceiro extends Linha {
  nome: string;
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

export function agruparParceiros(linhas: Linha[]): Parceiro[] {
  const m = new Map<string, Parceiro>();
  for (const l of linhas) {
    const nome = nomeParceiro(l);
    const p =
      m.get(nome) ??
      ({ nome, subs: [], cidades: 0, valor: 0, provavel: 0, prontas: 0, negociacao: 0, perdidas: 0, concorrente: 0, etapas: {} } as Parceiro);
    p.cidades += 1;
    p.valor += Number(l.valor_conservador) || 0;
    p.provavel += Number(l.valor_provavel) || 0;
    if (s(l, "pode_enviar").toUpperCase() === "SIM") p.prontas += 1;
    if (l.tem_concorrente) p.concorrente += 1;
    const e = etapa(l.status_crm).rotulo;
    p.etapas[e] = (p.etapas[e] ?? 0) + 1;
    if (EM_NEGOCIACAO.includes(e)) p.negociacao += 1;
    if (e === "Perdida") p.perdidas += 1;
    const sub = s(l, "sub_parceiro").trim();
    if (sub && !p.subs.includes(sub)) p.subs.push(sub);
    m.set(nome, p);
  }
  return [...m.values()].sort((a, b) => b.valor - a.valor);
}

const COR_ETAPA: Record<string, string> = {
  "Aguardando estudo": "bg-yellow-400",
  "1º retorno": "bg-blue-300",
  "2º retorno": "bg-blue-500",
  "3º retorno": "bg-blue-700",
  "Sem parceiro": "bg-slate-300",
  Perdida: "bg-red-400",
  "Sem etapa": "bg-slate-200",
};
export function corEtapa(e: string) {
  return COR_ETAPA[e] ?? "bg-slate-300";
}

/** Barrinha empilhada: onde estão as cidades de um parceiro, por etapa. */
export function BarraEtapas({ etapas, total }: { etapas: Record<string, number>; total: number }) {
  const ordem = [...ORDEM_ETAPAS, ...Object.keys(etapas).filter((e) => !ORDEM_ETAPAS.includes(e))];
  return (
    <div className="flex h-2.5 w-36 overflow-hidden rounded-full bg-muted" title={ordem.filter((e) => etapas[e]).map((e) => `${e}: ${etapas[e]}`).join(" · ")}>
      {ordem.map((e) =>
        etapas[e] ? <div key={e} className={corEtapa(e)} style={{ width: `${(etapas[e] / total) * 100}%` }} /> : null,
      )}
    </div>
  );
}

export function LegendaBarra() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {ORDEM_ETAPAS.map((e) => (
        <span key={e} className="inline-flex items-center gap-1.5">
          <span className={cn("h-2.5 w-2.5 rounded-sm", corEtapa(e))} /> {e}
        </span>
      ))}
    </div>
  );
}

// ── cartões e blocos ─────────────────────────────────────────────────────────
export function Cartao({
  titulo,
  valor,
  detalhe,
  para,
  tom = "padrao",
  icone,
}: {
  titulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  para?: string;
  tom?: "padrao" | "destaque" | "verde" | "alerta";
  icone?: ReactNode;
}) {
  const corpo = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-sm font-medium", tom === "destaque" ? "text-white/80" : "text-muted-foreground")}>{titulo}</p>
        {icone && <span className={cn(tom === "destaque" ? "text-gold" : "text-primary/70")}>{icone}</span>}
      </div>
      <p
        className={cn(
          "mt-3 font-display text-3xl font-semibold tabular-nums tracking-tight sm:text-[2rem]",
          tom === "destaque" ? "text-white" : tom === "verde" ? "text-emerald-700" : tom === "alerta" ? "text-amber-700" : "text-primary-dark",
        )}
      >
        {valor}
      </p>
      {detalhe && <div className={cn("mt-2 text-sm", tom === "destaque" ? "text-white/80" : "text-muted-foreground")}>{detalhe}</div>}
      {para && (
        <p className={cn("mt-4 text-sm font-medium", tom === "destaque" ? "text-gold" : "text-primary")}>Ver a lista →</p>
      )}
    </>
  );
  const classe = cn(
    "block rounded-2xl border p-5 shadow-sm transition-all sm:p-6",
    tom === "destaque" ? "border-primary-dark bg-primary-dark" : "border-border bg-card",
    para && "hover:-translate-y-0.5 hover:shadow-md",
    para && tom !== "destaque" && "hover:border-primary/50",
  );
  return para ? (
    <Link to={para} className={classe}>
      {corpo}
    </Link>
  ) : (
    <div className={classe}>{corpo}</div>
  );
}

export function Bloco({ titulo, subtitulo, children, className, acao }: { titulo: ReactNode; subtitulo?: ReactNode; children: ReactNode; className?: string; acao?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary-dark">{titulo}</h2>
          {subtitulo && <p className="mt-0.5 text-sm text-muted-foreground">{subtitulo}</p>}
        </div>
        {acao}
      </div>
      {children}
    </section>
  );
}

/** Pares «rótulo: valor» (rótulos humanos). Campo vazio aparece como «—», nunca some calado. */
export function Campos({ itens, colunas = 2 }: { itens: [string, ReactNode][]; colunas?: 1 | 2 | 3 }) {
  return (
    <dl className={cn("grid gap-x-8 gap-y-4 text-[15px]", colunas >= 2 && "sm:grid-cols-2", colunas === 3 && "lg:grid-cols-3")}>
      {itens.map(([r, v]) => (
        <div key={r} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{r}</dt>
          <dd className="mt-0.5 break-words">{v === null || v === undefined || v === "" || v === "—" ? vazio : v}</dd>
        </div>
      ))}
    </dl>
  );
}
