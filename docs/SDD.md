# SDD - Documento de Design de Software

## 1. Visão geral

O **Brasfoot Manager** é um jogo de gestão de futebol para navegador, desenvolvido em português para uma carreira local baseada em temporadas. O jogador pode controlar clubes ou seleções nacionais, configurar escalação e tática, avançar datas, simular partidas, acompanhar competições e negociar jogadores.

A aplicação usa Next.js App Router com componentes React interativos. A carreira é mantida em uma store Zustand e persistida no navegador com IndexedDB por meio do Dexie. Não há persistência relacional ativa ou autenticação de usuários no estado atual do repositório.

## 2. Tecnologias utilizadas

### 2.1 Aplicação e interface

- **Next.js 16**: roteamento App Router, layouts, páginas e geração da aplicação.
- **React 19**: componentes, estado local e efeitos do navegador.
- **TypeScript 6**: tipagem estrita da aplicação, modelos de domínio e engine.
- **Zustand 5**: estado global da carreira, interface e notificações.
- **Immer**: atualizações imutáveis da carreira dentro das actions da store.
- **next-intl**: internacionalização em português brasileiro e inglês.
- **CSS Modules**: estilos isolados por página e componente.
- **FullCalendar**: calendário mensal dos jogos do clube ou seleção controlada.
- **react-virtuoso**: suporte a listas otimizadas em telas onde a virtualização é usada.
- **html-react-parser**: interpretação segura de conteúdo HTML em pontos definidos pela interface.
- **date-fns**: operações auxiliares relacionadas a datas e formatação.
- **Dexie**: API de IndexedDB para saves locais, limitados a uma quantidade máxima de carreiras.

### 2.2 Qualidade e build

- **Jest 30** e **ts-jest**: testes unitários e de integração da engine e das stores.
- **fake-indexeddb**: simulação de IndexedDB nos testes de saves e migrações.
- **Prettier**: formatação do código-fonte.
- **Next.js Bundle Analyzer**: análise opcional do tamanho do pacote.
- **tsc --noEmit**: validação TypeScript sem emissão de JavaScript.

## 3. Arquitetura

### 3.1 Organização de diretórios

- `src/app`: rotas, layouts e componentes específicos das páginas.
- `src/components`: componentes reutilizáveis de partidas, modais, listas, filtros e campos.
- `src/gameEngine`: regras puras ou majoritariamente puras da carreira e da simulação.
- `src/stores`: estado global, composição de slices, snapshots e persistência.
- `src/types`: formatos compartilhados de equipes, jogadores, partidas, estados e competições.
- `src/data`: clubes, seleções, competições, nacionalidades, formações e mensagens.
- `src/__tests__`: testes da engine, stores, migração de saves e comportamentos do jogo.
- `messages`: textos localizados em `pt-BR.json` e `en.json`.
- `public`: escudos, bandeiras, competições e sprites visuais.

### 3.2 Estado da aplicação

A store `useGameStore` é a fonte principal da carreira. Ela contém, entre outros dados:

- identificação e tempo de jogo da carreira;
- modalidade masculina ou feminina;
- temporada e data atual;
- clube ou seleção do usuário;
- equipes e jogadores;
- calendário e resultados;
- competições e histórico de competições;
- folha salarial e ofertas de transferência.

A store `useUIStore` controla modais, equipe ou jogador ativo e menus. A store `useToastStore` controla feedback temporário. Filtros de tabelas e páginas ficam em `useFilterStore`.

O tipo central `GameState` é recebido ou atualizado pelas funções da engine. As updates Zustand usam Immer, permitindo que módulos da engine alterem rascunhos mantendo regras fora dos componentes.

### 3.3 Persistência

A persistência usa o banco IndexedDB `futebol-de-bolso-careers`, com tabela `saves` e metadados. Cada carreira pode ter um save automático e vários saves manuais.

O sistema suporta até 15 carreiras. O autosave é atualizado por mudanças relevantes da carreira e, para tempo de jogo, periodicamente a cada minuto. Saves antigos em IndexedDB ou `localStorage` são migrados automaticamente.

Não é mantido servidor de usuários: o save pertence ao perfil local do navegador e fica sujeito às regras de armazenamento desse navegador.

## 4. Páginas e rotas

### 4.1 Tela inicial

Arquivo: `src/app/page.tsx`

