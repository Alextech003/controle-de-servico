
import React from 'react';
import { LayoutDashboard, ClipboardList, Users, UserCircle, LogOut, X, Receipt, Radio } from 'lucide-react';
import { User, UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  currentUser: User;
  onLogout: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const formatDisplayName = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, currentUser, onLogout, isOpen, onClose }) => {
  const isAdmin = currentUser.role === UserRole.ADMIN || currentUser.role === UserRole.MASTER;

  const menuItems = [
    { id: 'dashboard', label: isAdmin ? 'Início' : 'Resumo', icon: LayoutDashboard },
    { id: 'services', label: 'Serviços', icon: ClipboardList },
    { id: 'trackers', label: 'Rastreadores', icon: Radio },
    { id: 'reimbursements', label: 'Reembolsos', icon: Receipt },
    { id: 'users', label: 'Usuários', icon: Users, restricted: [UserRole.TECHNICIAN, UserRole.ADMIN] },
    { id: 'profile', label: 'Perfil', icon: UserCircle },
  ];

  const roleLabel =
    currentUser.role === UserRole.MASTER
      ? 'Master'
      : currentUser.role === UserRole.ADMIN
      ? 'Administrador'
      : 'Técnico';

  return (
    <>
      {/* Overlay Escuro para Mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 md:hidden transition-opacity duration-200"
          onClick={onClose}
        />
      )}

      {/* Sidebar Clean Dark */}
      <aside
        className={`
          fixed md:relative inset-y-0 left-0 z-50 w-72 md:w-60 bg-[#0B0E14] border-r border-white/[0.06]
          flex flex-col h-full print:hidden shadow-2xl md:shadow-none
          transform transition-transform duration-200 ease-out overflow-hidden select-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Botão fechar apenas no mobile */}
        <div className="md:hidden absolute top-4 right-4 z-50">
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/[0.05] border border-white/[0.08] rounded-xl text-slate-400 hover:text-white active:scale-95 transition-colors cursor-pointer"
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Perfil do Usuário Logado */}
        <div className="px-5 pt-6 pb-5 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            title="Gerenciar foto e perfil"
            className="w-full flex items-center gap-3.5 text-left group cursor-pointer outline-none"
          >
            <div className="w-11 h-11 rounded-full bg-[#151A24] border border-white/[0.12] overflow-hidden flex items-center justify-center shrink-0 group-hover:border-white/30 transition-colors">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm font-semibold text-slate-200">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                className="text-sm font-semibold text-white leading-tight truncate group-hover:text-sky-300 transition-colors"
                title={currentUser.name}
              >
                {formatDisplayName(currentUser.name)}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{roleLabel}</p>
            </div>
          </button>
        </div>

        {/* Navegação */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            if (item.restricted && item.restricted.includes(currentUser.role)) return null;

            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 text-left cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white/[0.09] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] font-medium'
                }`}
              >
                <Icon
                  size={17}
                  className={`shrink-0 transition-colors ${isActive ? 'text-sky-400' : 'text-slate-500'}`}
                />
                <span className="text-[13.5px]">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Rodapé */}
        <div className="p-3 border-t border-white/[0.06]">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/[0.08] rounded-xl transition-colors font-medium text-[13px] cursor-pointer whitespace-nowrap"
          >
            <LogOut size={15} />
            <span>Sair do sistema</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
