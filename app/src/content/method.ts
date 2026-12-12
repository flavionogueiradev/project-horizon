/**
 * Conteúdo da página "Como estudar aqui". Os números vêm dos resumos dos estudos citados em `fonte`.
 * Regra da casa: dizer também onde a técnica NÃO ajuda.
 */

export type EvidenceLevel = 'forte' | 'moderada' | 'inicial' | 'em_debate' | 'pratica';

export interface StudyTechnique {
  id: string;
  nome: string;
  origem: string;
  ideia: string;
  onde: { texto: string; rota: string };
  evidencia: EvidenceLevel;
  detalhe: string;
  fonte: string;
}

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  forte: 'Evidência forte',
  moderada: 'Evidência moderada',
  inicial: 'Evidência inicial',
  em_debate: 'Em debate',
  pratica: 'Dica prática',
};

export const DAILY_ROUTINE = [
  {
    nome: 'Aquecer',
    tempo: '5 min',
    texto: 'Responda os cards de hoje na Revisão. Tente lembrar antes de virar.',
    rota: '/revisao',
    botao: 'Abrir a Revisão',
  },
  {
    nome: 'Aprender',
    tempo: '25 min',
    texto: 'Uma lição só, os 6 passos na ordem. Papel e caneta do lado para o teste de mesa.',
    rota: '/trilhas',
    botao: 'Escolher a lição',
  },
  {
    nome: 'Praticar',
    tempo: '20 min',
    texto: 'Treino misto ou um exercício no Laboratório. Escreva o código você mesmo.',
    rota: '/treino',
    botao: 'Abrir o treino misto',
  },
] as const;

export const STUDY_TECHNIQUES: StudyTechnique[] = [
  {
    id: 'lembrar',
    nome: 'Puxar da memória',
    origem: 'Estados Unidos',
    ideia: 'Fechar o material e tentar lembrar grava mais do que ler de novo.',
    onde: { texto: 'Revisão e desafios', rota: '/revisao' },
    evidencia: 'forte',
    detalhe:
      'Uma revisão de 10 técnicas de estudo deu nota alta para só duas: testar a si mesmo e espalhar o estudo em vários dias.',
    fonte:
      'Dunlosky, Rawson, Marsh, Nathan e Willingham (2013), Psychological Science in the Public Interest.',
  },
  {
    id: 'espacar',
    nome: 'Espalhar em vários dias',
    origem: 'Alemanha e Estados Unidos',
    ideia: 'Pouco hoje e pouco depois de amanhã vence uma maratona na véspera.',
    onde: { texto: 'A Revisão escolhe o dia de cada card', rota: '/revisao' },
    evidencia: 'forte',
    detalhe:
      'Quanto mais longe está a prova, maior pode ser o intervalo entre as revisões. O algoritmo FSRS faz essa conta por você.',
    fonte: 'Cepeda, Pashler, Vul, Wixted e Rohrer (2006), Psychological Bulletin.',
  },
  {
    id: 'misturar',
    nome: 'Misturar matérias',
    origem: 'Estados Unidos e Alemanha',
    ideia: 'Alternar assuntos obriga você a descobrir qual técnica usar, não só a repetir.',
    onde: { texto: 'Treino misto', rota: '/treino' },
    evidencia: 'moderada',
    detalhe:
      'Efeito médio de g = 0,42 somando 59 estudos. O ganho é menor em exercícios de matemática, e os autores pedem cautela com textos e listas de palavras: use para resolver questões, não para ler.',
    fonte: 'Brunmair e Richter (2019), Psychological Bulletin.',
  },
  {
    id: 'chutar',
    nome: 'Chutar antes de aprender',
    origem: 'Estados Unidos',
    ideia: 'Tentar responder sem saber deixa o cérebro atento para a resposta.',
    onde: { texto: 'Cartão amarelo no passo 1 de cada lição', rota: '/trilhas' },
    evidencia: 'moderada',
    detalhe:
      'Ajuda a lembrar do que foi perguntado (g = 0,54), mas quase não muda o resto do conteúdo. Por isso o chute é sobre a ideia principal da lição.',
    fonte: 'St. Hilaire, Chan e Ahn (2024), Psychonomic Bulletin & Review.',
  },
  {
    id: 'penar',
    nome: 'Tentar antes da explicação',
    origem: 'Singapura',
    ideia: 'Brigar com o problema primeiro, mesmo errando, faz a explicação encaixar melhor.',
    onde: { texto: 'Laboratório: tente antes de abrir a dica', rota: '/lab' },
    evidencia: 'moderada',
    detalhe:
      'Conhecida como fracasso produtivo. Efeito de g = 0,36 em 53 estudos, mais forte quando o método é seguido à risca. Com crianças do 2º ao 5º ano o resultado foi o contrário.',
    fonte: 'Sinha e Kapur (2021), Review of Educational Research.',
  },
  {
    id: 'explicar',
    nome: 'Explicar com suas palavras',
    origem: 'Canadá',
    ideia: 'Se você não consegue explicar simples, ainda falta um pedaço.',
    onde: { texto: 'Passo 6 e fala de apresentação', rota: '/trilhas' },
    evidencia: 'moderada',
    detalhe:
      'É a base da famosa "técnica Feynman". Juntando 64 pesquisas, quem foi levado a se explicar aprendeu mais (g = 0,55).',
    fonte: 'Bisra, Liu, Nesbit, Salimi e Winne (2018), Educational Psychology Review.',
  },
  {
    id: 'escada',
    nome: 'A escada do código',
    origem: 'Reino Unido e Estados Unidos',
    ideia:
      'Prever, completar lacunas, montar em ordem e só então escrever do zero. Um degrau por vez.',
    onde: { texto: 'Passos 3, 4 e 5 da lição', rota: '/trilhas' },
    evidencia: 'inicial',
    detalhe:
      'O método PRIMM (prever, rodar, investigar, modificar, criar) foi testado com 493 alunos de 13 escolas, que foram melhor no teste final do que a turma de comparação. Em estudos pequenos, praticar com código embaralhado levou à mesma nota de quem escreveu do zero, com mais eficiência.',
    fonte:
      'Sentance, Waite e Kallia (2019), Computer Science Education. Hou e colegas (2023) sobre problemas de Parsons (código embaralhado).',
  },
  {
    id: 'certeza',
    nome: 'Dizer o quanto tem certeza',
    origem: 'Estados Unidos',
    ideia: 'O erro que mais ensina é aquele que você jurava que estava certo.',
    onde: { texto: 'Chute, acho ou certeza em cada desafio', rota: '/treino' },
    evidencia: 'moderada',
    detalhe:
      'Chama-se hipercorreção: erros com muita certeza são corrigidos com mais facilidade depois que você vê a resposta. Por isso eles entram na sua revisão com prioridade.',
    fonte: 'Butterfield e Metcalfe (2001), repetido depois por outros grupos.',
  },
  {
    id: 'concreto',
    nome: 'Do concreto para o abstrato',
    origem: 'Estados Unidos, famoso na matemática de Singapura',
    ideia: 'Primeiro a festa, o elevador, a fila. Depois o símbolo e o nome técnico.',
    onde: { texto: 'Explicação em 3 níveis e simuladores', rota: '/trilhas' },
    evidencia: 'em_debate',
    detalhe:
      'A ideia é antiga, do psicólogo Jerome Bruner, e tem revisão favorável em matemática e ciências. Mas um experimento de 2023 com imagens de anatomia teve efeito negativo: depende do assunto.',
    fonte: 'Fyfe, McNeil, Son e Goldstone (2014), Educational Psychology Review.',
  },
];

