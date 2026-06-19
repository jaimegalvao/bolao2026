// =====================================================================
// SEED — Copa do Mundo 2026 (EUA/Canadá/México)
// 48 seleções · 12 grupos (A–L) · ORDEM OFICIAL do sorteio (05/12/2025)
// A ordem de cada grupo (posição 1→4) define os confrontos de cada rodada.
// Datas reais por rodada (FIFA), fase de grupos 11–27/jun/2026.
// =====================================================================
export const GRUPOS = {
  A: [
    { nome: 'México',         jogadores: [['Santiago Giménez','atacante',9],['Edson Álvarez','volante',4],['Hirving Lozano','atacante',22]] },
    { nome: 'África do Sul',  jogadores: [['Lyle Foster','atacante',9],['Percy Tau','atacante',11],['Ronwen Williams','goleiro',1]] },
    { nome: 'Coreia do Sul',  jogadores: [['Son Heung-min','atacante',7],['Lee Kang-in','meia',18],['Kim Min-jae','zagueiro',3]] },
    { nome: 'Rep. Tcheca',    jogadores: [['Patrik Schick','atacante',10],['Tomáš Souček','volante',8],['Adam Hložek','atacante',15]] },
  ],
  B: [
    { nome: 'Canadá',         jogadores: [['Alphonso Davies','lateral',19],['Jonathan David','atacante',20],['Cyle Larin','atacante',17]] },
    { nome: 'Bósnia',         jogadores: [['Edin Džeko','atacante',11],['Miralem Pjanić','meia',8],['Sead Kolašinac','lateral',23]] },
    { nome: 'Catar',          jogadores: [['Akram Afif','atacante',11],['Almoez Ali','atacante',19],['Hassan Al-Haydos','meia',10]] },
    { nome: 'Suíça',          jogadores: [['Granit Xhaka','volante',10],['Breel Embolo','atacante',7],['Manuel Akanji','zagueiro',5]] },
  ],
  C: [
    { nome: 'Brasil',         jogadores: [['Vinícius Júnior','atacante',7],['Rodrygo','atacante',10],['Alisson','goleiro',1]] },
    { nome: 'Marrocos',       jogadores: [['Achraf Hakimi','lateral',2],['Hakim Ziyech','meia',7],['Youssef En-Nesyri','atacante',19]] },
    { nome: 'Haiti',          jogadores: [['Frantzdy Pierrot','atacante',9],['Danley Jean Jacques','volante',8],['Johnny Placide','goleiro',1]] },
    { nome: 'Escócia',        jogadores: [['Scott McTominay','meia',4],['Andy Robertson','lateral',3],['John McGinn','meia',7]] },
  ],
  D: [
    { nome: 'Estados Unidos', jogadores: [['Christian Pulisic','atacante',10],['Weston McKennie','meia',8],['Gio Reyna','meia',7]] },
    { nome: 'Paraguai',       jogadores: [['Miguel Almirón','meia',24],['Antonio Sanabria','atacante',9],['Gustavo Gómez','zagueiro',14]] },
    { nome: 'Austrália',      jogadores: [['Mathew Leckie','atacante',7],['Jackson Irvine','meia',22],['Mat Ryan','goleiro',1]] },
    { nome: 'Turquia',        jogadores: [['Arda Güler','meia',8],['Kenan Yıldız','atacante',10],['Hakan Çalhanoğlu','meia',20]] },
  ],
  E: [
    { nome: 'Alemanha',       jogadores: [['Jamal Musiala','meia',10],['Florian Wirtz','meia',17],['Kai Havertz','atacante',7]] },
    { nome: 'Curaçao',        jogadores: [['Leandro Bacuna','meia',6],['Juninho Bacuna','meia',8],['Eloy Room','goleiro',1]] },
    { nome: 'Costa do Marfim',jogadores: [['Sébastien Haller','atacante',9],['Franck Kessié','volante',8],['Simon Adingra','atacante',11]] },
    { nome: 'Equador',        jogadores: [['Moisés Caicedo','volante',23],['Enner Valencia','atacante',13],['Pervis Estupiñán','lateral',7]] },
  ],
  F: [
    { nome: 'Holanda',        jogadores: [['Virgil van Dijk','zagueiro',4],['Cody Gakpo','atacante',11],['Frenkie de Jong','meia',21]] },
    { nome: 'Japão',          jogadores: [['Takefusa Kubo','meia',11],['Kaoru Mitoma','atacante',9],['Wataru Endō','volante',6]] },
    { nome: 'Suécia',         jogadores: [['Viktor Gyökeres','atacante',9],['Alexander Isak','atacante',11],['Dejan Kulusevski','meia',10]] },
    { nome: 'Tunísia',        jogadores: [['Hannibal Mejbri','meia',8],['Youssef Msakni','atacante',10],['Aïssa Laïdouni','volante',14]] },
  ],
  G: [
    { nome: 'Bélgica',        jogadores: [['Kevin De Bruyne','meia',7],['Romelu Lukaku','atacante',9],['Jeremy Doku','atacante',11]] },
    { nome: 'Egito',          jogadores: [['Mohamed Salah','atacante',10],['Omar Marmoush','atacante',9],['Mohamed Elneny','volante',17]] },
    { nome: 'Irã',            jogadores: [['Mehdi Taremi','atacante',9],['Sardar Azmoun','atacante',20],['Alireza Jahanbakhsh','meia',7]] },
    { nome: 'Nova Zelândia',  jogadores: [['Chris Wood','atacante',9],['Marko Stamenić','meia',6],['Tim Payne','zagueiro',5]] },
  ],
  H: [
    { nome: 'Espanha',        jogadores: [['Lamine Yamal','atacante',19],['Pedri','meia',8],['Nico Williams','atacante',17]] },
    { nome: 'Cabo Verde',     jogadores: [['Ryan Mendes','atacante',10],['Garry Rodrigues','atacante',7],['Bebé','atacante',17]] },
    { nome: 'Arábia Saudita', jogadores: [['Salem Al-Dawsari','atacante',10],['Firas Al-Buraikan','atacante',9],['Mohammed Al-Owais','goleiro',21]] },
    { nome: 'Uruguai',        jogadores: [['Federico Valverde','meia',15],['Darwin Núñez','atacante',9],['Ronald Araújo','zagueiro',4]] },
  ],
  I: [
    { nome: 'França',         jogadores: [['Kylian Mbappé','atacante',10],['Aurélien Tchouaméni','volante',8],['Ousmane Dembélé','atacante',11]] },
    { nome: 'Senegal',        jogadores: [['Sadio Mané','atacante',10],['Nicolas Jackson','atacante',9],['Édouard Mendy','goleiro',16]] },
    { nome: 'Iraque',         jogadores: [['Aymen Hussein','atacante',9],['Ali Jasim','meia',10],['Jalal Hassan','goleiro',1]] },
    { nome: 'Noruega',        jogadores: [['Erling Haaland','atacante',9],['Martin Ødegaard','meia',10],['Alexander Sørloth','atacante',17]] },
  ],
  J: [
    { nome: 'Argentina',      jogadores: [['Lionel Messi','atacante',10],['Julián Álvarez','atacante',9],['Enzo Fernández','meia',24]] },
    { nome: 'Argélia',        jogadores: [['Riyad Mahrez','atacante',7],['Ismaël Bennacer','volante',8],['Saïd Benrahma','atacante',10]] },
    { nome: 'Áustria',        jogadores: [['Marcel Sabitzer','meia',9],['David Alaba','zagueiro',8],['Konrad Laimer','volante',21]] },
    { nome: 'Jordânia',       jogadores: [['Mousa Al-Tamari','atacante',7],['Yazan Al-Naimat','atacante',9],['Nour Al-Rawabdeh','meia',10]] },
  ],
  K: [
    { nome: 'Portugal',       jogadores: [['Cristiano Ronaldo','atacante',7],['Bruno Fernandes','meia',8],['Rafael Leão','atacante',15]] },
    { nome: 'RD Congo',       jogadores: [['Yoane Wissa','atacante',11],['Cédric Bakambu','atacante',9],['Chancel Mbemba','zagueiro',5]] },
    { nome: 'Uzbequistão',    jogadores: [['Eldor Shomurodov','atacante',9],['Abbosbek Fayzullaev','meia',10],['Jaloliddin Masharipov','meia',7]] },
    { nome: 'Colômbia',       jogadores: [['James Rodríguez','meia',10],['Luis Díaz','atacante',7],['Jhon Durán','atacante',9]] },
  ],
  L: [
    { nome: 'Inglaterra',     jogadores: [['Jude Bellingham','meia',10],['Harry Kane','atacante',9],['Bukayo Saka','atacante',7]] },
    { nome: 'Croácia',        jogadores: [['Luka Modrić','meia',10],['Joško Gvardiol','zagueiro',20],['Andrej Kramarić','atacante',9]] },
    { nome: 'Gana',           jogadores: [['Mohammed Kudus','meia',20],['Iñaki Williams','atacante',9],['Thomas Partey','volante',5]] },
    { nome: 'Panamá',         jogadores: [['Adalberto Carrasquilla','meia',6],['José Fajardo','atacante',9],['Ismael Díaz','atacante',20]] },
  ],
};

