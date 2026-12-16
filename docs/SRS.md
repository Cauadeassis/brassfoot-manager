# SRS - Especificação de Requisitos de Software

## 1. Introdução

### 1.1 Objetivo

Este documento especifica os requisitos funcionais e não funcionais do jogo **Brasfoot Manager**. Ele descreve o comportamento esperado pela interface e pelas regras da engine no estado atual do código-fonte.

Este documento não substitui o SDD. As decisões de implementação estão documentadas em `docs/SDD.md`.

### 1.2 Público

- desenvolvedores responsáveis pela manutenção;
- responsáveis por testes e qualidade;
- designers de interface;
- autores de conteúdo e traduções;
- pessoas que avaliam ou planejam novas funcionalidades.

### 1.3 Escopo

O jogo oferece uma carreira local de gestão de futebol no navegador. O usuário inicia uma carreira com um clube ou uma seleção, gerencia elenco e tática, avança o tempo, simula partidas, acompanha competições e faz transferências quando aplicável.

O escopo atual não inclui backend próprio, contas de usuário, sincronização entre dispositivos ou persistência em banco relacional.

### 1.4 Definições

- **Carreira**: instância completa de um jogo iniciado pelo usuário.
- **Clube**: equipe que participa de ligas e pode negociar jogadores.
- **Seleção**: equipe nacional que gerencia jogadores elegíveis pela nacionalidade.
- **Jogo**: partida de 90 minutos entre duas equipes.
- **Partida da CPU**: partida simulada sem apresentação em tempo real.
- **Dia de jogo**: data em que o time do usuário possui uma partida não simulada.
- **Save automático**: registro atualizado pela aplicação.
- **Save manual**: registro criado pelo usuário em momento definido.

## 2. Visão geral do sistema

O sistema é composto por páginas Next.js, stores Zustand, engine de jogo e repositório IndexedDB.

O estado da carreira é mantido em memória e salvo localmente no navegador. Componentes React exibem o estado e acionam actions da store. Actions invocam módulos puros ou majoritariamente puros em `src/gameEngine/` e atualizam o estado persistível.

## 3. Requisitos funcionais

### RF-01 - Tela inicial

- O sistema deverá verificar saves existentes ao abrir a tela inicial.
- Quando não houver save, o botão principal deverá encaminhar o usuário à seleção de nova carreira.
- Quando houver ao menos um save, o botão principal deverá permitir a abertura do seletor de carreiras.
- A tela deverá oferecer acesso às configurações.

### RF-02 - Seleção de modalidade

- O usuário deverá alternar entre modalidade masculina e feminina.
- Ao alternar a modalidade, os dados disponíveis deverão ser recalculados para aquela modalidade.

### RF-03 - Seleção de equipe

- O sistema deverá permitir buscar clubes por nome.
- O sistema deverá permitir trocar entre clubes e seleções nacionais.
- Para clubes, o usuário deverá filtrar por região, nacionalidade e divisão.
- O sistema deverá apresentar escudo, nome, descrição e títulos da equipe selecionada antes da confirmação.
- Ao confirmar, o sistema deverá iniciar a carreira com o time escolhido.

### RF-04 - Preferência de seleção nacional

- Ao escolher uma seleção pela primeira vez, o sistema deverá perguntar se o elenco será automático ou manual.
- No modo automático, o sistema deverá selecionar o elenco elegível automaticamente.
- No modo manual, o sistema deverá encaminhar o usuário à convocação após iniciar a carreira.

### RF-05 - Inicialização da carreira

- O sistema deverá criar jogadores para todos os clubes ativos.
- O sistema deverá criar ou completar os dados das seleções nacionais.
- O sistema deverá gerar o calendário e as competições da temporada inicial.
- O sistema deverá inicializar a data em 1º de janeiro da temporada selecionada.
- O sistema deverá atribuir um identificador único à carreira.
- Falhas na geração da carreira deverão ser informadas ao usuário.

### RF-06 - Dashboard

