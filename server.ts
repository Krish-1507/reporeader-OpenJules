import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { assertSafeUrl } from './src/lib/ssrf';
import dotenv from 'dotenv';

// Load environment configuration. `.env.local` takes precedence over `.env`.
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

export const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

// Baseline security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Reject excessively large request bodies (mitigates memory-exhaustion abuse)
app.use(express.json({ limit: '1mb' }));

// In-memory storage for repositories
const repos = new Map<string, any>();
const chats = new Map<string, any[]>();

async function generateAIContent(req: express.Request, messages: {role: string, content: string}[], systemInstruction?: string, isJsonMode = false) {
  const provider = req.header('x-ai-provider') || 'gemini';
  const model = req.header('x-ai-model') || 'gemini-2.5-flash';
  const apiKey = req.header('x-ai-api-key') || process.env.GEMINI_API_KEY;
  const baseUrl = req.header('x-ai-base-url');

  // SSRF guard: reject caller-supplied base URLs that resolve to internal,
  // loopback, or link-local (cloud-metadata) addresses. Local providers are
  // permitted to use loopback since they run on the user's own machine.
  if (baseUrl) {
    const allowLoopback = provider === 'ollama' || provider === 'lmstudio';
    await assertSafeUrl(baseUrl, { allowLoopback });
  }

  if (!apiKey && provider !== 'ollama' && provider !== 'lmstudio') {
    throw new Error('API key is required for ' + provider + '. Please configure it in Settings.');
  }

  if (provider === 'gemini') {
    const ai = new GoogleGenAI({ apiKey: apiKey! });
    const config: any = {};
    if (systemInstruction) config.systemInstruction = systemInstruction;
    if (isJsonMode) config.responseMimeType = 'application/json';
    
    // Convert generic messages to Gemini format
    const geminiContents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const aiResponse = await ai.models.generateContent({
      model,
      contents: geminiContents,
      config,
    });
    return aiResponse.text;
  } else if (provider === 'anthropic') {
    let finalMessages = [...messages];
    if (isJsonMode && finalMessages.length > 0) {
      finalMessages[finalMessages.length - 1].content += '\n\nOutput ONLY valid JSON.';
    }
    
    const res = await fetch((baseUrl || 'https://api.anthropic.com/v1') + '/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model,
        max_tokens: 4000,
        system: systemInstruction,
        messages: finalMessages
      })
    });
    if (!res.ok) throw new Error(`Anthropic error: ${await res.text()}`);
    const data = await res.json();
    return data.content[0].text;
  } else {
    // openai-compatible (openai, openrouter, deepseek, qwen, groq, together, cerebras, ollama, custom, etc)
    const url = (baseUrl || 'https://api.openai.com/v1') + '/chat/completions';
    const finalMessages = [];
    if (systemInstruction) finalMessages.push({ role: 'system', content: systemInstruction });
    
    const convertedMessages = [...messages];
    if (isJsonMode && convertedMessages.length > 0) {
       convertedMessages[convertedMessages.length - 1].content += '\n\nReturn ONLY a raw JSON response. Do not include markdown formatting like ```json.';
    }
    finalMessages.push(...convertedMessages);

    const fetchHeaders: any = {
      'Content-Type': 'application/json'
    };
    if (provider === 'azure') {
      fetchHeaders['api-key'] = apiKey;
    } else {
      fetchHeaders['Authorization'] = `Bearer ${apiKey}`;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: fetchHeaders,
      body: JSON.stringify({
        model,
        messages: finalMessages,
        response_format: isJsonMode && provider === 'openai' ? { type: 'json_object' } : undefined
      })
    });
    if (!res.ok) throw new Error(`AI Provider error: ${await res.text()}`);
    const data = await res.json();
    return data.choices[0].message.content;
  }
}

// Helper to extract owner and repo from github url
function parseGithubUrl(url: string) {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return { owner: parts[0], repo: parts[1] };
    }
  } catch (e) {
    // maybe it's "owner/repo" format directly
    const parts = url.split('/').filter(Boolean);
    if (parts.length === 2) {
      return { owner: parts[0], repo: parts[1] };
    }
  }
  return null;
}

