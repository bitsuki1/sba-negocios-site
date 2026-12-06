import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Columns3, Download, RefreshCw, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { baixarCsv, lidoAs, numero, reais, reaisCurto, semAcento, texto, type Linha } from "./dados";

// ============================================================================
// Tabela da área administrativa: busca, filtros (listas suspensas), ordenar
// clicando no título, seletor de colunas (mostrar/esconder), totais no rodapé,
// exportar em CSV o que está na tela e linha que abre a página da cidade (ou
// um detalhe embaixo). No celular a tabela rola de lado dentro da caixa.
// ============================================================================

export interface Coluna {
  chave: string;
  titulo: string;
  render?: (l: Linha) => ReactNode;
  /** valor usado para ordenar (padrão: o próprio campo) */
  ordenarPor?: (l: Linha) => string | number | null;
  /** texto que vai para o CSV (padrão: o campo como texto) */
  csv?: (l: Linha) => string;
  direita?: boolean;
  larga?: boolean;
  /** começa escondida (o seletor «Colunas» mostra) */
  oculta?: boolean;
  /** soma no rodapé: em reais, em número, ou uma conta própria */
  soma?: "reais" | "numero" | ((visiveis: Linha[]) => ReactNode);
  /** no celular: «valor» (grande, à direita do nome), «etiqueta» (na 2ª linha) ou «texto» (linha miúda embaixo).
   *  Coluna sem esta marca não aparece no cartão do celular (o cartão é curto de propósito). */
  celular?: "valor" | "etiqueta" | "texto";
}

export interface Filtro {
  chave: string;
  titulo: string;
  /** valor da linha para o filtro (padrão: o próprio campo) */
  valor?: (l: Linha) => string;
  /** ordem fixa das opções (as que não estiverem aqui vão no fim) */
  ordem?: string[];
}

interface Props {
  linhas: Linha[];
  colunas: Coluna[];
  /** campos em que a busca procura (padrão: todas as colunas) */
  buscaEm?: string[];
  filtros?: Filtro[];
  /** filtros já escolhidos ao abrir (ex.: vindos do clique num número da visão geral) */
  filtrosIniciais?: Record<string, string>;
  detalhe?: (l: Linha) => ReactNode;
  /** clicar na linha leva a outra página (a da cidade, a do parceiro) */
  aoClicar?: (l: Linha) => void;
  chaveDaLinha: (l: Linha, i: number) => string;
  /** nome do arquivo CSV (sem extensão) */
  nomeCsv: string;
  /** como chamar cada linha no rodapé («cidades», «contratos») */
  unidade?: [string, string];
  /** ordem ao abrir */
  ordemInicial?: { chave: string; asc: boolean };
  /** texto do rodapé no lugar de «Total · N linhas» (ex.: parceiros, para não contar «sem parceiro» como parceiro) */
  rotuloTotal?: (visiveis: Linha[]) => ReactNode;
}

const PASSO = 50;
const PASSO_CELULAR = 30;

function valorFiltro(f: Filtro, l: Linha): string {
  if (f.valor) return f.valor(l);
  const v = l[f.chave];
  if (v === null || v === undefined || v === "") return "(vazio)";
  if (typeof v === "boolean") return v ? "sim" : "não";
  return String(v);
}

function textoDaCelula(c: Coluna, l: Linha): string {
  if (c.csv) return c.csv(l);
  const v = l[c.chave];
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  return texto(v) === "—" ? "" : texto(v);
}

