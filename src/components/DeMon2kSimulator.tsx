import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Play, RotateCcw } from 'lucide-react';
import { LinuxTerminal } from './LinuxTerminal';

type FunctionalId = 'PBE' | 'VWN' | 'PW91' | 'OLYP' | 'OPBE' | 'BLYP';
type BasisSetId =
  | 'DZVP-GGA'
  | 'aug-pcS-2'
  | 'aug-pcJ-2'
  | 'aug-cc-pVDZ'
  | 'aug-cc-pVTZ'
  | 'aug-cc-pVQZ';
type AuxBasisId =
  | 'GEN-A2'
  | 'GEN-A2*'
  | 'GEN-A2**'
  | 'GEN-A3'
  | 'GEN-A3*'
  | 'GEN-A3**';
type UnitMode = 'MHz' | 'G';

interface NucleusSpec {
  isotope: string;
  element: string;
  nuclearSpin: number; // I (0.5, 1, 1.5)
  count: number;
  expMHz: number | null; // null when "<5.0" or bound
  expDisplay: string;
  ccsdMHz: number | null;
  fermiRatio: number; // fraction of A_iso from Fermi contact
  dipolarMHz: number; // anisotropic T_zz component
  spinOrbitMHz: number; // paramagnetic spin-orbit contribution
}

interface MoleculeSpec {
  id: string;
  name: string;
  formula: string;
  atomsCount: number;
  multiplicity: number;
  spinLabel: string;
  category: 'referencia' | 'validacion' | 'fulereno';
  description: string;
  baseTimeSec: number; // 1-core ADFT reference seconds
  ccsdTimeFactor: number; // multiplier for high-correlation reference
  nuclei: NucleusSpec[];
  xyzPreview: string[];
}

