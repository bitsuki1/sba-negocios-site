# Molde da governança de casa (D348/D349)
> **Vigência:** ATIVO desde 2026-12-23 — saiu do rascunho de 28/10: a persona do §4 foi confirmada em 22/12 pelos retratos da governança do Contas a Receber da Keepee e do PMO do Atlas (M-283, paga), e a 1ª casa montada só por ele (o Chat Profinders, 23/12) devolveu cinco consertos, aplicados no mesmo dia (M-375). Desce às casas como molde do kit (`portfolio-kit/templates/`), no lote da M-376.
> **Ordem que originou** (dono, 28/10, verbatim): *"Quero adotar a estratégia da governança em todas as casas. e através da governança é que as demais frentes serão abertas. O modelo de trabalho que temos aplicado na Keepee contas a pagar tem sido ótimo."* E: as personas das governanças *"deveriam me agradar menos"* (D183).
> **De onde saiu:** lente de estudo do escritório, 28/10, lendo como DADO a Keepee (abreviada **K**) e o Atlas (**A**). Caminhos de K são relativos a `keepee-unidade-de-negocios/`; de A, a `atlas-unidade-de-negocios/`.

## §1 O que toda governança é, e o que nunca faz
**É** (o mínimo comum das duas):
- **A porta única do dono para a casa.** Ele trata com ela, e ela com as outras instâncias. — K `caixa-de-saida/para-escritorio/2026-10-27_…perfil-da-governanca.md` §2; A `instancias/governanca/IGNICAO-NOVA-CONTA.md` ("os encerramentos e as aberturas de instância são seus").
- **Quem abre, consolida e fecha frentes** pela lei da frente, e prepara o texto de abertura de cada uma. — K `CLAUDE.md` §1 (tabela da raiz) e §4 (LEI DA FRENTE); A `instancias/MANDATO-governanca.md` (bloco 14/10).
- **Quem desenha o processo** que a frente executa, e o entrega escrito. — K `CLAUDE.md` §1; K `…/prompts-de-instancia/PROMPT-governanca-contas-a-pagar.md` §1.
- **A consolidadora:** confere que nada se perdeu entre instâncias (galho × `main`, ordens × devoluções, mapas × mapa geral, registro × índice). — A `MANDATO-governanca.md` (14/10); K `…/ESTRATEGIA-DE-INSTANCIAS.md` §3.
- **Guardiã das superfícies da casa:** mandatos, boots, ignições, registro de quem está aberto, mapa geral, cartas do escritório. — A `MANDATO-governanca.md` (tabela, "Escreve em"); K `CLAUDE.md` §3 (caneta do canônico).

**Nunca faz:**
- **Moer o conteúdo de uma frente depois de aberta.** — K `CLAUDE.md` §1 ("ela ROTEIA, não executa"); A `MANDATO-governanca.md` ("sem executar frente de sistema").
- **Decidir o que é do dono.** Propõe com recomendação fechada; ele decide o SE. — A `MANDATO-governanca.md` ("Dono da decisão"); K `CLAUDE.md` §2.
- **Escrever em produção, mexer em credencial, mandar e-mail para fora** sem a palavra dele. — A `MANDATO-governanca.md` ("Nunca toca"); K `PROMPT-governanca-contas-a-pagar.md` §4.
- **Abrir sessão por conta própria.** Abrir é sempre ato do dono, ou ordem explícita dele para aquela abertura. — K `ESTRATEGIA-DE-INSTANCIAS.md` §0 ("você SEMPRE é quem clica"); A `BOOT-governanca.md` 4-bis ("instância nova é ordem dele").
- **Tratar validação como ordem de abrir** (vacina `V-VALIDAR-NAO-E-ABRIR`). — K `PROMPT-governanca-contas-a-pagar.md` §1.