- O sistema deverá mostrar temporada, equipe controlada e dados relevantes da carreira.
- Para clubes, o sistema deverá mostrar resumo da temporada e posição na liga.
- O sistema deverá listar partidas próximas e resultados recentes.
- Quando houver partida do usuário na data atual, o sistema deverá permitir iniciar a simulação.
- Quando não houver partida na data atual, o sistema deverá permitir avançar o calendário.
- O sistema deverá redirecionar ou informar o usuário ao atingir ofertas, lesões, suspensões ou fim de temporada.

### RF-07 - Elenco

- O sistema deverá listar todos os jogadores do clube ou seleção controlada.
- O usuário deverá pesquisar jogadores pelo nome.
- O usuário deverá filtrar jogadores por posição e status de titular ou reserva.
- O usuário deverá ordenar jogadores por posição, overall ou idade, conforme os filtros disponíveis.
- O sistema deverá alternar a apresentação entre tabela e cartões conforme o tamanho da tela.
- O usuário deverá poder abrir os detalhes de um jogador.

### RF-08 - Escalação

- O sistema deverá mostrar titulares no campo e reservas fora dele.
- O usuário deverá alterar a formação da equipe.
- O usuário deverá alterar o estilo de jogo.
- O sistema deverá recalcular titulares ou escalação após alteração compatível de tática.
- O usuário deverá definir batedores de escanteio, falta e pênalti quando houver jogadores elegíveis.
- O sistema deverá permitir alternar o rótulo das camisas entre número e posição.
- A tela deverá mostrar modificadores derivados da formação e do estilo.

### RF-09 - Convocação nacional

- A convocação deverá ser acessível somente para equipes nacionais controladas pelo usuário.
- O sistema deverá listar jogadores elegíveis pela nacionalidade da seleção.
- O usuário deverá pesquisar, filtrar e ordenar jogadores convocáveis.
- O sistema deverá permitir convocar jogadores até o limite máximo definido.
- O sistema deverá impedir convocação além do limite.
- A página deverá avisar sobre elenco insuficiente ou falta de goleiro.

### RF-10 - Calendário

- O sistema deverá apresentar em calendário mensal somente os jogos da equipe controlada.
- Cada jogo deverá mostrar o escudo e o nome do adversário.
- A data atual da carreira deverá ser destacada no calendário.
- O usuário deverá navegar entre meses sem alterar a carreira.

### RF-11 - Mercado de transferências

- A página de transferências deverá ficar disponível somente para clubes e durante a janela de transferências.
- O sistema deverá listar jogadores livres e jogadores pertencentes a clubes elegíveis.
- O usuário deverá pesquisar, filtrar e ordenar os jogadores do mercado.
- O sistema deverá permitir enviar proposta de transferência.
- O sistema deverá permitir aceitar ou rejeitar ofertas recebidas.
- O sistema deverá remover uma oferta rejeitada ou aceita da lista de notificações.
- O sistema deverá rejeitar propostas fora da janela, sem saldo ou sem contrato elegível.
- A transferência aceita deverá atualizar jogador, clube vendedor, clube comprador e caixa dos clubes.

### RF-12 - Ofertas da CPU

- O sistema poderá gerar ofertas da CPU durante o avanço do calendário.
- Uma oferta deverá indicar jogador, clube interessado, valor, prazo e possível contrato.
- O usuário deverá ser informado ao receber uma oferta.
- A oferta deverá expirar quando sua data limite for ultrapassada.

### RF-13 - Ranking

- O sistema deverá apresentar os times ordenados por critérios configurados.
- Os filtros da página deverão afetar apenas a visualização, sem alterar o estado da carreira.

### RF-14 - Artilharia

- O sistema deverá listar jogadores por gols ou defesas conforme o filtro aplicado.
- O usuário deverá pesquisar por jogador ou time.
- O usuário deverá filtrar por posição e competição.
- A página deverá manter os primeiros 20 jogadores elegíveis no ranking principal.

### RF-15 - Competição

- O sistema deverá permitir escolher uma competição ativa por meio do modal correspondente.
- Competições em formato de liga deverão mostrar tabela e critérios de classificação.
- Competições em formato de copa deverão mostrar chave eliminatória.
- Competições mistas deverão mostrar fase de grupos e chave eliminatória.
- O usuário deverá ver partidas relacionadas à competição selecionada.

### RF-16 - Motor de partida

