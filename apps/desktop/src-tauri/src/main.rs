// Hide the console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Deserialize;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, WindowEvent, Wry,
};

#[derive(Deserialize)]
struct Task {
    id: String,
    title: String,
    xp: i64,
}

/// Same snapshot the mobile widgets get (built in apps/app/src/lib/widgets.ts).
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot {
    level: i64,
    rank: String,
    xp_into: i64,
    xp_next: i64,
    streak: i64,
    tasks: Vec<Task>,
}

fn progress_bar(into: i64, next: i64) -> String {
    let p = if next > 0 { (into as f64 / next as f64).clamp(0.0, 1.0) } else { 0.0 };
    let filled = (p * 10.0).round() as usize;
    format!("{}{}  {}/{} XP", "▰".repeat(filled), "▱".repeat(10 - filled), into, next)
}

fn item(app: &AppHandle, id: &str, text: &str, enabled: bool) -> tauri::Result<MenuItem<Wry>> {
    MenuItem::with_id(app, id, text, enabled, None::<&str>)
}

/// Tray menu = the desktop mini-view: level, XP bar, streak and top 3 tasks (click to complete).
fn build_menu(app: &AppHandle, s: Option<&Snapshot>) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::new(app)?;
    match s {
        Some(s) => {
            menu.append(&item(app, "level", &format!("LV {}  ·  {}", s.level, s.rank), false)?)?;
            menu.append(&item(app, "xp", &progress_bar(s.xp_into, s.xp_next), false)?)?;
            menu.append(&item(app, "streak", &format!("🔥 {}-day streak", s.streak), false)?)?;
            menu.append(&PredefinedMenuItem::separator(app)?)?;
            if s.tasks.is_empty() {
                menu.append(&item(app, "none", "All quests cleared! ✨", false)?)?;
            }
            for t in s.tasks.iter().take(3) {
                let label = format!("☐  {}   +{}", t.title, t.xp);
                menu.append(&item(app, &format!("task:{}", t.id), &label, true)?)?;
            }
        }
        None => menu.append(&item(app, "loading", "Loading…", false)?)?,
    }
    menu.append(&PredefinedMenuItem::separator(app)?)?;
    menu.append(&item(app, "open", "Open QuestLog", true)?)?;
    menu.append(&item(app, "quit", "Quit", true)?)?;
    Ok(menu)
}

#[tauri::command]
fn update_tray(app: AppHandle, snapshot: String) -> Result<(), String> {
    let s: Snapshot = serde_json::from_str(&snapshot).map_err(|e| e.to_string())?;
    let tray = app.tray_by_id("main").ok_or("tray missing")?;
    let menu = build_menu(&app, Some(&s)).map_err(|e| e.to_string())?;
    tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    let summary = format!("QuestLog · LV {} · 🔥 {}", s.level, s.streak);
    tray.set_tooltip(Some(&summary)).map_err(|e| e.to_string())?;
    // macOS shows text next to the menu bar icon.
    #[cfg(target_os = "macos")]
    tray.set_title(Some(&format!("LV{} 🔥{}", s.level, s.streak))).map_err(|e| e.to_string())?;
    Ok(())
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![update_tray])
        .setup(|app| {
            let handle = app.handle();
            let menu = build_menu(handle, None)?;
            TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().cloned().expect("app icon"))
                .tooltip("QuestLog")
                .menu(&menu)
                .on_menu_event(|app, event| {
                    let id = event.id().as_ref();
                    if id == "quit" {
                        app.exit(0);
                    } else if id == "open" {
                        show_main(app);
                    } else if let Some(task_id) = id.strip_prefix("task:") {
                        // The (possibly hidden) webview runs the game engine and syncs.
                        let _ = app.emit("tray-complete", task_id.to_string());
                    }
                })
                .build(app)?;
            Ok(())
        })
        // Closing the window keeps QuestLog alive in the tray / menu bar.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running QuestLog");
}
