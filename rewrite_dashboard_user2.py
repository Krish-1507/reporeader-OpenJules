import re

with open("src/components/Dashboard.tsx", "r") as f:
    content = f.read()

# Add userName state inside Dashboard
state_vars = """export function Dashboard({ onRepoSelect }: DashboardProps) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [userName, setUserName] = useState('User');"""
content = content.replace("""export function Dashboard({ onRepoSelect }: DashboardProps) {
  const [repos, setRepos] = useState<Repo[]>([]);""", state_vars)

# Load userName inside useEffect
use_effect = """  useEffect(() => {
    fetchRepos();
    const un = localStorage.getItem('repo_user_name');
    if (un) setUserName(un);
  }, []);"""
content = content.replace("""  useEffect(() => {
    fetchRepos();
  }, []);""", use_effect)

# Replace "Welcome back, Krish."
content = content.replace('Welcome back, Krish.', 'Welcome back, {userName}.')

# Modify fetch requests to send userName
content = content.replace("body: JSON.stringify({ name: repoName, tree, fileContents })", "body: JSON.stringify({ name: repoName, tree, fileContents, userName })")
content = content.replace("body: JSON.stringify({ url: githubUrl })", "body: JSON.stringify({ url: githubUrl, userName })")

with open("src/components/Dashboard.tsx", "w") as f:
    f.write(content)