- O sistema deverá validar time do usuário, goleiro e quantidade mínima de jogadores antes da simulação.
- O sistema deverá impedir partida para uma data diferente da data atual.
- O motor deverá simular posse, finalizações, gols, escanteios, faltas e pênaltis.
- O motor deverá considerar formação, estilo e atributos dos jogadores.
- O motor deverá permitir acelerar a partida.
- O motor deverá permitir manter ou pular o intervalo.
- Para partidas do usuário, o sistema deverá permitir alteração tática no intervalo.
- Ao terminar, o sistema deverá apresentar placar, estatísticas e eventos.
- Ao confirmar o término, o sistema deverá processar os resultados na carreira.

### RF-17 - Partidas da CPU

- O sistema deverá simular automaticamente partidas que não envolvam o usuário.
- O resultado da partida da CPU deverá ser processado pelas mesmas regras de tabela e estatísticas usadas em partidas reais.
- O sistema não deverá abrir interface de partida para partidas exclusivamente da CPU.

### RF-18 - Avanço do calendário

- O sistema deverá avançar um dia por vez ou até uma interrupção relevante.
- Cada dia deverá executar partidas pendentes da CPU.
- O sistema deverá processar folha diária e mensal.
- O sistema deverá atualizar lesões e suspensões.
- O sistema deverá verificar vencimento de contratos.
- O sistema deverá atualizar envelhecimento dos jogadores.
- O sistema deverá avançar temporada após todos os resultados serem concluídos.

### RF-19 - Temporadas

- Ao concluir uma temporada, o sistema deverá finalizar as competições.
- O sistema deverá registrar troféus e estatísticas históricas relevantes.
- O sistema deverá calcular times classificados para a temporada seguinte.
- O sistema deverá aplicar promoções e rebaixamentos das divisões nacionais configuradas.
- O sistema deverá gerar calendário e competições da próxima temporada.
- O estado atual da temporada deverá ser iniciado em 1º de janeiro do novo ano.

### RF-20 - Contratos e salários

- Jogadores deverão possuir contrato com salário e data de término.
- O sistema deverá processar vencimentos contratuais ao avançar o tempo.
- O sistema deverá registrar e pagar a folha mensal.
- Contratos finalizados deverão liberar o jogador do vínculo atual.
- Contratos deverão ser considerados em propostas de transferência.

### RF-21 - Progressão e incidentes

- Jogadores deverão possuir idade e atributos atuais.
- Jogadores lesionados deverão permanecer impedidos conforme a duração da lesão.
- Jogadores suspensos deverão permanecer impedidos em partidas elegíveis pelo período da suspensão.
- O sistema deverá atualizar estatísticas individuais após partidas.
- Gols, assistências e defesas deverão ser agregados aos jogadores.

### RF-22 - Save automático

- O sistema deverá migrar saves antigos quando encontrá-los.
- O sistema deverá carregar o save automático mais recente quando não houver carreira ativa na sessão.
- Mudanças relevantes da carreira deverão disparar persistência automática.
- Mudanças de data e resultados deverão ser persistidas imediatamente.
- Alterações secundárias deverão possuir espera curta antes da persistência.
- Falhas de autosave deverão ser exibidas ao usuário sem interromper o jogo.

### RF-23 - Saves manuais

- O sistema deverá permitir criar save manual da carreira ativa.
- O sistema deverá permitir renomear um save manual.
- O sistema deverá permitir sobrescrever o save manual mais recente da carreira.
- O sistema deverá permitir excluir apenas saves manuais, não o save automático.
- O sistema deverá carregar um save manual no estado da carreira.
- O sistema deverá permitir iniciar uma nova carreira pelo seletor de saves.

### RF-24 - Limite de carreiras

- O sistema deverá limitar o repositório a 15 carreiras distintas.
- Ao atingir o limite, o usuário não deverá poder criar outra carreira até excluir saves manuais ou carreiras elegíveis.
- O sistema deverá informar claramente o motivo de falha ao usuário.

### RF-25 - Tempo de jogo

- O sistema deverá contar o tempo em segundos enquanto o jogo estiver visível e em foco.
- O contador deverá parar ao perder foco ou ficar oculto.
- O tempo ativo deverá ser persistido periodicamente.

### RF-26 - Configurações