/** "Gatilhos mentais" usados no app, cada um com o tamanho real da promessa. */
export const MOTIVATION_TRIGGERS: {
  nome: string;
  texto: string;
  evidencia: EvidenceLevel;
  fonte?: string;
}[] = [
  {
    nome: 'Curiosidade primeiro',
    texto:
      'Toda lição abre com um fato ou uma pergunta em aberto. Quem está curioso lembra melhor da resposta.',
    evidencia: 'moderada',
    fonte: 'Gruber, Gelman e Ranganath (2014), Neuron.',
  },
  {
    nome: 'Plano "Se → Então"',
    texto:
      '"Se eu abrir o VS Code, então faço 25 minutos." Decidir antes a hora e o lugar ajuda a cumprir. Edite o seu em Configurações.',
    evidencia: 'moderada',
    fonte:
      'Gollwitzer e Sheeran (2006): 94 testes, d = 0,65. Estudos depois, só sobre saúde, acharam efeito menor, perto de 0,3.',
  },
  {
    nome: 'Gancho de retomada',
    texto:
      'Ao pausar, escreva o próximo passo. Tarefa interrompida dá vontade de voltar. O que não se confirmou foi lembrar melhor dela, o famoso "efeito Zeigarnik".',
    evidencia: 'em_debate',
    fonte: 'Ghibellini e Meier (2025), Humanities and Social Sciences Communications.',
  },
  {
    nome: 'Começar por 5 minutos',
    texto: 'Sem vontade? Ligue o Arranque e faça só a revisão. Muitas vezes o resto vem junto.',
    evidencia: 'pratica',
  },
];

export const WEAK_HABITS = [
  'Reler o resumo e grifar: dá sensação de saber, mas rende pouco na prova.',
  'Maratonar na véspera: pode até salvar a prova, mas some da cabeça rápido.',
  'Pedir a resposta pronta para a IA: numa escola da Turquia, quem estudou com IA sem limites foi 17% pior na prova do que quem estudou sem IA. Com uma IA que só dava dicas, o prejuízo praticamente sumiu. Por isso o Monitor daqui guia, mas não entrega a solução.',
];

export const WEAK_HABITS_SOURCE =
  'Dunlosky e colegas (2013) sobre reler e grifar. Bastani e colegas (2025), PNAS, sobre IA.';
