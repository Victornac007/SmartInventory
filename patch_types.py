with open('src/types.ts', 'r') as f:
    content = f.read()

target = "role: UserRole;"
replacement = "role: UserRole;\n  roles?: UserRole[];"

if target in content:
    content = content.replace(target, replacement)
    with open('src/types.ts', 'w') as f:
        f.write(content)
    print("Updated types.ts")