- O sistema deverá permitir abrir configurações pelo ícone da barra ou tela inicial.
- O sistema deverá permitir criar ou atualizar um save manual pelas configurações.
- Configurações visuais deverão ser aplicadas sem reiniciar a carreira.

### RF-27 - Navegação e modais

- O sistema deverá usar navegação lateral em telas largas e modal em telas móveis.
- O menu deverá ocultar transferências para seleções e fora da janela de transferências.
- O menu deverá ocultar convocações em equipes que não sejam seleções.
- O usuário deverá poder fechar modais por seus controles e, onde previsto, pela tecla Escape.
- Detalhes de equipe e jogador deverão abrir em modais sem substituir a página atual.

### RF-28 - Internacionalização

- O sistema deverá localizar a interface em português brasileiro.
- O sistema deverá fornecer suporte em inglês para os textos disponíveis nesse idioma.
- Datas e conteúdos de calendário deverão respeitar o idioma selecionado.

## 4. Requisitos não funcionais

### RNF-01 - Tecnologia

- O frontend deverá usar Next.js App Router, React e TypeScript estrito.
- O estado compartilhado deverá usar Zustand conforme os stores existentes.
- Atualizações imutáveis da carreira deverão usar Immer ou APIs equivalentes compatíveis.
- Regras de domínio deverão permanecer majoritariamente em `src/gameEngine/` e não em componentes React.

### RNF-02 - Responsividade

- A interface deverá ser utilizável em desktop e dispositivos móveis.
- Tabelas extensas deverão permitir visualização alternativa em cartões quando necessário.
- Modais e menus deverão se ajustar à largura da tela sem cortar controles essenciais.

### RNF-03 - Persistência local

- O estado da carreira deverá ser persistido no navegador por IndexedDB.
- A estrutura persistida deverá manter compatibilidade com saves antigos.
- Migrações deverão validar dados essenciais antes de normalizá-los.
- O sistema deverá tolerar ausência de save, save inválido ou save legado quando aplicável.

### RNF-04 - Integridade do estado

- Entidades deverão referenciar uma à outra por IDs estáveis.
- Alterações relevantes deverão passar pela engine ou pelas actions da store.
- Componentes não deverão recalcular regras centralizadas sem necessidade.
- O repositório não deverá aceitar dados essenciais fora dos tipos definidos.

### RNF-05 - Testabilidade

- Regras da engine deverão ser testáveis separadamente da interface.
- Testes de calendário e partida deverão controlar aleatoriedade e timers.
- Saves deverão ser testados com IndexedDB em memória.
- Alterações em engine ou store deverão incluir um teste focado no menor comportamento afetado.

### RNF-06 - Usabilidade

- Ações irreversíveis deverão pedir confirmação.
- Erros conhecidos deverão ser apresentados por toasts ou mensagens visíveis.
- Estados vazios deverão informar como retornar à tela inicial ou criar a carreira necessária.
- Eventos simulados deverão informar a razão da interrupção no usuário.

### RNF-07 - Performance

- O estado não deverá bloquear a interface durante avanços simples do calendário.
- Autosaves consecutivos deverão ser sequenciados para evitar gravações concorrentes.
- Listas grandes deverão usar virtualização ou paginamento quando necessário.
- Simulação de partidas da CPU não deverá renderizar eventos visuais desnecessários.

### RNF-08 - Segurança

- Dados no navegador não devem ser tratados como conta autenticada ou como segurança entre usuários.
- Conteúdo HTML exibido deverá ser interpretado por mecanismos controlados da aplicação.
- Não deverá haver credenciais ou chaves persistidas no repositório da aplicação.

### RNF-09 - Manutenibilidade

- Arquivos e módulos deverão seguir a organização definida em `src/gameEngine`, `src/stores`, `src/types`, `src/components` e `src/app`.
- Tipos novos deverão ser concretos e compatíveis com TypeScript estrito.
- Textos de usuário deverão permanecer localizáveis.
- Migrações de saves deverão ser centralizadas no repositório de persistência.

### RNF-10 - Qualidade

- O projeto deverá passar em `npm run typescript`.
- Os testes relevantes deverão passar com Jest e `ts-jest`.
- O projeto deverá continuar compativel com o build Next.js.
- Mudanças de routing ou integração deverão passar por `npm run build`.

