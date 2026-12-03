with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("<Shield size={14} /> Permisos", "<Shield size={14} /> Roles y Permisos")
content = content.replace("title=\"Configurar Permisos\"", "title=\"Configurar Roles y Permisos\"")

with open('src/App.tsx', 'w') as f:
    f.write(content)
