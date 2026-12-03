with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

if 'import { hasRole }' not in content:
    content = content.replace("import { defaultPlans } from '../lib/plans';", "import { defaultPlans } from '../lib/plans';\nimport { hasRole } from '../lib/permissions';")

with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
print("Fixed")
