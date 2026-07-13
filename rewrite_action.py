import re

with open("server.ts", "r") as f:
    content = f.read()

old_prompt = """You have access to the following tools:
1. READ_FILE: Read the exact contents of a file.
Syntax: <tool>READ_FILE: src/index.ts</tool>

2. GREP: Search for a string in the codebase file paths (Note: Only searches file paths, not contents).
Syntax: <tool>GREP: auth</tool>

When you need to use a tool, output the EXACT syntax above in your response. You can only use one tool per turn. The system will respond with the tool output. 
Do NOT output the final answer until you have enough context.
Once you have the answer, just respond to the user normally without using tools."""

new_prompt = """You can perform the following actions:
1. READ_FILE: Read the exact contents of a file.
Syntax: <action>READ_FILE: src/index.ts</action>

2. GREP: Search for a string in the codebase file paths (Note: Only searches file paths, not contents).
Syntax: <action>GREP: auth</action>

When you need to perform an action, output the EXACT syntax above in your response. You can only use one action per turn. The system will respond with the action output. 
Do NOT output the final answer until you have enough context.
Once you have the answer, just respond to the user normally without using actions.
IMPORTANT: Do NOT use native JSON tool calling. ONLY use the <action> tags."""

content = content.replace(old_prompt, new_prompt)

# Also replace toolMatch regex
content = content.replace("aiResponseText.match(/<tool>(.*?)<\\/tool>/)", "aiResponseText.match(/<action>(.*?)<\\/action>/)")
content = content.replace("const toolMatch =", "const actionMatch =")
content = content.replace("if (toolMatch) {", "if (actionMatch) {")
content = content.replace("const toolCommand = toolMatch[1].trim();", "const toolCommand = actionMatch[1].trim();")

with open("server.ts", "w") as f:
    f.write(content)
