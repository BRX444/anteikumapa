/* ============================================================
   ANTEIKU · dados padrão de modos e mapas (Brawl Stars)
   Dica: você pode editar tudo isso pelo próprio site, na seção
   "O Cardápio". Aqui ficam apenas os valores iniciais.
   Os mapas mudam de rotação a cada temporada: ajuste conforme
   o seu xtreino.
   ============================================================ */
const DEFAULT_MODES = [
  {
    id: 'gemgrab', nome: 'Pique-Gemas', en: 'Gem Grab', icone: '<img class="ico" src="img/pique-gemas.png" alt="">',
    desc: 'Colete 10 gemas e segure até o fim da contagem.',
    mapas: ['Mina Rochosa', 'Forte de Gemas', 'Última Parada', 'Arco Duplo', 'Fliperama de Cristal', 'Fliperama Rústico', 'Arapuca Mortal']
  },
  {
    id: 'brawlball', nome: 'Futebol Brawl', en: 'Brawl Ball', icone: '<img class="ico" src="img/futebol-brawl.png" alt="">',
    desc: 'Dois gols vencem. Controle a bola e a arena.',
    mapas: ['Pintando o Pinball', 'Centro do Palco', 'Drible Triplo', 'Campos Ardilosos', 'Superpraia']
  },
  {
    id: 'bounty', nome: 'Caça-Estrela', en: 'Bounty', icone: '<img class="ico" src="img/caca-estrela.png" alt="">',
    desc: 'Cada abate vale estrelas. Quem tem mais no fim, vence.',
    mapas: ['Campo de Tiro', 'Tocaia', 'Bolo em Camadas', 'Estação Seca', 'Canal Grande']
  },
  {
    id: 'heist', nome: 'Roubo', en: 'Heist', icone: '<img class="ico" src="img/roubo.png" alt="">',
    desc: 'Destrua o cofre inimigo e proteja o seu.',
    mapas: ['Zona Segura', 'Batata Quente', 'Ravina Kabum', 'Ponte Inalcançável', 'Pit Stop']
  },
  {
    id: 'hotzone', nome: 'Zona Estratégica', en: 'Hot Zone', icone: '<img class="ico" src="img/zona-estrategica.png" alt="">',
    desc: 'Domine as zonas e acumule pontos de controle.',
    mapas: ['Besouros Brigões', 'Anel de Fogo', 'Jogadas Paralelas', 'Dividido', 'Aberto']
  },
  {
    id: 'knockout', nome: 'Nocaute', en: 'Knockout', icone: '<img class="ico" src="img/nocaute.png" alt="">',
    desc: 'Melhor de três rodadas. Sem respawn.',
    mapas: ['Caverna do Braço Dourado', 'Rocha da Belle', 'Descampado', 'Ruas sem Nome', 'Nova Perspectiva', 'Novos Horizontes', 'Fênix Flamejante', 'Fontes Fartas']
  }
];

/* ------------------------------------------------------------
   Conversão da lista antiga (nomes em inglês) para português.
   Usado só uma vez, para quem já tinha a lista salva no navegador.
   ------------------------------------------------------------ */
const LEGACY_RENAMES = {
  'Hard Rock Mine': 'Mina Rochosa', 'Gem Fort': 'Forte de Gemas', 'Last Stop': 'Última Parada',
  'Double Swoosh': 'Arco Duplo', 'Crystal Arcade': 'Fliperama de Cristal', 'Rustic Arcade': 'Fliperama Rústico',
  'Deathcap Trap': 'Arapuca Mortal',
  'Pinball Dreams': 'Pintando o Pinball', 'Center Stage': 'Centro do Palco', 'Triple Dribble': 'Drible Triplo',
  'Sneaky Fields': 'Campos Ardilosos', 'Super Beach': 'Superpraia',
  'Shooting Star': 'Campo de Tiro', 'Hideout': 'Tocaia', 'Layer Cake': 'Bolo em Camadas', 'Dry Season': 'Estação Seca',
  'Canal Grande': 'Canal Grande',
  'Safe Zone': 'Zona Segura', 'Hot Potato': 'Batata Quente', 'Kaboom Canyon': 'Ravina Kabum', 'Ravina Kaboom': 'Ravina Kabum',
  'Bridge Too Far': 'Ponte Inalcançável',
  'Dueling Beetles': 'Besouros Brigões', 'Ring of Fire': 'Anel de Fogo', 'Parallel Plays': 'Jogadas Paralelas', 'Split': 'Dividido',
  'Open Business': 'Aberto',
  'Goldarm Gulch': 'Caverna do Braço Dourado', "Belle's Rock": 'Rocha da Belle', 'Out in the Open': 'Descampado',
  'New Perspective': 'Nova Perspectiva', 'New Horizons': 'Novos Horizontes', 'Flaring Phoenix': 'Fênix Flamejante',
  'Flowing Springs': 'Fontes Fartas'
};
/* Mapas da lista antiga cujo nome em português não foi possível confirmar (saem da lista padrão;
   dá para adicioná-los de volta pelo Cardápio com o nome que aparece no seu jogo). */
const LEGACY_REMOVED = [
  'Undermine', 'Cavern Churn', 'Backyard Bowl', 'Penalty Kick', 'Pinhole Punt', 'Snake Prairie', 'Excel',
  'G.G. Corral', 'Sunny Soccer', 'Futebol Ensolarado'
];
