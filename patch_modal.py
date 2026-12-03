with open('src/components/UserPermissionsModal.tsx', 'w') as f:
    f.write("""import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, X, Save, RefreshCw, Briefcase } from 'lucide-react';
import { cn } from '../lib/utils';
import { UserProfile, Permission, DEFAULT_ROLE_PERMISSIONS, UserRole } from '../types';

interface UserPermissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  isDark: boolean;
  onSave: (userId: string, primaryRole: UserRole, roles: UserRole[], permissions: Permission[] | null) => Promise<void>;
}

const PERMISSION_DEFINITIONS: { id: Permission; label: string; description: string; group: string }[] = [
  { id: 'module_dashboard', label: 'Dashboard', description: 'Ver métricas e indicadores de negocio', group: 'Módulos' },
  { id: 'module_inventory', label: 'Inventario / Bodega', description: 'Ver y gestionar bodegas', group: 'Módulos' },
  { id: 'module_pos', label: 'POS / Ventas', description: 'Acceso a la caja registradora', group: 'Módulos' },
  { id: 'module_finances', label: 'Finanzas', description: 'Ver reporte de costos, IVA, rentabilidad', group: 'Módulos' },
  { id: 'module_tables', label: 'Mesas / Comandas', description: 'Ver y abrir mesas de restaurante', group: 'Módulos' },
  { id: 'module_users', label: 'Usuarios', description: 'Gestionar roles e invitaciones', group: 'Módulos' },
  { id: 'action_order_delete', label: 'Eliminar productos de mesa', description: 'Permite retirar un producto ya comandado por error', group: 'Acciones Específicas' },
  { id: 'action_table_close', label: 'Cerrar Mesa', description: 'Permite cerrar mesas (liberarlas)', group: 'Acciones Específicas' },
  { id: 'action_checkout', label: 'Cobrar Mesa', description: 'Permite procesar el pago de una mesa', group: 'Acciones Específicas' },
];

const AVAILABLE_ROLES: { id: UserRole; label: string }[] = [
  { id: 'admin', label: 'Admin / Administrador' },
  { id: 'cashier', label: 'Cajero (POS)' },
  { id: 'warehouse', label: 'Bodeguero' },
  { id: 'kitchen', label: 'Zona de Plancha / Cocina' },
  { id: 'waiter', label: 'Garzón (Vendedor)' },
  { id: 'viewer', label: 'Observador (Solo Lectura)' },
];

export function UserPermissionsModal({ isOpen, onClose, user, isDark, onSave }: UserPermissionsModalProps) {
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<Permission[]>([]);
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initialRoles = user.roles && user.roles.length > 0 ? user.roles : [user.role];
      setSelectedRoles(initialRoles);
      
      if (user.customPermissions) {
        setIsCustom(true);
        setSelectedPermissions(user.customPermissions);
      } else {
        setIsCustom(false);
        let combined: Permission[] = [];
        initialRoles.forEach(r => {
          combined = [...combined, ...(DEFAULT_ROLE_PERMISSIONS[r] || [])];
        });
        setSelectedPermissions([...new Set(combined)]);
      }
    }
  }, [isOpen, user]);

  const toggleRole = (role: UserRole) => {
    setSelectedRoles(prev => {
      let next = prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role];
      if (next.length === 0) next = ['viewer']; // Prevent empty roles
      
      // Update permissions if not custom
      if (!isCustom) {
        let combined: Permission[] = [];
        next.forEach(r => {
          combined = [...combined, ...(DEFAULT_ROLE_PERMISSIONS[r] || [])];
        });
        setSelectedPermissions([...new Set(combined)]);
      }
      return next;
    });
  };

  const togglePermission = (perm: Permission) => {
    if (!isCustom) setIsCustom(true);
    setSelectedPermissions(prev => 
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const primaryRole = selectedRoles[0] || 'viewer';
      await onSave(user.id, primaryRole, selectedRoles, isCustom ? selectedPermissions : null);
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error al guardar roles y permisos');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setIsCustom(false);
    let combined: Permission[] = [];
    selectedRoles.forEach(r => {
      combined = [...combined, ...(DEFAULT_ROLE_PERMISSIONS[r] || [])];
    });
    setSelectedPermissions([...new Set(combined)]);
  };

  const groupedPermissions = PERMISSION_DEFINITIONS.reduce((acc, curr) => {
    if(!acc[curr.group]) acc[curr.group] = [];
    acc[curr.group].push(curr);
    return acc;
  }, {} as Record<string, typeof PERMISSION_DEFINITIONS>);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className={cn(
            "w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl border",
            isDark ? "bg-brand-blue border-white/10" : "bg-white border-gray-200"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-gold to-orange-400 flex items-center justify-center text-brand-blue-dark">
                <Shield size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold font-display">Roles y Permisos</h3>
                <p className="text-sm text-gray-500">Editando configuración para <span className="font-bold text-gray-400">{user.displayName || user.email}</span></p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-black/5"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
            {/* Sidebar Roles */}
            <div className={cn("w-full md:w-1/3 p-6 overflow-y-auto border-r", isDark ? "border-white/5 bg-white/5" : "border-gray-200 bg-gray-50")}>
              <h4 className="text-sm font-bold uppercase tracking-widest text-brand-gold mb-4 flex items-center gap-2">
                <Briefcase size={16} /> Roles Asignados
              </h4>
              <p className="text-xs text-gray-500 mb-4">Puedes asignar múltiples roles a un empleado (ej. Cajero y Bodeguero).</p>
              
              <div className="space-y-2">
                {AVAILABLE_ROLES.map(role => {
                  const isActive = selectedRoles.includes(role.id);
                  return (
                    <div 
                      key={role.id}
                      onClick={() => toggleRole(role.id)}
                      className={cn(
                        "p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3",
                        isActive 
                          ? (isDark ? "bg-brand-gold/10 border-brand-gold" : "bg-brand-gold/10 border-brand-gold")
                          : (isDark ? "bg-black/20 border-white/5 hover:border-brand-gold/50" : "bg-white border-gray-200 hover:border-brand-gold/50")
                      )}
                    >
                      <div className={cn("w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border transition-colors", isActive ? "bg-brand-gold border-brand-gold text-brand-blue" : "border-gray-500")}>
                        {isActive && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                      </div>
                      <span className="font-bold text-sm">{role.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Permisos Content */}
            <div className="w-full md:w-2/3 p-6 overflow-y-auto">
              <div className={cn("p-4 rounded-xl mb-6 text-sm flex flex-col md:flex-row justify-between items-center gap-4", isDark ? "bg-white/5" : "bg-gray-100")}>
                <div>
                  <p className="font-bold">Modo de Permisos: {isCustom ? 'Personalizados' : 'Heredados de Roles'}</p>
                  <p className="opacity-80 text-xs mt-1">Los permisos se calculan combinando los roles seleccionados. Puedes modificarlos individualmente.</p>
                </div>
                {isCustom && (
                  <button 
                    onClick={handleReset}
                    className="flex items-center gap-2 text-xs font-bold px-3 py-2 bg-black/10 rounded-lg hover:bg-black/20 transition-colors shrink-0"
                  >
                    <RefreshCw size={14} /> RESTAURAR DEFECTOS
                  </button>
                )}
              </div>

              <div className="space-y-8">
                {Object.entries(groupedPermissions).map(([group, perms]) => (
                  <div key={group}>
                    <h4 className="text-sm font-bold uppercase tracking-widest text-brand-gold mb-4 border-b border-white/10 pb-2">{group}</h4>
                    <div className="grid md:grid-cols-2 gap-4">
                      {perms.map(perm => {
                        const isActive = selectedPermissions.includes(perm.id);
                        return (
                          <div 
                            key={perm.id}
                            onClick={() => togglePermission(perm.id)}
                            className={cn(
                              "p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3",
                              isActive 
                                ? (isDark ? "bg-brand-gold/10 border-brand-gold" : "bg-brand-gold/10 border-brand-gold")
                                : (isDark ? "bg-white/5 border-white/5 hover:border-brand-gold/50" : "bg-gray-50 border-gray-200 hover:border-brand-gold/50")
                            )}
                          >
                            <div className={cn("w-5 h-5 rounded flex-shrink-0 flex items-center justify-center border mt-0.5 transition-colors", isActive ? "bg-brand-gold border-brand-gold text-brand-blue" : "border-gray-500")}>
                              {isActive && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                            </div>
                            <div>
                              <p className="font-bold text-sm leading-tight">{perm.label}</p>
                              <p className="text-xs text-gray-500 mt-1">{perm.description}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-white/5 flex justify-end gap-3 bg-black/20">
            <button
              onClick={onClose}
              className={cn("px-4 py-2 font-bold rounded-xl", isDark ? "hover:bg-white/5 text-gray-300" : "hover:bg-black/5 text-gray-600")}
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2 bg-brand-gold text-brand-blue font-bold rounded-xl hover:bg-yellow-500 transition-colors disabled:opacity-50"
            >
              {isSaving ? <RefreshCw size={20} className="animate-spin" /> : <Save size={20} />}
              {isSaving ? 'Guardando...' : 'Guardar Configuración'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
""")
print("Updated UserPermissionsModal.tsx")
