import re

with open("server.ts", "r") as f:
    content = f.read()

# Update import
content = content.replace("const { url } = req.body;", "const { url, userName } = req.body;")
content = content.replace("const { name, tree, fileContents } = req.body;", "const { name, tree, fileContents, userName } = req.body;")

greeting_1 = "Hello Krish. I am RepoReader, your AI Software Engineer. I have indexed \\`${repoId}\\`. How can I help you today?"
greeting_1_new = "Hello ${userName || 'there'}. I am RepoReader, your AI Software Engineer. I have indexed \\`${repoId}\\`. How can I help you today?"
content = content.replace(greeting_1, greeting_1_new)

greeting_2 = "Hello Krish. I am RepoReader, your AI Software Engineer. I have indexed your local repository \\`${name}\\`. How can I help you today?"
greeting_2_new = "Hello ${userName || 'there'}. I am RepoReader, your AI Software Engineer. I have indexed your local repository \\`${name}\\`. How can I help you today?"
content = content.replace(greeting_2, greeting_2_new)

with open("server.ts", "w") as f:
    f.write(content)
