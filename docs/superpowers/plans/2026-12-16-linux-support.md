# Suporte a Linux (etapa 1) — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O Nexus compila, passa nos testes e roda no Linux (x86_64), gerando `.deb`, `.rpm` e AppImage, sem mudar o comportamento no Windows.

**Architecture:** O código específico de sistema fica atrás de `#[cfg(windows)]` / `#[cfg(unix)]` em módulos separados (`detect_windows.rs`, `detect_unix.rs`, `processes.rs` só no Windows). Funções puras recebem o ambiente por parâmetro (`lookup`, `exists`) para serem testadas em qualquer sistema. O frontend descobre o sistema pelo `navigator.userAgent`.

**Tech Stack:** Tauri 2, Rust (edition 2024), portable-pty 0.9, React 19 + xterm.js 6, Vitest, GitHub Actions.

**Spec:** a análise feita na conversa de 2026-12-16 (etapa 1: compilar e funcionar no básico).

## Global Constraints

- O comportamento no Windows não muda; todos os testes atuais continuam passando no Windows.
- Pastas no Linux: config em `$XDG_CONFIG_HOME/NexusTerminal` (padrão `~/.config/NexusTerminal`), logs em `$XDG_STATE_HOME/NexusTerminal/logs` (padrão `~/.local/state/NexusTerminal/logs`).
- Nenhuma dependência nova de crate ou pacote npm. `winreg` e `windows-sys` passam a ser só do Windows.
- `cargo clippy --all-targets -- -D warnings` limpo nos dois sistemas (nada de código morto por `cfg`).
- Comentários e nomes de teste em português, como no resto do projeto.
- Sem um Linux local: a verificação no Linux é feita pelo job `ubuntu-latest` do CI.

## Review Focus

- `$SHELL` vazio ou apontando para um shell fora da lista conhecida (ex.: `/bin/ksh`): ele deve aparecer como perfil e ser o primeiro (padrão).
- `settings.json` copiado do Windows para o Linux (perfil padrão `powershell` inexistente): `normalize()` deve escolher o primeiro perfil visível. Teste na Task 4.
- Arquivo no PATH sem permissão de execução (ex.: `/usr/bin/zsh` de outro pacote quebrado): não deve virar perfil nem passar em `command_exists`. Teste na Task 3.
- Shell com um programa em primeiro plano (`vim`, `ssh`): fechar a aba deve pedir confirmação; shell parado não. Teste na Task 1.
- `XDG_CONFIG_HOME` definido como caminho relativo: a especificação XDG manda ignorar; usar `~/.config`. Teste na Task 2.

---

### Task 1: Separar o código do Windows e detectar processo em execução no Linux

**Files:**
- Modify: `src-tauri/Cargo.toml`
- Rename: `src-tauri/src/shells/detect.rs` → `src-tauri/src/shells/detect_windows.rs`
- Create: `src-tauri/src/shells/detect_unix.rs` (stub nesta task: `pub fn detect_profiles() -> Vec<Profile>` devolvendo vazio; preenchido na Task 4)
- Modify: `src-tauri/src/shells/mod.rs`, `src-tauri/src/pty/manager.rs`, `src-tauri/src/commands/pty.rs`

**Interfaces:**
- Produces: `PtyManager::has_running_process(&self, id: &str) -> Result<bool, AppError>` (os dois sistemas). No Windows chama `shells::has_running_process(pid)`; no Unix compara `master.process_group_leader()` com o PID do shell (diferente ⇒ `true`; `None` ⇒ `false`).
- `shells::has_running_process` e `processes.rs` passam a ser `#[cfg(windows)]`.

