import { useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import { numero, reais, reaisCurto, useVarios, type Linha } from "./dados";
import { Legenda, LEGENDA_ENVIO, LEGENDA_ETAPAS, LEGENDA_SITUACOES, ORDEM_ETAPAS, SEM_PARCEIRO, nomeDoSlug } from "./rotulos";
import { ROTULO_SBA, agruparParceiros, diasDesde, grupoParceiro, mapaCrm, rodapeParceiros, type Parceiro } from "./contas";
import { BASE_PARCEIROS, BUSCA_CIDADE, BarraEtapas, Cartao, LegendaBarra, caminhoCidade, caminhoParceiro, colunasCidade, corEtapa, filtrosCidade, s, useNomesConcorrentes } from "./comum";
import { CartaoPasso, useAlvos } from "./crm";

// ============================================================================
// Parceiros (UMA página, no CRM, para todos os produtos): quem vende cada
// cidade, quanto as cidades de cada um valem e em que etapa estão.
// A base é o controle inteiro, e a conta é a de contas.ts — a mesma da página
// «Hoje» e do resumo do Tema 1130. «Sem parceiro» nunca conta como parceiro, e
// as cidades com parceiro «SBA» ficam num grupo à parte (decisão do dono pendente).
// ============================================================================

type Dados = { admin_controle?: Linha[]; admin_concorrentes?: Linha[] };

function useCidades() {
  const r = useVarios<Dados>(["admin_controle", "admin_concorrentes"]);
  const crm = useAlvos();
  const linhas = useMemo(() => r.dados?.admin_controle ?? [], [r.dados]);
  const nomes = useNomesConcorrentes(r.dados?.admin_concorrentes);
  const mapa = useMemo(() => mapaCrm(crm.dados), [crm.dados]);
  return { ...r, linhas, nomes, mapa, alvos: crm.dados };
}

export function Parceiros() {
  const { linhas, mapa, erro, carregando, recarregar, dados, lidoEm } = useCidades();
  const navegar = useNavigate();
  const lista = useMemo(() => agruparParceiros(linhas, mapa), [linhas, mapa]);
  const externos = lista.filter((p) => p.classe === "externo");
  const sba = lista.find((p) => p.classe === "sba");
  const vazio = lista.find((p) => p.classe === "vazio");

  const colunas: Coluna[] = [
    {
      chave: "nome",
      titulo: "Parceiro",
      render: (l) => (
        <Link
          to={caminhoParceiro(BASE_PARCEIROS, s(l, "nome"))}
          onClick={(e) => e.stopPropagation()}
          className={cn("font-medium hover:text-primary hover:underline", (l as Parceiro).classe !== "externo" ? "italic text-muted-foreground" : "text-primary-dark")}
        >
          {s(l, "nome")}
        </Link>
      ),
    },
    {
      chave: "subs",
      titulo: "Parceiros de apoio",
      render: (l) => {
        const subs = (l as Parceiro).subs;
        return subs.length ? <span className="line-clamp-2 max-w-[16rem] text-muted-foreground">{subs.join(", ")}</span> : <span className="text-muted-foreground">—</span>;
      },
      csv: (l) => (l as Parceiro).subs.join(", "),
      ordenarPor: (l) => (l as Parceiro).subs.length || null,
    },
    { chave: "cidades", titulo: "Cidades", direita: true, render: (l) => numero(l.cidades), soma: "numero" },
    { chave: "valor", titulo: "Valor mínimo", direita: true, celular: "valor", render: (l) => <><span className="md:hidden">{reaisCurto(l.valor)}</span><span className="hidden md:inline">{reais(l.valor)}</span></>, csv: (l) => String(l.valor).replace(".", ","), soma: "reais" },
    { chave: "provavel", titulo: "Valor provável", direita: true, oculta: true, render: (l) => reais(l.provavel), soma: "reais" },
    { chave: "prontas", titulo: "Prontas para mandar", direita: true, render: (l) => numero(l.prontas), soma: "numero" },
    { chave: "negociacao", titulo: "Em negociação", direita: true, render: (l) => numero(l.negociacao), soma: "numero" },
    {
      chave: "etapas",
      titulo: "Etapas",
      celular: "etiqueta",
      render: (l) => <BarraEtapas etapas={(l as Parceiro).etapas} total={(l as Parceiro).cidades} className="w-full min-w-[9rem] md:w-36" />,
      csv: (l) => ORDEM_ETAPAS.filter((e) => (l as Parceiro).etapas[e]).map((e) => `${e}: ${(l as Parceiro).etapas[e]}`).join(" · "),
      ordenarPor: (l) => (l as Parceiro).negociacao,
    },
    {
      chave: "resumo_celular",
      titulo: "Resumo",
      oculta: true,
      celular: "texto",
      render: (l) => {
        const p = l as Parceiro;
        return `${numero(p.cidades)} cidades · ${numero(p.prontas)} ${p.prontas === 1 ? "pronta" : "prontas"} · ${numero(p.negociacao)} em negociação · ${numero(p.concorrente)} com concorrente`;
      },
      csv: () => "",
    },
    ...ORDEM_ETAPAS.map<Coluna>((e) => ({
      chave: `etapa_${e}`,
      titulo: e,
      direita: true,
      oculta: true,
      render: (l) => numero((l as Parceiro).etapas[e] ?? 0),
      csv: (l) => String((l as Parceiro).etapas[e] ?? 0),
      ordenarPor: (l) => (l as Parceiro).etapas[e] ?? 0,
      soma: (v: Linha[]) => numero(v.reduce((a, l) => a + ((l as Parceiro).etapas[e] ?? 0), 0)),
    })),
    { chave: "perdidas", titulo: "Perdidas", direita: true, oculta: true, render: (l) => numero(l.perdidas), soma: "numero" },
    { chave: "concorrente", titulo: "Com concorrente", direita: true, render: (l) => numero(l.concorrente), soma: "numero" },
  ];

  return (
    <Pagina
      sobretitulo="Vendas (CRM)"
      titulo="Parceiros"
      descricao="Quem vende cada cidade, quanto as cidades de cada um valem e em que etapa estão. Toque num parceiro para ver as cidades dele."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Cartao titulo="Parceiros externos" valor={numero(externos.length)} fonte="Nomes diferentes no campo «Parceiro» da planilha, fora «SBA»." />
          <Cartao titulo="Cidades com parceiro externo" valor={numero(externos.reduce((a, p) => a + p.cidades, 0))} detalhe={reaisCurto(externos.reduce((a, p) => a + p.valor, 0))} />
          <Cartao
            titulo={ROTULO_SBA}
            valor={numero(sba?.cidades ?? 0)}
            detalhe={reaisCurto(sba?.valor ?? 0)}
            fonte="Parceiro anotado como «SBA»."
            para={sba ? caminhoParceiro(BASE_PARCEIROS, ROTULO_SBA) : undefined}
          />
          <Cartao
            tom="alerta"
            titulo="Cidades sem parceiro"
            valor={numero(vazio?.cidades ?? 0)}
            detalhe={reaisCurto(vazio?.valor ?? 0)}
            fonte="Campo «Parceiro» vazio (são as cidades fora da sua planilha)."
            para={vazio ? caminhoParceiro(BASE_PARCEIROS, SEM_PARCEIRO) : undefined}
          />
        </div>
        <div className="hidden md:block">
          <LegendaBarra />
        </div>
        <Tabela
          linhas={lista}
          colunas={colunas}
          buscaEm={["nome", "subs"]}
          chaveDaLinha={(l) => s(l, "nome")}
          aoClicar={(l) => navegar(caminhoParceiro(BASE_PARCEIROS, s(l, "nome")))}
          nomeCsv="parceiros"
          unidade={["parceiro", "parceiros"]}
          ordemInicial={{ chave: "valor", asc: false }}
          rotuloTotal={(v) => `Total · ${rodapeParceiros(v as Parceiro[])}`}
        />
      </div>
    </Pagina>
  );
}

export function ParceiroDetalhe() {
  const { slug = "" } = useParams();
  const nome = nomeDoSlug(slug);
  const [params] = useSearchParams();
  const { linhas, nomes, mapa, alvos, erro, carregando, recarregar, dados, lidoEm } = useCidades();
  const navegar = useNavigate();
  const minhas = useMemo(() => linhas.filter((l) => grupoParceiro(l) === nome), [linhas, nome]);
  const p = useMemo(() => agruparParceiros(minhas, mapa)[0], [minhas, mapa]);
  const iniciais = useMemo(() => Object.fromEntries([...params.entries()]), [params]);
  const chaves = useMemo(() => new Set(minhas.map((l) => s(l, "chave"))), [minhas]);
  const meusAlvos = useMemo(() => (alvos ?? []).filter((a) => chaves.has(s(a, "chave_1130"))), [alvos, chaves]);
  const passos = meusAlvos.filter((a) => a.prox_data || a.prox_passo).sort((a, b) => String(a.prox_data ?? "9").localeCompare(String(b.prox_data ?? "9")));
  const ultimo = meusAlvos.map((a) => diasDesde(a.ultimo_contato)).filter((x): x is number => x !== null);
  const valores = useMemo(() => new Map(minhas.map((l) => [s(l, "chave"), l.valor_conservador])), [minhas]);
  const titulo = nome === SEM_PARCEIRO ? "Cidades sem parceiro" : nome;

  return (
    <Pagina
      sobretitulo={
        <Link to={`${BASE_PARCEIROS}/parceiros`} className="inline-flex min-h-11 items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Parceiros
        </Link>
      }
      titulo={titulo}
      descricao={
        nome === SEM_PARCEIRO
          ? "Ninguém foi anotado como parceiro nestas cidades. Toque numa cidade para ver tudo dela."
          : nome === ROTULO_SBA
            ? "Cidades em que a sua planilha diz «SBA» no campo Parceiro. Ainda falta você dizer se isso quer dizer «a SBA vende sozinha» ou «ninguém vende»."
            : `As cidades que ${nome} está vendendo${p?.subs.length ? ` (com ${p.subs.join(", ")})` : ""}. Toque numa cidade para ver tudo dela.`
      }
      carregando={carregando}
      erro={erro}
      vazio={!!dados && minhas.length === 0}
      textoVazio={`Não encontrei cidades de «${nome}». O nome pode ter mudado na sua planilha: volte à lista de parceiros.`}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      {p && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Cartao tom="destaque" titulo="Valor mínimo das cidades" valor={reaisCurto(p.valor)} detalhe={<>provável {reaisCurto(p.provavel)}</>} className="col-span-2 xl:col-span-1" />
            <Cartao titulo="Cidades" valor={numero(p.cidades)} detalhe={p.concorrente ? <>{numero(p.concorrente)} com concorrente</> : "nenhuma com concorrente"} />
            <Cartao tom="verde" titulo="Prontas para mandar" valor={numero(p.prontas)} />
            <Cartao titulo="Em negociação" valor={numero(p.negociacao)} detalhe={<>{numero(p.perdidas)} perdidas</>} />
            <Cartao titulo="Último contato" valor={ultimo.length ? `há ${Math.min(...ultimo)} dias` : "nenhum"} fonte="Registrado no CRM, em qualquer cidade deste parceiro." />
          </div>

          {passos.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-primary-dark">Próximos passos deste parceiro</h2>
              <ul className="grid gap-3 lg:grid-cols-2">
                {passos.slice(0, 4).map((a) => (
                  <CartaoPasso key={s(a, "id")} a={a} valor={valores.get(s(a, "chave_1130"))} />
                ))}
              </ul>
            </section>
          )}

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Toque numa etapa para ver só essas cidades</p>
            <div className="flex flex-wrap gap-2">
              {ORDEM_ETAPAS.filter((e) => p.etapas[e]).map((e) => (
                <Link
                  key={e}
                  to={iniciais.etapa === e ? "?" : `?etapa=${encodeURIComponent(e)}`}
                  className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm hover:border-primary", iniciais.etapa === e ? "border-primary bg-secondary" : "border-border")}
                >
                  <span className={cn("h-2.5 w-2.5 rounded-full", corEtapa(e))} />
                  {e} <strong className="tabular-nums">{numero(p.etapas[e])}</strong>
                </Link>
              ))}
            </div>
          </div>
          <Tabela
            linhas={minhas}
            colunas={colunasCidade(nomes, { semParceiro: nome !== SEM_PARCEIRO, crm: mapa }).map((c) => (c.chave === "sub_parceiro" && p.subs.length ? { ...c, oculta: false } : c))}
            buscaEm={BUSCA_CIDADE}
            filtros={filtrosCidade(mapa).filter((f) => f.chave !== "parceiro" && f.chave !== "tem_parceiro")}
            filtrosIniciais={iniciais}
            chaveDaLinha={(l) => s(l, "chave")}
            aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
            nomeCsv={`cidades-${nome}`}
            unidade={["cidade", "cidades"]}
            ordemInicial={{ chave: "status_crm", asc: true }}
          />
          <Legenda
            grupos={[
              { titulo: "Etapa da venda", itens: LEGENDA_ETAPAS },
              { titulo: "Estudo", itens: LEGENDA_SITUACOES },
              { titulo: "Pode enviar?", itens: LEGENDA_ENVIO },
            ]}
          />
        </div>
      )}
    </Pagina>
  );
}