A tela inicial verifica se existe ao menos um save. A ação **Jogar** abre o seletor de saves, redireciona para a criação de nova carreira quando não há saves ou abre o modal correspondente. Também permite abrir configurações.

### 4.2 Nova carreira

Arquivo: `src/app/new-game/page.tsx`

Permite alternar entre modalidades masculina e feminina, filtrar clubes por nome, região, país e divisão e trocar entre clubes e seleções. Ao confirmar, exibe os dados do clube ou seleção em um modal.

Para seleções, o usuário escolhe a preferência do elenco: montagem automática ou manual. A inicialização gera elencos dos clubes, popula as seleções, gera a temporada inicial e grava o estado em memória. A carreira começa em 1º de janeiro da temporada configurada. Uma sessão temporária via cookie libera o acesso às rotas da área de jogo.

### 4.3 Dashboard

Arquivo: `src/app/(game)/dashboard/page.tsx`

É a página principal da carreira. Mostra temporada, posição e informações do time, próximos jogos, resultados recentes e tabela resumida para clubes. Se houver partida do usuário na data atual, oferece o botão para jogar. Caso contrário, oferece avanço até a próxima partida ou interrupção relevante da carreira.

O avanço pode retornar uma partida, oferta de mercado, lesão, suspensão ou fim de temporada.

### 4.4 Elenco

Arquivo: `src/app/(game)/squad/page.tsx`

Lista os jogadores do time controlado. Permite pesquisar, ordenar por posição ou atributos e separar titulares, reservas e todas as posições. Jogadores são exibidos em formato de tabela ou cartões conforme o tamanho da tela.

Times nacionais exibem acesso direto à convocação. O elenco pode abrir detalhes do jogador em modal.

### 4.5 Escalação e tática

Arquivo: `src/app/(game)/lineup/page.tsx`

Mostra o campo, titulares, reservas, substituições recentes e batedores. Permite:

- alterar formação e estilo de jogo;
- visualizar modificadores ofensivos, defensivos e de posse;
- definir cobradores de pênaltis, faltas e escanteios;
- alternar o texto das camisas entre número e posição;
- consultar jogadores titulares e reservas.

Mudanças táticas recalculam os titulares permitidos pela formação e atualizam a equipe no estado da carreira.

### 4.6 Convocação

Arquivo: `src/app/(game)/convocation/page.tsx`

Disponível apenas para carreiras com seleção nacional. Lista jogadores elegíveis por nacionalidade e permite pesquisa, filtro por clube e posição e ordenação.

Jogadores podem ser convocados até o limite máximo da seleção. A página alerta quando não há jogadores suficientes ou goleiro para uma partida.

### 4.7 Calendário

Arquivo: `src/app/(game)/calendar/page.tsx`

Usa FullCalendar para mostrar os jogos da equipe em um calendário mensal. Cada jogo apresenta escudo do adversário e usa a data atual da carreira como dia destacado.

### 4.8 Mercado de transferências

Arquivo: `src/app/(game)/transfers/page.tsx`

Disponível a clubes durante a janela de transferências. Permite buscar jogadores livres ou de outros clubes, filtrar por posição, país e clube e ordenar os resultados.

A página recebe ofertas da CPU, permite aceitar ou rejeitar propostas e enviar propostas ao clube vendedor. Transferências atualizam proprietários, contratos, caixa dos clubes e notificações.

Seleções não acessam esta página; a gestão acontece pela convocação.

### 4.9 Ranking

Arquivo: `src/app/(game)/ranking/page.tsx`

Apresenta os melhores times da base configurada, usando estatísticas agregadas da temporada ou histórico disponível. Permite comparar clubes por classificação geral e forças relevantes.

### 4.10 Artilharia

Arquivo: `src/app/(game)/topScorers/page.tsx`

Lista os maiores goleadores e, conforme filtros, artilheiros ou goleiros defensores. Permite pesquisar jogador e equipe, filtrar posição e competição e alternar a visualização em tabela ou cartões.

### 4.11 Visão geral das competições

Arquivo: `src/app/(game)/overview/page.tsx`

Exibe a competição selecionada no modal de competições. Ligações mostram classificações; copas mostram chave eliminatória; formatos mistos mostram fase de grupos e mata-mata.

### 4.12 Jogos

Arquivo: `src/app/(game)/matches/page.tsx`

Lista resultados e próximas partidas da competição selecionada ou contexto ativo. Permite abrir detalhes de uma partida já realizada ou iniciar a próxima partida jogável do usuário.

