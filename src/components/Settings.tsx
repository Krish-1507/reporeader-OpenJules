import React, { useState, useEffect } from 'react';
import { KeyRound, Server, BrainCircuit, Activity, CheckCircle2, Github } from 'lucide-react';
import { apiFetch } from '../utils/api';

const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', type: 'openai-compatible', defaultBaseUrl: 'https://api.openai.com/v1', defaultModel: 'gpt-4o' },
  { id: 'anthropic', name: 'Anthropic', type: 'anthropic', defaultBaseUrl: 'https://api.anthropic.com/v1', defaultModel: 'claude-3-5-sonnet-20240620' },
  { id: 'gemini', name: 'Google Gemini', type: 'gemini', defaultBaseUrl: '', defaultModel: 'gemini-2.5-flash' },
  { id: 'openrouter', name: 'OpenRouter', type: 'openai-compatible', defaultBaseUrl: 'https://openrouter.ai/api/v1', defaultModel: 'anthropic/claude-3.5-sonnet' },
  { id: 'deepseek', name: 'DeepSeek', type: 'openai-compatible', defaultBaseUrl: 'https://api.deepseek.com/v1', defaultModel: 'deepseek-chat' },
  { id: 'qwen', name: 'Qwen', type: 'openai-compatible', defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', defaultModel: 'qwen-max' },
  { id: 'kimi', name: 'Kimi (Moonshot)', type: 'openai-compatible', defaultBaseUrl: 'https://api.moonshot.cn/v1', defaultModel: 'moonshot-v1-8k' },
  { id: 'mistral', name: 'Mistral', type: 'openai-compatible', defaultBaseUrl: 'https://api.mistral.ai/v1', defaultModel: 'mistral-large-latest' },
  { id: 'gemma', name: 'Gemma (via Groq)', type: 'openai-compatible', defaultBaseUrl: 'https://api.groq.com/openai/v1', defaultModel: 'gemma2-9b-it' },
  { id: 'groq', name: 'Groq', type: 'openai-compatible', defaultBaseUrl: 'https://api.groq.com/openai/v1', defaultModel: 'llama-3.1-70b-versatile' },
  { id: 'ollama', name: 'Ollama', type: 'openai-compatible', defaultBaseUrl: 'http://localhost:11434/v1', defaultModel: 'llama3.1' },
  { id: 'lmstudio', name: 'LM Studio', type: 'openai-compatible', defaultBaseUrl: 'http://localhost:1234/v1', defaultModel: 'local-model' },
  { id: 'nvidia', name: 'NVIDIA NIM', type: 'openai-compatible', defaultBaseUrl: 'https://integrate.api.nvidia.com/v1', defaultModel: 'meta/llama3-70b-instruct' },
  { id: 'together', name: 'Together AI', type: 'openai-compatible', defaultBaseUrl: 'https://api.together.xyz/v1', defaultModel: 'meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo' },
  { id: 'fireworks', name: 'Fireworks AI', type: 'openai-compatible', defaultBaseUrl: 'https://api.fireworks.ai/inference/v1', defaultModel: 'accounts/fireworks/models/llama-v3p1-70b-instruct' },
  { id: 'cerebras', name: 'Cerebras', type: 'openai-compatible', defaultBaseUrl: 'https://api.cerebras.ai/v1', defaultModel: 'llama3.1-8b' },
  { id: 'azure', name: 'Azure OpenAI', type: 'azure', defaultBaseUrl: 'https://<resource-name>.openai.azure.com/openai/deployments/<deployment-id>', defaultModel: 'gpt-4o' },
  { id: 'custom', name: 'Custom AI', type: 'openai-compatible', defaultBaseUrl: '', defaultModel: '' }
];

// Small badge showing where a credential is configured: browser storage,
// server-side .env, or nowhere.
function ConnStatus({ local, server }: { local: boolean; server: boolean | null }) {
  if (local) {
    return <span className="text-[11px] text-green-400">● Saved in browser</span>;
  }
  if (server) {
    return <span className="text-[11px] text-blue-400">● Connected via server (.env)</span>;
  }
  return <span className="text-[11px] text-muted-foreground">○ Not configured</span>;
}

