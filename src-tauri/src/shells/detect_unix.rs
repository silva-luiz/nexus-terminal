use super::expand::{find_executable, is_executable};
use super::profile::Profile;
use super::unix_shells::unix_profiles;

/// Procura os shells instalados no Linux. O shell de login (`$SHELL`) vem primeiro.
pub fn detect_profiles() -> Vec<Profile> {
    let path_var = std::env::var("PATH").unwrap_or_default();
    let login = std::env::var("SHELL").ok();
    unix_profiles(login.as_deref(), |command| {
        find_executable(command, &path_var, is_executable)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deteccao_real_encontra_algum_shell() {
        let ids: Vec<String> = detect_profiles().into_iter().map(|p| p.id).collect();
        assert!(!ids.is_empty(), "nenhum shell encontrado");
    }
}
