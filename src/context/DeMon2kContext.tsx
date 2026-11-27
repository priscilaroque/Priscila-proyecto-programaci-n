import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type FunctionalId = 'PBE' | 'VWN' | 'PW91' | 'OLYP' | 'OPBE' | 'BLYP';
export type BasisSetId =
  | 'DZVP-GGA'
  | 'aug-pcS-2'
  | 'aug-pcJ-2'
  | 'aug-cc-pVDZ'
  | 'aug-cc-pVTZ'
  | 'aug-cc-pVQZ';
export type AuxBasisId =
  | 'GEN-A2'
  | 'GEN-A2*'
  | 'GEN-A2**'
  | 'GEN-A3'
  | 'GEN-A3*'
  | 'GEN-A3**';
export type UnitMode = 'MHz' | 'G';

export interface NucleusSpec {
  isotope: string;
  element: string;
  nuclearSpin: number;
  count: number;
  expMHz: number | null;
  expDisplay: string;
  ccsdMHz: number | null;
  fermiRatio: number;
  dipolarMHz: number;
  spinOrbitMHz: number;
}

export interface MoleculeSpec {
  id: string;
  name: string;
  formula: string;
  atomsCount: number;
  multiplicity: number;
  spinLabel: string;
  category: 'referencia' | 'validacion' | 'fulereno';
  description: string;
  baseTimeSec: number;
  ccsdTimeFactor: number;
  nuclei: NucleusSpec[];
  xyzPreview: string[];
}

export interface CustomNucleusInput {
  id: number;
  isotopeKey: string;
  count: number;
}

export interface IsotopePreset {
  key: string;
  isotope: string;
  element: string;
  nuclearSpin: number;
  typicalIsoMHz: number;
  fermiRatio: number;
  dipolarMHz: number;
  spinOrbitMHz: number;
}

export interface EprPoint {
  field: number;
  sim: number;
  exp: number;
}

export interface NucleusResult extends NucleusSpec {
  calcIsoMHz: number;
  fermiMHz: number;
  spinPolarizationMHz: number;
  absErrMHz: number | null;
  relErrPct: number | null;
}

export const GHZ_TO_GAUSS = 1 / 2.802495;

export function formatVal(mhz: number, unit: UnitMode): string {
  const val = unit === 'MHz' ? mhz : mhz * GHZ_TO_GAUSS;
  return val.toFixed(2);
}