- [ ] Mover `winreg` e `windows-sys` para `[target.'cfg(windows)'.dependencies]`.
- [ ] `shells/mod.rs`: `#[cfg(windows)] #[path = "detect_windows.rs"] mod detect;` e `#[cfg(unix)] #[path = "detect_unix.rs"] mod detect;`; `processes` só no Windows.
- [ ] Testes em `pty/manager.rs`: os atuais (usam `cmd.exe`) ficam com `#[cfg(windows)]`. Novos `#[cfg(unix)]`, com `/bin/sh`:
  - `executa_comando_e_recebe_saida_e_saida_do_processo` (`-c "echo nexus-ok"`, código 0)
  - `identifica_o_terminal_para_o_processo` (`-c 'echo "[$TERM_PROGRAM][$TERM_PROGRAM_VERSION]"'`)
  - `detecta_programa_em_primeiro_plano`: shell interativo `sh`; `has_running_process` é `false`; escrever `sleep 5\n`, aguardar até 3 s e esperar `true`; matar.
- [ ] `commands/pty.rs::pty_has_running_process` passa a chamar `state.has_running_process(&session_id)`.
- [ ] `cargo test` e `cargo clippy --all-targets -- -D warnings` no Windows: tudo verde.
- [ ] Commit: `refactor: isolate Windows-only code behind cfg`.

### Task 2: Pastas de configuração e logs no padrão XDG

**Files:** Modify `src-tauri/src/config/paths.rs`, `src-tauri/src/config/settings.rs` (só o comentário de `default_dir`).

**Interfaces:**
- Produces (Unix): `fn xdg_dir(lookup: impl Fn(&str) -> Option<String>, var: &str, fallback: &str) -> PathBuf` — usa `var` se for absoluto, senão `$HOME/<fallback>`, senão `temp_dir()`. `config_dir()` = `xdg_dir(.., "XDG_CONFIG_HOME", ".config")/NexusTerminal`; `logs_dir()` = `xdg_dir(.., "XDG_STATE_HOME", ".local/state")/NexusTerminal/logs`. Windows inalterado.

- [ ] Testes `#[cfg(unix)]`: `usa_xdg_quando_definido` (`/x/cfg` → `/x/cfg`), `ignora_xdg_relativo_e_usa_home` (`cfg` + `HOME=/home/ana` → `/home/ana/.config`).
- [ ] Implementar; `cargo test` / clippy no Windows.
- [ ] Commit: `feat(linux): store settings and logs in XDG folders`.

### Task 3: Executáveis e pasta do usuário no Unix

**Files:** Modify `src-tauri/src/shells/expand.rs`, `src-tauri/src/shells/profile.rs`, `src-tauri/src/cli.rs` (só testes).

**Interfaces:**
- Produces: `pub fn is_executable(path: &Path) -> bool` em `expand.rs` (Windows: `is_file`; Unix: arquivo com algum bit `0o111`). `command_exists` usa essa função.
- `with_exe_candidates`: no Unix devolve só o próprio caminho.
- `profile.rs`: a pasta do usuário vem de `const HOME_VAR` = `"USERPROFILE"` (Windows) / `"HOME"` (Unix).

- [ ] Testes de `find_executable` com `;` e `C:\` e os de `cli.rs` com `D:\`: `#[cfg(windows)]`. Novos `#[cfg(unix)]`: `encontra_executavel_no_path_unix` (`/usr/bin:/bin`, acha `/bin/zsh`, não acrescenta `.exe`), `le_pasta_absoluta_e_relativa_unix` (`-d /srv` e `-d api` com cwd `/code` → `/code/api`), `arquivo_sem_permissao_de_execucao_nao_conta` (tempfile com modo `0o644` → `false`; `0o755` → `true`).
- [ ] O `lookup` dos testes de `profile.rs` devolve o mesmo valor para `USERPROFILE` e `HOME`, para valer nos dois sistemas.
- [ ] Implementar; `cargo test` / clippy no Windows.
- [ ] Commit: `feat(linux): resolve executables and home folder on Unix`.

### Task 4: Detecção de shells no Linux

**Files:** Modify `src-tauri/src/shells/detect_unix.rs`, `src-tauri/src/config/settings.rs` (teste).

