mod http;
mod secrets;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            secrets::save_secret,
            secrets::has_secret,
            secrets::remove_secret,
            http::http_request
        ])
        .run(tauri::generate_context!())
        .expect("error while running Muninn");
}
