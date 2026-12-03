import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r"\{(\s+)id: 'users',(\s+)label: isSuperAdmin \? \"Cuentas y Plataforma\" : \"Usuarios del Local\",",
    r'''{
      id: 'auditLogs',
      label: 'Registros de Auditoría',
      icon: <ShieldAlert size={20} />,
      mobileIcon: <ShieldAlert size={22} />,
      mobileLabel: 'Auditoría',
      visible: canManageUsers,
    },
    {
      id: 'users',
      label: isSuperAdmin ? "Cuentas y Plataforma" : "Usuarios del Local",''',
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
