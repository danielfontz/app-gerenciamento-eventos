export type StatusEvento =
  | 'PLANEJADO'
  | 'CONFIRMADO'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export type StatusInscricao = 'ATIVA' | 'PENDENTE' | 'CANCELADA';

export type NivelAcesso = 'ADMIN' | 'USER';

export interface ApiKeySession {
  id?: number;
  proprietario: string;
  chave: string;
  nivelAcesso: NivelAcesso | string;
  ativa?: boolean;
  criadaEm?: string;
}

export interface IdRef {
  id: number;
}

export interface Local {
  id: number;
  nome: string;
  endereco: string;
  cidade: string;
}

export interface Palestrante {
  id: number;
  nome: string;
  email: string;
  especialidade?: string | null;
}

export interface Participante {
  id: number;
  nome: string;
  email: string;
  telefone?: string | null;
}

export interface Evento {
  id: number;
  apiVersion?: string;
  titulo: string;
  data: string;
  status: StatusEvento;
  local?: Local | null;
  palestrantes?: Palestrante[];
  totalPalestrantes?: number;
  totalInscricoes?: number;
  resumo?: string;
}

export interface Inscricao {
  id: number;
  dataInscricao: string;
  status: StatusInscricao | string;
  evento?: Evento | null;
  participante?: Participante | null;
}

export interface PageInfo {
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedResult<T> {
  items: T[];
  page: PageInfo;
}
