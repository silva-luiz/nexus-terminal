# Label com o nome do terminal — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar o nome da aba em um label grande no canto superior direito de cada terminal, que desbota quando o mouse se aproxima, com opção liga/desliga.

**Architecture:** Um campo novo `layout.showNameLabel` nas configurações (frontend; o Rust não valida `layout`). Um componente `NameLabel` dentro de `TerminalView`, com `pointer-events: none`; o `TerminalView` acompanha o mouse e marca o label como "perto" usando uma função pura `isNearRect`.

**Tech Stack:** React 19, Zustand, zod 4, i18next, Vitest, CSS puro (`src/styles/global.css`).

**Spec:** `docs/superpowers/specs/2026-12-16-terminal-name-label-design.md`

## Global Constraints

- Ligado por padrão (`showNameLabel: true`); valor inválido no `settings.json` cai em `true`.
- Aparece no modo abas e no modo grade; texto = `tab.title` (acompanha renomear e título do shell).
- O label nunca captura eventos do mouse (`pointer-events: none`) — clique, seleção, menu de contexto e foco iguais a hoje.
- Perto do mouse: opacidade ~15%, com transição curta; longe: normal. Margem de proximidade 40px.
- Tamanho: entre 18px e 40px, proporcional à largura do terminal; nome longo cortado com reticências.
- Textos nos três idiomas: `pt-BR`, `en-US`, `es-ES`.
- Comentários de código em português (convenção do projeto); commits em inglês, Conventional Commits.

## Review Focus

- **Nome muito longo** (até 60 caracteres): deve cortar com "…" sem passar de ~50% da largura do terminal.
- **Célula pequena da grade** (4 colunas): o label deve ficar no tamanho mínimo e abaixo do `CellHeader`, sem cobrir o cabeçalho.
- **Mouse sai do terminal pela borda perto do label**: o label deve voltar ao normal (não ficar preso desbotado).
- **Desligar a opção com o app aberto**: o label some na hora em todos os terminais, sem reiniciar nada.
- **Terminal encerrado** (`status === "exited"`): o label continua mostrando o nome (pode ficar em itálico como o `CellHeader`).

Os três primeiros são visuais e entram na verificação manual da Task 2; o limite de proximidade é coberto pelos testes de `isNearRect`.

---

### Task 1: Configuração `showNameLabel` + opção na tela de Layout

**Files:**
- Modify: `src/lib/types.ts:55-64` (`LayoutSettings`)
- Modify: `src/settings/defaults.ts:71-89` (`DEFAULT_LAYOUT`, `layoutSchema`)
- Modify: `src/components/settings/LayoutSection.tsx` (checkbox no fim do formulário)
- Modify: `src/i18n/locales/pt-BR.json`, `en-US.json`, `es-ES.json` (`settings.layout`)
- Modify: `docs/05-settings.md` (seção 5.5 e exemplo completo na linha ~214), `CHANGELOG.md` (`[Unreleased] → Added`)
- Test: `src/settings/defaults.test.ts`

**Interfaces:**
- Produces: `LayoutSettings.showNameLabel: boolean`; `useLayout().showNameLabel` já disponível via `parseLayout`.

- [ ] **Step 1: Escrever o teste que falha** — em `defaults.test.ts`, novo `it("showNameLabel: padrão ligado e valor inválido cai no padrão")`:

```ts
expect(DEFAULT_LAYOUT.showNameLabel).toBe(true);
expect(readLayout({ ...base, layout: { showNameLabel: false } } as unknown as Settings).showNameLabel).toBe(false);
expect(readLayout({ ...base, layout: { showNameLabel: "sim" } } as unknown as Settings).showNameLabel).toBe(true);
```

- [ ] **Step 2: Rodar e ver falhar** — `pnpm vitest run src/settings/defaults.test.ts` → FAIL (`showNameLabel` undefined).

- [ ] **Step 3: Implementar** — `showNameLabel: boolean` em `LayoutSettings` (com comentário JSDoc), `showNameLabel: true` em `DEFAULT_LAYOUT`, `showNameLabel: z.boolean().catch(DEFAULT_LAYOUT.showNameLabel)` no `layoutSchema`.

- [ ] **Step 4: Checkbox** — em `LayoutSection`, depois do campo de colunas, `<CheckboxField id="show-name-label" label={t("settings.layout.showNameLabel")} hint={t("settings.layout.showNameLabelHint")} checked={layout.showNameLabel} onChange={(v) => updateLayout({ showNameLabel: v })} />`. Chaves:
  - pt-BR: `"showNameLabel": "Mostrar o nome do terminal em destaque"`, `"showNameLabelHint": "Um rótulo grande no canto superior direito de cada terminal. Fica transparente quando o mouse se aproxima."`
  - en-US: `"Show the terminal name prominently"`, `"A large label in the top-right corner of each terminal. It fades when the mouse comes near."`
  - es-ES: `"Mostrar el nombre del terminal destacado"`, `"Una etiqueta grande en la esquina superior derecha de cada terminal. Se vuelve transparente cuando el ratón se acerca."`

