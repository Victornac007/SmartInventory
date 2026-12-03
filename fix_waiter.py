with open('src/types.ts', 'r') as f:
    content = f.read()

content = content.replace("waiter: ['module_tables'],", "waiter: ['module_tables', 'module_pos', 'action_checkout', 'action_order_delete'],")

with open('src/types.ts', 'w') as f:
    f.write(content)
print("Fixed types.ts")
