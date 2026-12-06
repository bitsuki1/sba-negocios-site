import { useMemo } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Clock, Handshake, Send, Swords, Vault } from "lucide-react";
import { Pagina } from "./Tabela";
import { numero, reaisCurto, useVarios, type Linha } from "./dados";
import { EM_NEGOCIACAO } from "./rotulos";
import { ETAPAS_ATIVAS, REGRA_PRONTAS, ROTULO_SBA, agruparParceiros, contas, mapaCrm, somar } from "./contas";
import { BASE_PARCEIROS, Bloco, Cartao, caminhoParceiro } from "./comum";
import { useAlvos } from "./crm";

// ============================================================================
// Tema 1130 · Resumo: os números grandes do produto, cada um levando à lista já
// filtrada; o dinheiro por etapa da venda; os 5 maiores parceiros externos.
// Toda conta vem de contas() — a mesma da página «Hoje» e de «Parceiros».
// ============================================================================

const CIDADES = "/admin/tema-1130/cidades";
const q = (k: string, v: string) => `${CIDADES}?${k}=${encodeURIComponent(v)}`;

export function VisaoTema1130() {
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{ admin_controle?: Linha[] }>(["admin_controle"]);
  const crm = useAlvos();
  const linhas = useMemo(() => dados?.admin_controle ?? [], [dados]);
  const mapa = useMemo(() => mapaCrm(crm.dados), [crm.dados]);
  const c = useMemo(() => contas(linhas, mapa), [linhas, mapa]);
  const parceiros = useMemo(() => agruparParceiros(linhas, mapa).filter((p) => p.classe === "externo").slice(0, 5), [linhas, mapa]);
  const maiorEtapa = Math.max(1, ...ETAPAS_ATIVAS.map((e) => somar(c.porEtapa.get(e.rotulo) ?? [])));
  const maiorParceiro = Math.max(1, ...parceiros.map((p) => p.valor));

  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Tema 1130: o resumo"
      descricao="Quanto a SBA tem para recuperar para as prefeituras, o que já pode ir ao cliente e onde está travado. Toque num número para ver as cidades."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <div className="space-y-6 sm:space-y-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          <Cartao
            tom="destaque"
            icone={<Vault className="h-5 w-5" />}
            titulo="Soma dos valores mínimos medidos"
            valor={reaisCurto(somar(linhas))}
            detalhe={<>em {numero(c.comEstudo.length)} cidades estudadas · o provável é {reaisCurto(somar(linhas, "valor_provavel"))}</>}
            fonte="Não é receita da SBA nem previsão de entrada: é o mínimo que cada estudo achou."
            para="/admin/tema-1130/estudos"
            className="col-span-2 xl:col-span-1"
          />
          <Cartao tom="verde" icone={<Send className="h-5 w-5" />} titulo="Prontas para mandar ao cliente" valor={numero(c.prontas.length)} detalhe={<>valem {reaisCurto(somar(c.prontas))}</>} fonte={REGRA_PRONTAS} para={q("envio", "Pode enviar")} className="col-span-2 sm:col-span-1" />
          <Cartao
            icone={<Clock className="h-5 w-5" />}
            titulo="Em negociação"
            valor={numero(c.emNegociacao.length)}
            detalhe={
              <span className="flex flex-wrap gap-x-3 gap-y-1">
                {EM_NEGOCIACAO.map((e) => (
                  <span key={e}>
                    {e}: <strong className="text-foreground">{numero(c.porEtapa.get(e)?.length ?? 0)}</strong>
                  </span>
                ))}
              </span>
            }
            fonte="Só os retornos, das cidades da sua planilha."
            para="/admin/crm/funil"
          />
          <Cartao
            tom="alerta"
            icone={<Handshake className="h-5 w-5" />}
            titulo="Cidades sem parceiro"
            valor={numero(c.porClasse.vazio.length)}
            detalhe={<>{reaisCurto(somar(c.porClasse.vazio))} parados sem ninguém vendendo</>}
            fonte={`Campo «Parceiro» vazio. À parte: ${numero(c.porClasse.sba.length)} com ${ROTULO_SBA}.`}
            para={q("tem_parceiro", "sem parceiro")}
          />
          <Cartao icone={<Swords className="h-5 w-5" />} titulo="Onde um concorrente já tem contrato" valor={numero(c.comConcorrente.length)} detalhe={<>valem {reaisCurto(somar(c.comConcorrente))}</>} para={q("concorrente", "com concorrente")} />
          <Cartao
            icone={<AlertTriangle className="h-5 w-5" />}
            titulo="Paradas esperando o parceiro"
            valor={numero(c.esperandoParceiro.length)}
            detalhe={<>{reaisCurto(somar(c.esperandoParceiro))} · só andam quando o parceiro pedir</>}
            para={q("situacao", "Esperando o parceiro")}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Bloco titulo="Em que etapa da venda está cada cidade" subtitulo="Só as cidades da sua planilha. Toque numa etapa para ver quais são.">
            <ul className="space-y-1">
              {ETAPAS_ATIVAS.filter((e) => c.porEtapa.get(e.rotulo)?.length).map((e) => {
                const l = c.porEtapa.get(e.rotulo) ?? [];
                const v = somar(l);
                return (
                  <li key={e.codigo}>
                    <Link to={q("etapa", e.rotulo)} className="-mx-2 block min-h-11 rounded-lg px-2 py-1.5 hover:bg-secondary/70">
                      <div className="flex items-baseline justify-between gap-3 text-[15px]">
                        <span className="font-medium">{e.rotulo}</span>
                        <span className="tabular-nums text-muted-foreground">
                          <strong className="text-foreground">{numero(l.length)}</strong> · {reaisCurto(v)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
                        <div className={`h-full rounded-full ${e.barra}`} style={{ width: `${Math.max(2, (v / maiorEtapa) * 100)}%` }} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[13px] text-muted-foreground">
              Fora do funil: {numero(c.perdidas.length)} perdidas · {numero(c.foraDaPlanilha.length)} cidades fora da sua planilha.
            </p>
          </Bloco>

          <Bloco
            titulo="Os 5 maiores parceiros externos"
            subtitulo="Somando o valor mínimo das cidades de cada um."
            acao={
              <Link to={`${BASE_PARCEIROS}/parceiros`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
                Todos os parceiros →
              </Link>
            }
          >
            {parceiros.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">Ainda não há parceiro em nenhuma cidade.</p>
            ) : (
              <ol className="space-y-3">
                {parceiros.map((p, i) => (
                  <li key={p.nome}>
                    <Link to={caminhoParceiro(BASE_PARCEIROS, p.nome)} className="group -m-2 flex items-center gap-3 rounded-lg p-2 hover:bg-secondary/70">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary font-display font-semibold text-primary-dark">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-medium group-hover:text-primary">{p.nome}</span>
                          <span className="whitespace-nowrap font-semibold tabular-nums">{reaisCurto(p.valor)}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(p.valor / maiorParceiro) * 100}%` }} />
                        </div>
                        <p className="mt-1 text-[13px] text-muted-foreground">
                          {numero(p.cidades)} cidades · {numero(p.prontas)} {p.prontas === 1 ? "pronta" : "prontas"} · {numero(p.negociacao)} em negociação
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Bloco>
        </div>
      </div>
    </Pagina>
  );
}