const MOLECULES: MoleculeSpec[] = [
  {
    id: 'ch3',
    name: 'Radical metilo',
    formula: '·CH₃',
    atomsCount: 4,
    multiplicity: 2,
    spinLabel: 'S = 1/2 (doblete)',
    category: 'referencia',
    description:
      'Molécula de referencia inicial descrita en la metodología para verificar el módulo HFC antes de procesar el conjunto completo.',
    baseTimeSec: 1.8,
    ccsdTimeFactor: 42,
    nuclei: [
      {
        isotope: '13',
        element: 'C',
        nuclearSpin: 0.5,
        count: 1,
        expMHz: 107.6,
        expDisplay: '107.6',
        ccsdMHz: 106.4,
        fermiRatio: 0.94,
        dipolarMHz: 61.2,
        spinOrbitMHz: 1.4,
      },
      {
        isotope: '1',
        element: 'H',
        nuclearSpin: 0.5,
        count: 3,
        expMHz: -64.5,
        expDisplay: '-64.5',
        ccsdMHz: -64.9,
        fermiRatio: 0.97,
        dipolarMHz: 18.4,
        spinOrbitMHz: -0.3,
      },
    ],
    xyzPreview: [
      'C     0.000000    0.000000    0.000000',
      'H     1.079000    0.000000    0.000000',
      'H    -0.539500    0.934441    0.000000',
      'H    -0.539500   -0.934441    0.000000',
    ],
  },
  {
    id: 'bef',
    name: 'Fluoruro de berilio',
    formula: 'BeF',
    atomsCount: 2,
    multiplicity: 2,
    spinLabel: 'S = 1/2 (doblete)',
    category: 'validacion',
    description:
      'Sistema diatómico paramagnético incluido en el conjunto de validación experimental contra datos de acoplamiento hiperfino.',
    baseTimeSec: 1.1,
    ccsdTimeFactor: 28,
    nuclei: [
      {
        isotope: '9',
        element: 'Be',
        nuclearSpin: 1.5,
        count: 1,
        expMHz: -294.0,
        expDisplay: '-294.0',
        ccsdMHz: -291.8,
        fermiRatio: 0.98,
        dipolarMHz: -12.6,
        spinOrbitMHz: -1.1,
      },
      {
        isotope: '19',
        element: 'F',
        nuclearSpin: 0.5,
        count: 1,
        expMHz: 229.0,
        expDisplay: '229.0',
        ccsdMHz: 226.5,
        fermiRatio: 0.89,
        dipolarMHz: 148.0,
        spinOrbitMHz: 4.8,
      },
    ],
    xyzPreview: [
      'Be    0.000000    0.000000    0.000000',
      'F     0.000000    0.000000    1.361000',
    ],
  },
  {
    id: 'beh',
    name: 'Hidruro de berilio',
    formula: 'BeH',
    atomsCount: 2,
    multiplicity: 2,
    spinLabel: 'S = 1/2 (doblete)',
    category: 'validacion',
    description:
      'Radical diatómico ligero útil para calibrar la sensibilidad del término de contacto de Fermi frente a la densidad auxiliar.',
    baseTimeSec: 0.9,
    ccsdTimeFactor: 22,
    nuclei: [
      {
        isotope: '9',
        element: 'Be',
        nuclearSpin: 1.5,
        count: 1,
        expMHz: 199.3,
        expDisplay: '199.3',
        ccsdMHz: 198.1,
        fermiRatio: 0.99,
        dipolarMHz: -9.4,
        spinOrbitMHz: 0.6,
      },
      {
        isotope: '1',
        element: 'H',
        nuclearSpin: 0.5,
        count: 1,
        expMHz: 193.9,
        expDisplay: '193.9',
        ccsdMHz: 192.4,
        fermiRatio: 0.98,
        dipolarMHz: 14.2,
        spinOrbitMHz: 0.4,
      },
    ],
    xyzPreview: [
      'Be    0.000000    0.000000    0.000000',
      'H     0.000000    0.000000    1.342600',
    ],
  },
  {
    id: 'beoh',
    name: 'Hidróxido de berilio',
    formula: 'BeOH',
    atomsCount: 3,
    multiplicity: 2,
    spinLabel: 'S = 1/2 (doblete)',
    category: 'validacion',
    description:
      'Radical triatómico del conjunto de validación experimental con acoplamientos contrastantes en berilio e hidrógeno.',
    baseTimeSec: 1.4,
    ccsdTimeFactor: 34,
    nuclei: [
      {
        isotope: '9',
        element: 'Be',
        nuclearSpin: 1.5,
        count: 1,
        expMHz: 264.0,
        expDisplay: '264.0',
        ccsdMHz: 261.2,
        fermiRatio: 0.97,
        dipolarMHz: -11.8,
        spinOrbitMHz: 1.3,
      },
      {
        isotope: '1',
        element: 'H',
        nuclearSpin: 0.5,
        count: 1,
        expMHz: 3.8,
        expDisplay: '<5.0',
        ccsdMHz: 3.4,
        fermiRatio: 0.92,
        dipolarMHz: 5.1,
        spinOrbitMHz: 0.1,
      },
    ],
    xyzPreview: [
      'Be    0.000000    0.000000   -1.120000',
      'O     0.000000    0.000000    0.295000',
      'H     0.000000    0.000000    1.248000',
    ],
  },
  {
    id: 'nc60',
    name: 'Nitrógeno en fulereno C₆₀',
    formula: 'N@C₆₀',
    atomsCount: 61,
    multiplicity: 4,
    spinLabel: 'S = 3/2 (cuartete)',
    category: 'fulereno',
    description:
      'Átomo de nitrógeno encapsulado en el centro de C₆₀. El confinamiento comprime los orbitales 2s, elevando A_iso respecto al átomo libre.',
    baseTimeSec: 34.0,
    ccsdTimeFactor: 420,
    nuclei: [
      {
        isotope: '14',
        element: 'N',
        nuclearSpin: 1,
        count: 1,
        expMHz: 15.88,
        expDisplay: '15.88',
        ccsdMHz: 15.62,
        fermiRatio: 0.99,
        dipolarMHz: 0.0,
        spinOrbitMHz: 0.09,
      },
    ],
    xyzPreview: [
      'N     0.000000    0.000000    0.000000',
      'C     0.000000    3.524000    0.712000',
      'C     0.000000    3.524000   -0.712000',
      '# ... (58 átomos de carbono adicionales de la jaula C60)',
    ],
  },
  {
    id: 'nc70',
    name: 'Nitrógeno en fulereno C₇₀',
    formula: 'N@C₇₀',
    atomsCount: 71,
    multiplicity: 4,
    spinLabel: 'S = 3/2 (cuartete)',
    category: 'fulereno',
    description:
      'Jaula elipsoidal de 70 carbonos. La ligera expansión axial reduce el efecto de compresión estérica sobre el nitrógeno central.',
    baseTimeSec: 46.5,
    ccsdTimeFactor: 610,
    nuclei: [
      {
        isotope: '14',
        element: 'N',
        nuclearSpin: 1,
        count: 1,
        expMHz: 15.05,
        expDisplay: '15.05',
        ccsdMHz: 14.84,
        fermiRatio: 0.98,
        dipolarMHz: 0.42,
        spinOrbitMHz: 0.08,
      },
    ],
    xyzPreview: [
      'N     0.000000    0.000000    0.000000',
      'C     0.000000    3.548000    1.184000',
      'C     1.164000    3.351000    1.184000',
      '# ... (68 átomos de carbono adicionales de la jaula C70)',
    ],
  },
  {
    id: 'nc84',
    name: 'Nitrógeno en fulereno C₈₄',
    formula: 'N@C₈₄',
    atomsCount: 85,
    multiplicity: 4,
    spinLabel: 'S = 3/2 (cuartete)',
    category: 'fulereno',
    description:
      'Sistema grande que ilustra cómo disminuye la constante hiperfina del nitrógeno al crecer la cavidad del fulereno.',
    baseTimeSec: 64.0,
    ccsdTimeFactor: 980,
    nuclei: [
      {
        isotope: '14',
        element: 'N',
        nuclearSpin: 1,
        count: 1,
        expMHz: 12.84,
        expDisplay: '12.84',
        ccsdMHz: null,
        fermiRatio: 0.99,
        dipolarMHz: 0.14,
        spinOrbitMHz: 0.06,
      },
    ],
    xyzPreview: [
      'N     0.000000    0.000000    0.000000',
      'C     0.000000    4.092000    0.728000',
      'C     1.215000    3.910000    0.728000',
      '# ... (82 átomos de carbono adicionales de la jaula C84)',
    ],
  },
  {
    id: 'nc120',
    name: 'Nitrógeno en fulereno C₁₂₀',
    formula: 'N@C₁₂₀',
    atomsCount: 121,
    multiplicity: 4,
    spinLabel: 'S = 3/2 (cuartete)',
    category: 'fulereno',
    description:
      'Fulereno de más de 120 átomos inaccesible para Coupled-Cluster convencional, pero resoluble eficientemente con ADFT en deMon2k.',
    baseTimeSec: 118.0,
    ccsdTimeFactor: 2600,
    nuclei: [
      {
        isotope: '14',
        element: 'N',
        nuclearSpin: 1,
        count: 1,
        expMHz: 10.92,
        expDisplay: '10.92',
        ccsdMHz: null,
        fermiRatio: 0.99,
        dipolarMHz: 0.05,
        spinOrbitMHz: 0.04,
      },
    ],
    xyzPreview: [
      'N     0.000000    0.000000    0.000000',
      'C     0.000000    4.920000    0.715000',
      'C     1.345000    4.732000    0.715000',
      '# ... (118 átomos de carbono adicionales de la jaula C120)',
    ],
  },
];

