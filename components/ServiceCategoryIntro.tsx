import React, { useEffect, useState } from 'react';
import { Check, Layers, X } from 'lucide-react';
import { AppNotification, ServiceCategory, User, UserRole } from '../types';

export const SERVICE_CATEGORY_TUTORIAL_ID = 'tutorial_service_category_v1';

interface ServiceCategoryIntroProps {
  currentUser: User;
  notifications: AppNotification[];
  onAcknowledge: (tutorialId: string, title: string, message: string) => void;
}

const CATEGORY_PREVIEW = [
  {
    label: ServiceCategory.RASTREADOR,
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    note: 'Padrão'
  },
  {
    label: ServiceCategory.CAMERA,
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200'
  },
  {
    label: ServiceCategory.TELEMETRIA,
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200'
  },
  {
    label: ServiceCategory.RFID,
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200'
  },
  {
    label: ServiceCategory.IBUTTON,
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200'
  }
];

const ServiceCategoryIntro: React.FC<ServiceCategoryIntroProps> = ({
  currentUser,
  notifications,
  onAcknowledge
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (currentUser.role !== UserRole.TECHNICIAN) {
      setIsOpen(false);
      return;
    }

    const storageKey = `service_category_tutorial_seen_v1_${currentUser.id}`;
    const hasSeenLocally = localStorage.getItem(storageKey) === 'true';
    const hasSeenInDb = notifications.some(
      (n) =>
        n.recipientId === currentUser.id &&
        n.relatedEntityId === SERVICE_CATEGORY_TUTORIAL_ID
    );

    if (hasSeenLocally || hasSeenInDb) {
      if (!hasSeenLocally) {
        localStorage.setItem(storageKey, 'true');
      }
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(() => setIsOpen(true), 600);
    return () => clearTimeout(timer);
  }, [currentUser.id, currentUser.role, notifications]);

  const handleClose = () => {
    const storageKey = `service_category_tutorial_seen_v1_${currentUser.id}`;
    localStorage.setItem(storageKey, 'true');
    setIsOpen(false);
    onAcknowledge(
      SERVICE_CATEGORY_TUTORIAL_ID,
      'Novidade: Equipamento / Modalidade do Serviço',
      'Agora ao lançar um serviço você pode selecionar qual equipamento foi atendido (Rastreador, Câmera, Telemetria, RFID ou iButton). A opção escolhida aparece destacada na coluna Serviço ao lado do Veículo para a central identificar cada atendimento.'
    );
  };

  if (!isOpen) return null;

  const firstName = currentUser.name.trim().split(/\s+/)[0] || 'Técnico';

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#070B14]/85 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-category-tutorial-title"
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Cabeçalho */}
        <div className="bg-[#0B1120] px-6 py-6 sm:px-7 sm:py-7 text-left relative shrink-0 border-b border-white/10">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar aviso"
            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3 mb-3.5 pr-10">
            <div className="w-10 h-10 rounded-xl bg-[#00AEEF]/15 border border-[#00AEEF]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Layers size={20} />
            </div>
            <p className="text-xs font-medium text-sky-300 tracking-wide">
              Novidade no sistema · Aviso único
            </p>
          </div>

          <h2
            id="service-category-tutorial-title"
            className="text-xl sm:text-2xl font-bold text-white leading-snug tracking-tight text-balance"
          >
            Olá, {firstName}! Agora você informa o equipamento do serviço
          </h2>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Criamos uma nova opção no cadastro para que a central saiba exatamente qual tipo de serviço foi realizado em cada veículo.
          </p>
        </div>

        {/* Corpo com rolagem suave em telas menores */}
        <div className="p-6 sm:p-7 space-y-6 overflow-y-auto text-slate-700">
          {/* Para que serve */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-1.5">
              Para que serve essa mudança?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Além de escolher entre <strong className="font-semibold text-slate-800">Instalação</strong>,{' '}
              <strong className="font-semibold text-slate-800">Manutenção</strong> ou{' '}
              <strong className="font-semibold text-slate-800">Retirada</strong>, agora você seleciona qual equipamento foi atendido. Isso agiliza a conferência da central e evita dúvidas no fechamento.
            </p>
          </div>

          {/* Prévia visual das 5 opções exatamente como aparecem na tabela */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500 mb-3">
              Opções disponíveis no campo Equipamento / Modalidade do Serviço
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_PREVIEW.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded border ${item.badgeClass}`}
                >
                  <span>{item.label}</span>
                  {item.note && (
                    <span className="text-[9px] font-bold opacity-75 normal-case">
                      ({item.note})
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Passo a passo rápido */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Como preencher em 3 passos
            </h3>
            <ol className="space-y-3.5">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Abra a aba <strong className="font-semibold text-slate-900">Serviços</strong> e toque em{' '}
                  <strong className="font-semibold text-slate-900">Lançar Serviço</strong> normalmente.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Em <strong className="font-semibold text-slate-900">Equipamento / Modalidade do Serviço</strong>, toque na opção correspondente ao atendimento feito no veículo.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Salve o serviço. O equipamento escolhido ficará visível na coluna{' '}
                  <strong className="font-semibold text-slate-900">Serviço</strong>, logo ao lado do{' '}
                  <strong className="font-semibold text-slate-900">Veículo</strong>.
                </p>
              </li>
            </ol>
          </div>

          <p className="text-xs text-slate-500 border-t border-slate-100 pt-4 leading-relaxed">
            Os serviços lançados anteriormente continuam salvos normalmente e aparecem como <strong className="font-semibold text-slate-700">Rastreador</strong>. Este aviso aparece apenas uma vez.
          </p>
        </div>

        {/* Rodapé fixo com botão principal */}
        <div className="px-6 py-4 sm:px-7 sm:py-5 bg-slate-50 border-t border-slate-200/80 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="w-full min-h-[48px] py-3.5 px-5 bg-[#0B1120] hover:bg-[#16213A] active:scale-[0.99] text-white text-sm font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Check size={18} />
            <span>Entendi, não mostrar novamente</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServiceCategoryIntro;
