import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { isNative } from "../services/platform/platform";
import { getSecureItem, setSecureItem, removeSecureItem } from "../services/platform/secureStorage";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import Icon from "../components/Icon";

const API_KEY_STORAGE_KEY = "mistral-api-key";
const MODEL_STORAGE_KEY = "mistral-model";

export default function MistralSettings() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [native, setNative] = useState(false);

  useEffect(() => {
    let active = true;
    setNative(isNative());
    Promise.all([getSecureItem(API_KEY_STORAGE_KEY), getSecureItem(MODEL_STORAGE_KEY)]).then(
      ([key, storedModel]) => {
        if (!active) return;
        setApiKey(key ?? "");
        setModel(storedModel ?? "");
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  async function save() {
    const trimmedKey = apiKey.trim();
    const trimmedModel = model.trim();
    if (trimmedKey) {
      await setSecureItem(API_KEY_STORAGE_KEY, trimmedKey);
    } else {
      await removeSecureItem(API_KEY_STORAGE_KEY);
    }
    if (trimmedModel) {
      await setSecureItem(MODEL_STORAGE_KEY, trimmedModel);
    } else {
      await removeSecureItem(MODEL_STORAGE_KEY);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  async function clear() {
    await removeSecureItem(API_KEY_STORAGE_KEY);
    await removeSecureItem(MODEL_STORAGE_KEY);
    setApiKey("");
    setModel("");
    setSaved(false);
  }

  if (loading) {
    return <p class="assistant-status">Loading…</p>;
  }

  if (!native) {
    return (
      <p class="assistant-status">
        The AI assistant requires the native app. On web, api.mistral.ai sends no CORS headers and
        the API key cannot be stored in client-side JS.
      </p>
    );
  }

  return (
    <div class="mistral-settings">
      <Field label="Mistral API key">
        <input
          class="input"
          type="password"
          value={apiKey}
          placeholder="Enter your Mistral API key"
          autocomplete="off"
          onInput={(event) => setApiKey((event.target as HTMLInputElement).value)}
        />
      </Field>
      <Field label="Model (optional)">
        <input
          class="input"
          type="text"
          value={model}
          placeholder="ministral-8b-latest"
          autocomplete="off"
          onInput={(event) => setModel((event.target as HTMLInputElement).value)}
        />
      </Field>
      <p class="assistant-privacy">
        <Icon name="key" /> Your API key is stored in encrypted native storage (Keystore/Keychain)
        and sent directly to api.mistral.ai. It never appears in client-side JS.
      </p>
      <div class="assistant-form-actions">
        {apiKey ? (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear
          </Button>
        ) : null}
        <Button size="sm" onClick={save}>
          {saved ? "Saved" : "Save"}
        </Button>
      </div>
    </div>
  );
}