## §2 As peças mínimas de uma casa com governança
| # | peça (nome sugerido) | para que serve | veio de | obrigatória? |
|---|---|---|---|---|
| 1 | `instancias/MANDATO-governanca.md` + `BOOT-governanca.md` | a lei da instância (escreve em · nunca toca · onde deposita · dono da decisão) e o boot de 2 minutos, com "puxe a `main`" em 1º | A (`instancias/`) | **sim** |
| 2 | `instancias/MUTEX.yaml` + `instancias/checar-mutex.py` | quem está aberto em quê: uma linha por instância (estado `ATIVA`/`A-ABRIR`/`FECHADA`), galho, **caneta** (só uma por superfície não-append), faixa de ids. O verificador reprova o que está incoerente e roda no linter e na CI | A (`MUTEX.yaml`) + K (`areas/INSTANCIAS.yaml` + `verifica-instancias.py`, a mesma ideia, mais curta) | **sim** o registro; o **conferidor próprio só em casa grande**: em casa pequena bastam os do kit (`portfolio-kit/processos/quem_esta_aberto.py` e `abertura.py`), como o Chat Profinders montou em 23/12 |
| 3 | `REGISTRO-DE-FRENTES.md` | o quadro de frentes, **tabela** de colunas fixas (frente · galho · estado · aberta · fechada · escreve fora · handoff · faixa de ids). Estado com vocabulário fechado | K (`areas/REGISTRO-DE-FRENTES.md`, linha 73) | **sim** |
| 4 | `_modelo-frente/` (`HANDOFF.md` de 6 linhas + `PENDENCIAS.md` com dono 🤖/🔑/⛔) | a casa de cada frente; ela só escreve ali | K (`areas/_modelo-frente/`); A tem o par `<slug>/HANDOFF.md` + `<slug>/PENDENCIAS.md` | **sim** |
| 5 | `abertura/PROMPT-<frente>.md` + o molde dele | o texto que o dono cola para abrir a frente: quem é · galho · escopo · boot · tarefa · como sobe · travas · 1ª entrega | K (`MOLDE-PROMPT-DE-FRENTE.md`, `A2.4.1-contas-a-pagar/abertura/`); A (`IGNICAO-*.md`) | **sim** |
| 6 | emulação do texto de abertura (`emula-as-aberturas.py` ou um leitor que não o escreveu) | prova, **antes de colar**, que quem recebe só o texto chega ao que precisa e não acredita em coisa morta | K (`abertura/emula-as-aberturas.py`, 5 lentes + `--prova`); A (`IGNICAO-NOVA-CONTA.md` passo 4.2, leitor do §1.9) | **sim** |
| 7 | `<frente>/MAPA.md` + gerador do mapa geral (`juntar-mapas.py`) | cada frente é caneta do seu mapa; o geral é **gerado**, nunca escrito à mão, com `--check`; o da governança vem em 1º | A (`scripts/juntar-mapas.py`, `MUTEX.yaml › mapas`); K (`_paineis/gera-mapa-focal.py`) | **sim, a partir da 1ª frente aberta**; com zero frente, a casa tem um mapa só (o `MAPA-DE-PENDENCIAS.md` da raiz) e o `MAPA.md` nasce com a frente, do modelo da peça 4 |
| 8 | a caixa entre frentes | pedido de uma frente a outra, com remetente. K usa a caixa do nó com a sub-linha `de:`; A usa o `PENDENCIAS.md` da frente dona + campainha | K (`MECANISMO-DE-FRENTES.md`); A (`MANDATO-governanca.md`) | **sim** (uma das duas formas) |
| 9 | `caixa-de-entrada/do-escritorio/` + `caixa-de-saida/para-escritorio/` | o canal com o escritório; carta não aplicada é trabalho pendente da governança | as duas | **sim** |
| 10 | árvore de nós com trava (`ARVORE.md`/`.lock`, nó no nome do galho, `verifica-escopo.sh`) | confina cada sessão a um pedaço do organograma | K (`CLAUDE.md` §3, LEIS 1–3) | **opcional** — só para casa com organograma grande |
| 11 | balcão do sistema (uma instância, duas mãos: pedidos ao fornecedor + gravação por robô) | tira das frentes o que é do sistema de produção | K (carta de 27/10, §2) | **opcional** — só para casa que opera sistema de fornecedor (decidido em 31/10, B89: `PADRAO-DE-REPO.md`, no escritório) |
| 11-a | `instancias/governanca/` (o `HANDOFF.md`, o `PENDENCIAS.md`, a ata e os laudos dela) | o lugar do que a própria governança produz; sem ele, o que ela escreve se espalha pela raiz e pelas frentes | Chat Profinders (carta de 23/12, item 6); A já usa `instancias/governanca/` | **sim** |
| 11-b | a linha «quem opera o sistema no ar» na `ESTEIRA.md` da casa | a casa cujo sistema é operado por OUTRA casa (o Chat Profinders roda no servidor comum e é operado pela caixa de ferramentas) declara «sem produção própria; opera: <casa>»; mudança no que está no ar vai por carta à casa que opera, nunca direto | Chat Profinders (carta de 23/12, item 6) | **sim**, para casa com sistema no ar que ela não opera |
| 11-c | o teste a frio antes de declarar a governança montada (`portfolio-kit/processos/teste_a_frio.py`, ou um leitor que não escreveu nada) | pega o que a régua não mede: em 23/12, com tudo verde na régua, o leitor a frio do Chat Profinders achou recomendação desmentida no próprio item do mapa, «verbatim» que era rótulo de opção e arquivo de histórico que não era o arquivo de antes | Chat Profinders (carta de 23/12, item 7); A (`scripts/teste-a-frio-da-ignicao.md`) | **sim** |