## 5. Requisitos de interface

### RI-01 - Hierarquia

- O dashboard deverá ser a tela principal após iniciar ou carregar uma carreira.
- Título da seção, filtros e ações deverão seguir o padrão visual existente.
- Informações secundárias não deverão substituir ação principal ou dados críticos.

### RI-02 - Estados

- Loading: deverá indicar carregamento de saves ou dados da carreira.
- Vazio: deverá informar ausência de saves, jogadores ou resultados.
- Erro: deverá explicar a falha e, quando possível, oferecer nova tentativa.
- Sucesso: deverá confirmar ações por toast ou feedback equivalente.

### RI-03 - Navegação móvel

- A navegação deverá caber em um modal móvel.
- Itens de competição e seção deverão permanecer identificáveis.
- O usuário deverá conseguir fechar o menu e retornar à página ativa.

### RI-04 - Partida

- O modal deverá mostrar placar, minuto, posse e finalizações.
- Eventos deverão ser apresentados em ordem recente.
- Controles de acelerar e intervalo deverão estar visíveis durante partida ativa.
- O botão de fechar deverá aparecer somente após o término ou em estado seguro.

## 6. Critérios de aceite

### CA-01 - Nova carreira

É aceita uma nova carreira quando o sistema gera o estado inicial, salva dados essenciais e encaminha o usuário ao dashboard ou à convocação nacional.

### CA-02 - Simulação

É aceita uma partida quando ela atualiza placar, estatísticas, resultado e estado do calendário sem perder os dados dos jogadores e equipes.

### CA-03 - Avanço

É aceita uma ação de avanço quando ela move a data até o primeiro evento, altera partidas da CPU e mantém salários, lesões e contratos coerentes.

### CA-04 - Transferência

É aceita uma transferência quando o jogador muda de clube, os contratos são atualizados e os caixas dos clubes refletem o valor negociado conforme as regras vigentes.

### CA-05 - Temporada

É aceita a transição de temporada quando todos os jogos terminam, históricos são finalizados, promoções e rebaixamentos são aplicados e um novo calendário é criado.

### CA-06 - Save

É aceito o save quando o estado restaurado possui jogadores, equipes, carreira, temporada, data e calendário equivalentes ao estado gravado.

### CA-07 - Migração

É aceita uma migração de save antigo quando o registro vira uma carreira nova ou continua com o mesmo `careerId`, sem perda dos dados essenciais conhecidos.

## 7. Fora do escopo atual

- contas e autenticação de usuários;
- servidor relacional PostgreSQL;
- API Prisma ativa;
- sincronização de saves em nuvem;
- partidas multiplayer;
- mercado de atletas em tempo real com múltiplos usuários;
- editor completo de clubes e jogadores;
- modo de treinamento avançado;
- publicação global de carreiras;
- histórico completo de todas as estatísticas entre temporadas.

No README existem menções a Prisma, PostgreSQL e Auth.js como desenvolvimento futuro ou plano. Essas tecnologias não são dependências ou implementações efetivas deste estado do repositório.

## 8. Rastreabilidade básica

| Área | Implementação principal |
|---|---|
| Carreira | `src/stores/useGameStore.ts`, `src/gameEngine/initializeCareer.ts` |
| Calendário | `src/gameEngine/calendar/advance.ts`, `src/stores/slices/createCalendarSlice.ts` |
| Partidas | `src/gameEngine/match/` |
| Temporadas | `src/gameEngine/season.ts`, `src/gameEngine/generators/season.ts` |
| Mercado | `src/gameEngine/market.ts`, `src/stores/slices/createMarketSlice.ts` |
| Seleções | `src/gameEngine/nationalTeams.ts`, `src/stores/slices/createNationalTeamSlice.ts` |
| Contratos e folha | `src/gameEngine/contracts.ts`, `src/gameEngine/payroll.ts` |
| Saves | `src/stores/saveRepository.ts`, `src/components/saveSynchronizer.tsx` |
| Interface | `src/app/`, `src/components/` |
| Dados estáticos | `src/data/`, `public/` |
| Testes | `src/__tests__/` |
