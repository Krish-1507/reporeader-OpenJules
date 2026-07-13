import re

with open("server.ts", "r") as f:
    content = f.read()

# Modify getRepoContext
get_repo_context_old = """function getRepoContext(repo: any, isAnalyze = false, selectedFiles: string[] = []) {
  if (!repo) return '';
  const maxTree = isAnalyze ? 150 : 250;
  const treeList = (repo.tree || []).filter((t: any) => t.type === 'blob').slice(0, maxTree).map((t: any) => t.path).join('\\n');
  
  if (!isAnalyze && (!selectedFiles || selectedFiles.length === 0)) {
    return `Repository Structure:\\n${treeList}\\n\\n(Use tools to read specific files as needed!)`;
  }"""

get_repo_context_new = """function getRepoContext(repo: any, isAnalyze = false, selectedFiles: string[] = []) {
  if (!repo) return '';
  const maxTree = isAnalyze ? 150 : 250;
  const treeList = (repo.tree || []).filter((t: any) => t.type === 'blob').slice(0, maxTree).map((t: any) => t.path).join('\\n');
  
  let summaryContext = repo.metadata?.summary ? `\\n\\n[AI GENERATED REPO METADATA/SUMMARY]\\n${repo.metadata.summary}\\n` : '';

  if (!isAnalyze && (!selectedFiles || selectedFiles.length === 0)) {
    return `Repository Structure:\\n${treeList}${summaryContext}\\n\\n(Use tools to read specific files as needed!)`;
  }"""

content = content.replace(get_repo_context_old, get_repo_context_new)

# Add POST /api/repos/:owner/:repo/summarize
summarize_endpoint = """app.post('/api/repos/:owner/:repo/summarize', async (req, res) => {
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

app.post('/api/repos/:owner/:repo/analyze',"""

content = content.replace("app.post('/api/repos/:owner/:repo/analyze',", summarize_endpoint)

# Modify generateAIContent to cap the maximum length of messages sent to open-compatible to prevent token limit
# For open-compatible, we're currently doing:
# const convertedMessages = [...messages];
# Actually we did that already when we slice to 6. But let's also truncate string lengths if needed.

with open("server.ts", "w") as f:
    f.write(content)
