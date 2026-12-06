import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Coluna, Filtro } from "./Tabela";
import { data, dataOrdem, numero, reais, texto, type Linha } from "./dados";
import { ETAPAS, Etiqueta, FORA_DA_PLANILHA, ORDEM_ETAPAS, SEM_ETAPA, podeEnviar, selo, situacao, slugParceiro } from "./rotulos";
import { ROTULO_SBA, classeParceiro, etapaViva, grupoParceiro, type MapaCrm } from "./contas";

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
/** A página de parceiros mora no CRM (uma só para todos os produtos). */
export const BASE_PARCEIROS = "/admin/crm";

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

/** As colunas de «uma cidade por linha» (controle). As 10 primeiras aparecem; as outras, pelo seletor.
 *  No celular o cartão mostra só: a cidade, o valor mínimo, as etiquetas (etapa, pode enviar) e o parceiro. */
export function colunasCidade(nomes: Map<string, string>, opcoes: { semParceiro?: boolean; crm?: MapaCrm } = {}): Coluna[] {
  const crm = opcoes.crm;
  const c: Coluna[] = [
    { chave: "nome", titulo: "Cidade", render: (l) => <NomeCidade l={l} />, csv: (l) => s(l, "nome") },
    { chave: "uf", titulo: "Estado", celular: "texto" },
    {
      chave: "parceiro",
      titulo: "Parceiro",
      celular: "texto",
      render: (l) => {
        const p = grupoParceiro(l);
        return classeParceiro(l) === "vazio" ? <span className="whitespace-nowrap text-muted-foreground">sem parceiro</span> : <span className="whitespace-nowrap">{p}</span>;
      },
      csv: (l) => grupoParceiro(l),
      ordenarPor: (l) => s(l, "parceiro") || null,
    },
    {
      chave: "status_crm",
      titulo: "Etapa da venda",
      celular: "etiqueta",
      render: (l) => <Etiqueta r={etapaViva(l, crm)} />,
      csv: (l) => etapaViva(l, crm).rotulo,
      ordenarPor: (l) => ORDEM_ETAPAS.indexOf(etapaViva(l, crm).rotulo),
    },
    { chave: "valor_conservador", titulo: "Valor mínimo", direita: true, celular: "valor", render: (l) => reais(l.valor_conservador), ordenarPor: (l) => n(l, "valor_conservador"), soma: "reais" },
    { chave: "valor_provavel", titulo: "Valor provável", direita: true, render: (l) => reais(l.valor_provavel), ordenarPor: (l) => n(l, "valor_provavel"), soma: "reais" },
    { chave: "situacao", titulo: "Estudo", render: (l) => <Etiqueta r={situacao(l.situacao)} />, csv: (l) => situacao(l.situacao).rotulo },
    { chave: "pode_enviar", titulo: "Pode enviar?", celular: "etiqueta", render: (l) => <Etiqueta r={podeEnviar(l.pode_enviar)} />, csv: (l) => podeEnviar(l.pode_enviar).rotulo },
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
    { chave: "data_significativa", titulo: "Data-chave", render: (l) => data(l.data_significativa), ordenarPor: (l) => dataOrdem(l.data_significativa) },
    // escondidas no começo
    { chave: "sub_parceiro", titulo: "Parceiro de apoio", oculta: true, render: (l) => texto(l.sub_parceiro) },
    { chave: "responsavel", titulo: "Responsável na SBA", oculta: true, render: (l) => texto(l.responsavel) },
    { chave: "status_cadastro", titulo: "Andamento na planilha", oculta: true, render: (l) => texto(l.status_cadastro) },
    { chave: "selo_classe", titulo: "Aprovação do estudo", oculta: true, render: (l) => <Etiqueta r={selo(l.selo_classe)} />, csv: (l) => selo(l.selo_classe).rotulo },
    { chave: "anos", titulo: "Anos estudados", oculta: true, render: (l) => anosTexto(l.anos), csv: (l) => anosTexto(l.anos) },
    { chave: "data_run", titulo: "Data do estudo", oculta: true, render: (l) => data(l.data_run), ordenarPor: (l) => dataOrdem(l.data_run) },
    { chave: "o_que_falta", titulo: "O que falta", oculta: true, larga: true, render: (l) => texto(l.o_que_falta) },
    { chave: "motivo", titulo: "Motivo", oculta: true, larga: true, render: (l) => texto(l.motivo) },
    { chave: "contrato_sba", titulo: "Contrato com a SBA", oculta: true, larga: true, render: (l) => texto(l.contrato_sba) },
    { chave: "observacao_cadastro", titulo: "Sua anotação", oculta: true, larga: true, render: (l) => texto(l.observacao_cadastro) },
    { chave: "congelada", titulo: "Pausada?", oculta: true, render: (l) => (l.congelada ? "sim" : "não"), csv: (l) => (l.congelada ? "sim" : "não") },
    { chave: "sistema_fonte", titulo: "Sistema da prefeitura", oculta: true, render: (l) => texto(l.sistema_fonte) },
    { chave: "pecas_no_banco", titulo: "Documentos guardados", oculta: true, direita: true, render: (l) => numero(l.pecas_no_banco), ordenarPor: (l) => n(l, "pecas_no_banco"), soma: "numero" },
    { chave: "drive_link", titulo: "Pasta no Drive", oculta: true, render: (l) => <LinkExterno href={l.drive_link}>abrir</LinkExterno>, csv: (l) => s(l, "drive_link") },
  ];
  return opcoes.semParceiro ? c.filter((x) => x.chave !== "parceiro") : c;
}

