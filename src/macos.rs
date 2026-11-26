use std::{
    fs::File,
    io::{self, BufReader, Write},
    path::{Path, PathBuf},
    process::ExitCode,
    sync::{Arc, OnceLock},
};

use anyhow::{Context, Result, anyhow, ensure};
use nsh_bundler::{AppInfo, BundleOptions};
use nsh_core::access::Capabilities;
use nsh_engine::{AppError, Trial, logging};
use nsh_platform_macos::{
    AppOptions, AppSource, AssetBase, Bundle, objc2::MainThreadMarker, objc2_app_kit::NSScreen,
    quit_app, run_app, set_ui_sets,
};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

const RESOLVE: &str = "nshx.resolve";
const DOCK_ICON: &[u8] = include_bytes!("../resources/Icon-512.png");

fn read_input(path: Option<&Path>) -> Result<Value> {
    match path {
        None => Ok(Value::Null),
        Some(path) if path == Path::new("-") => {
            serde_json::from_reader(io::stdin().lock()).context("cannot read JSON from stdin")
        }
        Some(path) => {
            let file = File::open(path)
                .with_context(|| format!("cannot open JSON input {}", path.display()))?;
            serde_json::from_reader(BufReader::new(file))
                .with_context(|| format!("cannot read JSON from {}", path.display()))
        }
    }
}

#[derive(Debug)]
enum Outcome {
    Submitted(Value),
    Failed,
}

#[derive(Debug, Default)]
struct Completion(OnceLock<Outcome>);

impl Trial for Completion {
    fn healthy(&self) {}

    fn failed(&self, _: &AppError) {
        if self.0.set(Outcome::Failed).is_ok() {
            quit_app();
        }
    }
}

pub(crate) fn run(
    entry: PathBuf,
    args: Vec<String>,
    input_path: Option<&Path>,
    icon: Option<PathBuf>,
) -> Result<ExitCode> {
    let input = read_input(input_path)?;

    let mut logging_options = logging::LogOptions::default();
    logging_options.development = true;
    logging_options.output = Some(Box::new(|record| {
        // NSH checks the manifest before nshx adds its built-in reply grant.
        if record.target() == "nsh::build"
            && record
                .args()
                .to_string()
                .starts_with("the app calls `host.call` or `host.post` and nsh.json declares no `capabilities.host`")
        {
            return;
        }
        eprintln!("{} {}: {}", record.level(), record.target(), record.args());
    }));
    logging::install(logging_options);

    let title = entry
        .file_stem()
        .ok_or_else(|| anyhow!("entry has no file name"))?
        .to_string_lossy()
        .into_owned();
    // NSH uses the app ID for storage. Keep each script's storage separate.
    let app_id = format!(
        "local.nshx.{:x}",
        Sha256::digest(entry.as_os_str().as_encoded_bytes())
    );
    let mut app = AppInfo::default();
    app.id = Some(app_id.clone());
    app.name = Some(title.clone());

    let registry = nsh_base::registry();
    let built = nsh_bundler::bundle(&BundleOptions {
        entry,
        app,
        ui_sets: registry.sets().into_iter().map(Into::into).collect(),
        ..BundleOptions::default()
    })
    .map_err(|error| anyhow::Error::msg(error.plain))?;

    // Without a display, AppKit can enter its event loop without finishing launch.
    let main_thread = MainThreadMarker::new().context("AppKit must run on the main thread")?;
    ensure!(
        !NSScreen::screens(main_thread).is_empty(),
        "no macOS display is accessible to this process; run nshx from Terminal in a logged-in macOS desktop session"
    );

    // The bundler serializes a validated application block, whose only field is quitMode.
    let application = built
        .application
        .as_deref()
        .filter(|settings| *settings != "{}")
        .unwrap_or(r#"{"quitMode":"lastWindowClosed"}"#);
    let mut bundle = Bundle::source(built.code)
        .with_app_id(Some(&app_id))
        .with_links(built.links)
        .with_main_window(built.main_window.as_deref())
        .with_application(Some(application));
    if let Some(map) = built.source_map {
        bundle = bundle.with_source_map(map);
    }
    let mut capabilities = built.capabilities.unwrap_or_else(Capabilities::all);
    capabilities.host.push(RESOLVE.to_owned());
    bundle.policy.declared = Some(capabilities);
    bundle.system_paths.plugin_dir = Some(built.asset_root.clone());

    // Observe fatal VM failures separately from JS console messages.
    let completion = Arc::new(Completion::default());
    bundle.trial = Some(completion.clone());

    // Native Shell loads the icon from a path after setting the activation policy.
    let embedded_icon = if icon.is_none() {
        let mut file = tempfile::Builder::new()
            .prefix("nshx-icon-")
            .suffix(".png")
            .tempfile()
            .context("cannot create a temporary file for the Dock icon")?;
        file.write_all(DOCK_ICON)
            .context("cannot write the embedded Dock icon")?;
        Some(file.into_temp_path())
    } else {
        None
    };
    let options = AppOptions {
        asset_base: Some(AssetBase::Directory(built.asset_root)),
        app_id,
        title,
        icon: icon.or_else(|| embedded_icon.as_ref().map(|path| path.to_path_buf())),
        size: (480, 320),
        ..AppOptions::default()
    };
    options.host.set_params(
        [
            ("args".to_owned(), json!(args)),
            ("input".to_owned(), input),
        ]
        .into_iter()
        .collect(),
    );
    let result = completion.clone();
    options.host.handle(RESOLVE, move |mut call| {
        let value = call.take_data();
        if result.0.set(Outcome::Submitted(value)).is_err() {
            call.reject("nshx already has a result");
            return;
        }
        call.resolve(Value::Null);
        quit_app();
    });

    set_ui_sets(vec![registry]);
    let status = run_app(AppSource::Bundle(bundle), options);
    drop(embedded_icon);
    if status != ExitCode::SUCCESS {
        return Ok(status);
    }
    match completion.0.get() {
        Some(Outcome::Submitted(result)) => {
            let mut output = io::stdout().lock();
            serde_json::to_writer(&mut output, result).context("cannot write JSON result")?;
            writeln!(output).context("cannot finish JSON result")?;
            output.flush().context("cannot flush JSON result")?;
            Ok(ExitCode::SUCCESS)
        }
        // The engine has already logged the diagnostic to stderr.
        Some(Outcome::Failed) => Ok(ExitCode::FAILURE),
        None => Ok(ExitCode::from(2)),
    }
}