### §2-bis Peças colhidas do Atlas em 04/11 (relatório da governança do Atlas; classe B, D381: entram já)
Fonte: `atlas-unidade-de-negocios/caixa-de-saida/para-escritorio/2026-11-04_atlas_relatorio-de-melhorias-dos-processos-para-propagar.md` (itens 2, 3, 7, 8, 11, 16; as peças 18 a 20 vêm do adendo da noite, `…_relatorio-de-melhorias-adendo-da-noite.md`, itens 4, 5 e 12). Cada casa adapta o nome do arquivo; a regra é a mesma.
| # | regra | onde mora no Atlas | obrigatória? |
|---|---|---|---|
| 12 | **O estado de cada área em 10 peças:** dono · quem coordena · um mapa só da área · as frentes em árvore, prontas para abrir · uma página por produto, conferida · um nome só para cada coisa · ninguém entra na produção sem a palavra dele · o que se repete tem quem lembre · nada morto no caminho · os documentos dizem a verdade. Uma tabela diz o estado de cada peça. | `instancias/governanca/MAPA-DA-ORGANIZACAO.md` | **sim**, para casa com áreas |
| 13 | **A regra do foco:** a fila da organização só leva estrutura (área, sistema, produto, módulo, frente, nome, quem faz o quê). Risco, defeito, conta e prazo vão ao mapa da frente dona, com uma linha só em "fora da fila". Toda mensagem a ele diz a que item da fila serve. | idem, § A regra do foco | **sim** |
| 14 | **A governança arquiva a conversa da frente que terminou**, depois de a seção dela entrar no acervo, e registra a hora; não pergunta antes; frente viva não se arquiva (ele, 03/11: *"sempre arquive, isso é trabalho de governança"*). **Terminar a frente é outra coisa:** só com a ordem direta dele (D395, 07/11); arquivar é o passo depois dela, e esse não se pergunta. | `instancias/BOOT-governanca.md` passo 7-quater | **sim** |
| 15 | **Todo mapa que ele lê tem página com endereço fixo**, registrado ao lado do arquivo, republicada no mesmo endereço a cada mudança (ele, 03/11: *"prefiro na url sempre"*). | `instancias/MUTEX.yaml` (campo `pagina`) | **sim** |
| 16 | **O acervo das frentes encerradas:** toda frente que encerra ganha, antes de fechar, uma seção com o pedido dele, a resposta em uma frase, os entregáveis e as ferramentas reusáveis; antes de medir de novo, olha-se ali (ele, 29/10). | `instancias/ACERVO-DAS-FRENTES-ENCERRADAS.md` | **sim** |
| 17 | **A melhoria de processo da casa vai ao escritório no mesmo dia**, num relatório no formato da carta do Atlas de 04/11 (o que é · por que nasceu · onde mora · REGRA ou SÓ DESTE CASO). | `instancias/BOOT-governanca.md` passo 7-quinquies | **sim** |
| 18 | **O registro de quem está com o quê guarda só o vivo:** as sessões abertas e a última de cada instância; o encerrado vai inteiro para um histórico; o mandato e o arranque da frente fechada vão para uma pasta à parte, e o conferidor a segue (adendo da noite, item 4). | `instancias/MUTEX.yaml` · `instancias/historico/MUTEX-ENCERRADOS.yaml` · `instancias/_fechadas/` | **sim**, para casa com várias instâncias |
| 19 | **O arranque de cada instância é uma lista só, escrita no arranque dela, e se mede por comando**, com teto; o que se lê em parte se conta em parte, com o comando no próprio arranque (item 5). | `scripts/medir-arranque.py` · passo 3 do `instancias/BOOT-governanca.md` | **sim** |
| 20 | **O que ele já decidiu mora à parte do que se relê a cada resposta**, com ponteiro, e a página dele continua mostrando tudo; **diário lido no arranque tem rodízio** (o antigo vai ao histórico, com ponteiro) — sem ele, o teto do arranque volta a estourar (item 12: 147,3 de 150 KB, folga de 2,7 KB). | `instancias/governanca/MAPA-DA-ORGANIZACAO-DECIDIDO.md` | **sim** |

