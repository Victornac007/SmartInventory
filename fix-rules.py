with open('firestore.rules', 'r') as f:
    content = f.read()

content = content.replace(
    "incoming().get('role', 'viewer') in ['viewer', 'admin'] ||",
    "incoming().get('role', 'viewer') in ['viewer', 'admin', 'cashier', 'warehouse', 'kitchen', 'waiter', 'editor'] ||"
)

with open('firestore.rules', 'w') as f:
    f.write(content)

print("Fixed firestore.rules")
