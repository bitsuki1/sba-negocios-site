import { useMemo } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import { numero, reais, reaisCurto, useVarios, type Linha } from "./dados";
import { EM_NEGOCIACAO, Legenda, LEGENDA_ENVIO, LEGENDA_ETAPAS, LEGENDA_SITUACOES, ORDEM_ETAPAS, SEM_PARCEIRO, nomeDoSlug, nomeParceiro } from "./rotulos";
import {
  BUSCA_CIDADE,
  BarraEtapas,
  Cartao,
  FILTROS_CIDADE,
  LegendaBarra,
  agruparParceiros,
  caminhoCidade,
  caminhoParceiro,
  colunasCidade,
  corEtapa,
  s,
  useNomesConcorrentes,
  type Parceiro,
} from "./comum";

// ============================================================================
// Parceiros: quem leva as cidades (campo «Parceiro SBA» do Cadastro, e o
// sub-parceiro), com o valor somado e onde está cada cidade na venda.
// «base» decide o recorte: Tema 1130 (todas as cidades do controle) ou CRM
// (só as que estão no Cadastro do dono).
// ============================================================================

type Base = { caminho: string; produto: string; soCadastro: boolean };
export const BASE_1130: Base = { caminho: "/admin/tema-1130", produto: "Tema 1130", soCadastro: false };
export const BASE_CRM: Base = { caminho: "/admin/crm", produto: "CRM", soCadastro: true };

type Dados = { admin_controle?: Linha[]; admin_concorrentes?: Linha[] };

function useCidades(base: Base) {
  const r = useVarios<Dados>(["admin_controle", "admin_concorrentes"]);
  const linhas = useMemo(
    () => (r.dados?.admin_controle ?? []).filter((l) => !base.soCadastro || l.no_cadastro),
    [r.dados, base.soCadastro],
  );
  const nomes = useNomesConcorrentes(r.dados?.admin_concorrentes);
  return { ...r, linhas, nomes };
}

