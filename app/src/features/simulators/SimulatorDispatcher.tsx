import { Suspense, lazy } from 'react';
import type { SimulatorConfig } from '../../schemas/challenge.schema.ts';
import { LoadingState } from '../../components/ui/LoadingState.tsx';

const BitLampsSimulator = lazy(() =>
  import('./BitLampsSimulator.tsx').then((m) => ({ default: m.BitLampsSimulator })),
);
const CDryRunSimulator = lazy(() =>
  import('./CDryRunSimulator.tsx').then((m) => ({ default: m.CDryRunSimulator })),
);
const CssPlaygroundSimulator = lazy(() =>
  import('./CssPlaygroundSimulator.tsx').then((m) => ({ default: m.CssPlaygroundSimulator })),
);
const GitSimulator = lazy(() =>
  import('./GitSimulator.tsx').then((m) => ({ default: m.GitSimulator })),
);
const LogicCircuitSimulator = lazy(() =>
  import('./LogicCircuitSimulator.tsx').then((m) => ({ default: m.LogicCircuitSimulator })),
);
const ModuloClockWidget = lazy(() =>
  import('./ModuloClockWidget.tsx').then((m) => ({ default: m.ModuloClockWidget })),
);
const TruthTableSimulator = lazy(() =>
  import('./TruthTableSimulator.tsx').then((m) => ({ default: m.TruthTableSimulator })),
);
const VennDiagramWidget = lazy(() =>
  import('./VennDiagramWidget.tsx').then((m) => ({ default: m.VennDiagramWidget })),
);
const FraseLabWidget = lazy(() =>
  import('./FraseLabWidget.tsx').then((m) => ({ default: m.FraseLabWidget })),
);
const WebFlowMiniWidget = lazy(() =>
  import('./WebFlowMiniWidget.tsx').then((m) => ({ default: m.WebFlowMiniWidget })),
);

interface SimulatorDispatcherProps {
  config: SimulatorConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

function renderSimulator(
  config: SimulatorConfig,
  completedMissionIds: string[],
  onCompleteMission: (missionId: string) => void,
) {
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
    case 'frase-lab':
      return (
        <FraseLabWidget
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

export function SimulatorDispatcher({
  config,
  completedMissionIds,
  onCompleteMission,
}: SimulatorDispatcherProps) {
  return (
    <Suspense
      fallback={
        <LoadingState label="Carregando simulador..." variant="inline" />
      }
    >
      {renderSimulator(config, completedMissionIds, onCompleteMission)}
    </Suspense>
  );
}
