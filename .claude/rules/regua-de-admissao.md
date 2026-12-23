# Regra — RÉGUA DE ADMISSÃO: o que mora no ESCRITÓRIO × o que mora na CASA (ordem do dono, 2026-08-25)
> Módulo de regra do escritório, **lido no boot de toda sessão** (referido no `CLAUDE.md`; C36 nível 3). Vigência: ATIVO desde 2026-08-25.
<!-- > **Por que é regra de boot:** havia DUAS peneiras com furos opostos e a instância rodava a errada — 32 pendências da AVC e 21 da Profinders foram à mesa dele, e ele corrigiu. -->

## A ordem do dono (verbatim, 2026-08-25)
> *"AVC, SE É NEGÓCIOS, NADA DISSO DEVERIA ESTAR AQUI ME COBRANDO, PROFINDERS, IDEM E CAIXA DE FERRAMENTAS, AÍ SIM, AS PENDÊNCIAS SÃO DE PROBLEMAS QUE ATRAPALHAM OS DEMAIS PROJETOS, AÍ EU DEVO REALIZAR MESMO."*

**O delta é uma SUBTRAÇÃO:** ele derrubou o critério *"é ato do dono?"* e o substituiu por um critério de **alcance**. O par de teste que ele mesmo deu:
- **nomear DPO · aprovar a marca de um clube** = ato dele, **NÃO** entra aqui.
- **revogar uma chave com poder de administração** = ato dele, **ENTRA** aqui.

## A régua, em 5 linhas
1. O mapa do escritório é a fila de UM homem sobre o **ENCANAMENTO** do portfólio — não é o índice do portfólio.
2. **ENTRA** o que, ficando como está, **para ou põe em risco DUAS OU MAIS casas** — ou o que é **REGRA** que vale para todas (padrão, nome, segurança, acesso-classe).
3. **NÃO ENTRA** o trabalho, a decisão, a entrega, o prazo ou o clique **de UMA casa só** — nem quando é o dono quem faz.
4. O escritório guarda o **RELÓGIO** (a data + de quem é); a casa guarda o **TRABALHO**.
5. Não cabendo aqui, o escritório escreve **UMA linha de ponteiro sem cobrança** — e, se a casa não tiver mapa vivo, guarda **em CUSTÓDIA com data de saída**, nunca para sempre.

## A árvore (3 perguntas — o dono entende sem tradução)
```
P1 ── Se ninguém mexer nisso, QUANTAS CASAS ficam paradas ou em risco?
      ├─ 2 ou mais ......................... ESCRITÓRIO ✔ (pare aqui)
      └─ 1 só, ou nenhuma .................. vá para P2

      ⚠️ CONTA COMO "2 OU MAIS" POR DEFINIÇÃO (é UM só e serve todo mundo):
         conta · chave/segredo do dono · domínio/DNS · cofre · servidor/runner ·
         Google Drive · banco Supabase · titularidade de repositório.

P2 ── Dá para escrever isso como REGRA, sem citar o nome de nenhuma casa?
      ├─ SIM ("credencial não vai para o git", "todo repo se chama assim")
      │        ....... ESCRITÓRIO ✔ (a REGRA; o conserto de cada casa é DA casa)
      └─ NÃO (só dá dizendo "a AVC", "o plano da Profinders") ..... A CASA ✔

P3 ── (só se caiu em "A CASA" e há risco de se perder) A casa tem mapa vivo?
      ├─ SIM ... vai para lá. Aqui, no máximo 1 linha de ponteiro + o RELÓGIO.
      └─ NÃO ... CUSTÓDIA com data de saída — e o item nº 1 é "abrir o mapa dessa casa".
```
**A frase que resume:** *é do encanamento, ou é do trabalho de uma casa? Encanamento é meu aqui; trabalho é lá.*

## Desempates que já custaram erro (não reabrir)
- **CLASSE × INSTÂNCIA.** *"Todo app precisa de espelho no git"* = escritório (a regra). *"Clicar Connect no app X"* = a casa.
<!-- (saiu do arranque em 23/12, M-376) O erro de 25/08 foi o escritório executar a instância em nome da classe. -->
- **ACESSO.** O acesso de **uma** casa a **uma** ferramenta é **da casa**; a **existência, a titularidade e o pagamento** da conta são do escritório. _(D160 proíbe a casa de se eximir — não determina onde o item mora.)_ O mesmo acesso faltando em 2+ casas vira CLASSE e sobe.
- **ALÇADA ≠ ENDEREÇO.** D202 diz **quem decide** (A/B/C); esta régua diz **onde mora**. *"É classe C"* não admite nada aqui.
- **"CASA" = FAMÍLIA, não repositório.** Unidade + auxiliares contam como UMA casa (mesmo recorte do selo, D194) — senão toda família com 2 auxiliares vira escritório.
<!-- ⚰️ 25/08: «caneta em casa fechada, depósito em casa viva», revogada pela D404 (16/11). ⊕ 22/12: a exceção da D424/D429 (só carta) entrou, achado 7 da auditoria de decisões de 07/12. -->
- **CANETA (D404, decisão dele 16/11).** Em outra casa, viva ou fechada, o escritório só escreve para **entregar carta** e **levar o kit**, por pedido de mudança; o resto vai por carta. **Quem mescla é quem abriu (D235, 03/10):** pedido do escritório não espera clique dele nem da casa — CI verde (só carta: vermelho anterior a ela não trava, D424), `merge` sem força, a `main` da casa vence o conflito; o gate D21 é sobre aplicar, não entrar.
- **Perguntar sobre uma casa é permitido.** Se ele pergunta *"e a AVC?"*, o escritório **abre o mapa dela e responde na hora**; o que não se faz é **copiar a lista para a fila dele**. Responder ≠ hospedar. Prazo de negócio de casa fechada também fica na casa (D365: *"não se envolva em pendecias de negócios"*).

## Travas contra os 2 ralos
- **"É regra" engole tudo:** só entra por aí se a frase puder ser escrita **sem citar casa nenhuma**. Precisou dizer "a AVC"? é caso, não regra.
- **Custódia vira endereço novo:** teto de **3 itens**, data de saída visível, item nº 1 = *"abrir o mapa daquela casa"*.

<!-- (a história das vacinas fica no arquivo; não entra no boot — F0A-1, D353, 31/10)
## Vacinas
1.5. **`V-ROTEAR-SEM-TIRAR-DA-FILA-DELE`** (dono, 04/09: *"as dos projetos devem ser roteadas ao próprio projeto"*) — levar o item à casa é METADE; a outra é **tirá-lo da fila dele no mesmo commit**, senão vira duplicata. **Dente:** check `[11]` do `linter-estado.sh`.
1. **`V-ATO-DO-DONO-NAO-E-CRITERIO`** — *"é ele quem faz, logo é do escritório"*. Nunca foi. (A-424)
2. **`V-AVISO-QUE-VIRA-SEGUNDA-VOZ`** — achou superfície errada numa unidade? **corrija a superfície da unidade**. Pôr o aviso no mapa do escritório não cala a voz errada: **cria uma segunda**, e o dono fica com duas ordens opostas. (A-425)
3. **`V-CUSTODIA-SEM-PRAZO-VIRA-MUDANCA`** — item de casa entra como custódia com data, ou não entra.
-->

Referência normativa: **DECISOES.md · D150 (revisada) · D193 · D202 · D235 · D404** · achados A-424 · A-425.