export function Parceiros({ base }: { base: Base }) {
  const { linhas, erro, carregando, recarregar, dados } = useCidades(base);
  const navegar = useNavigate();
  const lista = useMemo(() => agruparParceiros(linhas), [linhas]);

  const colunas: Coluna[] = [
    {
      chave: "nome",
      titulo: "Parceiro",
      render: (l) => (
        <Link
          to={caminhoParceiro(base.caminho, s(l, "nome"))}
          onClick={(e) => e.stopPropagation()}
          className={cn("font-medium hover:text-primary hover:underline", l.nome === SEM_PARCEIRO ? "italic text-muted-foreground" : "text-primary-dark")}
        >
          {s(l, "nome")}
        </Link>
      ),
    },
    {
      chave: "subs",
      titulo: "Sub-parceiros",
      render: (l) => {
        const subs = (l as Parceiro).subs;
        return subs.length ? <span className="line-clamp-2 max-w-[16rem] text-muted-foreground">{subs.join(", ")}</span> : <span className="text-muted-foreground">—</span>;
      },
      csv: (l) => (l as Parceiro).subs.join(", "),
      ordenarPor: (l) => (l as Parceiro).subs.length || null,
    },
    { chave: "cidades", titulo: "Cidades", direita: true, render: (l) => numero(l.cidades), soma: "numero" },
    { chave: "valor", titulo: "Valor conservador", direita: true, render: (l) => reais(l.valor), soma: "reais" },
    { chave: "provavel", titulo: "Valor provável", direita: true, oculta: true, render: (l) => reais(l.provavel), soma: "reais" },
    { chave: "prontas", titulo: "Prontas para enviar", direita: true, render: (l) => numero(l.prontas), soma: "numero" },
    { chave: "negociacao", titulo: "Em negociação", direita: true, render: (l) => numero(l.negociacao), soma: "numero" },
    {
      chave: "etapas",
      titulo: "Onde estão na venda",
      render: (l) => <BarraEtapas etapas={(l as Parceiro).etapas} total={(l as Parceiro).cidades} />,
      csv: (l) => ORDEM_ETAPAS.filter((e) => (l as Parceiro).etapas[e]).map((e) => `${e}: ${(l as Parceiro).etapas[e]}`).join(" · "),
      ordenarPor: (l) => (l as Parceiro).negociacao,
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
      sobretitulo={base.produto}
      titulo="Parceiros e as cidades de cada um"
      descricao={
        base.soCadastro
          ? "Quem está levando as cidades do Cadastro: quantas são, quanto somam e em que etapa da venda está cada uma. Clique num parceiro para ver as cidades dele."
          : "Quem está levando cada cidade (o campo «Parceiro» do Cadastro), quanto as cidades dele somam e em que etapa da venda estão. Clique num parceiro para ver as cidades dele."
      }
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Cartao titulo="Parceiros com cidade" valor={numero(lista.filter((p) => p.nome !== SEM_PARCEIRO).length)} />
          <Cartao titulo="Cidades com parceiro" valor={numero(lista.filter((p) => p.nome !== SEM_PARCEIRO).reduce((a, p) => a + p.cidades, 0))} />
          <Cartao
            titulo="Cidades sem parceiro preenchido"
            valor={numero(lista.find((p) => p.nome === SEM_PARCEIRO)?.cidades ?? 0)}
            detalhe={<>somam {reaisCurto(lista.find((p) => p.nome === SEM_PARCEIRO)?.valor ?? 0)}</>}
            para={lista.some((p) => p.nome === SEM_PARCEIRO) ? caminhoParceiro(base.caminho, SEM_PARCEIRO) : undefined}
          />
        </div>
        <LegendaBarra />
        <Tabela
          linhas={lista}
          colunas={colunas}
          buscaEm={["nome", "subs"]}
          chaveDaLinha={(l) => s(l, "nome")}
          aoClicar={(l) => navegar(caminhoParceiro(base.caminho, s(l, "nome")))}
          nomeCsv={`parceiros-${base.soCadastro ? "crm" : "tema-1130"}`}
          unidade={["parceiro", "parceiros"]}
          ordemInicial={{ chave: "valor", asc: false }}
        />
      </div>
    </Pagina>
  );
}

export function ParceiroDetalhe({ base }: { base: Base }) {
  const { slug = "" } = useParams();
  const nome = nomeDoSlug(slug);
  const [params] = useSearchParams();
  const { linhas, nomes, erro, carregando, recarregar, dados } = useCidades(base);
  const navegar = useNavigate();
  const minhas = useMemo(() => linhas.filter((l) => nomeParceiro(l) === nome), [linhas, nome]);
  const p = useMemo(() => agruparParceiros(minhas)[0], [minhas]);
  const iniciais = useMemo(() => Object.fromEntries([...params.entries()]), [params]);
  const voltar = (
    <Link to={`${base.caminho}/parceiros`} className="inline-flex items-center gap-1 hover:underline">
      <ArrowLeft className="h-4 w-4" /> {base.produto} · Parceiros
    </Link>
  );

  return (
    <Pagina
      sobretitulo={voltar}
      titulo={nome === SEM_PARCEIRO ? "Cidades sem parceiro preenchido" : nome}
      descricao={
        nome === SEM_PARCEIRO
          ? "Cidades em que o campo «Parceiro» do Cadastro está vazio. Clique numa cidade para abrir tudo dela."
          : `As cidades que ${nome} está levando${p?.subs.length ? ` (com ${p.subs.join(", ")})` : ""}. Clique numa cidade para abrir tudo dela.`
      }
      carregando={carregando}
      erro={erro}
      vazio={!!dados && minhas.length === 0}
      textoVazio={`Não achei cidades de «${nome}» no banco. O nome pode ter mudado no Cadastro: volte à lista de parceiros.`}
      onRecarregar={recarregar}
    >
      {p && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Cartao tom="destaque" titulo="Valor conservador somado" valor={reaisCurto(p.valor)} detalhe={<>provável {reaisCurto(p.provavel)}</>} />
            <Cartao titulo="Cidades" valor={numero(p.cidades)} detalhe={p.concorrente ? <>{numero(p.concorrente)} com concorrente</> : "nenhuma com concorrente"} />
            <Cartao tom="verde" titulo="Prontas para enviar" valor={numero(p.prontas)} />
            <Cartao titulo="Em negociação" valor={numero(p.negociacao)} detalhe={<>{numero(p.perdidas)} perdidas</>} />
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Por etapa do CRM — clique para filtrar a tabela</p>
            <div className="flex flex-wrap gap-2">
              {ORDEM_ETAPAS.filter((e) => p.etapas[e]).map((e) => (
                <Link
                  key={e}
                  to={`?etapa=${encodeURIComponent(e)}`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm hover:border-primary",
                    iniciais.etapa === e ? "border-primary bg-secondary" : "border-border",
                  )}
                >
                  <span className={cn("h-2.5 w-2.5 rounded-full", corEtapa(e))} />
                  {e} <strong className="tabular-nums">{numero(p.etapas[e])}</strong>
                </Link>
              ))}
              {iniciais.etapa && (
                <Link to="?" className="px-2 py-1.5 text-sm text-primary hover:underline">
                  ver todas
                </Link>
              )}
            </div>
            {EM_NEGOCIACAO.some((e) => p.etapas[e]) ? null : (
              <p className="mt-3 text-sm text-muted-foreground">Nenhuma cidade deste parceiro está em negociação agora.</p>
            )}
          </div>
          <Tabela
            linhas={minhas}
            colunas={colunasCidade(nomes, { semParceiro: nome !== SEM_PARCEIRO }).map((c) => (c.chave === "sub_parceiro" && p.subs.length ? { ...c, oculta: false } : c))}
            buscaEm={BUSCA_CIDADE}
            filtros={FILTROS_CIDADE.filter((f) => f.chave !== "parceiro")}
            filtrosIniciais={iniciais}
            chaveDaLinha={(l) => s(l, "chave")}
            aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
            nomeCsv={`cidades-${nome}`}
            unidade={["cidade", "cidades"]}
            ordemInicial={{ chave: "valor_conservador", asc: false }}
          />
          <Legenda
            grupos={[
              { titulo: "Etapa do CRM", itens: LEGENDA_ETAPAS },
              { titulo: "Situação", itens: LEGENDA_SITUACOES },
              { titulo: "Pode enviar?", itens: LEGENDA_ENVIO },
            ]}
          />
        </div>
      )}
    </Pagina>
  );
}