// AI Context Helper
function getRepoContext(repo: any, isAnalyze = false, selectedFiles: string[] = []) {
  if (!repo) return '';
  const maxTree = isAnalyze ? 150 : 100; // REDUCED MAX TREE for regular chat to save TPM
  let treeList = (repo.tree || []).filter((t: any) => t.type === 'blob').slice(0, maxTree).map((t: any) => t.path).join('\n');
  if ((repo.tree || []).length > maxTree) treeList += '\n...and more files (use GREP to search)';
  
  let summaryContext = repo.metadata?.summary ? `\n\n[AI GENERATED REPO METADATA/SUMMARY]\n${repo.metadata.summary}\n` : '';

  if (!isAnalyze && (!selectedFiles || selectedFiles.length === 0)) {
    return `Repository Structure:\n${treeList}${summaryContext}\n\n(Use tools to read specific files as needed!)`;
  }

  let fileData = '';
  if (selectedFiles && selectedFiles.length > 0) {
    fileData = (repo.fileContents || [])
       .filter((f: any) => selectedFiles.includes(f.path))
       .slice(0, 5) // max 5 explicitly selected files
       .map((f: any) => `\n--- ${f.path} ---\n${f.content.substring(0, 4000)}\n`)
       .join('');
  } else if (isAnalyze) {
    fileData = (repo.fileContents || [])
       .slice(0, 3) // max 3 files
       .map((f: any) => `\n--- ${f.path} ---\n${f.content.substring(0, 2000)}\n`)
       .join('');
  }
  return `Repository Structure:\n${treeList}\n\nKey File Contents:\n${fileData}`;
}

// API Routes
app.post('/api/repos/import', async (req, res) => {
  const { url, userName } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  const parsed = parseGithubUrl(url);
  if (!parsed) return res.status(400).json({ error: 'Invalid GitHub URL' });

  const { owner, repo } = parsed;
  const repoId = `${owner}/${repo}`;

  if (repos.has(repoId)) {
    return res.json({ message: 'Repo already imported', repo: repos.get(repoId) });
  }

  try {
    const githubToken = req.header('x-github-token') || process.env.GITHUB_TOKEN;
    const headers: Record<string, string> = { 'Accept': 'application/vnd.github.v3+json' };
    if (githubToken) {
      headers['Authorization'] = `token ${githubToken}`;
    }

    // 1. Get repo details
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    if (!repoRes.ok) {
      return res.status(repoRes.status).json({ error: 'Failed to fetch repository from GitHub' });
    }
    const repoData = await repoRes.json();
    const defaultBranch = repoData.default_branch;

    // 2. Get tree
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`, { headers });
    const treeData = await treeRes.json();

    // 3. Fetch key file contents to give AI context (limited to avoid huge payloads)
    const keyFiles = (treeData.tree || []).filter((t: any) => 
      t.type === 'blob' && (
        t.path.endsWith('package.json') || 
        t.path.endsWith('README.md') || 
        t.path.endsWith('docker-compose.yml') ||
        t.path.endsWith('tsconfig.json') ||
        t.path.endsWith('requirements.txt') ||
        (t.path.includes('src/') && (t.path.endsWith('.ts') || t.path.endsWith('.tsx') || t.path.endsWith('.py') || t.path.endsWith('.go')) && t.path.split('/').length <= 3)
      )
    ).slice(0, 15);

    const fileContents: {path: string, content: string}[] = [];
    for (const f of keyFiles) {
      try {
        const fRes = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/${f.path}`, { headers });
        if (fRes.ok) {
           const content = await fRes.text();
           fileContents.push({ path: f.path, content: content.substring(0, 8000) }); // truncate to 8k chars per file
        }
      } catch (e) {
        console.error(`Failed to fetch ${f.path}`);
      }
    }

    const repoObj = {
      id: repoId,
      name: repoId,
      url: repoData.html_url,
      status: 'ready',
      lastIndexed: new Date().toISOString(),
      tree: treeData.tree || [],
      fileContents,
      defaultBranch,
    };

    repos.set(repoId, repoObj);
    chats.set(repoId, [{
      id: '1',
      role: 'assistant',
      content: `Hello ${userName || 'there'}. I am RepoReader, your AI Software Engineer. I have indexed \`${repoId}\`. How can I help you today?`,
      timestamp: new Date().toISOString()
    }]);

    res.json({ message: 'Imported successfully', repo: { ...repoObj, tree: undefined, fileContents: undefined } });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/repos/import-local', async (req, res) => {
  try {
    const { name, tree, fileContents, userName } = req.body;
    if (!name || !tree) return res.status(400).json({ error: 'Name and tree are required' });

    const repoId = `local/${name.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase()}-${Date.now()}`;
    
    const repoObj = {
      id: repoId,
      name: name,
      url: 'Local Files',
      status: 'ready',
      lastIndexed: new Date().toISOString(),
      tree: tree,
      fileContents: fileContents || [],
      defaultBranch: 'main',
    };

    repos.set(repoId, repoObj);
    chats.set(repoId, [{
      id: '1',
      role: 'assistant',
      content: `Hello ${userName || 'there'}. I am RepoReader, your AI Software Engineer. I have indexed your local repository \`${name}\`. How can I help you today?`,
      timestamp: new Date().toISOString()
    }]);

    res.json({ message: 'Local repo imported successfully', repo: { ...repoObj, tree: undefined, fileContents: undefined } });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/repos', (req, res) => {
  res.json(Array.from(repos.values()).map(r => ({ ...r, tree: undefined, fileContents: undefined })));
});

