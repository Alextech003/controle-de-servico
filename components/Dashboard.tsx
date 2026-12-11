
import React, { useState, useMemo } from 'react';
import {
  Truck, CheckCircle2, DollarSign, XCircle,
  ChevronLeft, ChevronRight, TrendingUp, FileText, Radio, Wallet,
  ClipboardList, Receipt, UserCircle, ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer, PieChart as RePieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  AreaChart, Area
} from 'recharts';
import {
  Service, ServiceStatus, User, UserRole, Company, ServiceType, ServiceCategory,
  CancelledBy, Tracker, TrackerStatus, Reimbursement, ReimbursementStatus, ReimbursementType
} from '../types';

interface DashboardProps {
  services: Service[];
  currentUser: User;
  users: User[];
  viewingTechnicianId: string | null;
  onViewTechnician: (id: string) => void;
  trackers?: Tracker[];
  reimbursements?: Reimbursement[];
  onNavigateTab?: (tab: 'dashboard' | 'services' | 'reimbursements' | 'users' | 'profile' | 'trackers') => void;
  isMobileSummaryDetail?: boolean;
  onOpenMobileSummaryDetail?: () => void;
  onCloseMobileSummaryDetail?: () => void;
}

const formatDisplayName = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

const COMPANY_LABELS: Record<Company, string> = {
  [Company.AIROTRACKER]: 'AiroTracker',
  [Company.AIROCLUBE]: 'AiroClube',
  [Company.CARTRAC]: 'Cartrac',
};

const OPERATION_LABELS: Record<ServiceType, string> = {
  [ServiceType.INSTALACAO]: 'Instalação',
  [ServiceType.MANUTENCAO]: 'Manutenção',
  [ServiceType.RETIRADA]: 'Retirada',
};

