with open('firestore.rules', 'r') as f:
    content = f.read()

content = content.replace("['admin', 'manager', 'cashier', 'warehouse', 'kitchen', 'editor']", "['admin', 'manager', 'cashier', 'warehouse', 'kitchen', 'waiter', 'editor']")

with open('firestore.rules', 'w') as f:
    f.write(content)
print("Fixed users rule")
