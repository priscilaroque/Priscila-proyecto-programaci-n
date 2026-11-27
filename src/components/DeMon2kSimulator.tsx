import { useState } from 'react';
import { Check, Copy, Play, Plus, RotateCcw, Terminal, Trash2 } from 'lucide-react';
import {
  formatVal,
  GHZ_TO_GAUSS,
  ISOTOPE_CATALOG,
  useDeMon2k,
  type AuxBasisId,
  type BasisSetId,
  type FunctionalId,
  type UnitMode,
} from '../context/DeMon2kContext';

interface DeMon2kSimulatorProps {
  onOpenTerminal?: () => void;
}

export function DeMon2kSimulator({ onOpenTerminal }: DeMon2kSimulatorProps) {
  const {
    moleculeMode,
    setMoleculeMode,
    moleculeId,
    setMoleculeId,
    customFormula,
    handleCustomFormulaChange,
    customMultiplicity,
    setCustomMultiplicity,
    customNuclei,
    addCustomNucleus,
    updateCustomNucleusIsotope,
    updateCustomNucleusCount,
    removeCustomNucleus,
    customXyzText,
    setCustomXyzText,
    functional,
    setFunctional,
    basisSet,
    setBasisSet,
    auxBasis,
    setAuxBasis,
    processors,
    setProcessors,
    unit,
    setUnit,
    isRunning,
    scfProgress,
    runVersion,
    molecule,
    simulation,
    spectrum,
    fullereneScaling,
    demonInputFile,
    handleRunSimulation,
    handleResetDefaults,
  } = useDeMon2k();

  const [copiedInput, setCopiedInput] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const handleCopyInput = async () => {
    try {
      await navigator.clipboard.writeText(demonInputFile);
      setCopiedInput(true);
      window.setTimeout(() => setCopiedInput(false), 1800);
    } catch {
      setCopiedInput(false);
    }
  };

  // Build SVG polyline paths for the EPR spectrum
  const svgW = 680;
  const svgH = 220;
  const padX = 36;
  const padY = 20;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const toX = (i: number) => padX + (i / (spectrum.points.length - 1)) * plotW;
  const toY = (v: number) => padY + plotH / 2 - v * (plotH * 0.44);

  const simPath = spectrum.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(p.sim).toFixed(1)}`)
    .join(' ');
  const expPath = spectrum.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(p.exp).toFixed(1)}`)
    .join(' ');

  const activeHoverPoint =
    hoverIdx !== null && spectrum.points[hoverIdx] ? spectrum.points[hoverIdx] : null;

  return (
    <div className="space-y-8">
      {/* Intro line + unit selector */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <p className="max-w-[68ch] text-[15px] leading-[1.75] text-[#ECE7F4]">
          Configura la molécula, el funcional de intercambio y correlación, el conjunto de funciones de base y la base auxiliar para simular el cálculo de constantes de acoplamiento hiperfino (<span className="font-mono text-[#F5E0B3]">A_iso</span>) con <span className="font-mono text-[#67E8F9]">ADFT / ADPT</span> en <span className="font-mono text-[#F5E0B3]">deMon2k</span>.
        </p>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenTerminal && (
            <button
              type="button"
              onClick={onOpenTerminal}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#67E8F9] transition-colors hover:border-[#67E8F9]/60 hover:bg-white/10 hover:text-white"
            >
              <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Abrir terminal Linux</span>
            </button>
          )}
          <div
            role="group"
            aria-label="Unidad de constante hiperfina"
            className="inline-flex rounded-lg border border-white/15 bg-white/[0.04] p-1"
          >
            {(['MHz', 'G'] as UnitMode[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  unit === u
                    ? 'bg-[#F5E0B3] text-[#110C1E]'
                    : 'text-[#CFC6DC] hover:text-white'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Asymmetric Split Console: Left Parameters + Right Spectrum & Telemetry */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Control Column */}
        <div className="space-y-6 rounded-xl border border-white/12 bg-[#07050F]/80 p-5 lg:col-span-5">
          <div>
            <span className="block text-xs font-medium tracking-wide text-[#E6C78A]">
              1. Sistema molecular de prueba
            </span>

            {/* Mode Switch: Preset vs Custom Molecule */}
            <div
              role="group"
              aria-label="Modo de selección molecular"
              className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] p-1"
            >
              <button
                type="button"
                onClick={() => setMoleculeMode('preset')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  moleculeMode === 'preset'
                    ? 'bg-[#F5E0B3] text-[#110C1E]'
                    : 'text-[#CFC6DC] hover:text-white'
                }`}
              >
                Preestablecida
              </button>
              <button
                type="button"
                onClick={() => setMoleculeMode('custom')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  moleculeMode === 'custom'
                    ? 'bg-[#F5E0B3] text-[#110C1E]'
                    : 'text-[#CFC6DC] hover:text-white'
                }`}
              >
                Molécula propia
              </button>
            </div>

            {moleculeMode === 'preset' ? (
              <>
                <label htmlFor="sim-molecule" className="sr-only">
                  Seleccionar molécula preestablecida
                </label>
                <select
                  id="sim-molecule"
                  value={moleculeId}
                  onChange={(e) => {
                    setMoleculeId(e.target.value);
                    handleRunSimulation();
                  }}
                  className="mt-3 w-full rounded-lg border border-white/15 bg-[#110C20] px-3.5 py-2.5 text-sm text-white focus:border-[#E6C78A] focus:outline-none"
                >
                  <optgroup label="Referencia metodológica">
                    <option value="ch3">Radical metilo (·CH₃) — Paso 4</option>
                  </optgroup>
                  <optgroup label="Validación experimental">
                    <option value="bef">Fluoruro de berilio (BeF)</option>
                    <option value="beh">Hidruro de berilio (BeH)</option>
                    <option value="beoh">Hidróxido de berilio (BeOH)</option>
                  </optgroup>
                  <optgroup label="Fulerenos crecientes (escalabilidad)">
                    <option value="nc60">N@C₆₀ (61 átomos)</option>
                    <option value="nc70">N@C₇₀ (71 átomos)</option>
                    <option value="nc84">N@C₈₄ (85 átomos)</option>
                    <option value="nc120">N@C₁₂₀ (121 átomos)</option>
                  </optgroup>
                </select>
                <p className="mt-2 text-xs leading-relaxed text-[#CFC6DC]">
                  {molecule.description}
                </p>
              </>
            ) : (
              <div className="mt-3 space-y-3.5 rounded-lg border border-white/10 bg-white/[0.02] p-3.5">
                <div>
                  <label
                    htmlFor="custom-formula"
                    className="block text-[11px] font-medium text-[#CFC6DC]"
                  >
                    Nombre o fórmula química (ej. NO2, NH2, C2H5, CuCl2)
                  </label>
                  <input
                    id="custom-formula"
                    type="text"
                    value={customFormula}
                    onChange={(e) => handleCustomFormulaChange(e.target.value)}
                    placeholder="Escribe tu molécula o fórmula..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#110C20] px-3 py-2 font-mono text-xs text-white placeholder:text-white/40 focus:border-[#E6C78A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-mult"
                    className="block text-[11px] font-medium text-[#CFC6DC]"
                  >
                    Multiplicidad de espín (2S + 1)
                  </label>
                  <select
                    id="custom-mult"
                    value={customMultiplicity}
                    onChange={(e) => setCustomMultiplicity(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#110C20] px-3 py-1.5 font-mono text-xs text-white focus:border-[#E6C78A] focus:outline-none"
                  >
                    <option value={2}>2 — Doblete (S = 1/2)</option>
                    <option value={3}>3 — Triplete (S = 1)</option>
                    <option value={4}>4 — Cuartete (S = 3/2)</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#CFC6DC]">
                      Núcleos activos en EPR
                    </span>
                    <button
                      type="button"
                      onClick={addCustomNucleus}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#67E8F9] hover:text-white"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Agregar núcleo</span>
                    </button>
                  </div>

                  <div className="mt-2 space-y-2">
                    {customNuclei.map((nuc) => (
                      <div key={nuc.id} className="flex items-center gap-2">
                        <select
                          aria-label="Isótopo del núcleo"
                          value={nuc.isotopeKey}
                          onChange={(e) => updateCustomNucleusIsotope(nuc.id, e.target.value)}
                          className="flex-1 rounded-md border border-white/15 bg-[#110C20] px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#E6C78A] focus:outline-none"
                        >
                          {ISOTOPE_CATALOG.map((iso) => (
                            <option key={iso.key} value={iso.key}>
                              {iso.isotope}{iso.element} (I={iso.nuclearSpin})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          aria-label="Cantidad de núcleos equivalentes"
                          value={nuc.count}
                          onChange={(e) =>
                            updateCustomNucleusCount(
                              nuc.id,
                              Number.parseInt(e.target.value, 10) || 1
                            )
                          }
                          className="w-16 rounded-md border border-white/15 bg-[#110C20] px-2 py-1.5 text-center font-mono text-xs tabular-nums text-white focus:border-[#E6C78A] focus:outline-none"
                        />
                        {customNuclei.length > 1 && (
                          <button
                            type="button"
                            aria-label="Quitar núcleo"
                            onClick={() => removeCustomNucleus(nuc.id)}
                            className="rounded p-1.5 text-white/50 hover:bg-white/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-xyz"
                    className="block text-[11px] font-medium text-[#CFC6DC]"
                  >
                    Coordenadas XYZ (opcional, para deMon.inp)
                  </label>
                  <textarea
                    id="custom-xyz"
                    rows={3}
                    value={customXyzText}
                    onChange={(e) => setCustomXyzText(e.target.value)}
                    placeholder="Opcional: pega coordenadas cartesianas (N  0.0  0.0  0.0)"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#110C20] p-2.5 font-mono text-[11px] text-white placeholder:text-white/35 focus:border-[#E6C78A] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Functional Selection */}
          <div className="border-t border-white/10 pt-5">
            <span className="block text-xs font-medium tracking-wide text-[#E6C78A]">
              2. Funcional de intercambio y correlación
            </span>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(['VWN', 'PBE', 'PW91', 'OLYP', 'OPBE', 'BLYP'] as FunctionalId[]).map(
                (fn) => (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => setFunctional(fn)}
                    className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-medium transition-colors ${
                      functional === fn
                        ? 'border-[#F5E0B3] bg-[#F5E0B3] text-[#110C1E]'
                        : 'border-white/12 bg-white/[0.03] text-[#DDD6E8] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {fn}
                  </button>
                )
              )}
            </div>
            <p className="mt-2 text-xs text-[#CFC6DC]">{simulation.fNote}</p>
          </div>

          {/* Basis Set & Auxiliary Basis */}
          <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sim-basis"
                className="block text-xs font-medium tracking-wide text-[#E6C78A]"
              >
                3. Función de base
              </label>
              <select
                id="sim-basis"
                value={basisSet}
                onChange={(e) => setBasisSet(e.target.value as BasisSetId)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-[#110C20] px-3 py-2 font-mono text-xs text-white focus:border-[#E6C78A] focus:outline-none"
              >
                <option value="DZVP-GGA">DZVP-GGA</option>
                <option value="aug-cc-pVDZ">aug-cc-pVDZ</option>
                <option value="aug-pcS-2">aug-pcS-2</option>
                <option value="aug-pcJ-2">aug-pcJ-2</option>
                <option value="aug-cc-pVTZ">aug-cc-pVTZ</option>
                <option value="aug-cc-pVQZ">aug-cc-pVQZ</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sim-aux"
                className="block text-xs font-medium tracking-wide text-[#E6C78A]"
              >
                4. Función auxiliar ADFT
              </label>
              <select
                id="sim-aux"
                value={auxBasis}
                onChange={(e) => setAuxBasis(e.target.value as AuxBasisId)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-[#110C20] px-3 py-2 font-mono text-xs text-white focus:border-[#E6C78A] focus:outline-none"
              >
                <option value="GEN-A2">GEN-A2</option>
                <option value="GEN-A2*">GEN-A2*</option>
                <option value="GEN-A2**">GEN-A2**</option>
                <option value="GEN-A3">GEN-A3</option>
                <option value="GEN-A3*">GEN-A3*</option>
                <option value="GEN-A3**">GEN-A3**</option>
              </select>
            </div>
          </div>

          {/* Parallel MPI Processors */}
          <div className="border-t border-white/10 pt-5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="sim-mpi"
                className="font-medium tracking-wide text-[#E6C78A]"
              >
                5. Paralelización MPI (procesadores)
              </label>
              <span className="font-mono font-semibold tabular-nums text-[#67E8F9]">
                {processors} {processors === 1 ? 'núcleo' : 'núcleos'}
              </span>
            </div>
            <input
              id="sim-mpi"
              type="range"
              min={0}
              max={5}
              step={1}
              value={[1, 2, 4, 8, 16, 32].indexOf(processors)}
              onChange={(e) => {
                const options = [1, 2, 4, 8, 16, 32];
                setProcessors(options[Number(e.target.value)] ?? 8);
              }}
              className="mt-3 w-full accent-[#E6C78A]"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-white/50">
              <span>1</span>
              <span>2</span>
              <span>4</span>
              <span>8</span>
              <span>16</span>
              <span>32</span>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleRunSimulation}
              disabled={isRunning}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F5E0B3] px-4 py-2.5 text-sm font-semibold text-[#110C1E] transition-colors hover:bg-white disabled:opacity-65"
            >
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isRunning ? `Calculando SCF (${scfProgress}%)` : 'Ejecutar cálculo ADFT'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              aria-label="Restablecer parámetros óptimos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#ECE7F4] transition-colors hover:border-white/35 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restablecer</span>
            </button>
          </div>
        </div>

        {/* Right Scientific Viewport */}
        <div className="space-y-6 lg:col-span-7">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-white/12 bg-[#07050F]/80 p-4">
              <div className="text-[11px] text-[#CFC6DC]">
                {simulation.hasExpReference ? 'Error promedio vs Exp.' : 'Núcleos evaluados'}
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#67E8F9]">
                {simulation.hasExpReference
                  ? `${simulation.meanRelError.toFixed(2)}%`
                  : `${simulation.nucleiResults.length}`}
              </div>
              <div className="mt-1 text-[11px] text-white/55">
                {simulation.hasExpReference
                  ? simulation.meanRelError <= 6
                    ? '● Dentro de margen'
                    : '▲ Sensible a base'
                  : 'Molécula propia'}
              </div>
            </div>

            <div className="rounded-xl border border-white/12 bg-[#07050F]/80 p-4">
              <div className="text-[11px] text-[#CFC6DC]">Tiempo ADFT ({processors} MPI)</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F5E0B3]">
                {simulation.adftTimeSec < 60
                  ? `${simulation.adftTimeSec.toFixed(1)} s`
                  : `${(simulation.adftTimeSec / 60).toFixed(1)} min`}
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-white/55">
                Aceleración {simulation.speedup.toFixed(1)}×
              </div>
            </div>

            <div className="rounded-xl border border-white/12 bg-[#07050F]/80 p-4">
              <div className="text-[11px] text-[#CFC6DC]">Costo CCSD(T) est.</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F0A6CA]">
                {simulation.ccsdTimeSec < 120
                  ? `${simulation.ccsdTimeSec.toFixed(0)} s`
                  : simulation.ccsdTimeSec < 7200
                  ? `${(simulation.ccsdTimeSec / 60).toFixed(0)} min`
                  : `${(simulation.ccsdTimeSec / 3600).toFixed(1)} h`}
              </div>
              <div className="mt-1 text-[11px] text-white/55">Alta correlación</div>
            </div>

            <div className="rounded-xl border border-white/12 bg-[#07050F]/80 p-4">
              <div className="text-[11px] text-[#CFC6DC]">Funciones de base</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-white">
                {simulation.totalBasisFunctions}
              </div>
              <div className="mt-1 font-mono text-[11px] text-white/55">
                {molecule.spinLabel}
              </div>
            </div>
          </div>

          {/* Interactive EPR First-Derivative Spectrum */}
          <div className="rounded-xl border border-white/12 bg-[#07050F]/85 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">
                  Espectro EPR simulado (1.ª derivada) — {molecule.formula}
                </h3>
                <p className="text-xs text-[#CFC6DC]">
                  Banda X (~9.47 GHz) · Mueve el cursor sobre el espectro para inspeccionar el campo magnético
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#67E8F9]">
                  <span className="inline-block h-0.5 w-4 bg-[#67E8F9]" />
                  ADFT (deMon2k)
                </span>
                {simulation.hasExpReference && (
                  <span className="inline-flex items-center gap-1.5 text-[#E879F9]">
                    <span className="inline-block h-0.5 w-4 border-t border-dashed border-[#E879F9]" />
                    Experimental
                  </span>
                )}
              </div>
            </div>

            <div className="relative mt-4">
              {activeHoverPoint && (
                <div className="pointer-events-none absolute top-2 right-2 z-10 rounded-lg border border-white/15 bg-[#090712]/90 px-3 py-1.5 font-mono text-[11px] tabular-nums text-white">
                  <span>B = {activeHoverPoint.field.toFixed(1)} G</span>
                  <span className="mx-2 text-white/40">|</span>
                  <span className="text-[#67E8F9]">
                    ADFT: {activeHoverPoint.sim.toFixed(2)}
                  </span>
                </div>
              )}

              <svg
                key={runVersion}
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-auto w-full cursor-crosshair select-none"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = (e.clientX - rect.left) / rect.width;
                  const svgX = relX * svgW;
                  const frac = Math.max(0, Math.min(1, (svgX - padX) / plotW));
                  setHoverIdx(Math.round(frac * (spectrum.points.length - 1)));
                }}
                onMouseLeave={() => setHoverIdx(null)}
                role="img"
                aria-label={`Espectro EPR simulado para ${molecule.name}`}
              >
                <line
                  x1={padX}
                  y1={padY + plotH / 2}
                  x2={svgW - padX}
                  y2={padY + plotH / 2}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                <line
                  x1={padX}
                  y1={padY}
                  x2={padX}
                  y2={svgH - padY}
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="1"
                />
                <line
                  x1={svgW - padX}
                  y1={padY}
                  x2={svgW - padX}
                  y2={svgH - padY}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1"
                />

                {simulation.hasExpReference && (
                  <path
                    d={expPath}
                    fill="none"
                    stroke="#E879F9"
                    strokeOpacity="0.72"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                  />
                )}

                <path
                  d={simPath}
                  fill="none"
                  stroke="#67E8F9"
                  strokeWidth="2.1"
                />

                {hoverIdx !== null && activeHoverPoint && (
                  <g>
                    <line
                      x1={toX(hoverIdx)}
                      y1={padY}
                      x2={toX(hoverIdx)}
                      y2={svgH - padY}
                      stroke="rgba(230,199,138,0.45)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={toX(hoverIdx)}
                      cy={toY(activeHoverPoint.sim)}
                      r="4"
                      fill="#E6C78A"
                    />
                  </g>
                )}

                <text
                  x={padX}
                  y={svgH - 4}
                  fill="rgba(255,255,255,0.5)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {spectrum.minField} G
                </text>
                <text
                  x={svgW / 2}
                  y={svgH - 4}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.55)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Campo magnético B₀ (Gauss)
                </text>
                <text
                  x={svgW - padX}
                  y={svgH - 4}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.5)"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {spectrum.maxField} G
                </text>
              </svg>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto rounded-xl border border-white/12 bg-[#07050F]/80">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/12 text-[#CFC6DC]">
                  <th className="px-4 py-3 font-medium">Núcleo</th>
                  <th className="px-4 py-3 font-medium">Experimental ({unit})</th>
                  <th className="px-4 py-3 font-medium">CCSD(T) ({unit})</th>
                  <th className="px-4 py-3 font-medium">ADFT ({unit})</th>
                  <th className="px-4 py-3 font-medium">Contacto Fermi</th>
                  <th className="px-4 py-3 font-medium">Error rel.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 font-mono tabular-nums text-[#ECE7F4]">
                {simulation.nucleiResults.map((nuc, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-semibold text-white">
                      <sup>{nuc.isotope}</sup>
                      {nuc.element}
                      {nuc.count > 1 ? ` (×${nuc.count})` : ''}
                    </td>
                    <td className="px-4 py-3 text-[#E879F9]">
                      {nuc.expMHz !== null
                        ? nuc.expDisplay.startsWith('<')
                          ? unit === 'MHz'
                            ? '<5.0'
                            : '<1.78'
                          : formatVal(nuc.expMHz, unit)
                        : 'N/D'}
                    </td>
                    <td className="px-4 py-3 text-[#DDD6E8]">
                      {nuc.ccsdMHz !== null ? formatVal(nuc.ccsdMHz, unit) : 'Inviable'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#67E8F9]">
                      {formatVal(nuc.calcIsoMHz, unit)}
                    </td>
                    <td className="px-4 py-3 text-white/75">
                      {formatVal(nuc.fermiMHz, unit)}
                    </td>
                    <td className="px-4 py-3 text-[#F5E0B3]">
                      {nuc.relErrPct !== null ? `${nuc.relErrPct.toFixed(2)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Tray: Fullerene Scaling & Generated deMon.inp */}
      <div className="grid grid-cols-1 gap-8 border-t border-white/12 pt-8 lg:grid-cols-12">
        <div className="rounded-xl border border-white/12 bg-[#07050F]/80 p-5 lg:col-span-7">
          <h3 className="font-serif text-xl font-semibold text-[#F5E0B3]">
            Comportamiento en fulerenos crecientes (N@C₆₀ → N@C₁₂₀)
          </h3>
          <p className="mt-1 text-xs text-[#CFC6DC]">
            Variación de la constante hiperfina del nitrógeno encapsulado (¹⁴N) y tiempo de cómputo con la configuración seleccionada ({functional} / {basisSet} / {auxBasis}).
          </p>

          <div className="mt-5 space-y-4">
            {fullereneScaling.map((row) => {
              const maxMHz = 18;
              const pct = Math.min(100, (row.aSimMHz / maxMHz) * 100);
              const isCurrent = moleculeMode === 'preset' && row.id === moleculeId;
              return (
                <div
                  key={row.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    isCurrent
                      ? 'border-[#E6C78A]/60 bg-white/[0.05]'
                      : 'border-white/8 bg-white/[0.02]'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMoleculeMode('preset');
                        setMoleculeId(row.id);
                      }}
                      className="font-mono font-semibold text-white hover:text-[#F5E0B3]"
                    >
                      {row.formula}{' '}
                      <span className="font-normal text-white/55">
                        ({row.atoms} átomos)
                      </span>
                    </button>
                    <div className="font-mono tabular-nums text-[#CFC6DC]">
                      <span>
                        A_iso ={' '}
                        <strong className="text-[#67E8F9]">
                          {formatVal(row.aSimMHz, unit)} {unit}
                        </strong>
                      </span>
                      <span className="mx-2 text-white/30">·</span>
                      <span>
                        ADFT:{' '}
                        {row.adftTimeSec < 60
                          ? `${row.adftTimeSec.toFixed(1)} s`
                          : `${(row.adftTimeSec / 60).toFixed(1)} min`}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#A855F7] via-[#67E8F9] to-[#E6C78A] transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#07050F]/90 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">
                  Archivo de entrada <span className="font-mono text-base text-[#E6C78A]">deMon.inp</span>
                </h3>
                <p className="mt-0.5 text-xs text-[#CFC6DC]">
                  Script generado dinámicamente para ejecutar el módulo HFC.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyInput}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#ECE7F4] transition-colors hover:border-white/35 hover:text-white"
              >
                {copiedInput ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#E6C78A]" aria-hidden="true" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/50 p-4 font-mono text-xs leading-relaxed text-[#D8F3FF]">
              <code>{demonInputFile}</code>
            </pre>
          </div>

          <p className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-white/55">
            Nota: Simulación interactiva con fines educativos y de demostración basada en los parámetros metodológicos (funcionales, bases y sistemas de prueba) del proyecto en deMon2k.
          </p>
        </div>
      </div>
    </div>
  );
}
