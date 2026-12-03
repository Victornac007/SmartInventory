with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("updateUserPermissions,", "updateUserPermissions,\n    updateUserRolesAndPermissions,")
content = content.replace("onSave={updateUserPermissions}", "onSave={updateUserRolesAndPermissions}")

with open('src/App.tsx', 'w') as f:
    f.write(content)
print("Updated App.tsx")
