import {
  BarChart3,
  BookA,
  Code2,
  FlaskConical,
  Home,
  Layers,
  Lightbulb,
  RotateCw,
  Settings,
  Shuffle,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { EXTRA_TRAILS, GRADE_LESSON_COUNT } from '../../content/catalog-index.ts';

export interface NavItem {
  nome: string;
  /** Uma linha que diz para que serve (menu e busca). */
  dica: string;
  rota: string;
  icone: LucideIcon;
  /** Palavras extras para a busca Ctrl+K. */
  busca: string;
  /** Nome curto para os atalhos do topo; sem ele, o item só aparece no menu. */
  atalho?: string;
}

export interface NavGroup {
  titulo: string;
  itens: NavItem[];
}

const arsenalTotal = EXTRA_TRAILS.find((t) => t.id === 'arsenal')?.totalLicoes ?? 0;

/** Fonte única do menu, dos atalhos do topo, da busca e do nome de cada tela. */
export const NAV_GROUPS: NavGroup[] = [
  {
    titulo: 'Estudar',
    itens: [
      {
        nome: 'Início',
        dica: 'O que fazer hoje, em ordem',
        rota: '/',
        icone: Home,
        busca: 'home inicio hoje roteiro',
      },
      {
        nome: 'Lições da grade',
        dica: `${GRADE_LESSON_COUNT} lições em 4 Sprints`,
        rota: '/trilhas',
        icone: Layers,
        busca: 'trilhas sprints mapa materias jornada curso',
        atalho: 'Lições',
      },
      {
        nome: 'Arsenal',
        dica: `${arsenalTotal} técnicas além da grade`,
        rota: '/trilhas?trilha=arsenal',
        icone: Wrench,
        busca: 'otimizacao avancado big-o tecnicas arsenal',
      },
    ],
  },
  {
    titulo: 'Praticar',
    itens: [
      {
        nome: 'Treino misto',
        dica: 'Questões embaralhadas do que você já viu',
        rota: '/treino',
        icone: Shuffle,
        busca: 'treino simulado questoes intercalado exercicios quiz',
        atalho: 'Treino',
      },
      {
        nome: 'Laboratório',
        dica: 'Rode C, HTML, CSS, JS e tabela-verdade',
        rota: '/lab',
        icone: FlaskConical,
        busca: 'lab rodar compilar gcc juiz html css js logica codigo',
        atalho: 'Lab',
      },
      {
        nome: 'Beecrowd',
        dica: '44 problemas com dicas em camadas',
        rota: '/beecrowd',
        icone: Code2,
        busca: 'beecrowd uri problemas juiz online',
        atalho: 'Beecrowd',
      },
      {
        nome: 'Revisão',
        dica: 'Os cards que vencem hoje (FSRS)',
        rota: '/revisao',
        icone: RotateCw,
        busca: 'fsrs cards flashcards memoria revisar',
      },
    ],
  },
  {
    titulo: 'Consultar',
    itens: [
      {
        nome: 'Glossário',
        dica: 'Termos em português e inglês',
        rota: '/glossario',
        icone: BookA,
        busca: 'glossario termos dicionario vocabulario ingles significado',
        atalho: 'Glossário',
      },
      {
        nome: 'Domínio Real',
        dica: 'O que você já sabe e o que esfriou',
        rota: '/dominio',
        icone: BarChart3,
        busca: 'progresso painel metricas desempenho armadilhas selos',
      },
      {
        nome: 'Como estudar aqui',
        dica: 'A rotina e as técnicas por trás',
        rota: '/metodo',
        icone: Lightbulb,
        busca: 'metodo tecnicas aprendizagem psicologia rotina ajuda',
      },
      {
        nome: 'Configurações e Backup',
        dica: 'Metas, IA e cópia do progresso',
        rota: '/config',
        icone: Settings,
        busca: 'config ajustes chave nvidia ia exportar importar',
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.itens);
export const NAV_SHORTCUTS: NavItem[] = NAV_ITEMS.filter((i) => i.atalho);

/** "/trilhas" e "/trilhas?trilha=arsenal" são itens diferentes: só o mais específico fica aceso. */
export function isNavItemActive(
  item: Pick<NavItem, 'rota'>,
  location: { pathname: string; search: string },
): boolean {
  const completa = `${location.pathname}${location.search}`;
  if (item.rota === completa) return true;
  return item.rota === location.pathname && !NAV_ITEMS.some((i) => i.rota === completa);
}