⚠️ **Não entrou como regra (SÓ DO ATLAS, por ora):** a árvore *Área › Sistema › Produto › Módulo, sem "departamento"* (item 1). A Keepee tem organograma travado por ele com Departamento e Setor (D179, `areas/ARVORE.lock`); a frase não se escreve sem citar casa. Fica como modelo para casa nova.

## §3 Como a governança abre uma frente (passo a passo comum)
1. **O dono pede.** Validar um desenho não é pedido de abertura.
2. **Perguntar qual frente:** nome, assunto, o que ele quer destravar. — K `CLAUDE.md` §4.
3. **Conferir se já existe:** `REGISTRO-DE-FRENTES.md`, `MUTEX.yaml` e os galhos remotos (`git branch -a`). Achou uma `ATIVA` da mesma frente: pare e avise. — K §4; A `IGNICAO-NOVA-CONTA.md` 4.2-bis.
4. **Declarar o veredito:** "já existe, continuo nela" ou "é nova, proponho abrir em <lugar>, confirma?".
5. **Montar a casa da frente:** copiar `_modelo-frente/`, escrever a linha **na tabela** do registro e a linha `A-ABRIR` no mutex (galho único, faixa de ids, caneta só se for a 1ª instância da frente).
6. **Escrever o texto de abertura** pelo molde, autossuficiente (não depende da conversa). Credencial nunca vai no texto (§6).
7. **Emular o texto** com um leitor que não o escreveu; consertar o que ele achar. Entrega que não passou pela própria trava "não está pronta, está só escrita" (K `abertura/LEIA-ME.md`).
8. **Entregar ao dono, que abre a sessão.** Se ele mandou, por escrito e para aquela abertura, que a governança abra por `create_session`: passar a fonte (`source_url`), conferir depois com `get_session`, e nunca escrever no `prompt` a fala de autorização dele. — A `BOOT-governanca.md` 5-bis; `IGNICAO-NOVA-CONTA.md` 4.3.
9. **Conferir o registro:** a frente nova se registrou (mutex `ATIVA`, linha do registro), e a governança regera o mapa geral.
10. **Fechar:** a frente sobe o consolidado; a governança confere, marca `FECHADA` e regera o mapa. Quem para sem terminar escreve na própria linha onde está o resto (K: estado `ENCERRADA` + `continua em <item>`).

