import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, ChevronRight, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina } from "./Tabela";
import { TEXTO_PREPARANDO, numero, reaisCurto, useVarios, type Linha } from "./dados";
import { PERDIDA } from "./rotulos";
import { ETAPAS_ATIVAS, REGRA_PRONTAS, contas, diasAte, diasDesde, mapaCrm, somar } from "./contas";
import { Bloco, Cartao, s } from "./comum";
import { CartaoPasso, useAlvos, useAoMudarCrm } from "./crm";

// ============================================================================
// HOJE — a página inicial. Responde «o que faço hoje?»: os próximos passos
// vencidos e de hoje (do CRM), o que está pronto para mandar ao cliente, o que
// está parado, o dinheiro por etapa e uma linha por produto. Os números vêm
// todos de contas() (a mesma conta das outras telas).
// ============================================================================

const CIDADES = "/admin/tema-1130/cidades";
const q = (k: string, v: string) => `${CIDADES}?${k}=${encodeURIComponent(v)}`;

function Faixa({ para, tom, titulo, n, detalhe }: { para: string; tom: "vermelho" | "ambar" | "verde" | "cinza"; titulo: string; n: number; detalhe?: string }) {
  const cor = {
    vermelho: "border-red-200 bg-red-50 text-red-900",
    ambar: "border-amber-200 bg-amber-50 text-amber-900",
    verde: "border-emerald-200 bg-emerald-50 text-emerald-900",
    cinza: "border-border bg-card text-foreground",
  }[tom];
  return (
    <Link to={para} className={cn("flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2.5", cor)}>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium leading-snug">{titulo}</span>
        {detalhe && <span className="block text-[13px] opacity-80">{detalhe}</span>}
      </span>
      <span className="flex items-center gap-1 font-display text-2xl font-semibold tabular-nums">
        {numero(n)} <ChevronRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

export function Hoje({ nome }: { nome?: string }) {
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{ admin_controle?: Linha[]; admin_consorcios?: Linha[] }>(["admin_controle", "admin_consorcios"]);
  const crm = useAlvos();
  useAoMudarCrm(crm.recarregar);
  const linhas = useMemo(() => dados?.admin_controle ?? [], [dados]);
  const alvos = useMemo(() => crm.dados ?? [], [crm.dados]);
  const mapa = useMemo(() => mapaCrm(crm.dados), [crm.dados]);
  const c = useMemo(() => contas(linhas, mapa), [linhas, mapa]);
  const valores = useMemo(() => new Map(linhas.map((l) => [s(l, "chave"), l.valor_conservador])), [linhas]);
  const temCrm = !!crm.dados;

  const vencidos = alvos.filter((a) => (diasAte(a.prox_data) ?? 1) < 0);
  const paraHoje = alvos.filter((a) => diasAte(a.prox_data) === 0);
  const fazerHoje = [...vencidos, ...paraHoje].sort((a, b) => (diasAte(a.prox_data) ?? 0) - (diasAte(b.prox_data) ?? 0)).slice(0, 6);
  const prontasSemContato = c.prontas.filter((l) => {
    const a = mapa.get(s(l, "chave"));
    return a ? (diasDesde(a.ultimo_contato) ?? 999) > 30 : false;
  });
  const parados = alvos.filter(
    (a) => a.produto === "t1130" && (diasDesde(a.etapa_desde) ?? 0) > 21 && !/Perdid|Sem estudo/.test(String(a.etapa)) && (diasDesde(a.ultimo_contato) ?? 999) > 30,
  );
  const perdidasGrandes = c.perdidas.filter((l) => (Number(l.valor_conservador) || 0) >= 20e6);
  const maiorEtapa = Math.max(1, ...ETAPAS_ATIVAS.map((e) => somar(c.porEtapa.get(e.rotulo) ?? [])));
  const consorcios = dados?.admin_consorcios ?? [];
  const porProduto = (p: string) => alvos.filter((a) => a.produto === p).length;
  const dia = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Pagina
      sobretitulo={nome ? `Olá, ${nome.replace(/\s*\(.*\)$/, "")}.` : undefined}
      titulo="Hoje"
      descricao={<span className="first-letter:uppercase">{dia}. O que fazer hoje, o que já pode ir ao cliente e onde a venda está parada.</span>}
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={() => {
        recarregar();
        crm.recarregar();
      }}
      lidoEm={lidoEm}
    >
      <div className="space-y-5 sm:space-y-6">
        {/* faixa de ação */}
        <div className="grid gap-2 sm:grid-cols-3">
          {temCrm ? (
            <>
              <Faixa para="/admin/crm" tom={vencidos.length ? "vermelho" : "cinza"} titulo="Próximos passos vencidos" n={vencidos.length} />
              <Faixa para="/admin/crm" tom={paraHoje.length ? "ambar" : "cinza"} titulo="Marcados para hoje" n={paraHoje.length} />
              <Faixa para={q("envio", "Pode enviar")} tom="verde" titulo="Prontas, sem contato registrado há 30 dias" n={prontasSemContato.length} />
            </>
          ) : (
            <>
              <Faixa para={q("envio", "Pode enviar")} tom="verde" titulo="Prontas para mandar ao cliente" n={c.prontas.length} detalhe={reaisCurto(somar(c.prontas))} />
              <Faixa para={q("situacao", "Esperando o parceiro")} tom="ambar" titulo="Esperando o parceiro pedir" n={c.esperandoParceiro.length} detalhe={reaisCurto(somar(c.esperandoParceiro))} />
              <Faixa para={q("etapa", PERDIDA)} tom="cinza" titulo="Perdidas acima de R$ 20 mi" n={perdidasGrandes.length} detalhe={reaisCurto(somar(perdidasGrandes))} />
            </>
          )}
        </div>

        {/* fazer hoje */}
        <Bloco
          titulo="Fazer hoje"
          subtitulo={temCrm ? "Os próximos passos vencidos e os de hoje, de todos os produtos." : undefined}
          acao={
            temCrm ? (
              <Link to="/admin/crm" className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
                Todos ({numero(vencidos.length + paraHoje.length)}) →
              </Link>
            ) : undefined
          }
        >
          {!temCrm ? (
            <p className="text-[15px] text-muted-foreground">{crm.carregando ? "Buscando…" : `${TEXTO_PREPARANDO} Quando o CRM estiver no ar, os próximos passos aparecem aqui.`}</p>
          ) : fazerHoje.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">Nada vencido nem marcado para hoje.</p>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {fazerHoje.map((a) => (
                <CartaoPasso key={s(a, "id")} a={a} valor={a.chave_1130 ? valores.get(s(a, "chave_1130")) : undefined} />
              ))}
            </ul>
          )}
        </Bloco>

        {/* números-resumo: as mesmas contas das outras telas */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Cartao tom="verde" icone={<Send className="h-5 w-5" />} titulo="Prontas para mandar ao cliente" valor={numero(c.prontas.length)} detalhe={reaisCurto(somar(c.prontas))} fonte={REGRA_PRONTAS} para={q("envio", "Pode enviar")} className="col-span-2 sm:col-span-1" />
          <Cartao icone={<CalendarClock className="h-5 w-5" />} titulo="Em negociação" valor={numero(c.emNegociacao.length)} detalhe={reaisCurto(somar(c.emNegociacao))} fonte="Só os retornos (1º, 2º e 3º), das cidades da sua planilha." para="/admin/crm/funil" />
          <Cartao tom="alerta" icone={<AlertTriangle className="h-5 w-5" />} titulo="Sem parceiro" valor={numero(c.porClasse.vazio.length)} detalhe={reaisCurto(somar(c.porClasse.vazio))} fonte="Campo «Parceiro» vazio (são as cidades fora da sua planilha)." para={q("tem_parceiro", "sem parceiro")} />
          <Cartao titulo="SBA (sem parceiro externo)" valor={numero(c.porClasse.sba.length)} detalhe={reaisCurto(somar(c.porClasse.sba))} fonte="Parceiro anotado como «SBA» na planilha." para={q("tem_parceiro", "SBA (sem parceiro externo)")} className="col-span-2 sm:col-span-1" />
        </div>

        {/* parados */}
        {temCrm && parados.length > 0 && (
          <Bloco titulo="Parados" subtitulo="Na mesma etapa há mais de 21 dias e sem contato há mais de 30.">
            <ul className="divide-y divide-border">
              {parados.slice(0, 8).map((a) => (
                <li key={s(a, "id")} className="flex min-h-11 items-center justify-between gap-2 py-2 text-[15px]">
                  <Link to={`/admin/cidade/${encodeURIComponent(s(a, "chave_1130"))}`} className="font-medium text-primary-dark hover:underline">
                    {s(a, "nome")} <span className="font-normal text-muted-foreground">· {s(a, "uf")}</span>
                  </Link>
                  <span className="text-[13px] text-muted-foreground">há {diasDesde(a.etapa_desde)} dias</span>
                </li>
              ))}
            </ul>
            {parados.length > 8 && <p className="mt-2 text-[13px] text-muted-foreground">e mais {parados.length - 8}.</p>}
          </Bloco>
        )}

        {/* dinheiro por etapa (funil ativo) */}
        <Bloco
          titulo="Dinheiro por etapa da venda"
          subtitulo="Cidades da sua planilha · soma dos valores mínimos medidos — não é receita nem previsão."
          acao={
            <Link to="/admin/crm/funil" className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
              Ver o funil →
            </Link>
          }
        >
          <ul className="space-y-1">
            {ETAPAS_ATIVAS.filter((e) => c.porEtapa.get(e.rotulo)?.length).map((e) => {
              const l = c.porEtapa.get(e.rotulo) ?? [];
              const v = somar(l);
              return (
                <li key={e.codigo}>
                  <Link to={q("etapa", e.rotulo)} className="-mx-2 block min-h-11 rounded-lg px-2 py-1.5 hover:bg-secondary/70">
                    <div className="flex items-baseline justify-between gap-3 text-[15px]">
                      <span>{e.rotulo}</span>
                      <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                        <strong className="text-foreground">{numero(l.length)}</strong> · {reaisCurto(v)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", e.barra)} style={{ width: `${Math.max(2, (v / maiorEtapa) * 100)}%` }} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Fora do funil: {numero(c.perdidas.length)} perdidas ({reaisCurto(somar(c.perdidas))}) · {numero(c.foraDaPlanilha.length)} cidades fora da sua planilha.
          </p>
        </Bloco>

        {/* uma linha por produto */}
        <Bloco titulo="Produtos">
          <ul className="divide-y divide-border text-[15px]">
            {[
              ["/admin/tema-1130", "Tema 1130", `${numero(c.naPlanilha.length)} cidades na sua planilha · ${numero(c.comEstudo.length)} com estudo`],
              ["/admin/residuos", "Resíduos & Energia", `${numero(consorcios.length)} consórcios${temCrm ? ` · ${numero(porProduto("residuos"))} no CRM` : ""}`],
              ["/admin/residuos/homebiogas", "HomeBiogás", temCrm ? `${numero(porProduto("homebiogas"))} prefeituras no CRM` : "ainda sem dados"],
              ["/admin/estabilizador", "Estabilizador de Solo", temCrm ? `${numero(porProduto("estabilizador"))} prefeituras no CRM` : "produto novo, ainda sem dados"],
            ].map(([para, nomeP, det]) => (
              <li key={para}>
                <Link to={para} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:text-primary">
                  <span>
                    <span className="font-medium">{nomeP}</span>
                    <span className="block text-[13px] text-muted-foreground">{det}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </Bloco>
      </div>
    </Pagina>
  );
}
