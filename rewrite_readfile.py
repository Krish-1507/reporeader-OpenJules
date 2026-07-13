import re

with open("server.ts", "r") as f:
    content = f.read()

content = content.replace("toolOutput.substring(0, 15000)", "toolOutput.substring(0, 3000) + '\\n[TRUNCATED FOR TOKEN LIMITS]'")

with open("server.ts", "w") as f:
    f.write(content)