// Reports which server-side env credentials are configured (without exposing
// the secret values). The UI uses this to show connection status and to know
// when it can rely on the server-side fallback instead of a browser-stored key.
app.get('/api/config', (_req, res) => {
  res.json({
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    hasGithubToken: Boolean(process.env.GITHUB_TOKEN),
  });
});

app.get('/api/repos/:owner/:repo/chat', (req, res) => {
  const repoId = `${req.params.owner}/${req.params.repo}`;
  res.json(chats.get(repoId) || []);
});

app.get('/api/repos/:owner/:repo/tree', (req, res) => {
  const repoId = `${req.params.owner}/${req.params.repo}`;
  const repo = repos.get(repoId);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  res.json({ tree: repo.tree });
});

app.post('/api/repos/:owner/:repo/summarize', async (req, res) => {
  const repoId = `${req.params.owner}/${req.params.repo}`;
  const repo = repos.get(repoId);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });

  try {
    const systemInstruction = 'You are an AI Code Analyzer. Your task is to generate a high-level summary and dependency map of the provided repository context.';
    const prompt = `Analyze the following repository structure and partial file contents. 
Generate a high-level technical summary of the project, including:
- Primary purpose
- Core technologies and frameworks used
- High-level directory structure explanation
- Key dependencies or integration points

${getRepoContext(repo, true)}

Return ONLY a concise, plain text technical summary (max 3 paragraphs).`;

    const summaryText = await generateAIContent(req, [{ role: 'user', content: prompt }], systemInstruction, false);
    
    repo.metadata = repo.metadata || {};
    repo.metadata.summary = summaryText;
    res.json({ message: 'Summary generated successfully', summary: summaryText });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/repos/:owner/:repo/analyze', async (req, res) => {
  const repoId = `${req.params.owner}/${req.params.repo}`;
  const repo = repos.get(repoId);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  
  const { type } = req.body;
  if (!['review', 'refactor', 'architecture', 'docs'].includes(type)) {
    return res.status(400).json({ error: 'Invalid analysis type' });
  }

  try {
    let prompt = '';
    let systemInstruction = '';
    
    if (type === 'review') {
      systemInstruction = 'You are an expert Security and Code Reviewer.';
      prompt = `Review the following repository and identify bugs, security issues, performance smells, or cleanup opportunities. 
Return ONLY a raw JSON array of objects with this exact schema:
[{ "id": number, "type": "security"|"bug"|"performance"|"cleanup", "title": "string", "file": "string", "line": number, "severity": "high"|"medium"|"low", "description": "string" }]
Ensure the response is valid JSON.

${getRepoContext(repo, true)}`;
    } else if (type === 'refactor') {
      systemInstruction = 'You are a Senior Software Architect.';
      prompt = `Suggest refactoring improvements for the following repository. 
Return ONLY a raw JSON array of objects with this exact schema:
[{ "id": number, "title": "string", "desc": "string", "impact": "High"|"Medium"|"Low", "effort": "High"|"Medium"|"Low" }]
Ensure the response is valid JSON.

${getRepoContext(repo, true)}`;
    } else if (type === 'architecture') {
      systemInstruction = 'You are a Software Architect.';
      prompt = `Analyze the repository and map its high-level architecture. Identify key services, databases, frontends, or workers.
Return ONLY a raw JSON array of objects with this exact schema:
[{ "id": "string", "name": "string", "type": "service"|"database"|"frontend"|"worker", "desc": "string", "files": ["string"] }]
Ensure the response is valid JSON.

${getRepoContext(repo, true)}`;
    } else if (type === 'docs') {
      systemInstruction = 'You are an expert Technical Writer.';
      prompt = `Generate a comprehensive README for this repository in Markdown format based on the following structure and file contents.
Return ONLY a raw JSON object with this exact schema:
{ "content": "string (the markdown content)" }
Ensure the response is valid JSON.

${getRepoContext(repo, true)}`;
    }

    const aiResponseText = await generateAIContent(req, [{role: 'user', content: prompt}], systemInstruction, true);

    // Clean up potential markdown wrapper from response (in case an LLM misbehaves)
    let cleanedText = (aiResponseText || '{}').trim();
    if (cleanedText.startsWith('```json')) cleanedText = cleanedText.substring(7);
    if (cleanedText.startsWith('```')) cleanedText = cleanedText.substring(3);
    if (cleanedText.endsWith('```')) cleanedText = cleanedText.substring(0, cleanedText.length - 3);

    res.json(JSON.parse(cleanedText));
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/repos/:owner/:repo/chat', async (req, res) => {
  const repoId = `${req.params.owner}/${req.params.repo}`;
  const { message, selectedFiles } = req.body;
  const repo = repos.get(repoId);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  if (!message) return res.status(400).json({ error: 'Message is required' });

  const history = chats.get(repoId) || [];
  
  const userMsg = {
    id: Date.now().toString(),
    role: 'user',
    content: message,
    timestamp: new Date().toISOString()
  };
  history.push(userMsg);

  try {
    const systemInstruction = `You are RepoReader, an elite AI Software Engineer and codebase navigator.
You are helping the user understand the repository ${repo.id}.

${getRepoContext(repo, false, selectedFiles)}

You can perform the following actions:
1. READ_FILE: Read the exact contents of a file.
Syntax: <action>READ_FILE: src/index.ts</action>

2. GREP: Search for a string in the codebase file paths (Note: Only searches file paths, not contents).
Syntax: <action>GREP: auth</action>

When you need to perform an action, output the EXACT syntax above in your response. You can only use one action per turn. The system will respond with the action output. 
Do NOT output the final answer until you have enough context.
Once you have the answer, just respond to the user normally without using actions.
IMPORTANT: Do NOT use native JSON tool calling. ONLY use the <action> tags.`;

    let iterations = 0;
    const maxIterations = 5;
    
    // Truncate history to save tokens
    const recentHistory = history.slice(-6);
    const messages = recentHistory.map((h: any) => ({ role: h.role, content: h.content }));
    let finalResponseText = '';

    while (iterations < maxIterations) {
      iterations++;
      const aiResponseText = await generateAIContent(req, messages, systemInstruction, false);
      
      const actionMatch = aiResponseText.match(/<action>(.*?)<\/action>/);
      if (actionMatch) {
        const toolCommand = actionMatch[1].trim();
        messages.push({ role: 'assistant', content: aiResponseText });
        
        let toolOutput = '';
        if (toolCommand.startsWith('READ_FILE:')) {
          const path = toolCommand.substring(10).trim();
          if (repo.id.startsWith('local/')) {
            const file = repo.fileContents?.find((f: any) => f.path === path);
            toolOutput = file ? file.content : `File ${path} not found.`;
          } else {
            try {
              const [owner, repoName] = repo.id.split('/');
              const githubToken = req.header('x-github-token') || process.env.GITHUB_TOKEN;
              const headers: Record<string, string> = {};
              if (githubToken) headers['Authorization'] = `token ${githubToken}`;
              
              const fRes = await fetch(`https://raw.githubusercontent.com/${owner}/${repoName}/${repo.defaultBranch}/${path}`, { headers });
              if (fRes.ok) {
                toolOutput = await fRes.text();
              } else {
                toolOutput = `File ${path} not found (HTTP ${fRes.status}).`;
              }
            } catch (e: any) {
              toolOutput = `Error reading file: ${e.message}`;
            }
          }
        } else if (toolCommand.startsWith('GREP:')) {
          const query = toolCommand.substring(5).trim().toLowerCase();
          const matches = (repo.tree || [])
             .filter((t: any) => t.type === 'blob' && t.path.toLowerCase().includes(query))
             .map((t: any) => t.path);
          toolOutput = matches.length > 0 ? matches.join('\n') : `No files found matching ${query}`;
        } else {
          toolOutput = `Unknown tool command.`;
        }
        
        messages.push({ role: 'user', content: `Tool Output for ${toolCommand}:\n\`\`\`\n${toolOutput.substring(0, 3000) + '\n[TRUNCATED FOR TOKEN LIMITS]'}\n\`\`\`` });
      } else {
        finalResponseText = aiResponseText;
        break;
      }
    }
    
    if (!finalResponseText) {
      finalResponseText = "I reached the maximum number of tool calls and could not complete the request. Here is what I know so far: " + messages[messages.length - 2]?.content;
    }

    const aiMsg = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: finalResponseText,
      timestamp: new Date().toISOString()
    };
    history.push(aiMsg);

    res.json(aiMsg);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

async function startServer() {
  const apiOnly = process.env.REPOREADER_API_ONLY === '1';

  if (!apiOnly && process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
  });
}

// Only start the HTTP server when this module is executed directly (not when it
// is imported by tests or other modules).
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

startServer();