### 4.13 Saves

Implementação: `src/components/modals/saves/index.tsx`, `src/stores/saveRepository.ts`

Agrupa saves por carreira e permite carregar, criar carreira, criar save manual, renomear, sobrescrever e excluir saves manuais. O save automático é recriado pela alteração da carreira e não pode ser excluído pelo fluxo manual.

### 4.14 Configurações

Arquivo: `src/components/modals/settings/index.tsx`

Permite ajustes de interface e salvar manualmente a carreira ativa. Configurações específicas são refletidas pelos stores e componentes correspondentes.

## 5. Sistemas centrais

### 5.1 Inicialização da carreira

`initializeCareer` gera os elencos de todos os clubes, cria os times nacionais, define os jogadores, gera calendários e composições das competições e devolve um novo `GameState`.

Jogadores são gerados com atributos por posição, idade, contrato, valor de mercado e equipe atual. Escudos e dados de clubes vêm de `src/data/teams.ts` e estruturas auxiliares.

### 5.2 Calendário e tempo

`advanceCurrentDay` avança um dia e executa:

- simulação automática das partidas sem usuário;
- folha diária;
- progresso de lesões;
- vencimento de ofertas;
- vencimento de contratos;
- envelhecimento diário, mensal ou anual dos jogadores;
- pagamento mensal;
- avanço automático de temporada quando necessário.

`advanceUntilEventOrMatch` avança vários dias até uma partida ou evento: oferta de mercado, lesão, suspensão, fim de temporada ou dia de jogo.

### 5.3 Motor de partidas

`MatchEngine` gera os eventos uma vez por partida e avança os minutos em intervalos visuais. Existem modos normal e acelerado. A partida pode ser interrompida no intervalo para alterar a formação ou o estilo da equipe.

O estado visual contém placar, posse, finalizações e eventos. No intervalo de 45 minutos, a engine recalcula posse e substitui a geração da segunda etapa pelas táticas atuais.

A simulação usa:

- qualidade geral dos times;
- titulares disponíveis;
- formação e estilo;
- posse calculada;
- quantidade de finalizações;
- atributos de arremate, visão e reflexos;
- sorte controlada por geradores aleatórios;
- escanteios, faltas, pênaltis e lesões;
- batedores definidos ou selecionados automaticamente.

Ao término, o resultado atualiza calendário, tabela, estatísticas de jogadores, gols, assistências, defesas, suspensões e lesões.

### 5.4 Simulação das partidas da CPU

`simulateCPUMatches` executa partidas em segundo plano sem apresentação visual. O resultado é processado pelo mesmo progresso usado em partidas reais, garantindo que calendários, estatísticas e classificações sejam atualizados de maneira consistente.

### 5.5 Competições e temporadas

O gerador de temporada cria calendários e listas de competições conforme ligas, copas e formatos mistos. A progressão realiza fases de grupos, mata-matas, regras de desempate e disputa de pênaltis.

Ao fim da temporada, a engine finaliza troféus e classificações, determina qualificados, aplica promoções e rebaixamentos entre divisões e cria a temporada seguinte.

### 5.6 Mercado

O mercado controla:

- listagem de jogadores pelo usuário;
- propostas e ofertas recebidas;
- validade temporal das ofertas;
- avaliação financeira e individual;
- transferência entre clubes;
- contratos e finalização de contratos;
- movimentações geradas pela CPU;
- janela de transferências definida pela data.

### 5.7 Contratos e salário

O sistema processa salários diários e mensais, valoriza ou reduz contratos pela evolução dos jogadores e libera jogadores sem contrato após a data final. Contratos existentes são usados em propostas e transferências.

### 5.8 Elencos nacionais

Seleções são geradas a partir de jogadores de nacionalidade correspondente. O modo automático escolhe automaticamente os atletas elegíveis. O modo manual permite convocar durante a carreira.

O estado da seleção inclui lista de convocados, titulares e reserva sem alterar a equipe original dos jogadores nos clubes.

### 5.9 Progressão de jogadores

Os jogadores envelhecem e podem evoluir ou sofrer lesões e suspensões. Ao avançar o tempo, atributos temporários ou contratuais são atualizados conforme regras dos módulos `player.ts`, `contracts.ts`, `payroll.ts` e progressão de partidas.

### 5.10 Modais e detalhes

