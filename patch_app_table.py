with open('src/App.tsx', 'r') as f:
    content = f.read()

target_td = """                              <td className="py-4 px-4 text-sm">
                                <select 
                                  value={u.role}
                                  disabled={u.id === currentUserProfile?.id || (currentUserProfile?.role !== 'superadmin' && u.role === 'superadmin')}
                                  onChange={(e) => updateUserRole(u.id, e.target.value as any)}
                                  className={cn(
                                    "px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                    isDark ? "bg-brand-blue border-white/20 text-white" : "bg-gray-100 border-gray-300 text-gray-800",
                                    u.id === currentUserProfile?.id || (currentUserProfile?.role !== 'superadmin' && u.role === 'superadmin') ? "opacity-50 cursor-not-allowed" : ""
                                  )}
                                >
                                  {currentUserProfile?.role === 'superadmin' && <option value="superadmin">SuperAdmin</option>}
                                  <option value="admin">Admin / Administrador</option>
                                  <option value="cashier">Cajero (POS)</option>
                                  <option value="warehouse">Bodeguero</option>
                                  <option value="kitchen">Zona de Plancha / Cocina</option>
                                  <option value="waiter">Garzón (Vendedor)</option>
                                  <option value="viewer">Observador (Solo Lectura)</option>
                                </select>
                              </td>"""

replacement_td = """                              <td className="py-4 px-4">
                                <div className="flex flex-wrap gap-1">
                                  {(u.roles && u.roles.length > 0 ? u.roles : [u.role]).map(r => (
                                    <span key={r} className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-black/10 dark:bg-white/10">
                                      {r === 'admin' ? 'Admin' : r === 'cashier' ? 'Cajero' : r === 'warehouse' ? 'Bodega' : r === 'kitchen' ? 'Cocina' : r === 'waiter' ? 'Garzón' : r === 'viewer' ? 'Lector' : r}
                                    </span>
                                  ))}
                                </div>
                              </td>"""

if target_td in content:
    content = content.replace(target_td, replacement_td)
    print("Replaced desktop table td")

target_mobile_select = """                              <select 
                                value={u.role}
                                disabled={u.id === currentUserProfile?.id || (currentUserProfile?.role !== 'superadmin' && u.role === 'superadmin')}
                                onChange={(e) => updateUserRole(u.id, e.target.value as any)}
                                className={cn(
                                  "w-full sm:w-auto px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                  isDark ? "bg-brand-blue border-white/20 text-white" : "bg-white border-gray-300 text-gray-800",
                                  u.id === currentUserProfile?.id || (currentUserProfile?.role !== 'superadmin' && u.role === 'superadmin') ? "opacity-50 cursor-not-allowed" : ""
                                )}
                              >
                                {currentUserProfile?.role === 'superadmin' && <option value="superadmin">SuperAdmin</option>}
                                <option value="admin">Admin / Administrador</option>
                                <option value="cashier">Cajero (POS)</option>
                                <option value="warehouse">Bodeguero</option>
                                <option value="kitchen">Zona de Plancha / Cocina</option>
                                <option value="waiter">Garzón (Vendedor)</option>
                                <option value="viewer">Observador (Solo Lectura)</option>
                              </select>"""

replacement_mobile_select = """                              <div className="flex flex-wrap gap-1">
                                {(u.roles && u.roles.length > 0 ? u.roles : [u.role]).map(r => (
                                  <span key={r} className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-black/10 dark:bg-white/10">
                                    {r === 'admin' ? 'Admin' : r === 'cashier' ? 'Cajero' : r === 'warehouse' ? 'Bodega' : r === 'kitchen' ? 'Cocina' : r === 'waiter' ? 'Garzón' : r === 'viewer' ? 'Lector' : r}
                                  </span>
                                ))}
                              </div>"""

if target_mobile_select in content:
    content = content.replace(target_mobile_select, replacement_mobile_select)
    print("Replaced mobile select")

with open('src/App.tsx', 'w') as f:
    f.write(content)
