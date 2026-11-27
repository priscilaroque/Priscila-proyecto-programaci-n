import { SlidersHorizontal } from 'lucide-react';
import { useDeMon2k } from '../context/DeMon2kContext';
import { LinuxTerminal } from './LinuxTerminal';

interface LinuxTerminalViewProps {
  onOpenSimulator?: () => void;
}

export function LinuxTerminalView({ onOpenSimulator }: LinuxTerminalViewProps) {
  const {
    molecule,
    functional,
    basisSet,
    auxBasis,
    processors,
    demonInputFile,
    simulation,
    handleRunSimulation,
  } = useDeMon2k();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="max-w-[68ch] text-[15px] leading-[1.75] text-[#ECE7F4]">
            Practica comandos reales de Linux para crear carpetas (<span className="font-mono text-[#F5E0B3]">mkdir</span>), abrirlas (<span className="font-mono text-[#F5E0B3]">cd</span>), crear y guardar archivos (<span className="font-mono text-[#F5E0B3]">nano</span>, <span className="font-mono text-[#F5E0B3]">touch</span>, <span className="font-mono text-[#F5E0B3]">echo &gt;</span>), ejecutar <span className="font-mono text-[#67E8F9]">mpirun -np {processors} deMon.x</span> y analizar resultados.
          </p>
          <p className="font-mono text-xs text-[#CFC6DC]">
            Sistema cargado en <span className="text-[#E6C78A]">~/adft_hfc/deMon.inp</span>:{' '}
            <span className="text-white">{molecule.name} ({molecule.formula})</span> · {functional} / {basisSet} / {auxBasis} · {processors} MPI
          </p>
        </div>

        {onOpenSimulator && (
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#F5E0B3] transition-colors hover:border-[#E6C78A]/65 hover:bg-white/10 hover:text-white sm:self-auto"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Configurar en Simulador de deMon2K</span>
          </button>
        )}
      </div>

      <LinuxTerminal
        moleculeName={molecule.name}
        formula={molecule.formula}
        atomsCount={molecule.atomsCount}
        multiplicity={molecule.multiplicity}
        functional={functional}
        basisSet={basisSet}
        auxBasis={auxBasis}
        processors={processors}
        demonInputFile={demonInputFile}
        adftTimeSec={simulation.adftTimeSec}
        nucleiResults={simulation.nucleiResults}
        onRunCalculation={handleRunSimulation}
      />
    </div>
  );
}