Os modais são controlados pela store de interface. Eles podem apresentar detalhes de equipe, jogador, partida, competição, escolhas de carreira e listas de saves sem introduzir estado duplicado nas páginas.

## 6. Modelo de dados principal

### 6.1 GameState

Contém o estado serializável completo necessário para persistir uma carreira. Referências entre entidades usam IDs e não objetos aninhados duplicados: times referenciam jogadores por listas de IDs e jogadores referenciam o time atual pelo ID.

### 6.2 Team

Representa clube ou seleção. Contém identidade, escudo, uniforme, divisão, nacionalidade, dinheiro, elenco, táticas, batedores, estatísticas e histórico de títulos.

### 6.3 Player

Representa atributos permanentes e atuais, idade, posição, nacionalidade, equipe atual, contrato, lesão, suspensão, estatísticas e estado no mercado.

### 6.4 Match e calendário

Cada dia guarda a data e os jogos daquele dia. Cada partida possui times, placar, data, competição, rodada e estado de simulação. Resultados concluídos são guardados separadamente para apresentar estatísticas e eventos.

### 6.5 Competition

Define competição ativa, formato, regras, participantes, grupo, fase, históricos e tabela. Dados estáticos ficam em `src/data/competitions.ts` e o estado ativo em `GameState.competitions`.

## 7. Fluxos principais

### 7.1 Início de carreira

1. O usuário abre a página inicial.
2. Se não existe save, a interface encaminha para seleção de equipe.
3. O usuário escolhe modalidade e equipe.
4. O sistema gera clubes, jogadores e competições.
5. A página de destino recebe `dashboard` ou `convocation` conforme o tipo de equipe.
6. O `SaveSynchronizer` prepara o autosave da carreira.

### 7.2 Jogar uma partida

1. O dashboard obtém a próxima partida.
2. A store valida elenco, goleiro e data.
3. O modal de partida instancia o `MatchEngine`.
4. A engine gera eventos e avança os minutos.
5. No intervalo, o usuário pode ajustar táticas.
6. Ao final, `finishMatch` processa estatísticas e partidas da CPU do mesmo dia.
7. A carreira volta ao estado ocioso e registra o resultado.

### 7.3 Avançar o calendário

1. A interface chama `advanceUntilEventOrMatch`.
2. O sistema avança dias até encontrar partida ou evento.
3. Cada dia simula jogos da CPU e processa salários, contratos e jogadores.
4. O método retorna a razão da interrupção.
5. A página redireciona ou informa o evento.

### 7.4 Save e carregamento

1. A aplicação migra saves legados e abre o repositório Dexie.
2. `SaveSynchronizer` carrega o save automático mais recente quando não há carreira ativa.
3. Mudanças relevantes disparam autosave com debounce ou persistência imediata no caso de data e resultados.
4. O usuário pode criar ou sobrescrever saves manuais pelas configurações ou modal.
5. Ao carregar, o estado completo normalizado substitui o estado da store e libera a sessão de jogo.

## 8. Internacionalização e acessibilidade

O texto da interface é localizado por `next-intl`. A base principal é português brasileiro e existe inglês para determinados componentes e mensagens de partida.

Modais usam atributos de diálogo onde aplicável. Ações críticas possuem confirmação. Navegação móvel usa modal próprio e a navegação desktop usa barra lateral. Algumas listas alternam tabelas e cartões conforme largura.

## 9. Testes

Os testes cobrem inicialização, calendário, temporada, mercado, contratos, folhas salariais, partidas, jogadores, seleções, qualificações, saves e migrações.

Existem fixtures específicas para partidas e testes determinísticos que controlam aleatoriedade e timers. A validação recomendada começa pelo teste diretamente afetado e prossegue com TypeScript e toda a suíte.

## 10. Pontos técnicos e limites atuais

- O backend não persiste dados em servidor; saves são locais no navegador.
- Não há sistema ativo de contas ou login próprio no repositório atual.
- Prisma, PostgreSQL e Auth.js aparecem no README como planos ou documentação antiga e não estão implementados como dependências ou módulos ativos neste estado do código.
- A carreira é criada e reiniciada no navegador; a sessão usa cookie apenas para acesso à área de jogo.
- A engine é predominantemente determinista em testes, mas usa `Math.random` em simulações, exceto quando a aleatoriedade é controlada por fixtures ou funções próprias.