export function anosTexto(v: unknown): string {
  if (!Array.isArray(v) || !v.length) return "—";
  const a = (v as number[]).map(Number).sort((x, y) => x - y);
  return a.length > 2 && a[a.length - 1] - a[0] === a.length - 1 ? `${a[0]} a ${a[a.length - 1]} (${a.length} anos)` : a.join(", ");
}

/** Filtros de «uma cidade por linha». As chaves são as que os números do painel usam no endereço (?envio=…). */
export function filtrosCidade(crm?: MapaCrm): Filtro[] {
  return [
    { chave: "uf", titulo: "Estado" },
    { chave: "parceiro", titulo: "Parceiro", valor: (l) => grupoParceiro(l) },
    { chave: "etapa", titulo: "Etapa da venda", valor: (l) => etapaViva(l, crm).rotulo, ordem: ORDEM_ETAPAS },
    { chave: "situacao", titulo: "Estudo", valor: (l) => situacao(l.situacao).rotulo },
    { chave: "envio", titulo: "Pode enviar?", valor: (l) => podeEnviar(l.pode_enviar).rotulo },
    { chave: "concorrente", titulo: "Concorrente?", valor: (l) => (l.tem_concorrente ? "com concorrente" : "sem concorrente") },
    {
      chave: "tem_parceiro",
      titulo: "Tem parceiro?",
      valor: (l) => ({ externo: "com parceiro externo", sba: ROTULO_SBA, vazio: "sem parceiro" })[classeParceiro(l)],
    },
    { chave: "planilha", titulo: "Na sua planilha?", valor: (l) => (l.no_cadastro === false ? "fora da planilha" : "na planilha") },
  ];
}
export const FILTROS_CIDADE: Filtro[] = filtrosCidade();
export const BUSCA_CIDADE = ["nome", "uf", "chave", "parceiro", "sub_parceiro", "responsavel", "status_crm", "situacao", "motivo", "o_que_falta", "contrato_sba", "observacao_cadastro"];

const COR_ETAPA: Record<string, string> = {
  ...Object.fromEntries(ETAPAS.map((e) => [e.rotulo, e.barra])),
  [SEM_ETAPA.rotulo]: "bg-slate-200",
  [FORA_DA_PLANILHA.rotulo]: "bg-slate-100",
};
export function corEtapa(e: string) {
  return COR_ETAPA[e] ?? "bg-slate-300";
}

/** Barrinha empilhada: onde estão as cidades de um parceiro, por etapa. */
export function BarraEtapas({ etapas, total, className }: { etapas: Record<string, number>; total: number; className?: string }) {
  const ordem = [...ORDEM_ETAPAS, ...Object.keys(etapas).filter((e) => !ORDEM_ETAPAS.includes(e))];
  return (
    <div className={cn("flex h-2.5 w-36 overflow-hidden rounded-full bg-muted", className)} title={ordem.filter((e) => etapas[e]).map((e) => `${e}: ${etapas[e]}`).join(" · ")}>
      {ordem.map((e) =>
        etapas[e] ? <div key={e} className={corEtapa(e)} style={{ width: `${(etapas[e] / total) * 100}%` }} /> : null,
      )}
    </div>
  );
}

export function LegendaBarra() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
      {ORDEM_ETAPAS.map((e) => (
        <span key={e} className="inline-flex items-center gap-1.5">
          <span className={cn("h-2.5 w-2.5 rounded-sm", corEtapa(e))} /> {e}
        </span>
      ))}
    </div>
  );
}

// ── cartões e blocos ─────────────────────────────────────────────────────────
/** Cartão de número grande. «fonte» diz em uma linha O QUE conta e DE ONDE vem (para os números baterem entre telas).
 *  No celular fica compacto (2 por linha) e o cartão inteiro é o toque. */