const FUNCTIONAL_BIAS: Record<FunctionalId, { factor: number; cost: number; note: string }> = {
  VWN: { factor: 0.915, cost: 0.85, note: 'LDA local: subestima polarización de espín' },
  PBE: { factor: 0.978, cost: 1.0, note: 'GGA balanceado para geometría y HFC' },
  PW91: { factor: 0.971, cost: 1.04, note: 'GGA estándar con ligera desviación en núcleos ligeros' },
  OLYP: { factor: 0.986, cost: 1.08, note: 'Intercambio OPTX optimizado para densidades de espín' },
  OPBE: { factor: 0.992, cost: 1.06, note: 'Alta concordancia en constantes isotrópicas ADFT' },
  BLYP: { factor: 0.968, cost: 1.02, note: 'GGA clásico con buena estabilidad en radicales' },
};

const BASIS_ACCURACY: Record<BasisSetId, { factor: number; cost: number; funcsPerAtom: number }> = {
  'DZVP-GGA': { factor: 0.942, cost: 0.72, funcsPerAtom: 15 },
  'aug-cc-pVDZ': { factor: 0.965, cost: 1.05, funcsPerAtom: 23 },
  'aug-pcS-2': { factor: 0.994, cost: 1.38, funcsPerAtom: 34 },
  'aug-pcJ-2': { factor: 0.996, cost: 1.44, funcsPerAtom: 36 },
  'aug-cc-pVTZ': { factor: 0.991, cost: 1.95, funcsPerAtom: 46 },
  'aug-cc-pVQZ': { factor: 0.998, cost: 3.4, funcsPerAtom: 80 },
};