export function Tabela({
  linhas,
  colunas,
  buscaEm,
  filtros = [],
  filtrosIniciais,
  detalhe,
  aoClicar,
  chaveDaLinha,
  nomeCsv,
  unidade = ["linha", "linhas"],
  ordemInicial,
  rotuloTotal,
}: Props) {
  // «busca» no endereço preenche a caixa de procurar; o resto são os filtros
  const separar = (f?: Record<string, string>) => {
    const { busca: b = "", ...resto } = f ?? {};
    return { b, resto };
  };
  const [busca, setBusca] = useState(separar(filtrosIniciais).b);
  const [escolhas, setEscolhas] = useState<Record<string, string>>(separar(filtrosIniciais).resto);
  const [ordem, setOrdem] = useState<{ chave: string; asc: boolean } | null>(ordemInicial ?? null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [limite, setLimite] = useState(PASSO);
  const [limiteCel, setLimiteCel] = useState(PASSO_CELULAR);
  const [mostrar, setMostrar] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(colunas.map((c) => [c.chave, !c.oculta])),
  );
  const [seletor, setSeletor] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const caixaSeletor = useRef<HTMLDivElement>(null);

  // os filtros que chegam pelo endereço mudam quando se clica noutro número da visão geral
  const chaveIniciais = JSON.stringify(filtrosIniciais ?? {});
  useEffect(() => {
    const { b, resto } = separar(filtrosIniciais);
    setEscolhas(resto);
    setBusca(b);
    setLimite(PASSO);
    setLimiteCel(PASSO_CELULAR);
  }, [chaveIniciais]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!seletor) return;
    const fora = (e: MouseEvent) => {
      if (caixaSeletor.current && !caixaSeletor.current.contains(e.target as Node)) setSeletor(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [seletor]);

  const visiveisCols = colunas.filter((c) => mostrar[c.chave]);

  const opcoes = useMemo(() => {
    const o: Record<string, string[]> = {};
    for (const f of filtros) {
      const vals = [...new Set(linhas.map((l) => valorFiltro(f, l)))];
      vals.sort((a, b) => {
        if (f.ordem) {
          const ia = f.ordem.indexOf(a);
          const ib = f.ordem.indexOf(b);
          if (ia !== ib) return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        }
        return a.localeCompare(b, "pt-BR");
      });
      // um filtro vindo do endereço que não existe nestas linhas continua visível (para poder limpar)
      const e = escolhas[f.chave];
      if (e && !vals.includes(e)) vals.unshift(e);
      o[f.chave] = vals;
    }
    return o;
  }, [linhas, filtros, escolhas]);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca);
    const campos = buscaEm ?? colunas.map((c) => c.chave);
    let r = linhas.filter((l) => {
      for (const f of filtros) {
        const e = escolhas[f.chave];
        if (e && valorFiltro(f, l) !== e) return false;
      }
      if (!termo) return true;
      return campos.some((c) => {
        const v = l[c];
        return v !== null && v !== undefined && semAcento(Array.isArray(v) ? v.join(" ") : String(v)).includes(termo);
      });
    });
    if (ordem) {
      const col = colunas.find((c) => c.chave === ordem.chave);
      const val = (l: Linha) => (col?.ordenarPor ? col.ordenarPor(l) : (l[ordem.chave] as string | number | null));
      r = [...r].sort((a, b) => {
        const x = val(a);
        const y = val(b);
        const vx = x === null || x === undefined || x === "" || (typeof x === "number" && !Number.isFinite(x));
        const vy = y === null || y === undefined || y === "" || (typeof y === "number" && !Number.isFinite(y));
        if (vx && vy) return 0;
        if (vx) return 1;
        if (vy) return -1;
        const cmp =
          typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR");
        return ordem.asc ? cmp : -cmp;
      });
    }
    return r;
  }, [linhas, busca, escolhas, ordem, colunas, filtros, buscaEm]);

  const clicarTitulo = (c: Coluna) =>
    setOrdem((o) =>
      o?.chave === c.chave ? (o.asc === !c.direita ? { chave: c.chave, asc: !o.asc } : null) : { chave: c.chave, asc: !c.direita },
    );

  const temFiltro = !!busca || Object.values(escolhas).some(Boolean);
  const limpar = () => {
    setBusca("");
    setEscolhas({});
    setLimite(PASSO);
    setLimiteCel(PASSO_CELULAR);
  };
  const nFiltros = Object.values(escolhas).filter(Boolean).length;
  const rotuloRodape = (v: Linha[]) =>
    rotuloTotal ? rotuloTotal(v) : `Total · ${numero(v.length)} ${v.length === 1 ? unidade[0] : unidade[1]}`;

  const exportar = () => {
    baixarCsv(
      `${nomeCsv}.csv`,
      visiveisCols.map((c) => c.titulo),
      visiveis.map((l) => visiveisCols.map((c) => textoDaCelula(c, l))),
    );
  };

  const nCols = visiveisCols.length + (detalhe ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* barra de busca e filtros */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative block flex-1 lg:min-w-[16rem] lg:max-w-sm">
            <span className="mb-1 block text-[13px] font-medium text-muted-foreground">Buscar</span>
            <Search className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setLimite(PASSO);
                setLimiteCel(PASSO_CELULAR);
              }}
              placeholder="cidade, parceiro ou estado"
              className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          {filtros.length > 0 && (
            <button
              type="button"
              onClick={() => setFiltrosAbertos((v) => !v)}
              aria-expanded={filtrosAbertos}
              className="inline-flex h-11 items-center justify-between rounded-lg border border-border px-3 text-sm sm:hidden"
            >
              <span>
                Filtros
                {nFiltros ? ` (${nFiltros} ${nFiltros === 1 ? "ligado" : "ligados"})` : ""}
              </span>
              <ChevronDown className={cn("h-4 w-4 transition-transform", filtrosAbertos && "rotate-180")} />
            </button>
          )}
          <div className={cn("grid-cols-2 gap-3 sm:flex sm:flex-wrap", filtrosAbertos ? "grid" : "hidden")}>
            {filtros.map((f) => (
              <label key={f.chave} className="block min-w-0 text-sm">
                <span className="mb-1 block text-[13px] font-medium text-muted-foreground">{f.titulo}</span>
                <select
                  value={escolhas[f.chave] ?? ""}
                  onChange={(e) => {
                    setEscolhas((s) => ({ ...s, [f.chave]: e.target.value }));
                    setLimite(PASSO);
                    setLimiteCel(PASSO_CELULAR);
                  }}
                  className={cn(
                    "h-11 w-full rounded-lg border bg-background px-2 text-sm sm:w-auto sm:max-w-[13rem]",
                    escolhas[f.chave] ? "border-primary ring-1 ring-primary" : "border-input",
                  )}
                >
                  <option value="">todos</option>
                  {opcoes[f.chave]?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            {temFiltro && (
              <button
                type="button"
                onClick={limpar}
                className="inline-flex h-11 items-center gap-1 rounded-lg px-3 text-sm text-primary hover:bg-secondary"
              >
                <X className="h-4 w-4" /> limpar filtros
              </button>
            )}
            <div className="relative hidden md:block" ref={caixaSeletor}>
              <button
                type="button"
                onClick={() => setSeletor((v) => !v)}
                aria-expanded={seletor}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-secondary"
              >
                <Columns3 className="h-4 w-4" /> Escolher informações
                <span className="text-[13px] text-muted-foreground">
                  ({visiveisCols.length} de {colunas.length})
                </span>
              </button>
              {seletor && (
                <div className="absolute right-0 z-20 mt-2 max-h-[60vh] w-64 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-lg">
                  <p className="px-2 pb-1 pt-1 text-[13px] font-medium text-muted-foreground">Mostrar</p>
                  {colunas.map((c) => (
                    <label key={c.chave} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary">
                      <input
                        type="checkbox"
                        checked={!!mostrar[c.chave]}
                        onChange={() => setMostrar((m) => ({ ...m, [c.chave]: !m[c.chave] }))}
                        className="h-4 w-4 accent-[hsl(var(--primary))]"
                      />
                      {c.titulo}
                    </label>
                  ))}
                  <div className="mt-1 flex justify-between border-t border-border px-2 pt-2 text-[13px]">
                    <button type="button" className="text-primary hover:underline" onClick={() => setMostrar(Object.fromEntries(colunas.map((c) => [c.chave, true])))}>
                      todas
                    </button>
                    <button type="button" className="text-primary hover:underline" onClick={() => setMostrar(Object.fromEntries(colunas.map((c) => [c.chave, !c.oculta])))}>
                      voltar ao padrão
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={exportar}
              disabled={!visiveis.length}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-secondary disabled:opacity-40"
              title="Baixa para o Excel o que está na tela"
            >
              <Download className="h-4 w-4" /> Baixar planilha
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {temFiltro ? (
            <>
              <strong className="text-foreground">{numero(visiveis.length)}</strong> de {numero(linhas.length)}{" "}
              {linhas.length === 1 ? unidade[0] : unidade[1]}, com o filtro ligado
            </>
          ) : (
            <>
              <strong className="text-foreground">{numero(linhas.length)}</strong> {linhas.length === 1 ? unidade[0] : unidade[1]}
            </>
          )}
        </p>
      </div>

      {/* no celular: cartão CURTO por linha — a cidade, o valor, as etiquetas e uma linha miúda; 30 por vez */}
      <ul className="space-y-2 md:hidden">
        {visiveis.length === 0 && (
          <li className="rounded-xl border border-border bg-card px-4 py-10 text-center text-muted-foreground">
            {linhas.length ? "Nenhum resultado com esse filtro. Toque em «limpar filtros»." : "Ainda não há informações aqui."}
          </li>
        )}
        {visiveis.slice(0, limiteCel).map((l, i) => {
          const k = chaveDaLinha(l, i);
          const primeira = colunas[0];
          const marcadas = colunas.filter((c) => c.celular);
          const usar = marcadas.length ? marcadas : visiveisCols.slice(1, 4).map((c) => ({ ...c, celular: "texto" as const }));
          const val = usar.find((c) => c.celular === "valor");
          const etiquetas = usar.filter((c) => c.celular === "etiqueta");
          const textos = usar.filter((c) => c.celular === "texto");
          const cel = (c: Coluna) => (c.render ? c.render(l) : texto(l[c.chave]));
          const estaAberta = aberta === k;
          return (
            <li
              key={k}
              className={cn("rounded-xl border border-border bg-card px-4 py-3 shadow-sm", (aoClicar || detalhe) && "cursor-pointer active:bg-secondary/60")}
              onClick={aoClicar ? () => aoClicar(l) : detalhe ? () => setAberta(estaAberta ? null : k) : undefined}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-[15px] leading-snug">{primeira && cel(primeira)}</div>
                {val && <div className="shrink-0 whitespace-nowrap text-lg font-semibold tabular-nums text-primary-dark">{val.soma === "reais" ? reaisCurto(l[val.chave]) : cel(val)}</div>}
              </div>
              {etiquetas.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{etiquetas.map((c) => <span key={c.chave}>{cel(c)}</span>)}</div>}
              {textos.length > 0 && (
                <p className="mt-1.5 text-[13px] text-muted-foreground">
                  {textos.map((c, j) => (
                    <span key={c.chave}>
                      {j > 0 && " · "}
                      {cel(c)}
                    </span>
                  ))}
                </p>
              )}
              {detalhe && estaAberta && (
                <div className="mt-4 border-t border-border pt-4" onClick={(e) => e.stopPropagation()}>
                  {detalhe(l)}
                </div>
              )}
            </li>
          );
        })}
        {visiveis.length > limiteCel && (
          <li>
            <button
              type="button"
              onClick={() => setLimiteCel((x) => x + PASSO_CELULAR)}
              className="min-h-11 w-full rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-primary active:bg-secondary"
            >
              Mostrar mais {Math.min(PASSO_CELULAR, visiveis.length - limiteCel)} (faltam {numero(visiveis.length - limiteCel)})
            </button>
          </li>
        )}
        {visiveis.length > 0 && visiveisCols.some((c) => c.soma === "reais") && (
          <li className="rounded-xl border-2 border-border bg-secondary/50 px-4 py-3 text-sm">
            <p className="font-semibold">{rotuloRodape(visiveis)}</p>
            <p className="mt-1 text-muted-foreground">
              {visiveisCols
                .filter((c) => c.soma === "reais")
                .slice(0, 2)
                .map((c) => `${c.titulo}: ${reais(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))}`)
                .join(" · ")}
            </p>
          </li>
        )}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card shadow-sm md:block">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="border-b border-border bg-secondary/70 text-secondary-foreground">
            <tr>
              {detalhe && <th className="w-8 px-2 py-3" aria-label="Abrir detalhes" />}
              {visiveisCols.map((c) => (
                <th key={c.chave} className={cn("whitespace-nowrap px-4 py-3 text-[13px] font-semibold", c.direita && "text-right")}>
                  <button
                    type="button"
                    onClick={() => clicarTitulo(c)}
                    className={cn("inline-flex items-center gap-1 hover:text-primary", c.direita && "flex-row-reverse")}
                    title="Ordenar por esta coluna"
                  >
                    {c.titulo}
                    {ordem?.chave === c.chave ? (
                      ordem.asc ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={nCols} className="px-4 py-12 text-center text-muted-foreground">
                  {linhas.length ? "Nenhum resultado com esse filtro. Toque em «limpar filtros»." : "Ainda não há informações aqui."}
                </td>
              </tr>
            )}
            {visiveis.slice(0, limite).map((l, i) => {
              const k = chaveDaLinha(l, i);
              const estaAberta = aberta === k;
              const clicavel = !!(detalhe || aoClicar);
              return (
                <Fragment key={k}>
                  <tr
                    className={cn(
                      "border-t border-border/70 align-middle",
                      clicavel && "cursor-pointer hover:bg-secondary/60",
                      estaAberta && "bg-secondary/60",
                    )}
                    onClick={
                      aoClicar ? () => aoClicar(l) : detalhe ? () => setAberta(estaAberta ? null : k) : undefined
                    }
                  >
                    {detalhe && (
                      <td className="px-2 py-3 text-muted-foreground">
                        {estaAberta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </td>
                    )}
                    {visiveisCols.map((c, idx) => (
                      <td
                        key={c.chave}
                        className={cn(
                          "px-4 py-3",
                          idx === 0 && "min-w-[11rem]",
                          c.direita && "whitespace-nowrap text-right tabular-nums",
                          c.larga && "min-w-[18rem]",
                        )}
                      >
                        {c.render ? c.render(l) : ((l[c.chave] as ReactNode) ?? "—")}
                      </td>
                    ))}
                  </tr>
                  {detalhe && estaAberta && (
                    <tr className="border-t border-border bg-muted/40">
                      <td colSpan={nCols} className="px-4 py-5" onClick={(e) => e.stopPropagation()}>
                        {detalhe(l)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {visiveis.length > 0 && (
            <tfoot className="border-t-2 border-border bg-secondary/50 font-semibold">
              <tr>
                {detalhe && <td />}
                {visiveisCols.map((c, idx) => (
                  <td key={c.chave} className={cn("px-4 py-3", c.direita && "whitespace-nowrap text-right tabular-nums")}>
                    {c.soma === "reais"
                      ? reais(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                      : c.soma === "numero"
                        ? numero(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                        : typeof c.soma === "function"
                          ? c.soma(visiveis)
                          : idx === 0
                            ? rotuloRodape(visiveis)
                            : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {visiveis.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((x) => x + PASSO)}
          className="hidden min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-primary hover:bg-secondary md:inline-block"
        >
          Mostrar mais {Math.min(PASSO, visiveis.length - limite)} (faltam {numero(visiveis.length - limite)})
        </button>
      )}
    </div>
  );
}

/** Descrição do topo: 2 linhas e «mais» (no celular a explicação não empurra a tela para baixo). */
function Descricao({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="max-w-3xl pt-1 text-[15px] leading-relaxed text-muted-foreground">
      <div className={cn(!aberta && "line-clamp-2 sm:line-clamp-none")}>{children}</div>
      {!aberta && (
        <button type="button" onClick={() => setAberta(true)} className="min-h-11 text-sm font-medium text-primary sm:hidden">
          mais
        </button>
      )}
    </div>
  );
}

/** Moldura comum das páginas: título em frase, «o que é isto», carregando / erro / vazio com texto de gente. */
export function Pagina({
  titulo,
  sobretitulo,
  descricao,
  carregando,
  erro,
  vazio,
  textoVazio,
  onRecarregar,
  lidoEm,
  acoes,
  children,
}: {
  titulo: ReactNode;
  sobretitulo?: ReactNode;
  descricao?: ReactNode;
  carregando?: boolean;
  erro?: string | null;
  vazio?: boolean;
  textoVazio?: ReactNode;
  onRecarregar?: () => void;
  /** a hora em que os dados foram lidos (aparece ao lado do Atualizar) */
  lidoEm?: Date;
  acoes?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          {sobretitulo && <div className="text-sm font-medium text-primary">{sobretitulo}</div>}
          <h1 className="font-display text-2xl font-semibold text-primary-dark sm:text-3xl">{titulo}</h1>
          <div className="rule-gold" />
          {descricao && <Descricao>{descricao}</Descricao>}
        </div>
        <div className="flex items-center gap-2">
          {acoes}
          {onRecarregar && (
            <div className="flex items-center gap-2">
              {lidoEm && !carregando && <span className="text-[13px] text-muted-foreground">{lidoAs(lidoEm)}</span>}
              <button
                type="button"
                onClick={onRecarregar}
                disabled={carregando}
                className="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm hover:bg-secondary disabled:opacity-50"
                title="Buscar os números mais recentes"
                aria-label="Atualizar: buscar os números mais recentes"
              >
                <RefreshCw className={cn("h-4 w-4", carregando && "animate-spin")} /> <span className="hidden sm:inline">Atualizar</span>
              </button>
            </div>
          )}
        </div>
      </header>
      {carregando ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-6 text-[15px] text-muted-foreground">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Buscando as informações… leva só alguns segundos.
        </div>
      ) : erro ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-[15px] text-red-900">
          <p className="font-semibold">Não consegui buscar as informações agora.</p>
          <p className="mt-1">{erro}</p>
          {onRecarregar && (
            <button type="button" onClick={onRecarregar} className="mt-3 min-h-11 font-medium underline underline-offset-2">
              Tentar de novo
            </button>
          )}
        </div>
      ) : vazio ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-6 text-[15px] text-muted-foreground">
          {textoVazio ?? "Ainda não há informações aqui."}
        </div>
      ) : (
        children
      )}
    </section>
  );
}