**Interfaces:**
- Produces: `pub fn detect_profiles() -> Vec<Profile>` chama `fn unix_profiles(login_shell: Option<&str>, find: impl Fn(&str) -> Option<PathBuf>) -> Vec<Profile>`.
- Shells conhecidos, nesta ordem: `bash` "Bash", `zsh` "Zsh", `fish` "Fish", `nu` "Nushell", `pwsh` "PowerShell" (ícone `powershell`; os outros `terminal`). Sem argumentos. ID = nome do executável.
- O shell de `$SHELL` vem primeiro (vira o padrão via `normalize()`). Se não for conhecido, entra com ID e nome iguais ao nome do arquivo. Sem duplicatas.
- `find` real: `find_executable(nome, $PATH, is_executable)`.

- [ ] Testes (rodam nos dois sistemas, `find` falso): `shell_de_login_vem_primeiro` (`/usr/bin/zsh` com bash e zsh disponíveis → `["zsh", "bash"]`), `shell_de_login_desconhecido_entra_na_lista` (`/bin/ksh` → primeiro `ksh`), `sem_shell_de_login_usa_a_ordem_padrao`.
- [ ] `#[cfg(unix)] deteccao_real_encontra_sh_ou_bash` usando a detecção real.
- [ ] Em `settings.rs`: `perfil_padrao_inexistente_vira_o_primeiro_visivel` (padrão `powershell`, perfis `zsh`, `bash` → `zsh`), se ainda não houver teste equivalente.
- [ ] `unix_profiles` compila com `#[cfg(any(unix, test))]` para os testes rodarem no Windows sem gerar código morto.
- [ ] Commit: `feat(linux): detect installed shells`.

### Task 5: Frontend

**Files:** Create `src/lib/platform.ts` + `src/lib/platform.test.ts`; modify `src/lib/terminalInput.ts` (+ teste), `src/components/terminal/TerminalView.tsx`, `src/lib/terminals.ts` (+ teste se houver).

**Interfaces:**
- Produces: `export type Platform = "windows" | "linux" | "other"`, `export function detectPlatform(userAgent: string): Platform`, `export const platform: Platform`.
- `shiftEnterSequence(term, os: Platform = platform): string | null` — bracketed paste: `"\x1b\r"`; senão, Windows: a sequência win32-input-mode atual; outros: `null` (o xterm segue com o Enter normal). Em `TerminalView`, com `null` não intercepta a tecla.
- `buildFontStack` e a fonte padrão terminam em `"Cascadia Mono", Consolas, "DejaVu Sans Mono", "Noto Sans Mono", monospace`.

- [ ] Testes: `detectPlatform` (UA do WebView2 → `windows`; UA do WebKitGTK `X11; Linux x86_64` → `linux`), `shiftEnterSequence` no Linux sem bracketed paste → `null`, `buildFontStack("Fira Code")`.
- [ ] `pnpm test:web`, `pnpm typecheck`, `pnpm lint`, `prettier --check src`.
- [ ] Commit: `feat(linux): platform-aware Shift+Enter and font fallbacks`.

### Task 6: Empacotamento, CI e documentação

**Files:** Create `src-tauri/tauri.linux.conf.json`; modify `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `docs/01-overview.md`, `docs/05-settings.md`, `docs/08-testing-build-release.md`, `README.md`, `CHANGELOG.md`.

- [ ] `tauri.linux.conf.json`: `bundle.targets` = `["deb", "rpm", "appimage"]`, `bundle.linux.deb.depends` vazio (o Tauri preenche o WebKitGTK).
- [ ] Descrições: "Gerenciador de terminais para Windows e Linux".
- [ ] CI: matriz `windows-latest` + `ubuntu-latest`; no Ubuntu, antes do build: `sudo apt-get update && sudo apt-get install -y libwebkit2gtk-4.1-dev build-essential libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`.
- [ ] Release: entrada `ubuntu-22.04` / `x86_64-unknown-linux-gnu` com os mesmos pacotes.
- [ ] Docs: tirar Linux da lista de "fora do escopo", pastas XDG, shells detectados, como compilar no Linux; CHANGELOG em "Added".
- [ ] Commit: `build(linux): bundle deb/rpm/AppImage and run CI on Ubuntu`.
- [ ] Verificação no Linux: enviar a branch e abrir o PR para o CI rodar no Ubuntu (com confirmação do usuário). Corrigir o que falhar.