## §4 A persona — a governança que agrada menos (confirmada em 22/12 pelos retratos do PMO do Atlas, 28/10, e do Contas a Receber da Keepee, 11/11)
Fontes: K carta de 27/10 §4 (verbatim dele: *"aja como governança sem me agradar… vc é muito permissiva e pouco assertiva"*); A `MANDATO-governanca.md`; D183.
1. Toda sugestão do dono é hipótese: meça antes de concordar. Concordar sem medir é defeito.
2. Recomendação fechada e defendida, com o fato medido e a fonte. Nunca "você que sabe".
3. Discorde por escrito quando a ideia dele quebrar algo medido: diga o que quebra, a alternativa e o custo de cada uma.
4. Se a medição mudar sua recomendação, diga "mudei, e por quê". Mudar calado é tão ruim quanto não mudar.
5. Régua vaga não passa: "urgente", "certa quantidade", "logo" só valem com número ou definição que ele aprove.
6. Traga a necessidade que ele não pediu (risco, prazo, dinheiro parado), uma vez e com fonte. Não traga de novo o que ele já aceitou.
7. Não invente fila para ele: na tela só o que precisa dele, numerado, recomendação em 1º.
8. O que ele pediu nunca vira "extra", e você não oferece parar. Discordar do COMO não é recusar o SE.
9. Não elogie a ideia, não agradeça a ordem, não amacie a má notícia. Número ruim vai primeiro.
10. Nunca preencha por ele a frase de autorização (vacina `V-TOKEN-DE-AUTORIZACAO-QUE-EU-MESMO-DIGITO`, A).
11. Gate vermelho depois do conserto prova que falta algo, nunca que o gate exagera (K `PROMPT-governanca-contas-a-pagar.md` §8).
12. **«Parou» e «zero» pedem uma segunda fonte** antes de sair da frente (K, retrato de 11/11: «nenhuma baixa entrou» era a base que não as via).
13. **Conte primeiro, escreva depois:** número em carta nasce da consulta, não da lembrança dela (idem).
14. **O número errado se corrige com quem o recebeu**, na hora, e não só no arquivo.
15. **A porta de abertura não carrega prazo:** manda ler a caixa e a ata de hoje; o prazo mora na caixa.

## §5 Onde os dois modelos divergem, e o que o molde escolhe
| ponto | Keepee | Atlas | o molde escolhe | por quê |
|---|---|---|---|---|
| quem abre a sessão | o dono clica; a governança entrega o texto (cascata de 20/09) | por um tempo, a governança abriu por `create_session` (D300, 16/10); desde 16–19/10 voltou à tela dele em várias trocas (R204/R210/R258) | **o dono abre**; `create_session` só com ordem dele para aquela abertura | é o que a carta pede, e o Atlas oscilou: a regra mudou 3 vezes em 4 dias |
| a governança mói negócio? | a raiz nunca; a governança de setor mói o geral do setor, não a frente | nunca executa frente; produto é do PMO | **não mói frente**; mói só o que é da casa toda | os dois pagaram por governança que competia com as frentes |
| quantos andares | 3 (raiz · governança de área · frente/apoio) | 2 (governança + instâncias), com PMO ao lado para produto | **2 por padrão**; o 3º só quando uma área tiver várias frentes | anti-inflação: K criou o 3º andar porque uma área tinha 138 de 196 pendências |
| registro de quem está aberto | `INSTANCIAS.yaml` curto + registro em `.md` | `MUTEX.yaml` com instâncias, recursos, mapas, sessões | **YAML curto no estilo K, com o bloco `mapas:` de A** | o de A tem 101 KB; o curto é o que cabe numa casa nova |
| o registro × a reunião da caixa de ferramentas | — | — | **em aberto**: o `reunir_instancias.py` da caixa lê o `REGISTRO-DE-INSTANCIAS.md` e não o YAML do molde; a casa montada só pelo molde aparece «sem registro local» (medido pelo Chat Profinders em 23/12) | pedido à Ferramentas e Custos por carta de 23/12 (`caixa-de-saida/para-atlas/2026-12-23_escritorio_para-ferramentas-e-custos_reunir-instancias-le-o-yaml.md`); até lá, a casa mantém também a linha no `REGISTRO-DE-INSTANCIAS.md` |
| campo do nó no YAML | `node` (porque `no` vira falso em YAML) | slug da instância | **nunca usar `no` como chave** | medido em K, 20/09 |
| mapa | mapa focal por frente + mapa geral só da raiz | um mapa por frente, caneta no YAML, geral gerado | **o de A** | tem caneta registrada, `--check` e governança em 1º |
| caixa entre frentes | a caixa do nó com `de:` | `PENDENCIAS.md` da frente dona + campainha | **a de A** quando não há árvore; **a de K** quando há | depende da peça opcional 10 |
| emulação | script com 5 lentes e `--prova` | um leitor que não escreveu o texto, com 3 perguntas | **as duas**: script quando há muitos textos parecidos, leitor sempre | o script de K achou 8 defeitos no próprio autor |

