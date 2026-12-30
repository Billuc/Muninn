use std::sync::Arc;
use std::sync::OnceLock;

use keyring_core::{CredentialStore, Entry};

const SERVICE: &str = "app.muninn.client";

#[cfg(target_os = "android")]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    let store =
        android_native_keyring_store::Store::new().map_err(|error| error.to_string())?;
    Ok(store)
}

#[cfg(target_os = "ios")]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    let store = apple_native_keyring_store::protected::Store::new()
        .map_err(|error| error.to_string())?;
    Ok(store)
}

#[cfg(target_os = "macos")]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    let store = apple_native_keyring_store::keychain::Store::new()
        .map_err(|error| error.to_string())?;
    Ok(store)
}

#[cfg(target_os = "windows")]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    let store =
        windows_native_keyring_store::Store::new().map_err(|error| error.to_string())?;
    Ok(store)
}

#[cfg(all(
    unix,
    not(any(target_os = "macos", target_os = "ios", target_os = "android"))
))]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    let store = zbus_secret_service_keyring_store::Store::new()
        .map_err(|error| error.to_string())?;
    Ok(store)
}

#[cfg(not(any(
    target_os = "android",
    target_os = "ios",
    target_os = "macos",
    target_os = "windows",
    unix
)))]
fn platform_store() -> Result<Arc<CredentialStore>, String> {
    Err("no credential store available on this platform".to_string())
}

fn init_store() -> Result<(), String> {
    static INIT: OnceLock<Result<(), String>> = OnceLock::new();
    INIT.get_or_init(|| {
        keyring_core::set_default_store(platform_store()?);
        Ok(())
    })
    .clone()
}

fn entry(key: &str) -> Result<Entry, String> {
    init_store()?;
    Entry::new(SERVICE, key).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn save_secret(key: String, value: String) -> Result<(), String> {
    entry(&key)?
        .set_password(&value)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn has_secret(key: String) -> Result<bool, String> {
    match entry(&key)?.get_password() {
        Ok(_) => Ok(true),
        Err(keyring_core::Error::NoEntry) => Ok(false),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
pub fn remove_secret(key: String) -> Result<(), String> {
    match entry(&key)?.delete_credential() {
        Ok(()) | Err(keyring_core::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}

pub fn read_secret(key: &str) -> Result<String, String> {
    entry(key)?
        .get_password()
        .map_err(|error| error.to_string())
}