// Datas oficiais por rodada (horario de Brasilia). Cada grupo joga suas 2
// partidas da rodada no mesmo dia, em dois horarios.
// MD1 11-17/jun · MD2 18-23/jun · MD3 24-27/jun.
export const DATAS = {
  A: ['2026-06-11','2026-06-18','2026-06-24'],
  B: ['2026-06-12','2026-06-18','2026-06-24'],
  C: ['2026-06-13','2026-06-19','2026-06-24'],
  D: ['2026-06-12','2026-06-19','2026-06-25'],
  E: ['2026-06-14','2026-06-20','2026-06-25'],
  F: ['2026-06-14','2026-06-20','2026-06-25'],
  G: ['2026-06-15','2026-06-21','2026-06-26'],
  H: ['2026-06-15','2026-06-21','2026-06-26'],
  I: ['2026-06-16','2026-06-22','2026-06-26'],
  J: ['2026-06-16','2026-06-22','2026-06-27'],
  K: ['2026-06-17','2026-06-23','2026-06-27'],
  L: ['2026-06-17','2026-06-23','2026-06-27'],
};

// Dois horarios por dia (Brasilia) para as duas partidas da rodada no grupo.
export const HORARIOS = ['13:00', '16:00'];

// Resultados REAIS da 1a rodada (fonte: placar.com.br, 18/jun/2026).
// Indice por grupo -> rodada -> [jogo0, jogo1]; cada jogo = [gols_casa, gols_fora].
// casa = posicao 0/2 do grupo (confere com CONFRONTOS). null = ainda nao disputado.
export const RESULTADOS = {
  A: { 1: [[2,0],[2,1]] },
  B: { 1: [[1,1],[1,1]] },
  C: { 1: [[1,1],[0,1]] },
  D: { 1: [[4,1],[2,0]] },
  E: { 1: [[7,1],[1,0]] },
  F: { 1: [[2,2],[5,1]] },
  G: { 1: [[1,1],[2,2]] },
  H: { 1: [[0,0],[1,1]] },
  I: { 1: [[3,1],[1,4]] },
  J: { 1: [[3,0],[3,1]] },
  K: { 1: [[1,1], null] },
  L: { 1: [[4,2], null] },
};

