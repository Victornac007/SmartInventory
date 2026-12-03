with open('firestore.rules', 'r') as f:
    content = f.read()

import re
content = re.sub(r'    // Legacy generic paths.*?(?=    // Multi-tenant sub-collections)', '', content, flags=re.DOTALL)

with open('firestore.rules', 'w') as f:
    f.write(content)
print("Legacy paths removed")
