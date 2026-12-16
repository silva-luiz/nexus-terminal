# Label grande com o nome do terminal

## Por quê

Com muitos terminais abertos, o usuário se perde sobre qual é qual (TDAH forte). O título na aba
fica longe de onde o olhar está — o próprio terminal. Um nome grande dentro do terminal dá a
resposta de relance.

## Objetivo

- Um label grande no canto superior direito de cada terminal, mostrando o nome da aba (`tab.title`).
- Aparece no modo abas (no terminal visível) e no modo grade (em cada célula).
- Acompanha o nome da aba: renomear a aba ou o shell trocar o título muda o label na hora.
- Fica sempre visível e **desbota quando o mouse se aproxima**, para dar para ler o texto embaixo.
  Volta ao normal quando o mouse se afasta.
- Opção liga/desliga em Configurações → Layout, **ligada por padrão**.

## Fora do escopo

- Cor própria por terminal (ideia levantada, não pedida agora).
- Mudar o cabeçalho atual das células da grade (`CellHeader`), que continua como está.

## Anti-objetivos

- O label não pode atrapalhar o uso do terminal: clique, seleção de texto, menu de contexto e foco
  continuam funcionando como antes (o label não captura eventos do mouse).
- Não pode sumir sozinho nem piscar sem o usuário pedir — o ponto é ser uma referência fixa.

## Abordagens consideradas

1. Sempre visível, semitransparente — simples, mas o texto de `vim`/`htop` fica "atrás" dele.
2. **Sempre visível, desbota com o mouse perto — escolhida.** Referência fixa e ainda dá para ler
   o que está embaixo quando preciso.
3. Aparece só ao trocar de terminal e some depois de alguns segundos — cobre menos, mas some
   justamente quando a pessoa pode se distrair.

## Como

- Novo campo `showNameLabel: boolean` em `LayoutSettings` (`src/lib/types.ts`), padrão `true` em
  `DEFAULT_LAYOUT` e no `layoutSchema` com `.catch(true)` (`src/settings/defaults.ts`). O backend
  não valida a seção `layout`, então não precisa de mudança em Rust.
- Componente do label renderizado dentro de `TerminalView` (`src/components/terminal/TerminalView.tsx`),
  posicionado em absoluto no canto superior direito da área do terminal (na grade, abaixo do
  `CellHeader`). `pointer-events: none`.
- Proximidade do mouse: `mousemove`/`mouseleave` no contêiner do terminal comparam a posição com o
  retângulo do label (com uma margem); perto → classe que reduz a opacidade com transição curta.
- Checkbox na seção Layout (`src/components/settings/LayoutSection.tsx`), com textos nos três idiomas
  (`src/i18n/locales/*.json`).
- Testes: padrão e fallback do novo campo em `src/settings/defaults.test.ts`; chaves de i18n já são
  cobertas por `locales.test.ts`.

## Decisões deixadas para quem implementar (chamadas minhas, ajustáveis)

- Tamanho: fonte grande e em negrito, proporcional à área (ex.: limitada entre ~18px e ~40px, menor
  em células pequenas da grade); nome longo é cortado com reticências.
- Visual: fundo de painel do tema com opacidade (~85%), borda/acento do tema, cantos arredondados;
  opacidade ao desbotar ~15%.
- Margem de proximidade: ~40px ao redor do label.