export const MOLECULES: MoleculeSpec[] = [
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

export const FUNCTIONAL_BIAS: Record<FunctionalId, { factor: number; cost: number; note: string }> = {
  VWN: { factor: 0.915, cost: 0.85, note: 'LDA local: subestima polarización de espín' },
  PBE: { factor: 0.978, cost: 1.0, note: 'GGA balanceado para geometría y HFC' },
  PW91: { factor: 0.971, cost: 1.04, note: 'GGA estándar con ligera desviación en núcleos ligeros' },
  OLYP: { factor: 0.986, cost: 1.08, note: 'Intercambio OPTX optimizado para densidades de espín' },
  OPBE: { factor: 0.992, cost: 1.06, note: 'Alta concordancia en constantes isotrópicas ADFT' },
  BLYP: { factor: 0.968, cost: 1.02, note: 'GGA clásico con buena estabilidad en radicales' },
};

export const BASIS_ACCURACY: Record<BasisSetId, { factor: number; cost: number; funcsPerAtom: number }> = {
  'DZVP-GGA': { factor: 0.942, cost: 0.72, funcsPerAtom: 15 },
  'aug-cc-pVDZ': { factor: 0.965, cost: 1.05, funcsPerAtom: 23 },
  'aug-pcS-2': { factor: 0.994, cost: 1.38, funcsPerAtom: 34 },
  'aug-pcJ-2': { factor: 0.996, cost: 1.44, funcsPerAtom: 36 },
  'aug-cc-pVTZ': { factor: 0.991, cost: 1.95, funcsPerAtom: 46 },
  'aug-cc-pVQZ': { factor: 0.998, cost: 3.4, funcsPerAtom: 80 },
};

export const AUX_ACCURACY: Record<AuxBasisId, { factor: number; cost: number }> = {
  'GEN-A2': { factor: 0.976, cost: 0.86 },
  'GEN-A2*': { factor: 0.991, cost: 1.0 },
  'GEN-A2**': { factor: 0.995, cost: 1.14 },
  'GEN-A3': { factor: 0.989, cost: 1.12 },
  'GEN-A3*': { factor: 0.997, cost: 1.28 },
  'GEN-A3**': { factor: 0.999, cost: 1.42 },
};

export const ISOTOPE_CATALOG: IsotopePreset[] = [
  { key: '1H', isotope: '1', element: 'H', nuclearSpin: 0.5, typicalIsoMHz: -58.4, fermiRatio: 0.97, dipolarMHz: 14.2, spinOrbitMHz: -0.2 },
  { key: '2H', isotope: '2', element: 'H', nuclearSpin: 1, typicalIsoMHz: -8.96, fermiRatio: 0.97, dipolarMHz: 2.18, spinOrbitMHz: -0.03 },
  { key: '9Be', isotope: '9', element: 'Be', nuclearSpin: 1.5, typicalIsoMHz: 215.0, fermiRatio: 0.98, dipolarMHz: -11.0, spinOrbitMHz: 0.8 },
  { key: '11B', isotope: '11', element: 'B', nuclearSpin: 1.5, typicalIsoMHz: 142.5, fermiRatio: 0.93, dipolarMHz: 28.4, spinOrbitMHz: 1.2 },
  { key: '13C', isotope: '13', element: 'C', nuclearSpin: 0.5, typicalIsoMHz: 108.2, fermiRatio: 0.94, dipolarMHz: 56.0, spinOrbitMHz: 1.4 },
  { key: '14N', isotope: '14', element: 'N', nuclearSpin: 1, typicalIsoMHz: 46.8, fermiRatio: 0.96, dipolarMHz: 32.5, spinOrbitMHz: 0.9 },
  { key: '15N', isotope: '15', element: 'N', nuclearSpin: 0.5, typicalIsoMHz: -65.6, fermiRatio: 0.96, dipolarMHz: -45.6, spinOrbitMHz: -1.3 },
  { key: '17O', isotope: '17', element: 'O', nuclearSpin: 2.5, typicalIsoMHz: -62.3, fermiRatio: 0.91, dipolarMHz: -48.0, spinOrbitMHz: 1.9 },
  { key: '19F', isotope: '19', element: 'F', nuclearSpin: 0.5, typicalIsoMHz: 234.0, fermiRatio: 0.89, dipolarMHz: 142.0, spinOrbitMHz: 4.5 },
  { key: '27Al', isotope: '27', element: 'Al', nuclearSpin: 2.5, typicalIsoMHz: 168.0, fermiRatio: 0.96, dipolarMHz: 18.2, spinOrbitMHz: 1.6 },
  { key: '29Si', isotope: '29', element: 'Si', nuclearSpin: 0.5, typicalIsoMHz: -195.0, fermiRatio: 0.95, dipolarMHz: -36.0, spinOrbitMHz: -2.1 },
  { key: '31P', isotope: '31', element: 'P', nuclearSpin: 0.5, typicalIsoMHz: 312.0, fermiRatio: 0.94, dipolarMHz: 94.0, spinOrbitMHz: 3.4 },
  { key: '33S', isotope: '33', element: 'S', nuclearSpin: 1.5, typicalIsoMHz: 38.5, fermiRatio: 0.90, dipolarMHz: 24.0, spinOrbitMHz: 1.8 },
  { key: '35Cl', isotope: '35', element: 'Cl', nuclearSpin: 1.5, typicalIsoMHz: 29.4, fermiRatio: 0.88, dipolarMHz: 31.0, spinOrbitMHz: 2.9 },
  { key: '51V', isotope: '51', element: 'V', nuclearSpin: 3.5, typicalIsoMHz: -252.0, fermiRatio: 0.87, dipolarMHz: -88.0, spinOrbitMHz: 14.0 },
  { key: '55Mn', isotope: '55', element: 'Mn', nuclearSpin: 2.5, typicalIsoMHz: 248.0, fermiRatio: 0.92, dipolarMHz: 24.0, spinOrbitMHz: 9.5 },
  { key: '63Cu', isotope: '63', element: 'Cu', nuclearSpin: 1.5, typicalIsoMHz: -215.0, fermiRatio: 0.85, dipolarMHz: -165.0, spinOrbitMHz: 26.0 },
];

const ELEMENT_DEFAULT_ISOTOPE: Record<string, string> = {
  H: '1H',
  D: '2H',
  Be: '9Be',
  B: '11B',
  C: '13C',
  N: '14N',
  O: '17O',
  F: '19F',
  Al: '27Al',
  Si: '29Si',
  P: '31P',
  S: '33S',
  Cl: '35Cl',
  V: '51V',
  Mn: '55Mn',
  Cu: '63Cu',
};

function parseFormulaToAtoms(formulaText: string): { key: string; count: number }[] {
  const cleaned = formulaText.replace(/[·•+\-\s()[\]@]/g, '');
  const regex = /([A-Z][a-z]?)(\d*)/g;
  const counts: Record<string, number> = {};
  let match: RegExpExecArray | null;

  while ((match = regex.exec(cleaned)) !== null) {
    const sym = match[1];
    const num = match[2] ? Math.max(1, Number.parseInt(match[2], 10)) : 1;
    const isoKey = ELEMENT_DEFAULT_ISOTOPE[sym];
    if (isoKey) {
      counts[isoKey] = (counts[isoKey] ?? 0) + num;
    }
  }

  return Object.entries(counts).map(([key, count]) => ({ key, count }));
}

function buildAutoXyzFromNuclei(nuclei: { element: string; count: number }[]): string[] {
  const coords: string[] = [];
  let atomIdx = 0;
  for (const nuc of nuclei) {
    const cap = Math.min(nuc.count, 12);
    for (let i = 0; i < cap; i++) {
      if (atomIdx === 0) {
        coords.push(`${nuc.element.padEnd(5, ' ')} 0.000000    0.000000    0.000000`);
      } else {
        const angle = atomIdx * 2.39996;
        const radius = 1.18 + Math.floor(atomIdx / 6) * 0.95;
        const x = (radius * Math.cos(angle)).toFixed(6);
        const y = (radius * Math.sin(angle)).toFixed(6);
        const z = ((atomIdx % 2 === 0 ? 1 : -1) * 0.35 * Math.floor(atomIdx / 3)).toFixed(6);
        coords.push(
          `${nuc.element.padEnd(5, ' ')} ${x.padStart(9, ' ')}   ${y.padStart(9, ' ')}   ${z.padStart(9, ' ')}`
        );
      }
      atomIdx++;
    }
    if (nuc.count > 12) {
      coords.push(`# ... (+${nuc.count - 12} átomos adicionales de ${nuc.element})`);
    }
  }
  return coords.length > 0 ? coords : ['N     0.000000    0.000000    0.000000'];
}

function generateEprSpectrum(
  nuclei: { spin: number; count: number; aSimG: number; aExpG: number }[]
): { points: EprPoint[]; minField: number; maxField: number } {
  const center = 3380;

  const buildLines = (useExp: boolean): { pos: number; weight: number }[] => {
    let lines = [{ pos: center, weight: 1 }];
    for (const nuc of nuclei) {
      const a = Math.abs(useExp ? nuc.aExpG : nuc.aSimG);
      const twoIPlus1 = Math.max(2, Math.round(2 * nuc.spin + 1));
      const effectiveCount = Math.min(nuc.count, 8);
      for (let c = 0; c < effectiveCount; c++) {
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
        if (nextLines.length > 140) {
          const buckets = new Map<number, { posSum: number; weight: number }>();
          for (const item of nextLines) {
            const bucketKey = Math.round(item.pos * 4);
            const prev = buckets.get(bucketKey);
            if (prev) {
              prev.posSum += item.pos * item.weight;
              prev.weight += item.weight;
            } else {
              buckets.set(bucketKey, { posSum: item.pos * item.weight, weight: item.weight });
            }
          }
          lines = Array.from(buckets.values()).map((b) => ({
            pos: b.posSum / b.weight,
            weight: b.weight,
          }));
        } else {
          lines = nextLines;
        }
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

interface DeMon2kContextValue {
  moleculeMode: 'preset' | 'custom';
  setMoleculeMode: (mode: 'preset' | 'custom') => void;
  moleculeId: string;
  setMoleculeId: (id: string) => void;
  customFormula: string;
  handleCustomFormulaChange: (val: string) => void;
  customMultiplicity: number;
  setCustomMultiplicity: (m: number) => void;
  customNuclei: CustomNucleusInput[];
  addCustomNucleus: () => void;
  updateCustomNucleusIsotope: (id: number, isotopeKey: string) => void;
  updateCustomNucleusCount: (id: number, count: number) => void;
  removeCustomNucleus: (id: number) => void;
  customXyzText: string;
  setCustomXyzText: (xyz: string) => void;
  functional: FunctionalId;
  setFunctional: (fn: FunctionalId) => void;
  basisSet: BasisSetId;
  setBasisSet: (b: BasisSetId) => void;
  auxBasis: AuxBasisId;
  setAuxBasis: (a: AuxBasisId) => void;
  processors: number;
  setProcessors: (p: number) => void;
  unit: UnitMode;
  setUnit: (u: UnitMode) => void;
  isRunning: boolean;
  scfProgress: number;
  runVersion: number;
  molecule: MoleculeSpec;
  simulation: {
    nucleiResults: NucleusResult[];
    meanRelError: number;
    hasExpReference: boolean;
    adftTimeSec: number;
    ccsdTimeSec: number;
    speedup: number;
    totalBasisFunctions: number;
    fNote: string;
  };
  spectrum: {
    points: EprPoint[];
    minField: number;
    maxField: number;
  };
  fullereneScaling: {
    id: string;
    formula: string;
    atoms: number;
    aSimMHz: number;
    aExpMHz: number;
    adftTimeSec: number;
    ccsdTimeSec: number;
  }[];
  demonInputFile: string;
  handleRunSimulation: () => void;
  handleResetDefaults: () => void;
}

const DeMon2kContext = createContext<DeMon2kContextValue | null>(null);

export function DeMon2kProvider({ children }: { children: ReactNode }) {
  const [moleculeMode, setMoleculeMode] = useState<'preset' | 'custom'>('preset');
  const [moleculeId, setMoleculeId] = useState<string>('ch3');

  const [customFormula, setCustomFormula] = useState<string>('NO2');
  const [customMultiplicity, setCustomMultiplicity] = useState<number>(2);
  const [customNuclei, setCustomNuclei] = useState<CustomNucleusInput[]>([
    { id: 1, isotopeKey: '14N', count: 1 },
    { id: 2, isotopeKey: '17O', count: 2 },
  ]);
  const [customXyzText, setCustomXyzText] = useState<string>('');

  const [functional, setFunctional] = useState<FunctionalId>('OPBE');
  const [basisSet, setBasisSet] = useState<BasisSetId>('aug-pcJ-2');
  const [auxBasis, setAuxBasis] = useState<AuxBasisId>('GEN-A3*');
  const [processors, setProcessors] = useState<number>(8);
  const [unit, setUnit] = useState<UnitMode>('MHz');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [scfProgress, setScfProgress] = useState<number>(100);
  const [runVersion, setRunVersion] = useState<number>(1);

  const customNucIdRef = useRef(10);
  const runTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (runTimerRef.current !== null) {
        window.clearInterval(runTimerRef.current);
      }
    };
  }, []);

  const handleCustomFormulaChange = (val: string) => {
    setCustomFormula(val);
    const parsed = parseFormulaToAtoms(val);
    if (parsed.length > 0) {
      setCustomNuclei(
        parsed.map((p) => ({
          id: ++customNucIdRef.current,
          isotopeKey: p.key,
          count: p.count,
        }))
      );
    }
  };

  const addCustomNucleus = () => {
    setCustomNuclei((prev) => [
      ...prev,
      { id: ++customNucIdRef.current, isotopeKey: '1H', count: 1 },
    ]);
  };

  const updateCustomNucleusIsotope = (id: number, isotopeKey: string) => {
    setCustomNuclei((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isotopeKey } : item))
    );
  };

  const updateCustomNucleusCount = (id: number, count: number) => {
    const safeCount = Math.max(1, count);
    setCustomNuclei((prev) =>
      prev.map((item) => (item.id === id ? { ...item, count: safeCount } : item))
    );
  };

  const removeCustomNucleus = (id: number) => {
    setCustomNuclei((prev) => prev.filter((item) => item.id !== id));
  };

  const customMolecule = useMemo<MoleculeSpec>(() => {
    const cleanName = customFormula.trim() || 'Molécula personalizada';
    const validNuclei =
      customNuclei.length > 0
        ? customNuclei
        : [{ id: 0, isotopeKey: '14N', count: 1 }];
    const totalAtoms = validNuclei.reduce((acc, n) => acc + Math.max(1, n.count), 0);

    const spinLabels: Record<number, string> = {
      2: 'S = 1/2 (doblete)',
      3: 'S = 1 (triplete)',
      4: 'S = 3/2 (cuartete)',
    };

    const nucleiSpecs: (NucleusSpec & { _customBaseMHz?: number })[] = validNuclei.map(
      (entry, idx) => {
        const iso =
          ISOTOPE_CATALOG.find((item) => item.key === entry.isotopeKey) ?? ISOTOPE_CATALOG[5];
        const count = Math.max(1, entry.count);
        const weight = idx === 0 ? 0.85 : 0.42 / Math.sqrt(count);
        const estimatedMHz = Number((iso.typicalIsoMHz * weight).toFixed(2));
        return {
          isotope: iso.isotope,
          element: iso.element,
          nuclearSpin: iso.nuclearSpin,
          count,
          expMHz: null,
          expDisplay: 'Propia',
          ccsdMHz: null,
          fermiRatio: iso.fermiRatio,
          dipolarMHz: Number((iso.dipolarMHz * weight).toFixed(2)),
          spinOrbitMHz: Number((iso.spinOrbitMHz * weight).toFixed(2)),
          _customBaseMHz: estimatedMHz,
        };
      }
    );

    const xyzLines =
      customXyzText.trim().length > 0
        ? customXyzText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
        : buildAutoXyzFromNuclei(nucleiSpecs.map((n) => ({ element: n.element, count: n.count })));

    return {
      id: 'custom',
      name: cleanName,
      formula: cleanName,
      atomsCount: totalAtoms,
      multiplicity: customMultiplicity,
      spinLabel: spinLabels[customMultiplicity] ?? `Mult = ${customMultiplicity}`,
      category: 'validacion',
      description:
        'Sistema molecular ingresado manualmente por el usuario. Ajusta los núcleos isotópicos, la multiplicidad de espín o pega tus coordenadas cartesianas.',
      baseTimeSec: Math.max(0.8, totalAtoms * 0.55),
      ccsdTimeFactor: Math.min(2800, 18 + totalAtoms * 6.5),
      nuclei: nucleiSpecs,
      xyzPreview: xyzLines,
    };
  }, [customFormula, customMultiplicity, customNuclei, customXyzText]);

  const molecule = useMemo(
    () =>
      moleculeMode === 'custom'
        ? customMolecule
        : MOLECULES.find((m) => m.id === moleculeId) ?? MOLECULES[0],
    [moleculeMode, customMolecule, moleculeId]
  );

  const simulation = useMemo(() => {
    const fInfo = FUNCTIONAL_BIAS[functional];
    const bInfo = BASIS_ACCURACY[basisSet];
    const aInfo = AUX_ACCURACY[auxBasis];

    const combinedFactor = fInfo.factor * 0.48 + bInfo.factor * 0.34 + aInfo.factor * 0.18;

    const nucleiResults: NucleusResult[] = molecule.nuclei.map((nuc) => {
      const customBase = (nuc as NucleusSpec & { _customBaseMHz?: number })._customBaseMHz;
      const refMHz = nuc.expMHz ?? customBase ?? 3.8;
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

    const parallelEfficiency = 1 / (0.08 + 0.92 / processors);
    const adftTimeSec =
      (molecule.baseTimeSec * fInfo.cost * bInfo.cost * aInfo.cost) / parallelEfficiency;
    const ccsdTimeSec = molecule.baseTimeSec * bInfo.cost * molecule.ccsdTimeFactor;

    const totalBasisFunctions = molecule.atomsCount * bInfo.funcsPerAtom;

    return {
      nucleiResults,
      meanRelError,
      hasExpReference: validErrors.length > 0,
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
    setMoleculeMode('preset');
    setMoleculeId('ch3');
    setFunctional('OPBE');
    setBasisSet('aug-pcJ-2');
    setAuxBasis('GEN-A3*');
    setProcessors(8);
    setUnit('MHz');
    handleRunSimulation();
  };

  const value: DeMon2kContextValue = {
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
  };

  return <DeMon2kContext.Provider value={value}>{children}</DeMon2kContext.Provider>;
}

export function useDeMon2k() {
  const ctx = useContext(DeMon2kContext);
  if (!ctx) {
    throw new Error('useDeMon2k must be used inside DeMon2kProvider');
  }
  return ctx;
}
