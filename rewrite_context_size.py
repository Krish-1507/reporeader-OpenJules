import re

with open("server.ts", "r") as f:
    content = f.read()

# Limit the treeList maxTree for regular chat
get_repo_context_old = """function getRepoContext(repo: any, isAnalyze = false, selectedFiles: string[] = []) {
  if (!repo) return '';
  const maxTree = isAnalyze ? 150 : 250;
  const treeList = (repo.tree || []).filter((t: any) => t.type === 'blob').slice(0, maxTree).map((t: any) => t.path).join('\\n');"""

get_repo_context_new = """function getRepoContext(repo: any, isAnalyze = false, selectedFiles: string[] = []) {
  if (!repo) return '';
  const maxTree = isAnalyze ? 150 : 100; // REDUCED MAX TREE for regular chat to save TPM
  let treeList = (repo.tree || []).filter((t: any) => t.type === 'blob').slice(0, maxTree).map((t: any) => t.path).join('\\n');
  if ((repo.tree || []).length > maxTree) treeList += '\\n...and more files (use GREP to search)';"""

content = content.replace(get_repo_context_old, get_repo_context_new)

with open("server.ts", "w") as f:
    f.write(content)
