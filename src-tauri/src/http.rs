use std::collections::HashMap;
use std::sync::OnceLock;
use std::time::Duration;

use reqwest::{Client, Method};
use serde::{Deserialize, Serialize};

use crate::secrets;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthRef {
    pub secret_key: String,
    pub header: String,
    #[serde(default)]
    pub scheme: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HttpRequest {
    pub url: String,
    #[serde(default = "default_method")]
    pub method: String,
    #[serde(default)]
    pub headers: HashMap<String, String>,
    pub body: Option<String>,
    pub auth: Option<AuthRef>,
}

fn default_method() -> String {
    "GET".to_string()
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HttpResponse {
    pub status: u16,
    pub headers: HashMap<String, String>,
    pub body: String,
}

fn client() -> &'static Client {
    static CLIENT: OnceLock<Client> = OnceLock::new();
    CLIENT.get_or_init(|| {
        Client::builder()
            .connect_timeout(Duration::from_secs(10))
            .timeout(Duration::from_secs(60))
            .build()
            .expect("failed to build HTTP client")
    })
}

fn parse_method(name: &str) -> Result<Method, String> {
    Method::from_bytes(name.to_uppercase().as_bytes())
        .map_err(|_| format!("invalid HTTP method: {name}"))
}

fn validate_url(url: &str) -> Result<(), String> {
    let parsed = reqwest::Url::parse(url).map_err(|error| error.to_string())?;
    match parsed.scheme() {
        "http" | "https" => Ok(()),
        scheme => Err(format!("unsupported URL scheme: {scheme}")),
    }
}

#[tauri::command]
pub async fn http_request(request: HttpRequest) -> Result<HttpResponse, String> {
    validate_url(&request.url)?;
    let mut builder = client().request(parse_method(&request.method)?, &request.url);
    for (name, value) in &request.headers {
        builder = builder.header(name.as_str(), value.as_str());
    }
    if let Some(auth) = &request.auth {
        builder = builder.header(auth.header.as_str(), auth_value(auth)?);
    }
    if let Some(body) = &request.body {
        builder = builder.body(body.clone());
    }
    let response = builder.send().await.map_err(|error| error.to_string())?;
    let status = response.status().as_u16();
    let headers = response
        .headers()
        .iter()
        .map(|(name, value)| {
            (
                name.to_string(),
                value.to_str().unwrap_or_default().to_string(),
            )
        })
        .collect();
    let body = response.text().await.map_err(|error| error.to_string())?;
    Ok(HttpResponse {
        status,
        headers,
        body,
    })
}

fn auth_value(auth: &AuthRef) -> Result<String, String> {
    let secret = secrets::read_secret(&auth.secret_key)?;
    Ok(if auth.scheme.is_empty() {
        secret
    } else {
        format!("{} {}", auth.scheme, secret)
    })
}