- [ ] **Step 5: Docs** — `docs/05-settings.md`: linha `"showNameLabel": true // large terminal name label in the top-right corner` na 5.5 e no exemplo completo; CHANGELOG `[Unreleased] → Added`: "Large label with the terminal name in the top-right corner of each terminal, which fades when the mouse comes near (Settings → Layout)."

- [ ] **Step 6: Rodar** — `pnpm test:web` e `pnpm typecheck` → tudo PASS (inclui `locales.test.ts`, que confere as chaves nos três idiomas).

- [ ] **Step 7: Commit** — `git commit -m "feat: add setting to show the terminal name label"`

---

### Task 2: Componente `NameLabel` com desbotar por proximidade

**Files:**
- Create: `src/lib/proximity.ts`
- Test: `src/lib/proximity.test.ts`
- Modify: `src/components/terminal/TerminalView.tsx` (render do label + rastreio do mouse)
- Modify: `src/styles/global.css` (estilos `.name-label`, perto da seção `.cell-header`)

**Interfaces:**
- Consumes: `useLayout().showNameLabel` (Task 1).
- Produces: `isNearRect(rect: { left: number; top: number; right: number; bottom: number }, x: number, y: number, margin: number): boolean` e `NAME_LABEL_MARGIN = 40` em `src/lib/proximity.ts`.

- [ ] **Step 1: Escrever os testes que falham** — `proximity.test.ts`, com `rect = { left: 100, top: 100, right: 200, bottom: 140 }` e margem 40:
  - `isNearRect(rect, 150, 120, 40)` → `true` (dentro)
  - `isNearRect(rect, 60, 120, 40)` → `true` (exatamente na margem esquerda)
  - `isNearRect(rect, 59, 120, 40)` → `false`
  - `isNearRect(rect, 150, 181, 40)` → `false` (abaixo da margem)
  - `isNearRect(rect, 240, 180, 40)` → `true` (canto da área expandida)

- [ ] **Step 2: Rodar e ver falhar** — `pnpm vitest run src/lib/proximity.test.ts` → FAIL (módulo não existe).

- [ ] **Step 3: Implementar `isNearRect` e `NAME_LABEL_MARGIN`** — retângulo expandido pela margem, limites inclusivos.

- [ ] **Step 4: Rodar** — mesmo comando → PASS.

- [ ] **Step 5: Label no `TerminalView`** —
  - Componente local `NameLabel({ title, exited, near, labelRef })`: `<div ref={labelRef} className="name-label{ is-near}{ is-exited}" aria-hidden="true">{title}</div>`.
  - No `TerminalView`: `const showNameLabel = useLayout().showNameLabel`; `labelRef = useRef<HTMLDivElement>(null)`; estado `near: boolean`.
  - `onMouseMove` no div `.terminal-view`: se há label, `isNearRect(labelRef.current.getBoundingClientRect(), e.clientX, e.clientY, NAME_LABEL_MARGIN)`; só chama `setNear` quando o valor muda. `onMouseLeave` → `setNear(false)`.
  - Render logo após `{cell && <CellHeader … />}` quando `showNameLabel`.

- [ ] **Step 6: CSS** —
  - `.terminal-view { container-type: inline-size; }` (para o tamanho proporcional).
  - `.name-label`: `position: absolute; top: 10px; right: 22px` (livra a barra de rolagem); `z-index: 2`; `max-width: 50%`; `overflow: hidden; white-space: nowrap; text-overflow: ellipsis`; `font-size: 24px` como reserva e depois `font-size: clamp(18px, 4cqi, 40px)`; `font-weight: 700`; `padding: 0.2em 0.6em`; `border-radius: 8px`; `background: color-mix(in srgb, var(--color-tab-inactive) 85%, transparent)`; `border: 2px solid var(--color-accent)`; `color: var(--color-text)`; `pointer-events: none`; `user-select: none`; `transition: opacity 150ms ease`.
  - `.name-label.is-near { opacity: 0.15; }`; `.terminal-view--cell .name-label { top: 32px; }` (abaixo do `CellHeader` de 24px); `.name-label.is-exited { font-style: italic; }`.
  - Conferir que `--color-tab-inactive`, `--color-accent` e `--color-text` existem em `variables.css` (já usados pelo `CellHeader`).

- [ ] **Step 7: Verificar** — `pnpm lint`, `pnpm typecheck`, `pnpm test:web` → PASS. Depois `pnpm dev` e checar à mão: modo abas e grade com 4 colunas; renomear aba atualiza o label; nome de 60 caracteres corta com "…"; mouse perto desbota e ao sair do terminal pela borda volta ao normal; seleção de texto e clique direito sob o label funcionam; desligar a opção remove o label na hora.

- [ ] **Step 8: Commit** — `git commit -m "feat: show a large terminal name label that fades near the mouse"`
