
export enum UserRole {
  MASTER = 'MASTER',
  ADMIN = 'ADMIN',
  TECHNICIAN = 'TECHNICIAN'
}

export enum ServiceStatus {
  REALIZADO = 'REALIZADO',
  IMPRODUTIVO = 'IMPRODUTIVO',
  CANCELADO = 'CANCELADO'
}

export enum CancelledBy {
  CLIENTE = 'CLIENTE',
  TECNICO = 'TÉCNICO',
  CENTRAL = 'CENTRAL'
}

export enum ServiceType {
  INSTALACAO = 'Instalação',
  RETIRADA = 'Retirada',
  MANUTENCAO = 'Manutenção'
}

export enum ServiceCategory {
  RASTREADOR = 'Rastreador',
  CAMERA = 'Câmera',
  TELEMETRIA = 'Telemetria',
  RFID = 'RFID',
  IBUTTON = 'iButton'
}

export enum Company {
  AIROCLUBE = 'Airoclube',
  AIROTRACKER = 'Airotracker',
  CARTRAC = 'Cartrac'
}

export enum ReimbursementType {
  COMBUSTIVEL = 'Combustível',
  PEDAGIO = 'Pedágio',
  ESTACIONAMENTO = 'Estacionamento',
  ALIMENTACAO = 'Alimentação',
  MATERIAL = 'Material/Peças',
  MANUTENCAO_VEICULO = 'Manutenção do Veículo',
  OUTROS = 'Outros'
}

export enum ReimbursementStatus {
  PENDENTE = 'PENDENTE',
  APROVADO = 'APROVADO',
  REJEITADO = 'REJEITADO',
  AGUARDANDO_CONFIRMACAO = 'AGUARDANDO CONFIRMAÇÃO',
  PAGO = 'PAGO'
}

export enum TrackerStatus {
  DISPONIVEL = 'DISPONÍVEL',
  INSTALADO = 'INSTALADO',
  DEFEITO = 'DEFEITO',
  DEVOLUCAO = 'AGUARDANDO DEVOLUÇÃO',
  EM_CONFERENCIA = 'AGUARDANDO CONFIRMAÇÃO',
  DEVOLVIDO = 'DEVOLVIDO À CENTRAL'
}

export interface User {
  id: string;
  name: string;
  phone: string;
  password?: string;
  role: UserRole;
  isActive: boolean;
  avatar?: string;
}

export interface Service {
  id: string;
  date: string;
  customerName: string;
  neighborhood: string;
  type: ServiceType;
  serviceCategory?: ServiceCategory;
  company: Company;
  vehicle: string;
  plate: string;
  value: number;
  status: ServiceStatus;
  technicianId: string;
  technicianName: string;
  cancellationReason?: string;
  cancelledBy?: CancelledBy;
  improductiveReason?: string;
  imei?: string; // Equipamento instalado (novo)
  
  // Novos campos para controle de retirada
  hasExchange?: boolean; // Se houve troca na manutenção
  removedImei?: string;
  removedModel?: string;
  removedCompany?: Company;
}

export interface Reimbursement {
  id: string;
  date: string;
  type: ReimbursementType;
  description: string;
  value: number;
  receiptUrl?: string; // Base64 ou URL
  status: ReimbursementStatus;
  technicianId: string;
  technicianName: string;
}

export interface Tracker {
  id: string;
  date: string; // Data de entrada no estoque
  model: string;
  imei: string;
  company: Company; // Empresa do equipamento
  status: TrackerStatus;
  technicianId: string; // Quem está com o equipamento
  technicianName: string;
  installationDate?: string; // Data em que foi instalado
}

export interface AppNotification {
  id: string;
  createdAt: string;
  recipientId: string; // Técnico que recebe a msg
  authorName: string; // Quem fez a alteração
  title: string;
  message: string;
  isRead: boolean;
  relatedEntityId?: string; // ID do serviço/rastreador opcional
}
