import re

with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

# deleteProduct
content = re.sub(
    r'deleteProduct: async \(id: string\) => \{\n\s*if\(!user \|\| !tenantPrefix\) return;\n\s*try \{ await deleteDoc\(doc\(db, `\$\{tenantPrefix\}products`, id\)\); \}\s*\n\s*catch \(e\) \{ handleFirestoreError\(e, OperationType\.DELETE, \'products\'\); \}\n\s*\},',
    r'''deleteProduct: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try {
        const prod = products.find(p => p.id === id);
        await deleteDoc(doc(db, `${tenantPrefix}products`, id));
        if (prod && api.addAuditLog) {
          api.addAuditLog('DELETE_PRODUCT', `Eliminó el producto: ${prod.name} (ID: ${id})`);
        }
      } catch (e) { handleFirestoreError(e, OperationType.DELETE, 'products'); }
    },''',
    content
)

# deleteSupplier
content = re.sub(
    r'deleteSupplier: async \(id: string\) => \{\n\s*if\(!user \|\| !tenantPrefix\) return;\n\s*try \{ await deleteDoc\(doc\(db, `\$\{tenantPrefix\}suppliers`, id\)\); \}\s*\n\s*catch \(e\) \{ handleFirestoreError\(e, OperationType\.DELETE, \'suppliers\'\); \}\n\s*\},',
    r'''deleteSupplier: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try {
        const sup = suppliers.find(s => s.id === id);
        await deleteDoc(doc(db, `${tenantPrefix}suppliers`, id));
        if (sup && api.addAuditLog) {
          api.addAuditLog('DELETE_SUPPLIER', `Eliminó el proveedor: ${sup.name} (ID: ${id})`);
        }
      } catch (e) { handleFirestoreError(e, OperationType.DELETE, 'suppliers'); }
    },''',
    content
)

with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
