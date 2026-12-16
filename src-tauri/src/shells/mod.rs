#[cfg(windows)]
#[path = "detect_windows.rs"]
mod detect;
#[cfg(unix)]
#[path = "detect_unix.rs"]
mod detect;
mod expand;
#[cfg(windows)]
mod processes;
mod profile;
#[cfg(any(unix, test))]
mod unix_shells;

pub use detect::detect_profiles;
pub use expand::command_exists;
#[cfg(windows)]
pub use processes::has_running_process;
pub use profile::{LaunchSpec, Profile, ProfileSource};
