import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Clock, Handshake, Landmark, Send, Swords, Vault } from "lucide-react";
import { Pagina } from "./Tabela";
import { numero, reaisCurto, useVarios, type Linha } from "./dados";
import { EM_NEGOCIACAO, ORDEM_ETAPAS, etapa, semParceiro } from "./rotulos";
import { Bloco, Cartao, agruparParceiros, caminhoParceiro, corEtapa, s } from "./comum";

// ============================================================================
// Visão geral: os números grandes do que importa, cada um levando à lista já
// filtrada; as cidades em negociação por etapa do CRM; os 5 maiores parceiros.
// ============================================================================

const CIDADES = "/admin/tema-1130/cidades";
const q = (k: string, v: string) => `${CIDADES}?${k}=${encodeURIComponent(v)}`;

function somar(l: Linha[], k = "valor_conservador") {
  return l.reduce((a, x) => a + (Number(x[k]) || 0), 0);
}

export function VisaoGeral({ nome, geral = true }: { nome?: string; geral?: boolean }) {
  const funcoes = geral ? (["admin_controle", "admin_consorcios"] as const) : (["admin_controle"] as const);
  const { dados, erro, carregando, recarregar } = useVarios<{ admin_controle?: Linha[]; admin_consorcios?: Linha[] }>([...funcoes]);
  const linhas = useMemo(() => dados?.admin_controle ?? [], [dados]);

  const conta = useMemo(() => {
    const comEstudo = linhas.filter((l) => l.valor_conservador !== null && l.valor_conservador !== undefined);
    const prontas = linhas.filter((l) => s(l, "pode_enviar").toUpperCase() === "SIM");
    const sem = linhas.filter(semParceiro);
    const conc = linhas.filter((l) => l.tem_concorrente);
    const aguarda = linhas.filter((l) => s(l, "situacao") === "aguarda-pedido");
    const porEtapa = new Map<string, Linha[]>();
    for (const l of linhas) {
      const e = etapa(l.status_crm).rotulo;
      porEtapa.set(e, [...(porEtapa.get(e) ?? []), l]);
    }
    const negociacao = EM_NEGOCIACAO.flatMap((e) => porEtapa.get(e) ?? []);
    return { comEstudo, prontas, sem, conc, aguarda, porEtapa, negociacao };
  }, [linhas]);

  const parceiros = useMemo(() => agruparParceiros(linhas.filter((l) => !semParceiro(l))).slice(0, 5), [linhas]);
  const maiorEtapa = Math.max(1, ...ORDEM_ETAPAS.map((e) => somar(conta.porEtapa.get(e) ?? [])));
  const maiorParceiro = Math.max(1, ...parceiros.map((p) => p.valor));

  const consorcios = dados?.admin_consorcios ?? [];
  const municipios = consorcios.flatMap((c) => (c.municipios as Linha[]) ?? []);

  return (
    <Pagina
      sobretitulo={nome ? `Olá, ${nome.replace(/\s*\(.*\)$/, "")}.` : undefined}
      titulo={geral ? "Como está a SBA hoje" : "Tema 1130 em números"}
      descricao={
        <>
          Os números que importam, lidos agora do banco. <strong className="font-medium text-foreground">Clique em qualquer número</strong> para ver a
          lista das cidades por trás dele. O valor conservador é o piso medido em cada estudo: serve para comparar, não é receita nem previsão.
        </>
      }
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Cartao
            tom="destaque"
            icone={<Vault className="h-5 w-5" />}
            titulo="Cofre total (soma dos valores conservadores)"
            valor={reaisCurto(somar(linhas))}
            detalhe={
              <>
                {numero(conta.comEstudo.length)} cidades com estudo · provável {reaisCurto(somar(linhas, "valor_provavel"))}
              </>
            }
            para="/admin/tema-1130/estudos"
          />
          <Cartao
            tom="verde"
            icone={<Send className="h-5 w-5" />}
            titulo="Prontas para enviar hoje"
            valor={numero(conta.prontas.length)}
            detalhe={<>somam {reaisCurto(somar(conta.prontas))}</>}
            para={q("envio", "Pode enviar")}
          />
          <Cartao
            tom="alerta"
            icone={<Handshake className="h-5 w-5" />}
            titulo="Sem parceiro levando"
            valor={numero(conta.sem.length)}
            detalhe={<>{reaisCurto(somar(conta.sem))} sem ninguém na frente (parceiro vazio ou etapa «Sem parceiro» no Cadastro)</>}
            para={q("tem_parceiro", "sem parceiro")}
          />
          <Cartao
            icone={<Clock className="h-5 w-5" />}
            titulo="Em negociação"
            valor={numero(conta.negociacao.length)}
            detalhe={
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                {EM_NEGOCIACAO.map((e) => (
                  <span key={e}>
                    {e}: <strong className="text-foreground">{numero(conta.porEtapa.get(e)?.length ?? 0)}</strong>
                  </span>
                ))}
              </span>
            }
            para="/admin/crm"
          />
          <Cartao
            icone={<Swords className="h-5 w-5" />}
            titulo="Cidades com concorrente contratado"
            valor={numero(conta.conc.length)}
            detalhe={<>somam {reaisCurto(somar(conta.conc))}</>}
            para={q("concorrente", "com concorrente")}
          />
          <Cartao
            icone={<AlertTriangle className="h-5 w-5" />}
            titulo="Aguardando o parceiro pedir"
            valor={numero(conta.aguarda.length)}
            detalhe={<>paradas até o parceiro pedir atualização · {reaisCurto(somar(conta.aguarda))}</>}
            para={q("situacao", "Aguardando pedido")}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Bloco titulo="Onde estão as cidades na venda" subtitulo="Por etapa do CRM (a coluna «Status CRM» do Cadastro). Clique numa etapa para ver as cidades.">
            <ul className="space-y-3">
              {ORDEM_ETAPAS.filter((e) => conta.porEtapa.get(e)?.length).map((e) => {
                const l = conta.porEtapa.get(e) ?? [];
                const v = somar(l);
                return (
                  <li key={e}>
                    <Link to={q("etapa", e)} className="group block rounded-lg p-2 -m-2 hover:bg-secondary/70">
                      <div className="flex items-baseline justify-between gap-3 text-[15px]">
                        <span className="font-medium group-hover:text-primary">{e}</span>
                        <span className="tabular-nums text-muted-foreground">
                          <strong className="text-foreground">{numero(l.length)}</strong> {l.length === 1 ? "cidade" : "cidades"} · {reaisCurto(v)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                        <div className={`h-full rounded-full ${corEtapa(e)}`} style={{ width: `${Math.max(2, (v / maiorEtapa) * 100)}%` }} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Bloco>

          <Bloco
            titulo="Os 5 maiores parceiros, por valor"
            subtitulo="Soma do valor conservador das cidades de cada parceiro."
            acao={
              <Link to="/admin/tema-1130/parceiros" className="text-sm font-medium text-primary hover:underline">
                Todos os parceiros →
              </Link>
            }
          >
            {parceiros.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">Nenhuma cidade tem parceiro preenchido no Cadastro.</p>
            ) : (
              <ol className="space-y-3">
                {parceiros.map((p, i) => (
                  <li key={p.nome}>
                    <Link to={caminhoParceiro("/admin/tema-1130", p.nome)} className="group -m-2 flex items-center gap-4 rounded-lg p-2 hover:bg-secondary/70">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-display font-semibold text-primary-dark">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-medium group-hover:text-primary">{p.nome}</span>
                          <span className="whitespace-nowrap font-semibold tabular-nums">{reaisCurto(p.valor)}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(p.valor / maiorParceiro) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {numero(p.cidades)} cidades · {numero(p.prontas)} prontas para enviar · {numero(p.negociacao)} em negociação
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Bloco>
        </div>

        {geral && (
          <Bloco
            titulo="Resíduos & Energia"
            subtitulo="Os consórcios do chamamento de resíduos sólidos (CAIXA/BNDES) e quantos dos seus municípios já estão no Cadastro."
            acao={
              <Link to="/admin/residuos" className="text-sm font-medium text-primary hover:underline">
                Abrir Resíduos & Energia →
              </Link>
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Cartao icone={<Landmark className="h-5 w-5" />} titulo="Consórcios" valor={numero(consorcios.length)} para="/admin/residuos/consorcios" />
              <Cartao titulo="Municípios nos consórcios" valor={numero(municipios.length)} para="/admin/residuos/municipios" />
              <Cartao
                titulo="Desses, já no Cadastro"
                valor={numero(municipios.filter((m) => /^sim/i.test(s(m, "no_cadastro_do_dono"))).length)}
                detalhe={<>estudos de IRRF somam {reaisCurto(municipios.reduce((a, m) => a + (Number(m.estudo_irrf_minimo) || 0), 0))}</>}
                para={`/admin/residuos/municipios?cadastro=${encodeURIComponent("no Cadastro")}`}
              />
            </div>
          </Bloco>
        )}
      </div>
    </Pagina>
  );
}
