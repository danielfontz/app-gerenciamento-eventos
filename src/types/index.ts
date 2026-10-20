export type StatusEvento = 'AGENDADO' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO' | 'PLANEJADO' | 'ATIVO';

export interface Local {
  id?: number;
  nome?: string;
  endereco?: string;
  cidade?: string;
}

export interface Palestrante {
  id?: number;
  nome?: string;
  especialidade?: string;
  curriculo?: string;
  email?: string;
}

export interface Participante {
  id?: number;
  nome?: string;
  email?: string;
  telefone?: string;
}

export interface Evento {
  id?: number;
  titulo?: string; // Caso sua API use 'titulo'
  nome?: string;   // Caso sua API use 'nome'
  descricao?: string;
  data?: string;
  dataEvento?: string;
  status?: StatusEvento;
  local?: Local;
  palestrante?: Palestrante;
  palestrantes?: Palestrante[];
}

export interface Inscricao {
  id?: number;
  evento?: Evento;
  participante?: Participante;
  dataInscricao?: string;
  status?: string;
}