const AUX_ACCURACY: Record<AuxBasisId, { factor: number; cost: number }> = {
  'GEN-A2': { factor: 0.976, cost: 0.86 },
  'GEN-A2*': { factor: 0.991, cost: 1.0 },
  'GEN-A2**': { factor: 0.995, cost: 1.14 },
  'GEN-A3': { factor: 0.989, cost: 1.12 },
  'GEN-A3*': { factor: 0.997, cost: 1.28 },
  'GEN-A3**': { factor: 0.999, cost: 1.42 },
};

const GHZ_TO_GAUSS = 1 / 2.802495; // 1 MHz = 0.356825 G for g_e

function formatVal(mhz: number, unit: UnitMode): string {
  const val = unit === 'MHz' ? mhz : mhz * GHZ_TO_GAUSS;
  return val.toFixed(2);
}

interface EprPoint {
  field: number;
  sim: number;
  exp: number;
}

function generateEprSpectrum(
  nuclei: { spin: number; count: number; aSimG: number; aExpG: number }[]
): { points: EprPoint[]; minField: number; maxField: number } {
  const center = 3380; // X-band ~9.47 GHz center field in Gauss

  const buildLines = (useExp: boolean): { pos: number; weight: number }[] => {
    let lines = [{ pos: center, weight: 1 }];
    for (const nuc of nuclei) {
      const a = Math.abs(useExp ? nuc.aExpG : nuc.aSimG);
      const twoIPlus1 = Math.round(2 * nuc.spin + 1);
      for (let c = 0; c < nuc.count; c++) {
        const nextLines: { pos: number; weight: number }[] = [];
        for (const line of lines) {
          for (let mIdx = 0; mIdx < twoIPlus1; mIdx++) {
            const mI = -nuc.spin + mIdx;
            nextLines.push({
              pos: line.pos + mI * a,
              weight: line.weight / twoIPlus1,
            });
          }
        }
        lines = nextLines;
      }
    }
    return lines;
  };

  const simLines = buildLines(false);
  const expLines = buildLines(true);
  const allPos = [...simLines, ...expLines].map((l) => l.pos);
  const span = Math.max(25, Math.max(...allPos) - Math.min(...allPos));
  const pad = Math.max(12, span * 0.25);
  const minField = Math.floor(center - span / 2 - pad);
  const maxField = Math.ceil(center + span / 2 + pad);
  const gamma = Math.max(1.4, span * 0.022);

  const sampleCount = 240;
  const raw: EprPoint[] = [];
  let maxAbs = 0.0001;

  for (let i = 0; i <= sampleCount; i++) {
    const field = minField + ((maxField - minField) * i) / sampleCount;
    let sim = 0;
    let exp = 0;

    for (const l of simLines) {
      const dx = (field - l.pos) / gamma;
      sim += l.weight * (-2 * dx * Math.exp(-dx * dx));
    }
    for (const l of expLines) {
      const dx = (field - l.pos) / gamma;
      exp += l.weight * (-2 * dx * Math.exp(-dx * dx));
    }
    maxAbs = Math.max(maxAbs, Math.abs(sim), Math.abs(exp));
    raw.push({ field, sim, exp });
  }

  return {
    minField,
    maxField,
    points: raw.map((p) => ({
      field: p.field,
      sim: p.sim / maxAbs,
      exp: p.exp / maxAbs,
    })),
  };
}

