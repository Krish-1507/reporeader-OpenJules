import re

with open("src/components/Sidebar.tsx", "r") as f:
    content = f.read()

# Add userName
content = content.replace("  const [repos, setRepos] = useState<Repo[]>([]);", "  const [repos, setRepos] = useState<Repo[]>([]);\n  const [userName, setUserName] = useState('');")

# update useEffect
use_effect = """  useEffect(() => {
    apiFetch('/api/repos').then(res => res.json()).then(data => setRepos(data || []));
    const un = localStorage.getItem('repo_user_name');
    if (un) setUserName(un);
  }, [currentRepoId]);"""

content = re.sub(r"  useEffect\(\(\) => \{.*?  \}, \[currentRepoId\]\);", use_effect, content, flags=re.DOTALL)

# Remove logo and replace greeting
logo_html = """        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-primary flex items-center justify-center font-bold text-xs">
            <Code2 className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold tracking-tight text-foreground text-sm">RepoReader <span className="text-muted-foreground font-normal">by Krish J</span></span>
        </div>"""

new_logo_html = """        <div className="flex items-center gap-2">
          <span className="font-semibold tracking-tight text-foreground text-sm">RepoReader {userName ? <span className="text-muted-foreground font-normal">by {userName}</span> : null}</span>
        </div>"""

content = content.replace(logo_html, new_logo_html)

with open("src/components/Sidebar.tsx", "w") as f:
    f.write(content)
