use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use super::profile::{Profile, ProfileSource};

/// Shells conhecidos, na ordem em que aparecem: executável, nome e ícone.
const KNOWN_SHELLS: &[(&str, &str, &str)] = &[
    ("bash", "Bash", "terminal"),
    ("zsh", "Zsh", "terminal"),
    ("fish", "Fish", "terminal"),
    ("nu", "Nushell", "terminal"),
    ("pwsh", "PowerShell", "powershell"),
];

fn detected(id: &str, name: &str, icon: &str, command: &Path) -> Profile {
    Profile {
        id: id.into(),
        name: name.into(),
        icon: icon.into(),
        command: command.to_string_lossy().into_owned(),
        args: Vec::new(),
        cwd: None,
        env: BTreeMap::new(),
        hidden: false,
        source: ProfileSource::Detected,
    }
}

/// Monta os perfis a partir do shell de login (`$SHELL`) e dos shells encontrados por `find`,
/// que recebe um nome ou um caminho e devolve o executável, se existir.
/// O shell de login vem primeiro, para virar o padrão; se não for conhecido, entra com o
/// nome do arquivo.
pub fn unix_profiles(
    login_shell: Option<&str>,
    find: impl Fn(&str) -> Option<PathBuf>,
) -> Vec<Profile> {
    let mut profiles = Vec::new();

    let login = login_shell
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .and_then(&find);
    if let Some(path) = login
        && let Some(file) = path.file_name().map(|f| f.to_string_lossy().into_owned())
    {
        let (name, icon) = KNOWN_SHELLS
            .iter()
            .find(|(exe, _, _)| *exe == file)
            .map(|(_, name, icon)| (*name, *icon))
            .unwrap_or((file.as_str(), "terminal"));
        profiles.push(detected(&file, name, icon, &path));
    }

    for (exe, name, icon) in KNOWN_SHELLS {
        if profiles.iter().any(|p| p.id == *exe) {
            continue;
        }
        if let Some(path) = find(exe) {
            profiles.push(detected(exe, name, icon, &path));
        }
    }
    profiles
}

#[cfg(test)]
mod tests {
    use super::*;

    fn find_in(available: &'static [&'static str]) -> impl Fn(&str) -> Option<PathBuf> {
        // Caminhos completos (como o `$SHELL`) sempre existem; nomes só se estiverem na lista.
        move |name| {
            if name.starts_with('/') {
                return Some(PathBuf::from(name));
            }
            available
                .contains(&name)
                .then(|| PathBuf::from(format!("/usr/bin/{name}")))
        }
    }

    fn ids(profiles: &[Profile]) -> Vec<&str> {
        profiles.iter().map(|p| p.id.as_str()).collect()
    }

    #[test]
    fn shell_de_login_vem_primeiro() {
        let profiles = unix_profiles(Some("/usr/bin/zsh"), find_in(&["bash", "zsh"]));
        assert_eq!(ids(&profiles), ["zsh", "bash"]);
        assert_eq!(profiles[0].name, "Zsh");
        assert_eq!(profiles[0].command, "/usr/bin/zsh");
    }

    #[test]
    fn shell_de_login_desconhecido_entra_na_lista() {
        let profiles = unix_profiles(Some("/bin/ksh"), find_in(&["bash"]));
        assert_eq!(ids(&profiles), ["ksh", "bash"]);
        assert_eq!(profiles[0].name, "ksh");
        assert_eq!(profiles[0].icon, "terminal");
    }

    #[test]
    fn sem_shell_de_login_usa_a_ordem_padrao() {
        let profiles = unix_profiles(None, find_in(&["pwsh", "fish", "bash"]));
        assert_eq!(ids(&profiles), ["bash", "fish", "pwsh"]);
        assert_eq!(profiles[2].icon, "powershell");
        assert!(unix_profiles(Some("  "), find_in(&[])).is_empty());
    }

    #[test]
    fn shell_de_login_inexistente_e_ignorado() {
        let profiles = unix_profiles(Some("/opt/sumiu/zsh"), |name| {
            (name == "bash").then(|| PathBuf::from("/bin/bash"))
        });
        assert_eq!(ids(&profiles), ["bash"]);
    }
}
