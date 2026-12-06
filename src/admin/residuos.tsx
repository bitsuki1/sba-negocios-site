import { useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import { ComLinks, data, numero, reais, reaisCurto, texto, useVarios, type Linha } from "./dados";
import { Etiqueta, SEM_PARCEIRO, etapaDoCodigo, codigoEtapaPlanilha, nomeDoSlug, nomeParceiro, selo } from "./rotulos";
import { Bloco, Campos, Cartao, ContatoClicavel, caminhoCidade, caminhoParceiro, n, s } from "./comum";

// ============================================================================
// Resíduos & Energia: os consórcios do programa de lixo da Caixa e do BNDES
// (Chamamento Público Conjunto 01/2022), as prefeituras de cada um e os
// parceiros (da sua planilha) que já vendem o Tema 1130 em alguma delas.
// ============================================================================

const BASE = "/admin/residuos";
type Dados = { admin_consorcios?: Linha[]; admin_controle?: Linha[] };

function nomeConsorcio(c: Linha) {
  return semGrito(s(c, "nome_fantasia") || s(c, "nome_no_resultado"));
}
const noCadastro = (m: Linha) => /^sim/i.test(s(m, "no_cadastro_do_dono"));
/** Nome em CAIXA ALTA vira só a 1ª letra maiúscula (não grita na tela). */
function semGrito(t: string): string {
  if (!t || t !== t.toUpperCase()) return t;
  const minus = new Set(["de", "da", "do", "das", "dos", "e"]);
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && minus.has(w) ? w : /^(cds|cim|cis|rsu)$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}
const etapaMun = (m: Linha) => etapaDoCodigo(codigoEtapaPlanilha(m.cadastro_status, m.cadastro_status_crm));

function useResiduos() {
  const r = useVarios<Dados>(["admin_consorcios", "admin_controle"]);
  const consorcios = useMemo(() => r.dados?.admin_consorcios ?? [], [r.dados]);
  const municipios = useMemo(() => {
    const porIbge = new Map((r.dados?.admin_controle ?? []).filter((c) => c.municipio_ibge).map((c) => [Number(c.municipio_ibge), c]));
    return consorcios.flatMap((c) =>
      ((c.municipios as Linha[]) ?? []).map((m) => {
        const cid = m.codigo_ibge ? porIbge.get(Number(m.codigo_ibge)) : undefined;
        return {
          ...m,
          consorcio: nomeConsorcio(c),
          chave: cid ? s(cid, "chave") : "",
          parceiro: m.cadastro_parceiro,
          populacao: m.populacao_estimada_2025 ?? m.populacao_censo_2022,
        } as Linha;
      }),
    );
  }, [consorcios, r.dados]);
  return { ...r, consorcios, municipios };
}

const somaPor = (l: Linha[], k: string) => l.reduce((a, x) => a + (Number(x[k]) || 0), 0);

// ── Visão geral ──────────────────────────────────────────────────────────────
export function VisaoResiduos() {
  const { consorcios, municipios, erro, carregando, recarregar, dados, lidoEm } = useResiduos();
  const maiores = [...consorcios].sort((a, b) => (n(b, "rsu_coletado_t_dia_2024") ?? 0) - (n(a, "rsu_coletado_t_dia_2024") ?? 0)).slice(0, 5);
  const maior = Math.max(1, ...maiores.map((c) => n(c, "rsu_coletado_t_dia_2024") ?? 0));
  const cad = municipios.filter(noCadastro);
  return (
    <Pagina
      sobretitulo="Resíduos & Energia"
      titulo="Resíduos & Energia: o resumo"
      descricao="Os consórcios de prefeituras que entraram no programa de lixo da Caixa e do BNDES: candidatos a usina e energia. Mostra quanto lixo coletam e onde já temos um parceiro dentro."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && consorcios.length === 0}
      textoVazio="Ainda não há consórcios para mostrar."
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Cartao tom="destaque" titulo="Consórcios" valor={numero(consorcios.length)} detalhe={<>{numero(municipios.length)} prefeituras no total</>} para={`${BASE}/consorcios`} />
          <Cartao titulo="Moradores atendidos" valor={`${(somaPor(consorcios, "populacao_estimada_2025") / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} milhões`} fonte="Estimativa de 2025 (IBGE)." />
          <Cartao titulo="Lixo coletado por dia" valor={`${numero(Math.round(somaPor(consorcios, "rsu_coletado_t_dia_2024")))} toneladas`} fonte="Dado oficial de 2024, do Ministério das Cidades." />
          <Cartao
            tom="verde"
            titulo="Prefeituras já na sua planilha"
            valor={numero(cad.length)}
            detalhe={<>{reaisCurto(somaPor(municipios, "estudo_irrf_minimo"))} em imposto a recuperar nessas cidades</>}
            para={`${BASE}/municipios?cadastro=sim`}
          />
        </div>
        <Bloco
          titulo="Os 5 consórcios que mais coletam lixo"
          subtitulo="Toneladas por dia em 2024, dado oficial do Ministério das Cidades."
          acao={
            <Link to={`${BASE}/consorcios`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
              Todos os consórcios →
            </Link>
          }
        >
          <ol className="space-y-3">
            {maiores.map((c) => (
              <li key={s(c, "protocolo")}>
                <div className="flex items-baseline justify-between gap-3 text-[15px]">
                  <span className="min-w-0 truncate font-medium">
                    {nomeConsorcio(c)} <span className="font-normal text-muted-foreground">· {s(c, "uf")}</span>
                  </span>
                  <span className="whitespace-nowrap tabular-nums">{numero(n(c, "rsu_coletado_t_dia_2024"))} t/dia</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${((n(c, "rsu_coletado_t_dia_2024") ?? 0) / maior) * 100}%` }} />
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {numero(c.n_municipios)} prefeituras · {numero(c.municipios_no_cadastro_do_dono)} na sua planilha · {texto(c.situacao_edital).toLowerCase()} no programa
                </p>
              </li>
            ))}
          </ol>
        </Bloco>
      </div>
    </Pagina>
  );
}

// ── Consórcios ───────────────────────────────────────────────────────────────
export function Consorcios() {
  const { consorcios, erro, carregando, recarregar, dados, lidoEm } = useResiduos();
  const [params] = useSearchParams();
  const iniciais = useMemo(() => Object.fromEntries([...params.entries()]), [params]);
  const colunas: Coluna[] = [
    { chave: "posicao", titulo: "Posição no resultado", direita: true, ordenarPor: (l) => n(l, "posicao") },
    { chave: "nome_no_resultado", titulo: "Consórcio", larga: true, render: (l) => <span className="font-medium text-primary-dark">{nomeConsorcio(l)}</span>, csv: (l) => nomeConsorcio(l) },
    { chave: "uf", titulo: "Estado", celular: "texto" },
    { chave: "situacao_edital", titulo: "Situação no programa", celular: "texto", render: (l) => texto(l.situacao_edital) },
    { chave: "n_municipios", titulo: "Prefeituras", direita: true, celular: "texto", render: (l) => numero(l.n_municipios), ordenarPor: (l) => n(l, "n_municipios"), soma: "numero" },
    { chave: "populacao_estimada_2025", titulo: "População (2025)", direita: true, render: (l) => numero(l.populacao_estimada_2025), ordenarPor: (l) => n(l, "populacao_estimada_2025"), soma: "numero" },
    { chave: "rsu_coletado_t_dia_2024", titulo: "Lixo por dia (toneladas)", direita: true, celular: "valor", render: (l) => numero(l.rsu_coletado_t_dia_2024), ordenarPor: (l) => n(l, "rsu_coletado_t_dia_2024"), soma: "numero" },
    { chave: "municipios_no_cadastro_do_dono", titulo: "Na sua planilha", direita: true, render: (l) => numero(l.municipios_no_cadastro_do_dono), ordenarPor: (l) => n(l, "municipios_no_cadastro_do_dono"), soma: "numero" },
    { chave: "soma_estudos_irrf_minimo", titulo: "Imposto a recuperar (mínimo)", direita: true, render: (l) => reais(l.soma_estudos_irrf_minimo), ordenarPor: (l) => n(l, "soma_estudos_irrf_minimo"), soma: "reais" },
    { chave: "estruturador", titulo: "Quem prepara o projeto", render: (l) => texto(l.estruturador) },
    { chave: "situacao_no_programa", titulo: "Andamento no programa", oculta: true, render: (l) => texto(l.situacao_no_programa) },
    { chave: "cnpj", titulo: "CNPJ", oculta: true, render: (l) => texto(l.cnpj) },
    { chave: "telefone", titulo: "Telefone", oculta: true, render: (l) => texto(l.telefone) },
    { chave: "email", titulo: "E-mail", oculta: true, render: (l) => texto(l.email) },
    { chave: "municipios_com_disposicao_inadequada", titulo: "Prefeituras que usam lixão", oculta: true, direita: true, render: (l) => numero(l.municipios_com_disposicao_inadequada), soma: "numero" },
  ];
  return (
    <Pagina
      sobretitulo="Resíduos & Energia"
      titulo="Consórcios do programa de lixo"
      descricao="Cada consórcio aprovado no programa de 2022 da Caixa e do BNDES. Toque para ver o contato e as prefeituras."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && consorcios.length === 0}
      textoVazio="Ainda não há consórcios para mostrar."
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <Tabela
        linhas={consorcios}
        colunas={colunas}
        buscaEm={["nome_no_resultado", "razao_social_receita", "nome_fantasia", "uf", "cnpj", "ente_responsavel_receita", "estruturador", "protocolo"]}
        filtros={[
          { chave: "uf", titulo: "Estado" },
          { chave: "situacao_edital", titulo: "Situação no programa" },
          { chave: "estruturador", titulo: "Quem prepara o projeto" },
        ]}
        filtrosIniciais={iniciais}
        chaveDaLinha={(l) => s(l, "protocolo")}
        nomeCsv="consorcios-residuos"
        unidade={["consórcio", "consórcios"]}
        ordemInicial={{ chave: "posicao", asc: true }}
        detalhe={(l) => (
          <div className="space-y-5">
            <Campos
              colunas={3}
              itens={[
                ["Nome no resultado", texto(l.nome_no_resultado)],
                ["Nome oficial (Receita Federal)", texto(l.razao_social_receita)],
                ["CNPJ", texto(l.cnpj)],
                ["Protocolo", texto(l.protocolo)],
                ["Situação no programa", texto(l.situacao_no_programa)],
                ["Prefeitura responsável", texto(l.ente_responsavel_receita)],
                ["Fundado em", data(l.aberto_em)],
                ["Situação na Receita", texto(l.situacao_cadastral_receita)],
                ["Sede", texto(l.sede_endereco)],
                ["Telefone", <ContatoClicavel key="t" valor={l.telefone} />],
                ["E-mail", <ContatoClicavel key="m" valor={l.email} />],
                ["Site / outro contato", <ComLinks key="c" valor={l.site_ou_contato_extra} />],
                ["Prefeituras que mandam para lixão", texto(l.municipios_que_mandam_para_lixao)],
                ["Prefeituras que cobram pelo lixo", texto(l.municipios_que_cobram_pelo_manejo)],
                ["Lixo coletado no ano (2024)", l.rsu_coletado_t_ano_2024 != null ? `${numero(l.rsu_coletado_t_ano_2024)} toneladas` : null],
                ["Dirigentes", texto(l.quadro_de_dirigentes_receita)],
              ]}
            />
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">Prefeituras ({(l.municipios as Linha[])?.length ?? 0})</p>
              <div className="flex flex-wrap gap-2">
                {((l.municipios as Linha[]) ?? []).map((m, i) => (
                  <span key={i} className={cn("rounded-full border px-2.5 py-1 text-sm", noCadastro(m) ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-border")}>
                    {s(m, "municipio_nome_ibge") || s(m, "municipio_no_pdf")}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[13px] text-muted-foreground">Em verde: já está na sua planilha.</p>
            </div>
            <p className="text-[13px] text-muted-foreground">Fontes: {texto(l.fonte)}</p>
          </div>
        )}
      />
    </Pagina>
  );
}

// ── Municípios dos consórcios ────────────────────────────────────────────────
function colunasMunicipio(): Coluna[] {
  return [
    {
      chave: "municipio_nome_ibge",
      titulo: "Prefeitura",
      render: (l) =>
        l.chave ? (
          <Link to={caminhoCidade(s(l, "chave"))} onClick={(e) => e.stopPropagation()} className="font-medium text-primary-dark hover:text-primary hover:underline">
            {s(l, "municipio_nome_ibge") || s(l, "municipio_no_pdf")}
          </Link>
        ) : (
          <span className="font-medium">{s(l, "municipio_nome_ibge") || s(l, "municipio_no_pdf")}</span>
        ),
      csv: (l) => s(l, "municipio_nome_ibge") || s(l, "municipio_no_pdf"),
    },
    { chave: "uf", titulo: "Estado" },
    { chave: "consorcio", titulo: "Consórcio", larga: true, celular: "texto" },
    { chave: "parceiro", titulo: "Parceiro", celular: "texto", render: (l) => texto(l.parceiro) },
    { chave: "cadastro_status_crm", titulo: "Etapa da venda", celular: "etiqueta", render: (l) => (noCadastro(l) ? <Etiqueta r={etapaMun(l)} /> : "—"), csv: (l) => (noCadastro(l) ? etapaMun(l).rotulo : "") },
    { chave: "populacao", titulo: "População", direita: true, render: (l) => numero(l.populacao), ordenarPor: (l) => n(l, "populacao"), soma: "numero" },
    { chave: "rsu_coletado_t_dia_2024", titulo: "Lixo por dia (toneladas)", direita: true, celular: "valor", render: (l) => numero(l.rsu_coletado_t_dia_2024), ordenarPor: (l) => n(l, "rsu_coletado_t_dia_2024"), soma: "numero" },
    { chave: "disposicao_inadequada_pct_2024", titulo: "Lixo mal descartado (%)", direita: true, render: (l) => (l.disposicao_inadequada_pct_2024 == null ? "—" : `${numero(l.disposicao_inadequada_pct_2024)}%`), ordenarPor: (l) => n(l, "disposicao_inadequada_pct_2024") },
    { chave: "cobra_pelo_manejo_2024", titulo: "Cobra pelo lixo?", render: (l) => texto(l.cobra_pelo_manejo_2024) },
    { chave: "estudo_irrf_minimo", titulo: "Imposto a recuperar (mínimo)", direita: true, render: (l) => reais(l.estudo_irrf_minimo), ordenarPor: (l) => n(l, "estudo_irrf_minimo"), soma: "reais" },
    { chave: "estudo_irrf_selo", titulo: "Aprovação do estudo", oculta: true, render: (l) => (l.estudo_irrf_selo ? <Etiqueta r={selo(l.estudo_irrf_selo)} /> : "—"), csv: (l) => (l.estudo_irrf_selo ? selo(l.estudo_irrf_selo).rotulo : "") },
    { chave: "cadastro_status", titulo: "Andamento na planilha", oculta: true, render: (l) => texto(l.cadastro_status) },
    { chave: "destino_do_lixo_domiciliar_2024", titulo: "Para onde vai o lixo", oculta: true, larga: true, render: (l) => texto(l.destino_do_lixo_domiciliar_2024) },
    { chave: "forma_de_cobranca_2024", titulo: "Como cobra", oculta: true, render: (l) => texto(l.forma_de_cobranca_2024) },
    { chave: "per_capita_kg_hab_dia_2024", titulo: "Lixo por pessoa (kg/dia)", oculta: true, direita: true, render: (l) => numero(l.per_capita_kg_hab_dia_2024) },
    { chave: "sinisa_respondeu_2024", titulo: "Respondeu à pesquisa oficial de 2024?", oculta: true, render: (l) => texto(l.sinisa_respondeu_2024) },
  ];
}

export function Municipios() {
  const { municipios, erro, carregando, recarregar, dados, lidoEm } = useResiduos();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const iniciais = useMemo(() => Object.fromEntries([...params.entries()]), [params]);
  return (
    <Pagina
      sobretitulo="Resíduos & Energia"
      titulo="Prefeituras dos consórcios"
      descricao="Cada prefeitura, quanto lixo coleta, se já está na sua planilha e se já tem estudo do imposto. As que têm estudo abrem a página da cidade."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && municipios.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <Tabela
        linhas={municipios}
        colunas={colunasMunicipio()}
        buscaEm={["municipio_nome_ibge", "municipio_no_pdf", "uf", "consorcio", "destino_do_lixo_domiciliar_2024", "cadastro_parceiro"]}
        filtros={[
          { chave: "uf", titulo: "Estado" },
          { chave: "consorcio", titulo: "Consórcio" },
          { chave: "cadastro", titulo: "Na sua planilha?", valor: (l) => (noCadastro(l) ? "sim" : "não") },
          { chave: "parceiro", titulo: "Parceiro", valor: (l) => nomeParceiro(l) },
          { chave: "cobra_pelo_manejo_2024", titulo: "Cobra pelo lixo?" },
        ]}
        filtrosIniciais={iniciais}
        chaveDaLinha={(l, i) => `${s(l, "protocolo")}-${s(l, "codigo_ibge")}-${i}`}
        aoClicar={(l) => (l.chave ? navegar(caminhoCidade(s(l, "chave"))) : undefined)}
        nomeCsv="municipios-dos-consorcios"
        unidade={["prefeitura", "prefeituras"]}
        ordemInicial={{ chave: "populacao", asc: false }}
      />
    </Pagina>
  );
}

// ── Parceiros (Resíduos) ─────────────────────────────────────────────────────
interface ParceiroR extends Linha {
  nome: string;
  municipios: number;
  consorcios: string[];
  populacao: number;
  estudo: number;
}
function agrupar(municipios: Linha[]): ParceiroR[] {
  const m = new Map<string, ParceiroR>();
  for (const l of municipios.filter(noCadastro)) {
    const nome = nomeParceiro(l);
    const p = m.get(nome) ?? ({ nome, municipios: 0, consorcios: [], populacao: 0, estudo: 0 } as ParceiroR);
    p.municipios += 1;
    p.populacao += Number(l.populacao) || 0;
    p.estudo += Number(l.estudo_irrf_minimo) || 0;
    if (!p.consorcios.includes(s(l, "consorcio"))) p.consorcios.push(s(l, "consorcio"));
    m.set(nome, p);
  }
  return [...m.values()].sort((a, b) => b.municipios - a.municipios);
}

export function ParceirosResiduos() {
  const { municipios, erro, carregando, recarregar, dados, lidoEm } = useResiduos();
  const navegar = useNavigate();
  const lista = useMemo(() => agrupar(municipios), [municipios]);
  const colunas: Coluna[] = [
    {
      chave: "nome",
      titulo: "Parceiro",
      render: (l) => (
        <Link to={caminhoParceiro(BASE, s(l, "nome"))} onClick={(e) => e.stopPropagation()} className={cn("font-medium hover:text-primary hover:underline", l.nome === SEM_PARCEIRO ? "italic text-muted-foreground" : "text-primary-dark")}>
          {s(l, "nome")}
        </Link>
      ),
    },
    { chave: "municipios", titulo: "Prefeituras nos consórcios", direita: true, celular: "valor", render: (l) => numero(l.municipios), soma: "numero" },
    { chave: "consorcios", titulo: "Em quantos consórcios", direita: true, render: (l) => numero((l as ParceiroR).consorcios.length), csv: (l) => String((l as ParceiroR).consorcios.length), ordenarPor: (l) => (l as ParceiroR).consorcios.length },
    { chave: "populacao", titulo: "População somada", direita: true, render: (l) => numero(l.populacao), soma: "numero" },
    { chave: "estudo", titulo: "Imposto a recuperar (mínimo)", direita: true, celular: "texto", render: (l) => reais(l.estudo), soma: "reais" },
    { chave: "lista_consorcios", titulo: "Quais consórcios", oculta: true, larga: true, render: (l) => (l as ParceiroR).consorcios.join(" · "), csv: (l) => (l as ParceiroR).consorcios.join(" · ") },
  ];
  return (
    <Pagina
      sobretitulo="Resíduos & Energia"
      titulo="Parceiros dentro dos consórcios"
      descricao="Parceiros que já vendem o Tema 1130 em alguma prefeitura de consórcio: são a porta de entrada para oferecer a usina. Toque num parceiro para ver as prefeituras dele."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && lista.length === 0}
      textoVazio="Nenhuma prefeitura dos consórcios está na sua planilha ainda."
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <Tabela
        linhas={lista}
        colunas={colunas}
        buscaEm={["nome", "consorcios"]}
        chaveDaLinha={(l) => s(l, "nome")}
        aoClicar={(l) => navegar(caminhoParceiro(BASE, s(l, "nome")))}
        nomeCsv="parceiros-residuos"
        unidade={["parceiro", "parceiros"]}
        ordemInicial={{ chave: "municipios", asc: false }}
      />
    </Pagina>
  );
}

export function ParceiroResiduos() {
  const { slug = "" } = useParams();
  const nome = nomeDoSlug(slug);
  const { municipios, erro, carregando, recarregar, dados } = useResiduos();
  const navegar = useNavigate();
  const meus = useMemo(() => municipios.filter((m) => noCadastro(m) && nomeParceiro(m) === nome), [municipios, nome]);
  return (
    <Pagina
      sobretitulo={
        <Link to={`${BASE}/parceiros`} className="inline-flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Resíduos & Energia · Parceiros
        </Link>
      }
      titulo={nome}
      descricao={`As prefeituras de consórcios de lixo que ${nome === SEM_PARCEIRO ? "estão na sua planilha sem parceiro" : `${nome} vende na sua planilha`}.`}
      carregando={carregando}
      erro={erro}
      vazio={!!dados && meus.length === 0}
      textoVazio={`Não encontrei prefeituras de consórcio com o parceiro «${nome}».`}
      onRecarregar={recarregar}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <Cartao tom="destaque" titulo="Prefeituras" valor={numero(meus.length)} />
          <Cartao titulo="Consórcios" valor={numero(new Set(meus.map((m) => s(m, "consorcio"))).size)} />
          <Cartao titulo="Imposto a recuperar (mínimo)" valor={reaisCurto(somaPor(meus, "estudo_irrf_minimo"))} className="col-span-2 sm:col-span-1" />
        </div>
        <Tabela
          linhas={meus}
          colunas={colunasMunicipio().filter((c) => c.chave !== "parceiro")}
          buscaEm={["municipio_nome_ibge", "uf", "consorcio"]}
          filtros={[{ chave: "consorcio", titulo: "Consórcio" }]}
          chaveDaLinha={(l, i) => `${s(l, "protocolo")}-${s(l, "codigo_ibge")}-${i}`}
          aoClicar={(l) => (l.chave ? navegar(caminhoCidade(s(l, "chave"))) : undefined)}
          nomeCsv={`residuos-${nome}`}
          unidade={["prefeitura", "prefeituras"]}
          ordemInicial={{ chave: "populacao", asc: false }}
        />
      </div>
    </Pagina>
  );
}
