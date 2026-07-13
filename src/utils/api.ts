export async function apiFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers || {});
  
  const configStr = localStorage.getItem('repo_ai_config');
  if (configStr) {
    try {
      const config = JSON.parse(configStr);
      if (config.provider) headers.set('x-ai-provider', config.provider);
      if (config.model) headers.set('x-ai-model', config.model);
      if (config.apiKey) headers.set('x-ai-api-key', config.apiKey);
      if (config.baseUrl) headers.set('x-ai-base-url', config.baseUrl);
    } catch (e) {
      console.error('Invalid ai config', e);
    }
  } else {
    // legacy support
    const geminiKey = localStorage.getItem('repo_gemini_key');
    if (geminiKey) headers.set('x-ai-api-key', geminiKey);
    headers.set('x-ai-provider', 'gemini');
    headers.set('x-ai-model', 'gemini-2.5-flash');
  }

  const githubKey = localStorage.getItem('repo_github_key');
  if (githubKey) headers.set('x-github-token', githubKey);

  return fetch(input, { ...init, headers });
}
