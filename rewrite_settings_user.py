import re

with open("src/components/Settings.tsx", "r") as f:
    content = f.read()

state_vars = """  const [githubKey, setGithubKey] = useState('');
  const [userName, setUserName] = useState('');
  const [savedConfig, setSavedConfig] = useState(false);
  const [savedGithub, setSavedGithub] = useState(false);
  const [savedUser, setSavedUser] = useState(false);"""
content = content.replace("""  const [githubKey, setGithubKey] = useState('');
  const [savedConfig, setSavedConfig] = useState(false);
  const [savedGithub, setSavedGithub] = useState(false);""", state_vars)

load_vars = """    const gh = localStorage.getItem('repo_github_key');
    if (gh) {
      setGithubKey(gh);
    }
    
    const un = localStorage.getItem('repo_user_name');
    if (un) {
      setUserName(un);
    }"""
content = content.replace("""    const gh = localStorage.getItem('repo_github_key');
    if (gh) {
      setGithubKey(gh);
      setSavedGithub(true);
    }""", load_vars)

save_user_func = """  const saveUser = () => {
    if (userName) {
      localStorage.setItem('repo_user_name', userName);
    } else {
      localStorage.removeItem('repo_user_name');
    }
    setSavedUser(true);
    setTimeout(() => setSavedUser(false), 3000);
  };
  
  const currentProvider"""
content = content.replace("  const currentProvider", save_user_func)

user_section = """        <section>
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
    </div>"""

content = content.replace("""      </div>
    </div>""", user_section)

# also need to import CheckCircle2 maybe? Wait, CheckCircle2 is already used.
# Let's check imports in Settings.tsx.

with open("src/components/Settings.tsx", "w") as f:
    f.write(content)
