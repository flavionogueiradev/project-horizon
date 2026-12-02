import type { SimulatorConfig } from '../../schemas/challenge.schema.ts';
import { BitLampsSimulator } from './BitLampsSimulator.tsx';
import { CDryRunSimulator } from './CDryRunSimulator.tsx';
import { CssPlaygroundSimulator } from './CssPlaygroundSimulator.tsx';
import { GitSimulator } from './GitSimulator.tsx';
import { LogicCircuitSimulator } from './LogicCircuitSimulator.tsx';
import { ModuloClockWidget } from './ModuloClockWidget.tsx';
import { TruthTableSimulator } from './TruthTableSimulator.tsx';
import { VennDiagramWidget } from './VennDiagramWidget.tsx';
import { WebFlowMiniWidget } from './WebFlowMiniWidget.tsx';

interface SimulatorDispatcherProps {
  config: SimulatorConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function SimulatorDispatcher({
  config,
  completedMissionIds,
  onCompleteMission,
}: SimulatorDispatcherProps) {
  switch (config.motor) {
    case 'truth-table':
      return (
        <TruthTableSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'c-dry-run':
      return (
        <CDryRunSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'bit-lamps':
      return (
        <BitLampsSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'logic-circuit':
      return (
        <LogicCircuitSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'css-playground':
      return (
        <CssPlaygroundSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'git-simulator':
      return (
        <GitSimulator
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'venn-diagram':
      return (
        <VennDiagramWidget
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'modulo-clock':
      return (
        <ModuloClockWidget
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
    case 'web-flow-mini':
      return (
        <WebFlowMiniWidget
          config={config}
          completedMissionIds={completedMissionIds}
          onCompleteMission={onCompleteMission}
        />
      );
  }
}
