with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("u.role === 'superadmin'", "hasRole(u, 'superadmin')")

with open('src/App.tsx', 'w') as f:
    f.write(content)
print("Updated App.tsx roles")