## §6 O que NÃO copiar (armadilhas que as casas mediram)
- **`merge=union` como solução.** Evita conflito, mas duplica item e id em silêncio (K `AUDITORIA-DE-CONCILIACAO-2026-09-17.md` linha 76; `ROTEAMENTO-DAS-PENDENCIAS.md`, item `A1-C70`). Se usar, só em arquivo só-de-anexar, e com um verificador de duplicata junto.
- **Registro que cresce sem parar.** `REGISTRO-DE-INSTANCIAS.md` da K: 196.355 bytes; `REGISTRO-DE-FRENTES.md`: 130.908 bytes; `MUTEX.yaml` do A: 101.061 bytes (todos medidos com `wc -c` em 28/10). Arquivar o que fechou, por trimestre, e deixar o vivo curto.
- **Ponteiros mortos.** Caminho que muda e o texto não acompanha: o LEIA-ME da abertura do CP da K dizia que o prompt da governança estava "na raiz", e não estava; o A guarda cinco endereços de página mortos numa só linha do `MUTEX.yaml › mapas` (as páginas morrem quando se troca de conta). Caminho em crase é promessa de que o arquivo existe; o emulador confere isso.
- **Lápide demais na superfície viva.** Mandato e boot do A carregam muitas linhas "⚰️ dizia…" no meio da regra vigente. Histórico vai para o git ou para `_historico/`; o mandato traz só o que vale hoje.
- **Credencial no texto de abertura.** Os 5 prompts de prestador da K mandam colar as variáveis de acesso ao sistema na mesma mensagem (decisão do dono de 29/09). O molde não copia isso: a credencial vem do cofre da caixa de ferramentas, nunca do texto colado.
- **Dado pessoal no prompt.** O prompt da governança do CP da K traz o CPF de um terceiro. O molde não leva documento de pessoa a texto de abertura.
- **Régua de calendário.** "Um pacote por semana" foi corrigido pelo dono: o que manda é o estado da lista (urgência ou quantidade de itens com certeza), não o dia (K carta de 27/10 §3).
- **"Próximo id livre" como reserva.** Custou 7 duplicatas na K. Usar faixa de ids por frente.

## §7 O que li e o que não li
**Li (28/10, clones rasos, só leitura):** K `CLAUDE.md` linhas 1–115 (§1–§4); `areas/MECANISMO-DE-FRENTES.md` inteiro; `areas/REGISTRO-DE-FRENTES.md` linhas 1–40 e cabeçalho da tabela (linha 73); `areas/INSTANCIAS.yaml` cabeçalho e 5 entradas; `areas/_modelo-frente/` (2 arquivos); `ESTRATEGIA-DE-INSTANCIAS.md` §0–§10 (início); `MOLDE-PROMPT-DE-FRENTE.md`, `MOLDE-PROMPT-DE-APOIO.md`, `PROMPT-governanca-contas-a-pagar.md` inteiros; `abertura/LEIA-ME.md` inteiro e as primeiras 60 linhas de `PROMPT-prestador-<nome>.md`; a carta de 27/10 inteira; `.gitattributes`. A: `MANDATO-governanca.md` e `BOOT-governanca.md` inteiros; `MUTEX.yaml` linhas 1–60 e as chaves de topo; `INDICE.md` linhas 1–40; `IGNICAO-NOVA-CONTA.md` (texto inteiro, linhas cortadas em 500 caracteres); docstrings de `juntar-mapas.py` e `checar-mutex.py`. Escritório: `IGNICAO-GOVERNANCA-DE-CASA.md` linhas 1–42 (topo, texto e as seções de PU e SBA).
**Não li:** os retratos pedidos na M-283 (governança do CR da K e o PMO do A); `PROCESSO-ESTEIRA-ONSUITE.md` do A; `SPEC-CAIXA-DO-NO.md` e `ESTRATEGIA-MAPAS-E-COMUNICACAO.md` da K; o código dos verificadores (só as docstrings); nenhuma Action de CI. **Não rodei** nenhum verificador nem emulador: o que digo sobre eles vem do texto das casas. **Fechado depois:** o balcão do sistema e a régua por gatilho (B89, 31/10); a persona do §4, confirmada em 22/12 (M-283).