export function Cartao({
  titulo,
  valor,
  detalhe,
  fonte,
  para,
  tom = "padrao",
  icone,
  className,
}: {
  titulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  fonte?: ReactNode;
  para?: string;
  tom?: "padrao" | "destaque" | "verde" | "alerta";
  icone?: ReactNode;
  className?: string;
}) {
  const corpo = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className={cn("text-[13px] font-medium leading-snug sm:text-sm", tom === "destaque" ? "text-white/85" : "text-muted-foreground")}>{titulo}</p>
        {icone && <span className={cn("hidden sm:inline", tom === "destaque" ? "text-gold" : "text-primary/70")}>{icone}</span>}
        {para && <ChevronRight className={cn("h-4 w-4 shrink-0 sm:hidden", tom === "destaque" ? "text-gold" : "text-primary")} />}
      </div>
      <p
        className={cn(
          "mt-2 font-display text-2xl font-semibold tabular-nums tracking-tight sm:mt-3 sm:text-[2rem]",
          tom === "destaque" ? "text-white" : tom === "verde" ? "text-emerald-700" : tom === "alerta" ? "text-amber-700" : "text-primary-dark",
        )}
      >
        {valor}
      </p>
      {detalhe && <div className={cn("mt-1.5 text-[13px] sm:text-sm", tom === "destaque" ? "text-white/85" : "text-muted-foreground")}>{detalhe}</div>}
      {fonte && <p className={cn("mt-2 text-[13px] leading-snug", tom === "destaque" ? "text-white/65" : "text-muted-foreground/90")}>{fonte}</p>}
      {para && <p className={cn("mt-3 hidden text-sm font-medium sm:block", tom === "destaque" ? "text-gold" : "text-primary")}>Ver as cidades →</p>}
    </>
  );
  const classe = cn(
    "block min-h-11 rounded-2xl border p-4 shadow-sm transition-all sm:p-6",
    tom === "destaque" ? "border-primary-dark bg-primary-dark" : "border-border bg-card",
    para && "hover:-translate-y-0.5 hover:shadow-md active:bg-secondary/60",
    para && tom !== "destaque" && "hover:border-primary/50",
    className,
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
    <section className={cn("rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6", className)}>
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
    <dl className={cn("grid gap-x-6 gap-y-4 text-[15px]", colunas >= 2 && "sm:grid-cols-2", colunas === 3 && "grid-cols-2 lg:grid-cols-3")}>
      {itens.map(([r, v]) => (
        <div key={r} className="min-w-0">
          <dt className="text-[13px] text-muted-foreground sm:text-sm">{r}</dt>
          <dd className="mt-0.5 break-words">{v === null || v === undefined || v === "" || v === "—" ? vazio : v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A marca interna «[A VERIFICAR]» nunca aparece crua na tela: vira «(a confirmar)». */
export function aConfirmar(v: unknown): string {
  return texto(v).replace(/\[A VERIFICAR\]/gi, "(a confirmar)");
}

/** Contato oficial com telefone e e-mail tocáveis (tel: e mailto:). */
export function ContatoClicavel({ valor }: { valor: unknown }) {
  const t = aConfirmar(valor);
  if (t === "—") return vazio;
  const partes = t.split(/([\w.+-]+@[\w-]+\.[\w.-]+|\(?\d{2}\)?\s?\d{4,5}[-\s]?\d{4})/g);
  return (
    <span>
      {partes.map((p, i) =>
        /@/.test(p) ? (
          <a key={i} href={`mailto:${p}`} onClick={(e) => e.stopPropagation()} className="break-all text-primary underline underline-offset-2">
            {p}
          </a>
        ) : /^\(?\d{2}\)?\s?\d{4,5}[-\s]?\d{4}$/.test(p) ? (
          <a key={i} href={`tel:+55${p.replace(/\D/g, "")}`} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-primary underline underline-offset-2">
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

/** Seção recolhível (fechada por padrão): o essencial fica no topo, o resto a um toque. */
export function Recolhivel({ titulo, resumo, children, aberta = false, className }: { titulo: ReactNode; resumo?: ReactNode; children: ReactNode; aberta?: boolean; className?: string }) {
  const [abrir, setAbrir] = useState(aberta);
  return (
    <section className={cn("rounded-2xl border border-border bg-card shadow-sm", className)}>
      <button type="button" onClick={() => setAbrir((v) => !v)} aria-expanded={abrir} className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left sm:px-6">
        <span>
          <span className="font-display text-lg font-semibold text-primary-dark">{titulo}</span>
          {resumo && <span className="block text-[13px] text-muted-foreground">{resumo}</span>}
        </span>
        <ChevronRight className={cn("h-5 w-5 shrink-0 text-primary transition-transform", abrir && "rotate-90")} />
      </button>
      {abrir && <div className="border-t border-border px-4 py-4 sm:px-6">{children}</div>}
    </section>
  );
}