export function Settings() {
  const [providerId, setProviderId] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [githubKey, setGithubKey] = useState('');
  const [userName, setUserName] = useState('');
  const [savedConfig, setSavedConfig] = useState(false);
  const [savedGithub, setSavedGithub] = useState(false);
  const [savedUser, setSavedUser] = useState(false);

  // Server-side env credential presence (from /api/config). Lets the UI show
  // when a key is provided via .env even if nothing is stored in the browser.
  const [serverHasGemini, setServerHasGemini] = useState<boolean | null>(null);
  const [serverHasGithub, setServerHasGithub] = useState<boolean | null>(null);

  useEffect(() => {
    const configStr = localStorage.getItem('repo_ai_config');
    if (configStr) {
      try {
        const config = JSON.parse(configStr);
        setProviderId(config.providerId || 'gemini');
        setApiKey(config.apiKey || '');
        setBaseUrl(config.baseUrl || '');
        setModel(config.model || '');
      } catch(e) {}
    } else {
      // Legacy
      const gem = localStorage.getItem('repo_gemini_key');
      if (gem) {
        setApiKey(gem);
        setModel('gemini-2.5-flash');
      }
    }
    
    const gh = localStorage.getItem('repo_github_key');
    if (gh) {
      setGithubKey(gh);
    }
    
    const un = localStorage.getItem('repo_user_name');
    if (un) {
      setUserName(un);
    }
  }, []);

  // Reflect server-side (.env) credential presence so the user knows when a key
  // is connected automatically even if nothing is stored in the browser.
  useEffect(() => {
    apiFetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setServerHasGemini(Boolean(data.hasGeminiKey));
        setServerHasGithub(Boolean(data.hasGithubToken));
      })
      .catch(() => {
        setServerHasGemini(false);
        setServerHasGithub(false);
      });
  }, []);

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setProviderId(newId);
    setSavedConfig(false);
    
    const p = PROVIDERS.find(x => x.id === newId);
    if (p) {
      setBaseUrl(p.defaultBaseUrl);
      setModel(p.defaultModel);
    }
  };

  const saveConfig = () => {
    const p = PROVIDERS.find(x => x.id === providerId);
    const config = {
      providerId,
      provider: p?.type || 'openai-compatible',
      apiKey,
      baseUrl,
      model
    };
    localStorage.setItem('repo_ai_config', JSON.stringify(config));
    setSavedConfig(true);
    setTimeout(() => setSavedConfig(false), 3000);
  };

  const saveGithub = () => {
    if (githubKey) {
      localStorage.setItem('repo_github_key', githubKey);
    } else {
      localStorage.removeItem('repo_github_key');
    }
    setSavedGithub(true);
    setTimeout(() => setSavedGithub(false), 3000);
  };

  const saveUser = () => {
    if (userName) {
      localStorage.setItem('repo_user_name', userName);
    } else {
      localStorage.removeItem('repo_user_name');
    }
    setSavedUser(true);
    setTimeout(() => setSavedUser(false), 3000);
  };
  
  const currentProvider = PROVIDERS.find(x => x.id === providerId);
  const showBaseUrl = currentProvider?.id === 'custom' || currentProvider?.id === 'ollama' || currentProvider?.id === 'lmstudio' || currentProvider?.id === 'azure' || currentProvider?.type === 'openai-compatible';

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto p-8 overflow-y-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">Settings</h1>
        <p className="text-muted-foreground text-sm">Configure RepoReader and manage your API keys.</p>
      </div>

      <div className="space-y-8">
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BrainCircuit className="w-5 h-5 text-foreground" />
            <h2 className="text-lg font-medium">AI Provider Configuration</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
            Select your preferred AI model provider. All keys are stored locally in your browser.
          </p>

          <div className="p-5 rounded-xl border border-panel-border bg-panel flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">Provider</label>
                <select 
                  value={providerId}
                  onChange={handleProviderChange}
                  className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
                >
                  {PROVIDERS.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">Model ID</label>
                <input 
                  type="text" 
                  value={model}
                  onChange={e => { setModel(e.target.value); setSavedConfig(false); }}
                  placeholder="e.g. gpt-4o, claude-3-5-sonnet"
                  className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
                />
              </div>
            </div>

            {showBaseUrl && (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">Base URL</label>
                <input 
                  type="text" 
                  value={baseUrl}
                  onChange={e => { setBaseUrl(e.target.value); setSavedConfig(false); }}
                  placeholder="https://api.openai.com/v1"
                  className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">API Key {currentProvider?.id === 'ollama' || currentProvider?.id === 'lmstudio' ? '(Optional for local)' : ''}</label>
                <ConnStatus local={Boolean(apiKey)} server={serverHasGemini} />
              </div>
              <input 
                type="password" 
                value={apiKey}
                onChange={e => { setApiKey(e.target.value); setSavedConfig(false); }}
                placeholder="Enter API Key..."
                className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
              />
            </div>

            <div className="pt-2 flex justify-end items-center gap-3">
              {savedConfig && <span className="text-xs text-green-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Saved successfully</span>}
              <button 
                onClick={saveConfig}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-medium"
              >
                Save AI Config
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4">
            <Github className="w-5 h-5 text-foreground" />
            <h2 className="text-lg font-medium">GitHub Configuration</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
            Provide a GitHub Personal Access Token to increase rate limits and allow parsing of private repositories.
          </p>

          <div className="p-5 rounded-xl border border-panel-border bg-panel flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">GitHub PAT (Classic or Fine-grained)</label>
                <ConnStatus local={Boolean(githubKey)} server={serverHasGithub} />
              </div>
              <input 
                type="password" 
                value={githubKey}
                onChange={e => { setGithubKey(e.target.value); setSavedGithub(false); }}
                placeholder="ghp_..."
                className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
              />
            </div>

            <div className="pt-2 flex justify-end items-center gap-3">
              {savedGithub && <span className="text-xs text-green-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Saved successfully</span>}
              <button 
                onClick={saveGithub}
                className="px-4 py-2 text-sm border border-border rounded-md hover:bg-accent transition-colors font-medium"
              >
                Save GitHub Key
              </button>
            </div>
          </div>
        </section>
        <section>
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-lg font-medium">User Configuration</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4 max-w-2xl">
            Configure your display name for greetings.
          </p>
          <div className="p-5 rounded-xl border border-panel-border bg-panel flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Your Name</label>
              <input 
                type="text" 
                value={userName}
                onChange={e => { setUserName(e.target.value); setSavedUser(false); }}
                placeholder="e.g. Krish"
                className="bg-background border border-panel-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-border text-foreground"
              />
            </div>
            <div className="pt-2 flex justify-end items-center gap-3">
              {savedUser && <span className="text-xs text-green-400 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Saved successfully</span>}
              <button 
                onClick={saveUser}
                className="px-4 py-2 text-sm border border-border rounded-md hover:bg-accent transition-colors font-medium"
              >
                Save User
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