export function DeMon2kSimulator() {
  const [moleculeId, setMoleculeId] = useState<string>('ch3');
  const [functional, setFunctional] = useState<FunctionalId>('OPBE');
  const [basisSet, setBasisSet] = useState<BasisSetId>('aug-pcJ-2');
  const [auxBasis, setAuxBasis] = useState<AuxBasisId>('GEN-A3*');
  const [processors, setProcessors] = useState<number>(8);
  const [unit, setUnit] = useState<UnitMode>('MHz');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [scfProgress, setScfProgress] = useState<number>(100);
  const [runVersion, setRunVersion] = useState<number>(1);
  const [copiedInput, setCopiedInput] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const runTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) {
        window.clearInterval(runTimerRef.current);
      }
    };
  }, []);

  const molecule = useMemo(
    () => MOLECULES.find((m) => m.id === moleculeId) ?? MOLECULES[0],
    [moleculeId]
  );

  const simulation = useMemo(() => {
    const fInfo = FUNCTIONAL_BIAS[functional];
    const bInfo = BASIS_ACCURACY[basisSet];
    const aInfo = AUX_ACCURACY[auxBasis];

    const combinedFactor = fInfo.factor * 0.48 + bInfo.factor * 0.34 + aInfo.factor * 0.18;

    const nucleiResults = molecule.nuclei.map((nuc) => {
      const refMHz = nuc.expMHz ?? 3.8;
      const calcIsoMHz = refMHz * combinedFactor;
      const fermiMHz = calcIsoMHz * nuc.fermiRatio;
      const spinPolarizationMHz = calcIsoMHz - fermiMHz - nuc.spinOrbitMHz * 0.25;
      const absErrMHz = nuc.expMHz !== null ? Math.abs(calcIsoMHz - nuc.expMHz) : null;
      const relErrPct =
        nuc.expMHz !== null && Math.abs(nuc.expMHz) > 0.1
          ? (Math.abs(calcIsoMHz - nuc.expMHz) / Math.abs(nuc.expMHz)) * 100
          : null;

      return {
        ...nuc,
        calcIsoMHz,
        fermiMHz,
        spinPolarizationMHz,
        absErrMHz,
        relErrPct,
      };
    });

    const validErrors = nucleiResults
      .map((n) => n.relErrPct)
      .filter((v): v is number => v !== null);
    const meanRelError =
      validErrors.length > 0
        ? validErrors.reduce((acc, v) => acc + v, 0) / validErrors.length
        : 0;

    // Parallel scaling efficiency (Amdahl-like MPI model for deMon2k ADFT)
    const parallelEfficiency = 1 / (0.08 + 0.92 / processors);
    const adftTimeSec =
      (molecule.baseTimeSec * fInfo.cost * bInfo.cost * aInfo.cost) /
      parallelEfficiency;
    const ccsdTimeSec = molecule.baseTimeSec * bInfo.cost * molecule.ccsdTimeFactor;

    const totalBasisFunctions = molecule.atomsCount * bInfo.funcsPerAtom;

    return {
      nucleiResults,
      meanRelError,
      adftTimeSec,
      ccsdTimeSec,
      speedup: parallelEfficiency,
      totalBasisFunctions,
      fNote: fInfo.note,
    };
  }, [molecule, functional, basisSet, auxBasis, processors]);

  const spectrum = useMemo(() => {
    return generateEprSpectrum(
      simulation.nucleiResults.map((n) => ({
        spin: n.nuclearSpin,
        count: n.count,
        aSimG: n.calcIsoMHz * GHZ_TO_GAUSS,
        aExpG: (n.expMHz ?? n.calcIsoMHz) * GHZ_TO_GAUSS,
      }))
    );
  }, [simulation.nucleiResults]);

  const fullereneScaling = useMemo(() => {
    const fullereneIds = ['nc60', 'nc70', 'nc84', 'nc120'];
    const fInfo = FUNCTIONAL_BIAS[functional];
    const bInfo = BASIS_ACCURACY[basisSet];
    const aInfo = AUX_ACCURACY[auxBasis];
    const combinedFactor = fInfo.factor * 0.48 + bInfo.factor * 0.34 + aInfo.factor * 0.18;
    const parallelEfficiency = 1 / (0.08 + 0.92 / processors);

    return fullereneIds.map((id) => {
      const m = MOLECULES.find((item) => item.id === id)!;
      const n14 = m.nuclei[0];
      const adftTime =
        (m.baseTimeSec * fInfo.cost * bInfo.cost * aInfo.cost) / parallelEfficiency;
      const ccsdTime = m.baseTimeSec * bInfo.cost * m.ccsdTimeFactor;
      return {
        id: m.id,
        formula: m.formula,
        atoms: m.atomsCount,
        aSimMHz: (n14.expMHz ?? 10) * combinedFactor,
        aExpMHz: n14.expMHz ?? 10,
        adftTimeSec: adftTime,
        ccsdTimeSec: ccsdTime,
      };
    });
  }, [functional, basisSet, auxBasis, processors]);

  const demonInputFile = useMemo(() => {
    const auxKeyword = auxBasis.replace('**', '2').replace('*', 'S');
    return [
      `TITLE ${molecule.name} (${molecule.formula}) - Validacion HFC ADFT`,
      `# Ejecucion paralela MPI: ${processors} procesadores`,
      `MULTIPLICITY ${molecule.multiplicity}`,
      `VXCTYPE AUXIS ${functional}`,
      `BASIS (${basisSet})`,
      `AUXIS (${auxBasis})`,
      `GRID FINE`,
      `SCFTYPE UKS TOL=1.0E-8 MAX=100`,
      `EPR HYPERFINE`,
      `PRINT ${auxKeyword} EPR`,
      `GEOMETRY CARTESIAN ANGSTROM`,
      ...molecule.xyzPreview,
    ].join('\n');
  }, [molecule, functional, basisSet, auxBasis, processors]);

  const handleRunSimulation = () => {
    if (runTimerRef.current !== null) {
      window.clearInterval(runTimerRef.current);
    }
    setIsRunning(true);
    setScfProgress(12);
    let step = 12;
    runTimerRef.current = window.setInterval(() => {
      step += 22;
      if (step >= 100) {
        setScfProgress(100);
        setIsRunning(false);
        setRunVersion((v) => v + 1);
        if (runTimerRef.current !== null) {
          window.clearInterval(runTimerRef.current);
          runTimerRef.current = null;
        }
      } else {
        setScfProgress(step);
      }
    }, 95);
  };

  const handleResetDefaults = () => {
    setMoleculeId('ch3');
    setFunctional('OPBE');
    setBasisSet('aug-pcJ-2');
    setAuxBasis('GEN-A3*');
    setProcessors(8);
    setUnit('MHz');
    handleRunSimulation();
  };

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

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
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
            <label
              htmlFor="sim-molecule"
              className="block text-xs font-medium tracking-wide text-[#E6C78A]"
            >
              1. Sistema molecular de prueba
            </label>
            <select
              id="sim-molecule"
              value={moleculeId}
              onChange={(e) => {
                setMoleculeId(e.target.value);
                handleRunSimulation();
              }}
              className="mt-2 w-full rounded-lg border border-white/15 bg-[#110C20] px-3.5 py-2.5 text-sm text-white focus:border-[#E6C78A] focus:outline-none"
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
              <div className="text-[11px] text-[#CFC6DC]">Error promedio vs Exp.</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#67E8F9]">
                {simulation.meanRelError.toFixed(2)}%
              </div>
              <div className="mt-1 text-[11px] text-white/55">
                {simulation.meanRelError <= 6
                  ? '● Dentro de margen'
                  : '▲ Sensible a base'}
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
                <span className="inline-flex items-center gap-1.5 text-[#E879F9]">
                  <span className="inline-block h-0.5 w-4 border-t border-dashed border-[#E879F9]" />
                  Experimental
                </span>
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
                {/* Grid lines */}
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

                {/* Experimental dashed reference curve */}
                <path
                  d={expPath}
                  fill="none"
                  stroke="#E879F9"
                  strokeOpacity="0.72"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                />

                {/* ADFT calculated solid curve */}
                <path
                  d={simPath}
                  fill="none"
                  stroke="#67E8F9"
                  strokeWidth="2.1"
                />

                {/* Crosshair */}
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

                {/* Axis labels */}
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

          {/* Results Table: Nuclei & 4 Theoretical Contributions */}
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
        {/* N@C60 -> N@C120 Scaling Chart */}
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
              const isCurrent = row.id === moleculeId;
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
                      onClick={() => setMoleculeId(row.id)}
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

        {/* Live deMon.inp Input Deck */}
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

      {/* Integrated Linux Bash Terminal Simulator */}
      <div className="space-y-4 border-t border-white/12 pt-8">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-[#F5E0B3]">
            Simulador de terminal Linux (deMon2k HPC)
          </h3>
          <p className="mt-1 text-xs text-[#CFC6DC]">
            Practica comandos de Linux para inspeccionar el archivo de entrada <span className="font-mono text-white">deMon.inp</span>, ejecutar <span className="font-mono text-[#67E8F9]">mpirun -np {processors} deMon.x</span>, filtrar resultados con <span className="font-mono text-white">grep</span> o correr el script de análisis estadístico.
          </p>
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
    </div>
  );
}