const Dashboard: React.FC<DashboardProps> = ({
  services,
  currentUser,
  users,
  onViewTechnician,
  trackers = [],
  reimbursements = [],
  onNavigateTab,
  isMobileSummaryDetail = false,
  onOpenMobileSummaryDetail,
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [chartMode, setChartMode] = useState<'operation' | 'daily'>('operation');

  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrevMonth = () => {
    setSelectedMonth((prev) => {
      const newMonth = prev - 1;
      if (newMonth < 0) {
        setSelectedYear((y) => y - 1);
        return 11;
      }
      return newMonth;
    });
  };

  const handleNextMonth = () => {
    setSelectedMonth((prev) => {
      const newMonth = prev + 1;
      if (newMonth > 11) {
        setSelectedYear((y) => y + 1);
        return 0;
      }
      return newMonth;
    });
  };

  const isAdmin = currentUser.role === UserRole.MASTER || currentUser.role === UserRole.ADMIN;
  const isIndividualSummary = !isAdmin;

  const filteredServices = useMemo(() => {
    return services.filter(s => {
      const sDate = new Date(s.date + 'T12:00:00');
      return sDate.getMonth() === selectedMonth && sDate.getFullYear() === selectedYear;
    });
  }, [services, selectedMonth, selectedYear]);

  const stats = useMemo(() => {
    const total = filteredServices.length;
    const realized = filteredServices.filter(s => s.status === ServiceStatus.REALIZADO).length;
    const improductive = filteredServices.filter(s => s.status === ServiceStatus.IMPRODUTIVO).length;
    const cancelled = filteredServices.filter(s => s.status === ServiceStatus.CANCELADO).length;

    const grossRevenue = filteredServices
      .filter(s => s.status === ServiceStatus.REALIZADO || s.status === ServiceStatus.IMPRODUTIVO)
      .reduce((acc, s) => acc + s.value, 0);

    const techPenalties = filteredServices
      .filter(s => s.status === ServiceStatus.CANCELADO && s.cancelledBy === CancelledBy.TECNICO)
      .length * 50;

    const completionRate = total > 0 ? Math.round(((realized + improductive) / total) * 100) : 0;
    const cancelRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;

    const myTrackers = isAdmin
      ? trackers
      : trackers.filter(t => t.technicianId === currentUser.id);

    const availableTrackers = myTrackers.filter(t => t.status === TrackerStatus.DISPONIVEL).length;

    const byCompany = {
      [Company.AIROCLUBE]: myTrackers.filter(t => t.status === TrackerStatus.DISPONIVEL && t.company === Company.AIROCLUBE).length,
      [Company.AIROTRACKER]: myTrackers.filter(t => t.status === TrackerStatus.DISPONIVEL && t.company === Company.AIROTRACKER).length,
      [Company.CARTRAC]: myTrackers.filter(t => t.status === TrackerStatus.DISPONIVEL && t.company === Company.CARTRAC).length,
    };

    const myReimbursements = isAdmin
      ? reimbursements
      : reimbursements.filter(r => r.technicianId === currentUser.id);

    const pendingReimbursementValue = myReimbursements
      .filter(r => {
        const rDate = new Date(r.date + 'T12:00:00');
        const isCurrentMonth = rDate.getMonth() === selectedMonth && rDate.getFullYear() === selectedYear;
        const isPending =
          r.status === ReimbursementStatus.PENDENTE ||
          r.status === ReimbursementStatus.AGUARDANDO_CONFIRMACAO ||
          r.status === ReimbursementStatus.APROVADO;
        return isCurrentMonth && isPending;
      })
      .reduce((acc, r) => {
        const val = r.type === ReimbursementType.MANUTENCAO_VEICULO ? r.value / 2 : r.value;
        return acc + val;
      }, 0);

    return {
      total,
      realized,
      improductive,
      cancelled,
      techPenalties,
      completionRate,
      cancelRate,
      revenue: grossRevenue - techPenalties,
      availableTrackers,
      byCompany,
      pendingReimbursementValue,
    };
  }, [filteredServices, trackers, currentUser, reimbursements, selectedMonth, selectedYear, isAdmin]);

  const COLORS = {
    [Company.AIROTRACKER]: '#F97316',
    [Company.AIROCLUBE]: '#38BDF8',
    [Company.CARTRAC]: '#818CF8',
    [ServiceType.INSTALACAO]: '#10B981',
    [ServiceType.MANUTENCAO]: '#F59E0B',
    [ServiceType.RETIRADA]: '#F43F5E',
  };

  const companyData = useMemo(() => {
    return Object.values(Company).map((comp) => {
      const value = filteredServices.filter(s => s.company === comp).length;
      const percent = stats.total > 0 ? Math.round((value / stats.total) * 100) : 0;
      return {
        key: comp,
        name: COMPANY_LABELS[comp],
        value,
        percent,
        color: COLORS[comp],
      };
    });
  }, [filteredServices, stats.total]);

  const CATEGORY_COLORS: Record<ServiceCategory, string> = {
    [ServiceCategory.RASTREADOR]: '#38BDF8',
    [ServiceCategory.CAMERA]: '#A78BFA',
    [ServiceCategory.TELEMETRIA]: '#2DD4BF',
    [ServiceCategory.RFID]: '#818CF8',
    [ServiceCategory.IBUTTON]: '#FB923C',
  };

  const realizedServices = useMemo(
    () => filteredServices.filter(s => s.status === ServiceStatus.REALIZADO),
    [filteredServices]
  );

  const categoryData = useMemo(() => {
    const totalRealized = realizedServices.length;
    return Object.values(ServiceCategory).map((category) => {
      const value = realizedServices.filter(
        s => (s.serviceCategory || ServiceCategory.RASTREADOR) === category
      ).length;
      const percent = totalRealized > 0 ? Math.round((value / totalRealized) * 100) : 0;
      return {
        key: category,
        name: category,
        value,
        percent,
        color: CATEGORY_COLORS[category],
      };
    });
  }, [realizedServices]);

  const operationData = useMemo(() => {
    return Object.values(ServiceType).map((type) => {
      const value = filteredServices.filter(s => s.type === type).length;
      const percent = stats.total > 0 ? Math.round((value / stats.total) * 100) : 0;
      return {
        key: type,
        name: OPERATION_LABELS[type],
        value,
        percent,
        color: COLORS[type],
      };
    });
  }, [filteredServices, stats.total]);

  const dailyTrendData = useMemo(() => {
    const map = new Map<string, { dayNum: number; label: string; total: number; revenue: number }>();
    filteredServices.forEach((s) => {
      const d = new Date(s.date + 'T12:00:00');
      const dayNum = d.getDate();
      const label = `${String(dayNum).padStart(2, '0')}/${String(selectedMonth + 1).padStart(2, '0')}`;
      const existing = map.get(label) || { dayNum, label, total: 0, revenue: 0 };
      existing.total += 1;
      if (s.status === ServiceStatus.REALIZADO || s.status === ServiceStatus.IMPRODUTIVO) {
        existing.revenue += s.value;
      } else if (s.status === ServiceStatus.CANCELADO && s.cancelledBy === CancelledBy.TECNICO) {
        existing.revenue -= 50;
      }
      map.set(label, existing);
    });
    return Array.from(map.values()).sort((a, b) => a.dayNum - b.dayNum);
  }, [filteredServices, selectedMonth]);

  const technicianBreakdown = useMemo(() => {
    if (!isAdmin) return [];
    const techUsers = users.filter(u => u.role === UserRole.TECHNICIAN);
    const byTechId = new Map<string, {
      id: string;
      name: string;
      avatar?: string;
      total: number;
      realized: number;
      improductive: number;
      cancelled: number;
      revenue: number;
    }>();

    techUsers.forEach(u => {
      byTechId.set(u.id, {
        id: u.id,
        name: formatDisplayName(u.name),
        avatar: u.avatar,
        total: 0,
        realized: 0,
        improductive: 0,
        cancelled: 0,
        revenue: 0,
      });
    });

    filteredServices.forEach(s => {
      const existing = byTechId.get(s.technicianId) || {
        id: s.technicianId,
        name: formatDisplayName(s.technicianName || 'Técnico'),
        avatar: undefined,
        total: 0,
        realized: 0,
        improductive: 0,
        cancelled: 0,
        revenue: 0,
      };
      existing.total += 1;
      if (s.status === ServiceStatus.REALIZADO) {
        existing.realized += 1;
        existing.revenue += s.value;
      } else if (s.status === ServiceStatus.IMPRODUTIVO) {
        existing.improductive += 1;
        existing.revenue += s.value;
      } else if (s.status === ServiceStatus.CANCELADO) {
        existing.cancelled += 1;
        if (s.cancelledBy === CancelledBy.TECNICO) {
          existing.revenue -= 50;
        }
      }
      byTechId.set(s.technicianId, existing);
    });

    return Array.from(byTechId.values()).sort((a, b) => b.total - a.total || b.revenue - a.revenue);
  }, [isAdmin, users, filteredServices]);

  const maxTechTotal = useMemo(
    () => Math.max(1, ...technicianBreakdown.map(t => t.total)),
    [technicianBreakdown]
  );

  const handleExportPDF = () => {
    window.print();
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const title = item.payload?.name || label || item.name;
      const val = item.value;
      const revenue = item.payload?.revenue;
      const percent = item.payload?.percent;
      return (
        <div className="bg-[#151A25] border border-white/[0.12] px-3.5 py-2.5 rounded-xl shadow-xl text-white">
          <p className="text-xs font-medium text-slate-400">{title}</p>
          <p className="text-sm font-semibold text-white mt-0.5 tabular-nums">
            {val} {val === 1 ? 'serviço' : 'serviços'}
            {typeof percent === 'number' && (
              <span className="text-xs font-medium text-slate-400 ml-1.5">({percent}%)</span>
            )}
          </p>
          {typeof revenue === 'number' && (
            <p className="text-xs text-sky-400 font-medium mt-0.5 tabular-nums">
              R$ {revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  const formatCurrency = (val: number) =>
    val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const MobileMetricRow = ({
    title,
    value,
    prefix = '',
    subtitle,
    icon: Icon,
    accentClass,
    highlight = false,
  }: any) => (
    <div
      className={`p-4 rounded-2xl border flex items-center justify-between ${
        highlight
          ? 'bg-gradient-to-br from-[#131B29] to-[#0E131D] border-sky-500/25'
          : 'bg-[#10141D] border-white/[0.07]'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{title}</p>
        <p className="text-xl font-semibold text-white mt-1 tabular-nums whitespace-nowrap">
          {prefix && <span className="text-sm font-medium text-slate-400 mr-1">{prefix}</span>}
          {value}
        </p>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}>
        <Icon size={18} />
      </div>
    </div>
  );

  const subtitleText = isAdmin
    ? 'Visão geral · Todos os técnicos'
    : `Operador · ${formatDisplayName(currentUser.name)}`;

  return (
    <div
      className={`p-4 md:p-7 lg:p-8 max-w-[1520px] mx-auto print:p-0 ${
        !isMobileSummaryDetail
          ? 'min-h-[calc(100vh-5rem)] supports-[height:100dvh]:min-h-[calc(100dvh-5rem)] md:min-h-0 flex flex-col md:block md:space-y-7'
          : 'space-y-6 md:space-y-7'
      }`}
    >

      {/* ======================================================== */}
      {/* CENÁRIO 1: TELA INICIAL MOBILE (PREENCHE 100% DA TELA)   */}
      {/* ======================================================== */}
      {!isMobileSummaryDetail && (
        <div className="md:hidden flex-1 flex flex-col gap-3.5 pb-[env(safe-area-inset-bottom)] print:hidden">
          <div className="flex items-center justify-between px-0.5 shrink-0">
            <div>
              <h1 className="text-xl font-semibold text-white tracking-tight">Início</h1>
              <p className="text-xs text-slate-400 mt-0.5">{subtitleText}</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#11151F] border border-white/[0.09] text-slate-200 rounded-xl text-xs font-medium active:scale-95 transition-transform"
              >
                <FileText size={14} className="text-slate-400" />
                <span>PDF</span>
              </button>
            )}
          </div>

          <div className="flex-1 grid grid-cols-2 grid-rows-[1fr_0.82fr_1fr] gap-3.5 w-full min-h-[390px]">
            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('services')}
              className="h-full min-h-[120px] p-4 sm:p-5 rounded-2xl bg-[#10141D] border border-white/[0.07] hover:border-sky-400/30 text-left active:scale-[0.98] transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/12 text-sky-400 flex items-center justify-center">
                  <ClipboardList size={21} />
                </div>
                <span className="text-2xl font-semibold text-white tabular-nums">{stats.total}</span>
              </div>
              <div>
                <span className="text-[15px] font-semibold text-white block">Serviços</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Controle de O.S.</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('reimbursements')}
              className="h-full min-h-[120px] p-4 sm:p-5 rounded-2xl bg-[#10141D] border border-white/[0.07] hover:border-amber-400/30 text-left active:scale-[0.98] transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/12 text-amber-400 flex items-center justify-center">
                  <Receipt size={21} />
                </div>
                <span className="text-sm font-semibold text-amber-400 tabular-nums">
                  R$ {formatCurrency(stats.pendingReimbursementValue)}
                </span>
              </div>
              <div>
                <span className="text-[15px] font-semibold text-white block">Reembolsos</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Notas e despesas</span>
              </div>
            </button>

            <div className="col-span-2 h-full">
              <button
                type="button"
                onClick={() => onOpenMobileSummaryDetail && onOpenMobileSummaryDetail()}
                className="w-full h-full min-h-[118px] p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#141D2D] to-[#0F141F] border border-sky-500/30 text-left active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3 w-full">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
                      <TrendingUp size={21} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[15px] font-semibold text-white block truncate">Resumo do mês</span>
                      <span className="text-xs text-slate-400 block truncate">Toque para ver indicadores</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-lg font-semibold text-white block tabular-nums whitespace-nowrap">
                      R$ {formatCurrency(stats.revenue)}
                    </span>
                    <span className="text-[11px] text-emerald-400 font-medium">Líquido</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 mt-3 border-t border-white/[0.07] w-full">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Realizados</span>
                    <span className="text-sm font-semibold text-emerald-400 tabular-nums">{stats.realized}</span>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 block">Cancelados</span>
                    <span className="text-sm font-semibold text-rose-400 tabular-nums">{stats.cancelled}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Aproveit.</span>
                    <span className="text-sm font-semibold text-sky-300 tabular-nums">{stats.completionRate}%</span>
                  </div>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('trackers')}
              className="h-full min-h-[120px] p-4 sm:p-5 rounded-2xl bg-[#10141D] border border-white/[0.07] hover:border-indigo-400/30 text-left active:scale-[0.98] transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/12 text-indigo-400 flex items-center justify-center">
                  <Radio size={21} />
                </div>
                <span className="text-2xl font-semibold text-white tabular-nums">{stats.availableTrackers}</span>
              </div>
              <div>
                <span className="text-[15px] font-semibold text-white block">Rastreadores</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Estoque e seriais</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab && onNavigateTab('profile')}
              className="h-full min-h-[120px] p-4 sm:p-5 rounded-2xl bg-[#10141D] border border-white/[0.07] hover:border-emerald-400/30 text-left active:scale-[0.98] transition-all flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/12 text-emerald-400 flex items-center justify-center">
                  <UserCircle size={21} />
                </div>
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-white/[0.12]"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-slate-200">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <span className="text-[15px] font-semibold text-white block">Perfil</span>
                <span className="text-xs text-slate-400 mt-0.5 block">Conta e chave Pix</span>
              </div>
            </button>
          </div>

          <div className="shrink-0 flex items-center justify-between bg-[#10141D] p-2.5 rounded-2xl border border-white/[0.07] min-h-[56px]">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/[0.06] active:scale-95 rounded-xl transition-colors text-slate-300"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm font-semibold text-white tabular-nums">
              {months[selectedMonth]} {selectedYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/[0.06] active:scale-95 rounded-xl transition-colors text-slate-300"
              aria-label="Próximo mês"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CENÁRIO 2: PÁGINA DEDICADA DE RESUMO (EXCLUSIVA MOBILE)   */}
      {/* ======================================================== */}
      {isMobileSummaryDetail && (
        <div className="md:hidden space-y-4 print:hidden">
          <div className="flex items-center justify-between px-0.5">
            <div>
              <h1 className="text-xl font-semibold text-white tracking-tight">Resumo</h1>
              <p className="text-xs text-slate-400 mt-0.5">{subtitleText}</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#11151F] border border-white/[0.09] text-slate-200 rounded-xl text-xs font-medium active:scale-95 transition-transform"
              >
                <FileText size={14} className="text-slate-400" />
                <span>PDF</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between bg-[#10141D] p-2 rounded-2xl border border-white/[0.07]">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 hover:bg-white/[0.06] active:scale-95 rounded-xl transition-colors text-slate-300"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={19} />
            </button>
            <span className="text-sm font-semibold text-white tabular-nums">
              {months[selectedMonth]} {selectedYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 hover:bg-white/[0.06] active:scale-95 rounded-xl transition-colors text-slate-300"
              aria-label="Próximo mês"
            >
              <ChevronRight size={19} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-1">
            <MobileMetricRow
              title="Total de serviços"
              value={stats.total}
              subtitle={`${months[selectedMonth]} de ${selectedYear}`}
              icon={Truck}
              accentClass="bg-indigo-500/12 text-indigo-400"
            />
            <MobileMetricRow
              title="Realizados"
              value={stats.realized}
              subtitle={
                stats.improductive > 0
                  ? `${stats.completionRate}% concluído · +${stats.improductive} improd.`
                  : `${stats.completionRate}% de conclusão`
              }
              icon={CheckCircle2}
              accentClass="bg-emerald-500/12 text-emerald-400"
            />
            <MobileMetricRow
              title="Reembolso a receber"
              value={formatCurrency(stats.pendingReimbursementValue)}
              prefix="R$"
              subtitle="Pendente no período"
              icon={Wallet}
              accentClass="bg-amber-500/12 text-amber-400"
            />
            <MobileMetricRow
              title="Cancelados"
              value={stats.cancelled}
              subtitle={`${stats.cancelRate}% do total`}
              icon={XCircle}
              accentClass="bg-rose-500/12 text-rose-400"
            />
            <MobileMetricRow
              title="Faturamento líquido"
              value={formatCurrency(stats.revenue)}
              prefix="R$"
              subtitle={
                stats.techPenalties > 0
                  ? `Inclui desconto de R$ ${formatCurrency(stats.techPenalties)}`
                  : 'Valor líquido do período'
              }
              icon={DollarSign}
              accentClass="bg-sky-500/15 text-sky-400"
              highlight
            />
          </div>

          {/* Gráfico-resumo por tipo de serviço realizado (Mobile) */}
          <div className="bg-[#10141D] border border-white/[0.07] rounded-2xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white tracking-tight">
                  Tipo de serviço realizado
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Equipamentos atendidos em {months[selectedMonth]}
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-400 tabular-nums whitespace-nowrap">
                {stats.realized} {stats.realized === 1 ? 'realizado' : 'realizados'}
              </span>
            </div>

            {stats.realized === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Nenhum serviço realizado neste mês.
              </p>
            ) : (
              <>
                <div className="h-2.5 w-full rounded-full bg-white/[0.05] overflow-hidden flex gap-0.5">
                  {categoryData
                    .filter((item) => item.value > 0)
                    .map((item) => (
                      <div
                        key={item.key}
                        className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                        style={{ width: `${Math.max(item.percent, 3)}%`, backgroundColor: item.color }}
                        title={`${item.name}: ${item.value} (${item.percent}%)`}
                      />
                    ))}
                </div>

                <div className="space-y-3">
                  {categoryData.map((item) => (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-medium text-slate-200 truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2.5 tabular-nums shrink-0">
                          <span className="font-semibold text-white">{item.value}</span>
                          <span className="text-slate-500 w-9 text-right">{item.percent}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-white/[0.05] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DESKTOP — VISUAL MODERNO E CLEAN                         */}
      {/* ======================================================== */}
      <div className="hidden md:block space-y-6 print:block">

        {/* Cabeçalho limpo sem caixa pesada */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-white/[0.06]">
          <div>
            <h1 className="text-2xl lg:text-[28px] font-semibold text-white tracking-tight leading-tight">
              {isIndividualSummary ? 'Resumo Operacional' : 'Início'}
            </h1>
            <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
              <span>{isAdmin ? 'Resumo geral da equipe' : formatDisplayName(currentUser.name)}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-300 font-medium">{months[selectedMonth]} {selectedYear}</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Seletor de Mês Clean */}
            <div className="inline-flex items-center bg-[#10141D] border border-white/[0.08] rounded-xl p-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
                title="Mês anterior"
                aria-label="Mês anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-3.5 text-[13px] font-semibold text-slate-100 min-w-[136px] text-center whitespace-nowrap tabular-nums">
                {months[selectedMonth]} {selectedYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
                title="Próximo mês"
                aria-label="Próximo mês"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={handleExportPDF}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-200 text-slate-950 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText size={15} />
                <span>Exportar relatório</span>
              </button>
            )}
          </div>
        </div>

        {/* Grade de 5 KPIs Clean — Números nunca quebram linha */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* 1. Total de serviços */}
          <div className="bg-[#10141D] border border-white/[0.07] hover:border-white/[0.13] rounded-2xl p-5 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">Total de serviços</span>
              <span className="w-7 h-7 rounded-lg bg-indigo-500/12 text-indigo-400 flex items-center justify-center shrink-0">
                <Truck size={15} />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl xl:text-[26px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {stats.improductive > 0
                  ? `${stats.improductive} improdutivo${stats.improductive > 1 ? 's' : ''}`
                  : 'Ordens no período'}
              </p>
            </div>
          </div>

          {/* 2. Realizados */}
          <div className="bg-[#10141D] border border-white/[0.07] hover:border-white/[0.13] rounded-2xl p-5 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">Realizados</span>
              <span className="w-7 h-7 rounded-lg bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 size={15} />
              </span>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <p className="text-2xl xl:text-[26px] font-semibold text-white tracking-tight tabular-nums leading-none">
                  {stats.realized}
                </p>
                {stats.improductive > 0 && (
                  <span className="text-xs font-medium text-amber-400 tabular-nums">
                    +{stats.improductive} improd.
                  </span>
                )}
              </div>
              <p className="text-xs text-emerald-400/90 mt-2 tabular-nums">
                {stats.completionRate}% de aproveitamento
              </p>
            </div>
          </div>

          {/* 3. Reembolso a receber */}
          <div className="bg-[#10141D] border border-white/[0.07] hover:border-white/[0.13] rounded-2xl p-5 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">Reembolso a receber</span>
              <span className="w-7 h-7 rounded-lg bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
                <Wallet size={15} />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl xl:text-[26px] font-semibold text-white tracking-tight tabular-nums leading-none whitespace-nowrap">
                <span className="text-sm font-medium text-slate-400 mr-1">R$</span>
                {formatCurrency(stats.pendingReimbursementValue)}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Pendente no mês
              </p>
            </div>
          </div>

          {/* 4. Cancelados */}
          <div className="bg-[#10141D] border border-white/[0.07] hover:border-white/[0.13] rounded-2xl p-5 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">Cancelados</span>
              <span className="w-7 h-7 rounded-lg bg-rose-500/12 text-rose-400 flex items-center justify-center shrink-0">
                <XCircle size={15} />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl xl:text-[26px] font-semibold text-white tracking-tight tabular-nums leading-none">
                {stats.cancelled}
              </p>
              <p className="text-xs text-slate-500 mt-2 tabular-nums">
                {stats.cancelRate}% do total
              </p>
            </div>
          </div>

          {/* 5. Faturamento líquido (Destaque focal limpo) */}
          <div className="bg-gradient-to-br from-[#131C2B] to-[#0F141F] border border-sky-500/25 hover:border-sky-400/40 rounded-2xl p-5 transition-colors flex flex-col justify-between col-span-2 lg:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-sky-300">Faturamento líquido</span>
              <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
                <DollarSign size={15} />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl xl:text-[26px] font-semibold text-white tracking-tight tabular-nums leading-none whitespace-nowrap">
                <span className="text-sm font-medium text-sky-400/80 mr-1">R$</span>
                {formatCurrency(stats.revenue)}
              </p>
              <p className="text-xs text-slate-400 mt-2 tabular-nums">
                {stats.techPenalties > 0
                  ? `Após R$ ${formatCurrency(stats.techPenalties)} de desconto`
                  : 'Receita líquida do mês'}
              </p>
            </div>
          </div>
        </div>

        {/* Linha principal de gráficos modernos (12 colunas: 5 + 7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

          {/* Gráfico 1: Participação por Empresa (Anel moderno + total central + barras proporcionais) */}
          <div className="lg:col-span-5 bg-[#10141D] border border-white/[0.07] rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-white tracking-tight">
                  Participação por empresa
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Distribuição das ordens no período
                </p>
              </div>
              <span className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap">
                {stats.total} OS
              </span>
            </div>

            {stats.total === 0 ? (
              <div className="flex-1 flex items-center justify-center py-14 text-sm text-slate-500">
                Nenhum serviço registrado neste mês.
              </div>
            ) : (
              <>
                <div className="relative h-[220px] w-full my-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={companyData}
                        innerRadius={66}
                        outerRadius={86}
                        paddingAngle={4}
                        cornerRadius={6}
                        dataKey="value"
                        stroke="none"
                      >
                        {companyData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </RePieChart>
                  </ResponsiveContainer>

                  {/* Total central dentro do anel */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-semibold text-white tracking-tight tabular-nums leading-none">
                      {stats.total}
                    </span>
                    <span className="text-xs text-slate-400 mt-1">serviços</span>
                  </div>
                </div>

                {/* Legenda limpa com barras proporcionais (sem caixas aninhadas) */}
                <div className="space-y-3 pt-4 border-t border-white/[0.06]">
                  {companyData.map((comp) => (
                    <div key={comp.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: comp.color }}
                          />
                          <span className="font-medium text-slate-200 truncate">{comp.name}</span>
                        </div>
                        <div className="flex items-center gap-2.5 tabular-nums shrink-0">
                          <span className="font-semibold text-white">{comp.value}</span>
                          <span className="text-slate-500 w-9 text-right">{comp.percent}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-white/[0.05] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${comp.percent}%`, backgroundColor: comp.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Gráfico 2: Produção por Tipo / Evolução Diária */}
          <div className="lg:col-span-7 bg-[#10141D] border border-white/[0.07] rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[15px] font-semibold text-white tracking-tight">
                  {chartMode === 'operation' ? 'Produção por tipo de operação' : 'Evolução diária no mês'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {chartMode === 'operation'
                    ? 'Volume de execuções por categoria de serviço'
                    : 'Ritmo de serviços registrados por dia'}
                </p>
              </div>

              {/* Controle segmentado interativo */}
              <div className="inline-flex items-center p-1 bg-[#0A0D13] border border-white/[0.07] rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setChartMode('operation')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    chartMode === 'operation'
                      ? 'bg-white/[0.1] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Por operação
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('daily')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    chartMode === 'daily'
                      ? 'bg-white/[0.1] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Evolução diária
                </button>
              </div>
            </div>

            {stats.total === 0 ? (
              <div className="flex-1 flex items-center justify-center py-14 text-sm text-slate-500">
                Nenhum serviço registrado neste mês.
              </div>
            ) : chartMode === 'operation' ? (
              <>
                {/* Gráfico de Barras Horizontais com Trilha */}
                <div className="h-[225px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={operationData}
                      layout="vertical"
                      margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
                      barCategoryGap="24%"
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        width={88}
                        tick={{ fontSize: 12, fill: '#CBD5E1', fontWeight: 500 }}
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                      <Bar
                        dataKey="value"
                        radius={[0, 8, 8, 0]}
                        barSize={26}
                        background={{ fill: 'rgba(255,255,255,0.035)', radius: 8 }}
                      >
                        {operationData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Resumo horizontal limpo separado por hairline */}
                <div className="grid grid-cols-3 divide-x divide-white/[0.06] pt-4 border-t border-white/[0.06]">
                  {operationData.map((op) => (
                    <div key={op.key} className="px-3 first:pl-0 last:pr-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: op.color }}
                        />
                        <span className="text-xs text-slate-400 truncate">{op.name}</span>
                      </div>
                      <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                        <span className="text-lg font-semibold text-white">{op.value}</span>
                        <span className="text-xs text-slate-500">{op.percent}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* Gráfico de Área suave para Evolução Diária */}
                <div className="h-[225px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={dailyTrendData}
                      margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dailyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        stroke="#38BDF8"
                        strokeWidth={2.2}
                        fill="url(#dailyAreaGrad)"
                        activeDot={{ r: 5, fill: '#38BDF8', stroke: '#10141D', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/[0.06] text-xs text-slate-400 tabular-nums">
                  <span>
                    {dailyTrendData.length} {dailyTrendData.length === 1 ? 'dia com registro' : 'dias com registro'}
                  </span>
                  <span>
                    Média de{' '}
                    <strong className="text-slate-200 font-semibold">
                      {dailyTrendData.length > 0 ? (stats.total / dailyTrendData.length).toFixed(1) : '0'}
                    </strong>{' '}
                    serviços/dia ativo
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Linha inferior: Produção por Técnico (Admin) + Estoque de Rastreadores */}
        <div className={`grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-12' : ''} gap-5 items-stretch`}>
          {isAdmin && (
            <div className="lg:col-span-7 bg-[#10141D] border border-white/[0.07] rounded-2xl p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-white tracking-tight">
                    Desempenho por técnico
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Clique em um técnico para abrir seus serviços
                  </p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {technicianBreakdown.length} {technicianBreakdown.length === 1 ? 'técnico' : 'técnicos'}
                </span>
              </div>

              {technicianBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">Nenhum técnico encontrado.</p>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {technicianBreakdown.map((tech) => {
                    const widthPct = Math.round((tech.total / maxTechTotal) * 100);
                    return (
                      <button
                        key={tech.id}
                        type="button"
                        onClick={() => onViewTechnician(tech.id)}
                        className="w-full py-3 first:pt-1 last:pb-1 flex items-center gap-3.5 text-left hover:bg-white/[0.03] -mx-2 px-2 rounded-xl transition-colors group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/[0.08] overflow-hidden flex items-center justify-center shrink-0 text-xs font-semibold text-slate-200">
                          {tech.avatar ? (
                            <img src={tech.avatar} alt={tech.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            tech.name.charAt(0).toUpperCase()
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-100 group-hover:text-sky-300 transition-colors truncate">
                              {tech.name}
                            </span>
                            <div className="flex items-center gap-3 shrink-0 tabular-nums">
                              <span className="text-xs text-slate-400">
                                {tech.total} OS
                              </span>
                              <span className="text-xs font-semibold text-white min-w-[82px] text-right">
                                R$ {formatCurrency(tech.revenue)}
                              </span>
                              <ArrowUpRight size={14} className="text-slate-600 group-hover:text-sky-400 transition-colors" />
                            </div>
                          </div>
                          <div className="h-1.5 w-full bg-white/[0.05] rounded-full overflow-hidden mt-2">
                            <div
                              className="h-full rounded-full bg-sky-400/80 transition-all duration-300"
                              style={{ width: `${tech.total > 0 ? Math.max(widthPct, 4) : 0}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Gráfico-resumo: Tipo de serviço realizado no mês */}
          <div className={`${isAdmin ? 'lg:col-span-5' : ''} bg-[#10141D] border border-white/[0.07] rounded-2xl p-6 flex flex-col justify-between`}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[15px] font-semibold text-white tracking-tight">
                  Tipo de serviço realizado
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Resumo por equipamento atendido no mês
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-400 tabular-nums whitespace-nowrap">
                {stats.realized} {stats.realized === 1 ? 'realizado' : 'realizados'}
              </span>
            </div>

            {stats.realized === 0 ? (
              <div className="flex-1 flex items-center justify-center py-12 text-sm text-slate-500">
                Nenhum serviço realizado neste mês.
              </div>
            ) : (
              <>
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                      barCategoryGap="22%"
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        width={84}
                        tick={{ fontSize: 12, fill: '#CBD5E1', fontWeight: 500 }}
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                      <Bar
                        dataKey="value"
                        radius={[0, 7, 7, 0]}
                        barSize={20}
                        background={{ fill: 'rgba(255,255,255,0.035)', radius: 7 }}
                      >
                        {categoryData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className={`grid grid-cols-2 ${isAdmin ? 'sm:grid-cols-3' : 'sm:grid-cols-5'} gap-x-4 gap-y-3 pt-4 mt-3 border-t border-white/[0.06]`}>
                  {categoryData.map((item) => (
                    <div key={item.key} className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs text-slate-400 truncate">{item.name}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                        <span className="text-base font-semibold text-white">{item.value}</span>
                        <span className="text-xs text-slate-500">{item.percent}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {onNavigateTab && (
              <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateTab('services')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <span>Ver lista de serviços</span>
                  <ArrowUpRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
