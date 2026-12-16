use std::path::PathBuf;

const APP_DIR: &str = "NexusTerminal";

#[cfg(windows)]
fn env_dir(var: &str) -> PathBuf {
    std::env::var_os(var)
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir)
}

/// `%APPDATA%\NexusTerminal`: settings.json e temas (docs/03-architecture.md §3.11).
#[cfg(windows)]
pub fn config_dir() -> PathBuf {
    env_dir("APPDATA").join(APP_DIR)
}

/// `%LOCALAPPDATA%\NexusTerminal\logs`.
#[cfg(windows)]
pub fn logs_dir() -> PathBuf {
    env_dir("LOCALAPPDATA").join(APP_DIR).join("logs")
}

/// Pasta base do padrão XDG: a variável, se for um caminho absoluto (a especificação
/// manda ignorar os relativos); senão `$HOME/<fallback>`.
#[cfg(unix)]
fn xdg_dir(lookup: impl Fn(&str) -> Option<String>, var: &str, fallback: &str) -> PathBuf {
    let from_var = lookup(var)
        .map(PathBuf::from)
        .filter(|path| path.is_absolute());
    from_var
        .or_else(|| {
            lookup("HOME")
                .filter(|home| !home.is_empty())
                .map(|home| PathBuf::from(home).join(fallback))
        })
        .unwrap_or_else(std::env::temp_dir)
}

#[cfg(unix)]
fn env(name: &str) -> Option<String> {
    std::env::var(name).ok()
}

/// `~/.config/NexusTerminal`: settings.json e temas.
#[cfg(unix)]
pub fn config_dir() -> PathBuf {
    xdg_dir(env, "XDG_CONFIG_HOME", ".config").join(APP_DIR)
}

/// `~/.local/state/NexusTerminal/logs`.
#[cfg(unix)]
pub fn logs_dir() -> PathBuf {
    xdg_dir(env, "XDG_STATE_HOME", ".local/state")
        .join(APP_DIR)
        .join("logs")
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;

    #[test]
    fn usa_xdg_quando_definido() {
        let lookup = |name: &str| match name {
            "XDG_CONFIG_HOME" => Some("/x/cfg".to_string()),
            "HOME" => Some("/home/ana".to_string()),
            _ => None,
        };
        assert_eq!(
            xdg_dir(lookup, "XDG_CONFIG_HOME", ".config"),
            PathBuf::from("/x/cfg")
        );
    }

    #[test]
    fn ignora_xdg_relativo_e_usa_home() {
        let lookup = |name: &str| match name {
            "XDG_CONFIG_HOME" => Some("cfg".to_string()),
            "HOME" => Some("/home/ana".to_string()),
            _ => None,
        };
        assert_eq!(
            xdg_dir(lookup, "XDG_CONFIG_HOME", ".config"),
            PathBuf::from("/home/ana/.config")
        );
    }
}
