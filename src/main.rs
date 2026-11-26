use std::{path::PathBuf, process::ExitCode};

use anyhow::{Context, Result, bail};
use clap::Parser;

#[cfg(target_os = "macos")]
mod macos;

/// Run a local Native Shell TypeScript script in a native window.
#[derive(Parser)]
#[command(version)]
struct Cli {
    /// The .ts or .tsx entry module.
    entry: PathBuf,

    /// Read one JSON value from a file, or use - for stdin.
    #[arg(long, value_name = "FILE")]
    input: Option<PathBuf>,

    /// Use an image file as the application's Dock icon.
    #[arg(long, value_name = "FILE")]
    icon: Option<PathBuf>,

    /// Arguments available to the script as host.params.args.
    #[arg(last = true, value_name = "ARG")]
    args: Vec<String>,
}

fn run(cli: Cli) -> Result<ExitCode> {
    if !matches!(
        cli.entry
            .extension()
            .and_then(|extension| extension.to_str()),
        Some("ts" | "tsx")
    ) {
        bail!(
            "expected a .ts or .tsx entry file, got {}",
            cli.entry.display()
        );
    }
    let entry = cli
        .entry
        .canonicalize()
        .with_context(|| format!("cannot open {}", cli.entry.display()))?;
    if !entry.is_file() {
        bail!("entry must be a file: {}", entry.display());
    }

    #[cfg(target_os = "macos")]
    {
        macos::run(entry, cli.args, cli.input.as_deref(), cli.icon)
    }

    #[cfg(not(target_os = "macos"))]
    {
        bail!("nshx currently supports macOS only");
    }
}

fn main() -> ExitCode {
    match run(Cli::parse()) {
        Ok(code) => code,
        Err(error) => {
            eprintln!("nshx: {error:#}");
            ExitCode::FAILURE
        }
    }
}
