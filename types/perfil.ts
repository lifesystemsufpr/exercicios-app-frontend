export type GeneroAvatar = 'FEMININO' | 'MASCULINO';
export type GeneroAvatarPerfil = GeneroAvatar;

export interface ProximoNivelPerfilDTO {
  nivelAtual: string;
  proximoNivel: string | null;
  treinosFaltantes: number;
}

export interface PerfilParticipanteDTO {
  participanteId: number;
  nome: string;
  cpf: string;
  dataAdesao: string;
  categoria: string;
  pontos: number;
  totalTreinosConcluidos: number;
  avatarGenero: GeneroAvatar | null;
  nomeAvatar: string | null;
  proximoNivel: ProximoNivelPerfilDTO;
}
