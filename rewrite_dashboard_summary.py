import re

with open("src/components/Dashboard.tsx", "r") as f:
    content = f.read()

# Find the loop over repos
target = """                <button className="text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Open
                </button>"""

replacement = """                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    apiFetch(`/api/repos/${repo.id}/summarize`, { method: 'POST' })
                      .then(res => res.json())
                      .then(data => {
                        if(data.summary) alert('Summary generated: ' + data.summary.substring(0, 100) + '...');
                        else alert('Error: ' + data.error);
                      }).catch(err => alert('Failed: ' + err.message));
                  }}
                  className="text-xs font-medium px-3 py-1.5 rounded-md bg-accent text-foreground border border-border hover:bg-border transition-colors"
                >
                  Summarize
                </button>
                <button className="text-xs font-medium px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Open
                </button>"""

content = content.replace(target, replacement)

with open("src/components/Dashboard.tsx", "w") as f:
    f.write(content)