// Melhor da partida (Michelob Ultra) — rodada 1. Fonte: FIFA/buscas (parcial: 10/22).
// grupo -> rodada -> [jogo0, jogo1]; cada item {nome, time, pos} ou null.
export const MELHORES = {
  A: { 1: [ { nome: 'Julián Quiñones',  time: 'México',         pos: 'atacante' },
            { nome: 'Hwang In-beom',    time: 'Coreia do Sul',  pos: 'meia' } ] },
  B: { 1: [ { nome: 'Ismael Koné',      time: 'Canadá',         pos: 'volante' },
            { nome: 'Mahmoud Abunada',  time: 'Catar',          pos: 'goleiro' } ] },
  C: { 1: [ { nome: 'Vini Jr',          time: 'Brasil',         pos: 'atacante' },
            { nome: 'John McGinn',      time: 'Escócia',        pos: 'meia' } ] },
  D: { 1: [ { nome: 'Folarin Balogun',  time: 'Estados Unidos', pos: 'atacante' },
            { nome: 'Nestory Irankunda',time: 'Austrália',      pos: 'atacante' } ] },
  E: { 1: [ { nome: 'Kai Havertz',      time: 'Alemanha',       pos: 'atacante' },
            { nome: 'Yan Diomande',     time: 'Costa do Marfim',pos: 'atacante' } ] },
  F: { 1: [ { nome: 'Virgil van Dijk',  time: 'Holanda',        pos: 'zagueiro' },
            { nome: 'Alexander Isak',   time: 'Suécia',         pos: 'atacante' } ] },
  G: { 1: [ { nome: 'Imam Ashour',      time: 'Egito',          pos: 'meia' },
            { nome: 'Ramin Rezaeian',   time: 'Irã',            pos: 'lateral' } ] },
  H: { 1: [ { nome: 'Vozinha',          time: 'Cabo Verde',     pos: 'goleiro' },
            { nome: 'Federico Valverde',time: 'Uruguai',        pos: 'meia' } ] },
  I: { 1: [ { nome: 'Michael Olise',    time: 'França',         pos: 'meia' },
            { nome: 'Erling Haaland',   time: 'Noruega',        pos: 'atacante' } ] },
  J: { 1: [ { nome: 'Lionel Messi',     time: 'Argentina',      pos: 'atacante' },
            { nome: 'Ali Olwan',        time: 'Jordânia',       pos: 'atacante' } ] },
  K: { 1: [ { nome: 'João Neves',       time: 'Portugal',       pos: 'meia' }, null ] },
  L: { 1: [ { nome: 'Harry Kane',       time: 'Inglaterra',     pos: 'atacante' }, null ] },
};
