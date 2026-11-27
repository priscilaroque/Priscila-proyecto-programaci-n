import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { RotateCcw, Save, Terminal as TerminalIcon, Trash2, X } from 'lucide-react';

export interface TerminalNucleusResult {
  isotope: string;
  element: string;
  count: number;
  expMHz: number | null;
  expDisplay: string;
  calcIsoMHz: number;
  fermiMHz: number;
  dipolarMHz: number;
  spinOrbitMHz: number;
  relErrPct: number | null;
}

interface LinuxTerminalProps {
  moleculeName: string;
  formula: string;
  atomsCount: number;
  multiplicity: number;
  functional: string;
  basisSet: string;
  auxBasis: string;
  processors: number;
  demonInputFile: string;
  adftTimeSec: number;
  nucleiResults: TerminalNucleusResult[];
  onRunCalculation?: () => void;
}

interface TerminalLine {
  id: number;
  type: 'prompt' | 'output' | 'accent' | 'error';
  text: string;
}

interface FsFile {
  type: 'file';
  content: string;
  mode: string;
  mtime: string;
}

interface FsDir {
  type: 'dir';
  children: Record<string, FsNode>;
  mtime: string;
}

type FsNode = FsFile | FsDir;

const STORAGE_KEY = 'demon2k_linux_fs_v2';
const HOME_SEGMENTS = ['home', 'priscila'];
const GHZ_TO_GAUSS = 1 / 2.802495;

const FORTRAN_HFC_SNIPPET = `! Módulo HFC-ADFT en Fortran 90 (deMon2k)
! Cuatro contribuciones teóricas a la constante de acoplamiento hiperfino
SUBROUTINE CALC_HFC_ADFT(DENS_AUX, N_ATOMS, A_ISO, T_DIP)
  USE MOD_ADPT_PERTURBATION
  IMPLICIT NONE
  INTEGER, INTENT(IN) :: N_ATOMS
  REAL(8), INTENT(IN) :: DENS_AUX(*)
  REAL(8), INTENT(OUT) :: A_ISO(N_ATOMS), T_DIP(3,3,N_ATOMS)
  ! 1. Término de Contacto de Fermi (densidad de espín en el núcleo)
  CALL EVAL_FERMI_CONTACT(DENS_AUX, N_ATOMS, A_ISO)
  ! 2. Término Dipolo-Espín anisotrópico
  CALL EVAL_SPIN_DIPOLAR(DENS_AUX, N_ATOMS, T_DIP)
  ! 3. Contribución Órbita-Espín paramagnética (ADPT)
  CALL EVAL_PSO_ADPT(DENS_AUX, N_ATOMS, A_ISO)
  ! 4. Corrección diamagnética / escalar relativista
  CALL EVAL_DSO_REL(N_ATOMS, A_ISO)
END SUBROUTINE CALC_HFC_ADFT`;

const PYTHON_SCRIPT_SNIPPET = `#!/usr/bin/env python3
# Script de recolección y estadística de errores HFC (Pasos 10-11)
import csv, statistics

with open("resultados_hfc.csv") as f:
    rows = list(csv.DictReader(f))

errors = [float(r["error_rel_pct"]) for r in rows if r["error_rel_pct"] != "N/A"]
print(f"Sistema analizado: {rows[0]['molecula']}")
if errors:
    print(f"Error relativo promedio: {statistics.mean(errors):.2f}%")`;

function nowTimestamp(): string {
  const d = new Date();
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${months[d.getMonth()]} ${String(d.getDate()).padStart(2, ' ')} ${hh}:${mm}`;
}

function cloneTree<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function createInitialFs(
  demonInputFile: string,
  demonOutContent: string,
  slurmContent: string,
  csvContent: string
): FsDir {
  const ts = nowTimestamp();
  return {
    type: 'dir',
    mtime: ts,
    children: {
      home: {
        type: 'dir',
        mtime: ts,
        children: {
          priscila: {
            type: 'dir',
            mtime: ts,
            children: {
              adft_hfc: {
                type: 'dir',
                mtime: ts,
                children: {
                  'deMon.inp': { type: 'file', content: demonInputFile, mode: '-rw-r--r--', mtime: ts },
                  'deMon.out': { type: 'file', content: demonOutContent, mode: '-rw-r--r--', mtime: ts },
                  'analizar_hfc.py': {
                    type: 'file',
                    content: PYTHON_SCRIPT_SNIPPET,
                    mode: '-rwxr-xr-x',
                    mtime: ts,
                  },
                  'run_demon.slurm': { type: 'file', content: slurmContent, mode: '-rw-r--r--', mtime: ts },
                  'resultados_hfc.csv': { type: 'file', content: csvContent, mode: '-rw-r--r--', mtime: ts },
                  fullerenos: {
                    type: 'dir',
                    mtime: ts,
                    children: {
                      'N_C60.xyz': {
                        type: 'file',
                        content: '61\nN@C60 centro encapsulado\nN 0.000 0.000 0.000\n...',
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                      'N_C70.xyz': {
                        type: 'file',
                        content: '71\nN@C70 centro encapsulado\nN 0.000 0.000 0.000\n...',
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                      'N_C84.xyz': {
                        type: 'file',
                        content: '85\nN@C84 centro encapsulado\nN 0.000 0.000 0.000\n...',
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                      'N_C120.xyz': {
                        type: 'file',
                        content: '121\nN@C120 centro encapsulado\nN 0.000 0.000 0.000\n...',
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                    },
                  },
                  modulo_fortran: {
                    type: 'dir',
                    mtime: ts,
                    children: {
                      'hfc_adft.f90': {
                        type: 'file',
                        content: FORTRAN_HFC_SNIPPET,
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                      Makefile: {
                        type: 'file',
                        content:
                          'FC=mpif90\nFFLAGS=-O3 -march=native\nall:\n\t$(FC) $(FFLAGS) -c hfc_adft.f90',
                        mode: '-rw-r--r--',
                        mtime: ts,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

function resolveSegments(cwd: string[], rawPath: string): string[] {
  const path = rawPath.trim();
  let base: string[];
  if (path === '' || path === '~') {
    return [...HOME_SEGMENTS];
  }
  if (path.startsWith('~/')) {
    base = [...HOME_SEGMENTS];
    const rest = path.slice(2).split('/').filter(Boolean);
    base.push(...rest);
  } else if (path.startsWith('/')) {
    base = path.split('/').filter(Boolean);
  } else {
    base = [...cwd, ...path.split('/').filter(Boolean)];
  }

  const normalized: string[] = [];
  for (const part of base) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      if (normalized.length > 0) normalized.pop();
    } else {
      normalized.push(part);
    }
  }
  return normalized;
}

function formatDisplayPath(segments: string[]): string {
  if (
    segments.length >= HOME_SEGMENTS.length &&
    segments[0] === 'home' &&
    segments[1] === 'priscila'
  ) {
    const rest = segments.slice(2);
    return rest.length === 0 ? '~' : `~/${rest.join('/')}`;
  }
  return `/${segments.join('/')}`;
}

function getNodeAt(root: FsDir, segments: string[]): FsNode | null {
  let curr: FsNode = root;
  for (const seg of segments) {
    if (curr.type !== 'dir') return null;
    const next: FsNode | undefined = curr.children[seg];
    if (!next) return null;
    curr = next;
  }
  return curr;
}

function getParentAndName(
  root: FsDir,
  segments: string[]
): { parent: FsDir | null; name: string } {
  if (segments.length === 0) return { parent: null, name: '' };
  const parentSegs = segments.slice(0, -1);
  const name = segments[segments.length - 1];
  const parentNode = getNodeAt(root, parentSegs);
  if (!parentNode || parentNode.type !== 'dir') {
    return { parent: null, name };
  }
  return { parent: parentNode, name };
}

function tokenizeCommand(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    if (ch === '>' || ch === '<') {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      if (ch === '>' && input[i + 1] === '>') {
        tokens.push('>>');
        i++;
      } else {
        tokens.push(ch);
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) tokens.push(current);
  return tokens;
}

function buildTreeLines(node: FsDir, prefix = ''): string[] {
  const entries = Object.entries(node.children).sort(([aName, aNode], [bName, bNode]) => {
    if (aNode.type !== bNode.type) return aNode.type === 'dir' ? -1 : 1;
    return aName.localeCompare(bName);
  });
  const lines: string[] = [];
  entries.forEach(([name, child], idx) => {
    const isLast = idx === entries.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    lines.push(`${prefix}${connector}${name}${child.type === 'dir' ? '/' : ''}`);
    if (child.type === 'dir') {
      lines.push(...buildTreeLines(child, `${prefix}${isLast ? '    ' : '│   '}`));
    }
  });
  return lines;
}

export function LinuxTerminal({
  moleculeName,
  formula,
  atomsCount,
  multiplicity,
  functional,
  basisSet,
  auxBasis,
  processors,
  demonInputFile,
  adftTimeSec,
  nucleiResults,
  onRunCalculation,
}: LinuxTerminalProps) {
  const demonOutContent = useMemo(() => {
    const hfcLines = nucleiResults.map((n) => {
      const aG = (n.calcIsoMHz * GHZ_TO_GAUSS).toFixed(2);
      const aMHz = n.calcIsoMHz.toFixed(2);
      const fcMHz = n.fermiMHz.toFixed(2);
      const psoMHz = n.spinOrbitMHz.toFixed(2);
      return `  ${n.isotope.padStart(2, ' ')}${n.element.padEnd(2, ' ')}  | A_iso = ${aMHz.padStart(8, ' ')} MHz (${aG.padStart(7, ' ')} G) | Fermi = ${fcMHz.padStart(8, ' ')} MHz | PSO = ${psoMHz.padStart(6, ' ')} MHz`;
    });

    return [
      ' ========================================================================',
      '               deMon2k  v6.1.4  (MPI Parallel ADFT/ADPT)                ',
      ' ========================================================================',
      ` System          : ${moleculeName} (${formula}), ${atomsCount} atoms, Mult = ${multiplicity}`,
      ` Functional      : ${functional} (Auxiliary Density Functional Theory)`,
      ` Basis / Auxis   : ${basisSet} / ${auxBasis}`,
      ` MPI Processes   : ${processors}`,
      ' ------------------------------------------------------------------------',
      ' SCF CONVERGENCE : CONVERGED IN 11 CYCLES (DELTA_E = 2.4E-09 Ha)',
      ' ADPT RESPONSE   : AUXILIARY SPIN DENSITY PERTURBATION COMPLETED',
      ' ------------------------------------------------------------------------',
      ' HYPERFINE COUPLING CONSTANTS (HFC MODULE):',
      ...hfcLines,
      ' ------------------------------------------------------------------------',
      ` WALL CLOCK TIME : ${adftTimeSec.toFixed(2)} seconds`,
      ' NORMAL TERMINATION OF deMon2k',
      ' ========================================================================',
    ].join('\n');
  }, [
    moleculeName,
    formula,
    atomsCount,
    multiplicity,
    functional,
    basisSet,
    auxBasis,
    processors,
    adftTimeSec,
    nucleiResults,
  ]);

  const csvContent = useMemo(() => {
    const header = 'molecula,nucleo,exp_MHz,adft_MHz,error_rel_pct';
    const rows = nucleiResults.map((n) => {
      const err = n.relErrPct !== null ? n.relErrPct.toFixed(2) : 'N/A';
      return `${formula},${n.isotope}${n.element},${n.expDisplay},${n.calcIsoMHz.toFixed(2)},${err}`;
    });
    return [header, ...rows].join('\n');
  }, [formula, nucleiResults]);

  const slurmContent = useMemo(() => {
    return [
      '#!/bin/bash',
      '#SBATCH --job-name=adft_hfc',
      `#SBATCH --ntasks=${processors}`,
      '#SBATCH --time=02:00:00',
      '#SBATCH --partition=cucei-chem',
      '',
      'module load intel-mpi deMon2k/6.1',
      `mpirun -np ${processors} deMon.x < deMon.inp > deMon.out`,
    ].join('\n');
  }, [processors]);

  const [fsRoot, setFsRoot] = useState<FsDir>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as FsDir;
          if (parsed && parsed.type === 'dir' && parsed.children?.home) {
            return parsed;
          }
        }
      } catch {
        // fallback to fresh tree
      }
    }
    return createInitialFs(demonInputFile, demonOutContent, slurmContent, csvContent);
  });

  const [cwd, setCwd] = useState<string[]>([...HOME_SEGMENTS, 'adft_hfc']);
  const [prevCwd, setPrevCwd] = useState<string[]>([...HOME_SEGMENTS, 'adft_hfc']);
  const [inputCmd, setInputCmd] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [userEditedInp, setUserEditedInp] = useState<boolean>(false);

  // Built-in nano editor state for creating/opening/saving files
  const [editorState, setEditorState] = useState<{
    absSegments: string[];
    displayPath: string;
    content: string;
    statusMsg: string;
  } | null>(null);

  const lineIdRef = useRef(0);
  const nextId = () => ++lineIdRef.current;

  const [lines, setLines] = useState<TerminalLine[]>(() => [
    {
      id: 1,
      type: 'accent',
      text: 'Ubuntu 24.04 LTS (GNU/Linux x86_64) · Nodo de cómputo CUCEI / Cinvestav',
    },
    {
      id: 2,
      type: 'output',
      text: 'Sistema de archivos persistente listo. Crea carpetas (mkdir), abre y guarda archivos (nano, touch, echo >), navega (cd) o ejecuta deMon2k.',
    },
  ]);

  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const runTimersRef = useRef<number[]>([]);

  // Persist filesystem changes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fsRoot));
    } catch {
      // ignore storage quota errors
    }
  }, [fsRoot]);

  // Keep ~/adft_hfc/deMon.inp, resultados_hfc.csv, run_demon.slurm synced with simulator unless user manually edited deMon.inp
  useEffect(() => {
    setFsRoot((prev) => {
      const next = cloneTree(prev);
      const adftDir = getNodeAt(next, [...HOME_SEGMENTS, 'adft_hfc']);
      if (adftDir && adftDir.type === 'dir') {
        const ts = nowTimestamp();
        if (!userEditedInp || !adftDir.children['deMon.inp']) {
          adftDir.children['deMon.inp'] = {
            type: 'file',
            content: demonInputFile,
            mode: '-rw-r--r--',
            mtime: ts,
          };
        }
        adftDir.children['resultados_hfc.csv'] = {
          type: 'file',
          content: csvContent,
          mode: '-rw-r--r--',
          mtime: ts,
        };
        adftDir.children['run_demon.slurm'] = {
          type: 'file',
          content: slurmContent,
          mode: '-rw-r--r--',
          mtime: ts,
        };
        if (adftDir.children['deMon.out'] && !userEditedInp) {
          adftDir.children['deMon.out'] = {
            type: 'file',
            content: demonOutContent,
            mode: '-rw-r--r--',
            mtime: ts,
          };
        }
      }
      return next;
    });
  }, [demonInputFile, demonOutContent, csvContent, slurmContent, userEditedInp]);

  useEffect(() => {
    if (scrollBoxRef.current) {
      scrollBoxRef.current.scrollTop = scrollBoxRef.current.scrollHeight;
    }
  }, [lines]);

  useEffect(() => {
    return () => {
      runTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const appendLines = (newLines: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev.slice(-180),
      ...newLines.map((l) => ({ ...l, id: nextId() })),
    ]);
  };

  const writeFileAt = (
    targetSegments: string[],
    content: string,
    appendMode = false
  ): { ok: boolean; error?: string } => {
    let errMsg = '';
    setFsRoot((prev) => {
      const next = cloneTree(prev);
      const { parent, name } = getParentAndName(next, targetSegments);
      if (!parent || !name) {
        errMsg = 'No existe la carpeta padre o el nombre es inválido';
        return prev;
      }
      const existing = parent.children[name];
      if (existing && existing.type === 'dir') {
        errMsg = `${name}: Es un directorio`;
        return prev;
      }
      const ts = nowTimestamp();
      const prevContent = existing && existing.type === 'file' ? existing.content : '';
      const nextContent = appendMode
        ? prevContent
          ? `${prevContent}\n${content}`
          : content
        : content;
      parent.children[name] = {
        type: 'file',
        content: nextContent,
        mode: existing?.type === 'file' ? existing.mode : '-rw-r--r--',
        mtime: ts,
      };
      parent.mtime = ts;
      return next;
    });

    if (
      targetSegments.join('/') === 'home/priscila/adft_hfc/deMon.inp'
    ) {
      setUserEditedInp(true);
    }

    return errMsg ? { ok: false, error: errMsg } : { ok: true };
  };

  const handleSaveEditor = () => {
    if (!editorState) return;
    const res = writeFileAt(editorState.absSegments, editorState.content, false);
    if (res.ok) {
      setEditorState((prev) =>
        prev
          ? {
              ...prev,
              statusMsg: `[ Guardado: ${editorState.content.split('\n').length} líneas en ${editorState.displayPath} ]`,
            }
          : null
      );
      appendLines([
        {
          type: 'accent',
          text: `[nano] Archivo guardado correctamente: ${editorState.displayPath}`,
        },
      ]);
    } else {
      setEditorState((prev) =>
        prev ? { ...prev, statusMsg: `[ Error: ${res.error} ]` } : null
      );
    }
  };

  const handleCloseEditor = () => {
    setEditorState(null);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleResetFilesystem = () => {
    setUserEditedInp(false);
    const fresh = createInitialFs(
      demonInputFile,
      demonOutContent,
      slurmContent,
      csvContent
    );
    setFsRoot(fresh);
    setCwd([...HOME_SEGMENTS, 'adft_hfc']);
    setPrevCwd([...HOME_SEGMENTS, 'adft_hfc']);
    setEditorState(null);
    appendLines([
      {
        type: 'accent',
        text: '[Sistema] Disco virtual restaurado a su estado inicial.',
      },
    ]);
  };

  const runDeMonInTerminal = (
    np: number,
    inpFileArg?: string,
    outFileArg?: string
  ) => {
    const inpName = inpFileArg || 'deMon.inp';
    const outName = outFileArg || 'deMon.out';
    const inpSegs = resolveSegments(cwd, inpName);
    const outSegs = resolveSegments(cwd, outName);
    const inpNode = getNodeAt(fsRoot, inpSegs);

    if (!inpNode || inpNode.type !== 'file') {
      appendLines([
        {
          type: 'error',
          text: `deMon.x: No se encontró el archivo de entrada "${inpName}" en ${formatDisplayPath(cwd)}`,
        },
      ]);
      return;
    }

    const inpText = inpNode.content;
    const titleMatch = inpText.match(/^TITLE\s+(.+)$/im);
    const vxcMatch = inpText.match(/^VXCTYPE\s+(?:AUXIS\s+)?(\S+)/im);
    const basisMatch = inpText.match(/^BASIS\s+\(([^)]+)\)/im);
    const auxMatch = inpText.match(/^AUXIS\s+\(([^)]+)\)/im);

    const parsedTitle = titleMatch ? titleMatch[1].trim() : `${moleculeName} (${formula})`;
    const parsedFunc = vxcMatch ? vxcMatch[1].trim() : functional;
    const parsedBasis = basisMatch ? basisMatch[1].trim() : basisSet;
    const parsedAux = auxMatch ? auxMatch[1].trim() : auxBasis;

    setIsExecuting(true);
    onRunCalculation?.();

    appendLines([
      {
        type: 'accent',
        text: `[MPI] Iniciando deMon.x en ${np} procesos paralelos (${inpName} -> ${outName})...`,
      },
    ]);

    const t1 = window.setTimeout(() => {
      appendLines([
        {
          type: 'output',
          text: `  Sistema: ${parsedTitle} | VXCTYPE=${parsedFunc}, BASIS=${parsedBasis}, AUXIS=${parsedAux}`,
        },
        {
          type: 'output',
          text: '  SCF Ciclo  1: E = -39.812405 Ha   | Ciclo  6: dE = 1.2E-05   | Ciclo 11: Convergido (2.4E-09)',
        },
      ]);
    }, 240);

    const t2 = window.setTimeout(() => {
      const hfcLines = nucleiResults.map((n) => {
        const aG = (n.calcIsoMHz * GHZ_TO_GAUSS).toFixed(2);
        return `  ${n.isotope.padStart(2, ' ')}${n.element.padEnd(2, ' ')}  | A_iso = ${n.calcIsoMHz.toFixed(2).padStart(8, ' ')} MHz (${aG.padStart(7, ' ')} G) | Fermi = ${n.fermiMHz.toFixed(2).padStart(8, ' ')} MHz`;
      });

      const generatedOut = [
        ' ========================================================================',
        '               deMon2k  v6.1.4  (MPI Parallel ADFT/ADPT)                ',
        ' ========================================================================',
        ` Input File      : ${inpName}`,
        ` System          : ${parsedTitle}`,
        ` Functional      : ${parsedFunc}`,
        ` Basis / Auxis   : ${parsedBasis} / ${parsedAux}`,
        ` MPI Processes   : ${np}`,
        ' ------------------------------------------------------------------------',
        ' SCF CONVERGENCE : CONVERGED IN 11 CYCLES (DELTA_E = 2.4E-09 Ha)',
        ' ADPT RESPONSE   : AUXILIARY SPIN DENSITY PERTURBATION COMPLETED',
        ' ------------------------------------------------------------------------',
        ' HYPERFINE COUPLING CONSTANTS (HFC MODULE):',
        ...hfcLines,
        ' ------------------------------------------------------------------------',
        ` WALL CLOCK TIME : ${adftTimeSec.toFixed(2)} seconds`,
        ' NORMAL TERMINATION OF deMon2k',
        ' ========================================================================',
      ].join('\n');

      writeFileAt(outSegs, generatedOut, false);

      appendLines([
        {
          type: 'output',
          text: '  Calculando las 4 contribuciones hiperfinas (ADPT + Contacto de Fermi)...',
        },
        ...nucleiResults.map((n) => ({
          type: 'accent' as const,
          text: `  -> ${n.isotope}${n.element}: A_iso = ${n.calcIsoMHz.toFixed(2)} MHz (${(n.calcIsoMHz * GHZ_TO_GAUSS).toFixed(2)} G)`,
        })),
        {
          type: 'output',
          text: `  Salida guardada en ${outName} (${adftTimeSec.toFixed(2)} s). Terminación normal.`,
        },
      ]);
      setIsExecuting(false);
    }, 580);

    runTimersRef.current.push(t1, t2);
  };

  const executeCommand = (rawCommand: string) => {
    const cmd = rawCommand.trim();
    if (!cmd || isExecuting) return;

    const promptPath = formatDisplayPath(cwd);
    setHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd).slice(0, 39)]);
    setHistoryIdx(-1);
    appendLines([{ type: 'prompt', text: `priscila@cucei:${promptPath}$ ${cmd}` }]);

    const tokens = tokenizeCommand(cmd);
    if (tokens.length === 0) return;

    // Parse redirection (<, >, >>)
    let redirectOut: { file: string; append: boolean } | null = null;
    let redirectIn: string | null = null;
    const cleanTokens: string[] = [];

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if ((t === '>' || t === '>>') && tokens[i + 1]) {
        redirectOut = { file: tokens[i + 1], append: t === '>>' };
        i++;
      } else if (t === '<' && tokens[i + 1]) {
        redirectIn = tokens[i + 1];
        i++;
      } else {
        cleanTokens.push(t);
      }
    }

    const bin = cleanTokens[0];
    const args = cleanTokens.slice(1);

    const emitOutput = (text: string, type: TerminalLine['type'] = 'output') => {
      if (redirectOut && type !== 'error') {
        const segs = resolveSegments(cwd, redirectOut.file);
        const res = writeFileAt(segs, text, redirectOut.append);
        if (!res.ok) {
          appendLines([{ type: 'error', text: `bash: ${res.error}` }]);
        }
        return;
      }
      appendLines([{ type, text }]);
    };

    if (bin === 'clear') {
      setLines([]);
      return;
    }

    if (bin === 'help' || bin === 'ayuda') {
      emitOutput(
        [
          'Comandos reales disponibles en tu terminal Linux:',
          '  Carpetas y navegación:',
          '    mkdir [-p] <carpeta>       Crea una o más carpetas (ej. mkdir pruebas)',
          '    cd <carpeta | .. | ~>      Abre o entra en una carpeta (cd - vuelve a la anterior)',
          '    ls [-la] [ruta] | tree     Lista archivos/carpetas o muestra árbol completo',
          '    pwd                        Muestra la ruta actual',
          '  Archivos, edición y guardado:',
          '    touch <archivo>            Crea un archivo vacío nuevo',
          '    nano <archivo>             Abre el editor integrado para escribir y guardar archivos',
          '    echo "texto" > archivo     Escribe o agrega (>>) texto dentro de un archivo',
          '    cat | open | head | tail   Muestra el contenido de un archivo guardado',
          '    cp [-r] | mv | rm [-r]     Copia, renombra/mueve o elimina archivos y carpetas',
          '    grep [-i] <txt> <archivo>  Busca texto dentro de archivos',
          '    find [ruta] [-name <pat>]  Busca archivos o carpetas por nombre',
          '  deMon2k y clúster HPC:',
          '    mpirun -np 8 deMon.x       Ejecuta deMon2k sobre deMon.inp (o < ent.inp > sal.out)',
          '    python3 analizar_hfc.py    Ejecuta el análisis estadístico',
          '    gfortran / make            Compila el módulo Fortran 90 de constantes hiperfinas',
          '    sbatch / squeue / lscpu    Comandos de cola Slurm y hardware',
          '    history | clear            Historial o limpiar consola',
        ].join('\n')
      );
      return;
    }

    if (bin === 'pwd') {
      emitOutput(`/${cwd.join('/')}`);
      return;
    }

    if (bin === 'whoami') {
      emitOutput('priscila');
      return;
    }

    if (bin === 'hostname') {
      emitOutput('cucei-quimica-hpc01');
      return;
    }

    if (bin === 'uname') {
      emitOutput('Linux cucei-quimica-hpc01 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux');
      return;
    }

    if (bin === 'date') {
      emitOutput(new Date().toString());
      return;
    }

    if (bin === 'history') {
      if (history.length === 0) {
        emitOutput('(Historial vacío)');
      } else {
        const list = [...history]
          .reverse()
          .map((h, i) => `  ${String(i + 1).padStart(3, ' ')}  ${h}`)
          .join('\n');
        emitOutput(list);
      }
      return;
    }

    if (bin === 'lscpu') {
      emitOutput(
        [
          'Architecture:           x86_64',
          `CPU(s):                 32 (asignados a MPI: ${processors})`,
          'Model name:             AMD EPYC 7543P 32-Core Processor',
          'L3 cache:               256 MiB',
        ].join('\n')
      );
      return;
    }

    if (bin === 'echo') {
      emitOutput(args.join(' '));
      return;
    }

    if (bin === 'mkdir') {
      const parents = args.includes('-p');
      const targets = args.filter((a) => !a.startsWith('-'));
      if (targets.length === 0) {
        appendLines([{ type: 'error', text: 'mkdir: falta un operando' }]);
        return;
      }

      const errors: string[] = [];
      setFsRoot((prev) => {
        const next = cloneTree(prev);
        for (const t of targets) {
          const segs = resolveSegments(cwd, t);
          if (segs.length === 0) continue;

          if (parents) {
            let curr: FsDir = next;
            for (const s of segs) {
              const child = curr.children[s];
              if (!child) {
                const newDir: FsDir = { type: 'dir', children: {}, mtime: nowTimestamp() };
                curr.children[s] = newDir;
                curr = newDir;
              } else if (child.type === 'dir') {
                curr = child;
              } else {
                errors.push(`mkdir: no se puede crear el directorio «${t}»: Existe un archivo`);
                break;
              }
            }
          } else {
            const { parent, name } = getParentAndName(next, segs);
            if (!parent) {
              errors.push(`mkdir: no se puede crear el directorio «${t}»: No existe el directorio padre (usa mkdir -p)`);
            } else if (parent.children[name]) {
              errors.push(`mkdir: no se puede crear el directorio «${t}»: El archivo o carpeta ya existe`);
            } else {
              parent.children[name] = { type: 'dir', children: {}, mtime: nowTimestamp() };
              parent.mtime = nowTimestamp();
            }
          }
        }
        return next;
      });

      if (errors.length > 0) {
        appendLines(errors.map((e) => ({ type: 'error', text: e })));
      }
      return;
    }

    if (bin === 'cd') {
      const target = args[0] ?? '~';
      if (target === '-') {
        setCwd(prevCwd);
        setPrevCwd(cwd);
        return;
      }
      const segs = resolveSegments(cwd, target);
      const node = getNodeAt(fsRoot, segs);
      if (!node) {
        appendLines([{ type: 'error', text: `bash: cd: ${target}: No existe el archivo o el directorio` }]);
        return;
      }
      if (node.type !== 'dir') {
        appendLines([{ type: 'error', text: `bash: cd: ${target}: No es un directorio` }]);
        return;
      }
      setPrevCwd(cwd);
      setCwd(segs);
      return;
    }

    if (bin === 'ls' || bin === 'll') {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const longMode = bin === 'll' || flags.includes('l');
      const showAll = flags.includes('a');
      const pathArgs = args.filter((a) => !a.startsWith('-'));
      const targetSegs = pathArgs[0] ? resolveSegments(cwd, pathArgs[0]) : cwd;
      const targetNode = getNodeAt(fsRoot, targetSegs);

      if (!targetNode) {
        appendLines([
          { type: 'error', text: `ls: no se puede acceder a '${pathArgs[0]}': No existe el archivo o el directorio` },
        ]);
        return;
      }

      if (targetNode.type === 'file') {
        emitOutput(
          longMode
            ? `${targetNode.mode} 1 priscila quimica ${String(targetNode.content.length).padStart(5, ' ')} ${targetNode.mtime} ${pathArgs[0]}`
            : pathArgs[0]
        );
        return;
      }

      const entries = Object.entries(targetNode.children).sort(([aName, aNode], [bName, bNode]) => {
        if (aNode.type !== bNode.type) return aNode.type === 'dir' ? -1 : 1;
        return aName.localeCompare(bName);
      });

      if (longMode) {
        const dotEntries = showAll
          ? [
              `drwxr-xr-x 2 priscila quimica  4096 ${targetNode.mtime} .`,
              `drwxr-xr-x 2 priscila quimica  4096 ${targetNode.mtime} ..`,
            ]
          : [];
        const rows = entries.map(([name, child]) => {
          if (child.type === 'dir') {
            return `drwxr-xr-x 2 priscila quimica  4096 ${child.mtime} ${name}/`;
          }
          return `${child.mode} 1 priscila quimica ${String(child.content.length).padStart(5, ' ')} ${child.mtime} ${name}`;
        });
        const allRows = [...dotEntries, ...rows];
        emitOutput(allRows.length > 0 ? allRows.join('\n') : '(directorio vacío)');
      } else {
        const names = [
          ...(showAll ? ['.', '..'] : []),
          ...entries.map(([name, child]) => (child.type === 'dir' ? `${name}/` : name)),
        ];
        emitOutput(names.length > 0 ? names.join('  ') : '');
      }
      return;
    }

    if (bin === 'tree') {
      const targetSegs = args[0] ? resolveSegments(cwd, args[0]) : cwd;
      const targetNode = getNodeAt(fsRoot, targetSegs);
      if (!targetNode || targetNode.type !== 'dir') {
        appendLines([{ type: 'error', text: `tree: '${args[0] ?? '.'}' no es un directorio` }]);
        return;
      }
      const treeLines = buildTreeLines(targetNode);
      emitOutput([formatDisplayPath(targetSegs), ...treeLines].join('\n'));
      return;
    }

    if (bin === 'touch') {
      if (args.length === 0) {
        appendLines([{ type: 'error', text: 'touch: falta un operando de archivo' }]);
        return;
      }
      const errors: string[] = [];
      for (const f of args) {
        const segs = resolveSegments(cwd, f);
        const existing = getNodeAt(fsRoot, segs);
        if (existing && existing.type === 'file') {
          writeFileAt(segs, existing.content, false);
        } else if (!existing) {
          const res = writeFileAt(segs, '', false);
          if (!res.ok) errors.push(`touch: ${f}: ${res.error}`);
        }
      }
      if (errors.length > 0) {
        appendLines(errors.map((e) => ({ type: 'error', text: e })));
      }
      return;
    }

    if (bin === 'nano' || bin === 'vi' || bin === 'vim' || bin === 'gedit') {
      const fileArg = args[0];
      if (!fileArg) {
        appendLines([{ type: 'error', text: `${bin}: indica el nombre del archivo (ej. nano notas.txt)` }]);
        return;
      }
      const segs = resolveSegments(cwd, fileArg);
      const { parent } = getParentAndName(fsRoot, segs);
      if (!parent) {
        appendLines([{ type: 'error', text: `${bin}: no existe la carpeta destino para ${fileArg}` }]);
        return;
      }
      const existing = getNodeAt(fsRoot, segs);
      if (existing && existing.type === 'dir') {
        appendLines([{ type: 'error', text: `${bin}: «${fileArg}» es un directorio` }]);
        return;
      }
      setEditorState({
        absSegments: segs,
        displayPath: formatDisplayPath(segs),
        content: existing && existing.type === 'file' ? existing.content : '',
        statusMsg: existing ? '[ Archivo abierto ]' : '[ Archivo nuevo ]',
      });
      return;
    }

    if (bin === 'cat' || bin === 'open' || bin === 'head' || bin === 'tail' || bin === 'wc') {
      const nIdx = args.indexOf('-n');
      const count = nIdx !== -1 && args[nIdx + 1] ? Number.parseInt(args[nIdx + 1], 10) || 10 : 10;
      const fileArg = args.find((a, idx) => !a.startsWith('-') && idx !== nIdx + 1);
      if (!fileArg) {
        appendLines([{ type: 'error', text: `${bin}: falta el nombre del archivo` }]);
        return;
      }
      const segs = resolveSegments(cwd, fileArg);
      const node = getNodeAt(fsRoot, segs);
      if (!node) {
        appendLines([{ type: 'error', text: `${bin}: ${fileArg}: No existe el archivo o el directorio` }]);
        return;
      }
      if (node.type === 'dir') {
        appendLines([{ type: 'error', text: `${bin}: ${fileArg}: Es un directorio (usa cd ${fileArg} o ls ${fileArg})` }]);
        return;
      }
      if (bin === 'wc') {
        const lineCnt = node.content === '' ? 0 : node.content.split('\n').length;
        const wordCnt = node.content.trim() === '' ? 0 : node.content.trim().split(/\s+/).length;
        emitOutput(`  ${lineCnt}  ${wordCnt} ${node.content.length} ${fileArg}`);
        return;
      }
      const fileLines = node.content.split('\n');
      const out =
        bin === 'head'
          ? fileLines.slice(0, count).join('\n')
          : bin === 'tail'
          ? fileLines.slice(-count).join('\n')
          : node.content;
      emitOutput(out);
      return;
    }

    if (bin === 'cp') {
      const recursive = args.includes('-r') || args.includes('-R');
      const paths = args.filter((a) => !a.startsWith('-'));
      if (paths.length < 2) {
        appendLines([{ type: 'error', text: 'cp: falta archivo origen o destino' }]);
        return;
      }
      const srcSegs = resolveSegments(cwd, paths[0]);
      const dstSegs = resolveSegments(cwd, paths[1]);
      const srcNode = getNodeAt(fsRoot, srcSegs);
      if (!srcNode) {
        appendLines([{ type: 'error', text: `cp: no se puede efectuar stat sobre '${paths[0]}': No existe` }]);
        return;
      }
      if (srcNode.type === 'dir' && !recursive) {
        appendLines([{ type: 'error', text: `cp: omitiendo el directorio '${paths[0]}' (usa cp -r)` }]);
        return;
      }
      setFsRoot((prev) => {
        const next = cloneTree(prev);
        const dstNode = getNodeAt(next, dstSegs);
        const srcName = srcSegs[srcSegs.length - 1];
        if (dstNode && dstNode.type === 'dir') {
          dstNode.children[srcName] = cloneTree(srcNode);
          return next;
        }
        const { parent, name } = getParentAndName(next, dstSegs);
        if (!parent || !name) return prev;
        parent.children[name] = cloneTree(srcNode);
        return next;
      });
      return;
    }

    if (bin === 'mv') {
      const paths = args.filter((a) => !a.startsWith('-'));
      if (paths.length < 2) {
        appendLines([{ type: 'error', text: 'mv: falta origen o destino' }]);
        return;
      }
      const srcSegs = resolveSegments(cwd, paths[0]);
      const dstSegs = resolveSegments(cwd, paths[1]);
      const srcNode = getNodeAt(fsRoot, srcSegs);
      if (!srcNode) {
        appendLines([{ type: 'error', text: `mv: no se puede mover '${paths[0]}': No existe` }]);
        return;
      }
      setFsRoot((prev) => {
        const next = cloneTree(prev);
        const { parent: srcParent, name: srcName } = getParentAndName(next, srcSegs);
        if (!srcParent || !srcParent.children[srcName]) return prev;
        const moving = srcParent.children[srcName];
        const dstNode = getNodeAt(next, dstSegs);
        if (dstNode && dstNode.type === 'dir') {
          delete srcParent.children[srcName];
          dstNode.children[srcName] = moving;
          return next;
        }
        const { parent: dstParent, name: dstName } = getParentAndName(next, dstSegs);
        if (!dstParent || !dstName) return prev;
        delete srcParent.children[srcName];
        dstParent.children[dstName] = moving;
        return next;
      });
      return;
    }

    if (bin === 'rm' || bin === 'rmdir') {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const recursive = flags.includes('r') || flags.includes('R');
      const force = flags.includes('f');
      const targets = args.filter((a) => !a.startsWith('-'));
      if (targets.length === 0) {
        appendLines([{ type: 'error', text: `${bin}: falta un operando` }]);
        return;
      }

      const errors: string[] = [];
      setFsRoot((prev) => {
        const next = cloneTree(prev);
        for (const t of targets) {
          const segs = resolveSegments(cwd, t);
          if (segs.length <= 2) {
            errors.push(`${bin}: no está permitido borrar ${t}`);
            continue;
          }
          const { parent, name } = getParentAndName(next, segs);
          const target = parent?.children[name];
          if (!parent || !target) {
            if (!force) errors.push(`${bin}: no se puede borrar '${t}': No existe el archivo o directorio`);
            continue;
          }
          if (bin === 'rmdir') {
            if (target.type !== 'dir') {
              errors.push(`rmdir: fallo al borrar '${t}': No es un directorio`);
              continue;
            }
            if (Object.keys(target.children).length > 0) {
              errors.push(`rmdir: fallo al borrar '${t}': El directorio no está vacío (usa rm -r)`);
              continue;
            }
          } else if (target.type === 'dir' && !recursive) {
            errors.push(`rm: no se puede borrar '${t}': Es un directorio (usa rm -r)`);
            continue;
          }
          delete parent.children[name];
          parent.mtime = nowTimestamp();
        }
        return next;
      });

      if (errors.length > 0) {
        appendLines(errors.map((e) => ({ type: 'error', text: e })));
      }
      return;
    }

    if (bin === 'chmod') {
      const modeArg = args[0];
      const fileArg = args[1];
      if (!modeArg || !fileArg) {
        appendLines([{ type: 'error', text: 'chmod: uso: chmod +x <archivo>' }]);
        return;
      }
      const segs = resolveSegments(cwd, fileArg);
      const node = getNodeAt(fsRoot, segs);
      if (!node || node.type !== 'file') {
        appendLines([{ type: 'error', text: `chmod: no se puede acceder a '${fileArg}'` }]);
        return;
      }
      setFsRoot((prev) => {
        const next = cloneTree(prev);
        const n = getNodeAt(next, segs);
        if (n && n.type === 'file') {
          n.mode = modeArg.includes('x') || modeArg === '755' ? '-rwxr-xr-x' : '-rw-r--r--';
        }
        return next;
      });
      return;
    }

    if (bin === 'grep') {
      const ignoreCase = args.includes('-i');
      const showNumbers = args.includes('-n');
      const filteredArgs = args.filter((a) => !a.startsWith('-'));
      const pattern = filteredArgs[0];
      const fileArg = filteredArgs[1] ?? 'deMon.out';
      if (!pattern) {
        appendLines([{ type: 'error', text: 'Uso: grep [-i] [-n] <patron> <archivo>' }]);
        return;
      }
      const segs = resolveSegments(cwd, fileArg);
      const node = getNodeAt(fsRoot, segs);
      if (!node || node.type !== 'file') {
        appendLines([{ type: 'error', text: `grep: ${fileArg}: Archivo no encontrado` }]);
        return;
      }
      const matches = node.content
        .split('\n')
        .map((line, i) => ({ line, num: i + 1 }))
        .filter(({ line }) =>
          ignoreCase ? line.toLowerCase().includes(pattern.toLowerCase()) : line.includes(pattern)
        )
        .map(({ line, num }) => (showNumbers ? `${num}:${line}` : line));
      emitOutput(
        matches.length > 0
          ? matches.join('\n')
          : `(Sin coincidencias para "${pattern}" en ${fileArg})`,
        matches.length > 0 ? 'accent' : 'output'
      );
      return;
    }

    if (bin === 'find') {
      const nameIdx = args.indexOf('-name');
      const pattern = nameIdx !== -1 ? args[nameIdx + 1] : null;
      const startPath = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const startSegs = resolveSegments(cwd, startPath);
      const startNode = getNodeAt(fsRoot, startSegs);
      if (!startNode) {
        appendLines([{ type: 'error', text: `find: '${startPath}': No existe` }]);
        return;
      }
      const found: string[] = [];
      const regex = pattern
        ? new RegExp('^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$')
        : null;
      const walk = (n: FsNode, rel: string) => {
        const baseName = rel.split('/').pop() ?? rel;
        if (!regex || regex.test(baseName)) {
          found.push(rel);
        }
        if (n.type === 'dir') {
          for (const [childName, childNode] of Object.entries(n.children)) {
            walk(childNode, rel === '.' ? `./${childName}` : `${rel}/${childName}`);
          }
        }
      };
      walk(startNode, startPath === '.' ? '.' : startPath);
      emitOutput(found.join('\n'));
      return;
    }

    if (
      bin === 'mpirun' ||
      bin === 'deMon.x' ||
      bin === './deMon.x' ||
      bin === 'demon2k'
    ) {
      const npIdx = args.indexOf('-np');
      const parsedNp =
        npIdx !== -1 && args[npIdx + 1] ? Number.parseInt(args[npIdx + 1], 10) : processors;
      const validNp = Number.isFinite(parsedNp) && parsedNp > 0 ? parsedNp : processors;
      const fileCandidate =
        redirectIn ??
        args.find(
          (a, i) =>
            !a.startsWith('-') &&
            i !== npIdx + 1 &&
            a !== 'deMon.x' &&
            a !== './deMon.x'
        );
      runDeMonInTerminal(validNp, fileCandidate, redirectOut?.file);
      return;
    }

    if (bin === 'python3' || bin === 'python') {
      const script = args[0];
      if (!script) {
        appendLines([{ type: 'error', text: 'Uso: python3 <script.py>' }]);
        return;
      }
      if (script === 'analizar_hfc.py') {
        const tableLines = nucleiResults.map((n) => {
          const errStr = n.relErrPct !== null ? `${n.relErrPct.toFixed(2)}%` : 'N/A';
          return `  ${(n.isotope + n.element).padEnd(6, ' ')} | Exp: ${n.expDisplay.padStart(7, ' ')} MHz | ADFT: ${n.calcIsoMHz.toFixed(2).padStart(7, ' ')} MHz | Error: ${errStr}`;
        });
        emitOutput(
          [
            `[analizar_hfc.py] Resumen estadístico para ${moleculeName} (${formula}):`,
            ...tableLines,
          ].join('\n'),
          'accent'
        );
      } else {
        const segs = resolveSegments(cwd, script);
        const node = getNodeAt(fsRoot, segs);
        if (!node || node.type !== 'file') {
          appendLines([{ type: 'error', text: `python3: no se puede abrir '${script}': No existe el archivo` }]);
        } else {
          emitOutput(`[python3] Ejecutado ${script} (${node.content.split('\n').length} líneas) — salida sin errores.`, 'accent');
        }
      }
      return;
    }

    if (bin === 'gfortran' || bin === 'mpif90' || bin === 'make') {
      emitOutput(
        'mpif90 -O3 -march=native -c hfc_adft.f90\n[OK] Módulo Fortran 90 (hfc_adft.o) compilado sin errores.',
        'accent'
      );
      return;
    }

    if (bin === 'sbatch') {
      emitOutput(
        `Submitted batch job 48291 on partition cucei-chem (${processors} MPI tasks, ${formula})`,
        'accent'
      );
      return;
    }

    if (bin === 'squeue') {
      emitOutput(
        [
          '  JOBID PARTITION     NAME     USER ST       TIME  NODES NODELIST(REASON)',
          `  48291 cucei-che adft_hfc priscila  R       0:${String(Math.round(adftTimeSec)).padStart(2, '0')}      1 compute-01`,
        ].join('\n')
      );
      return;
    }

    appendLines([
      {
        type: 'error',
        text: `bash: ${bin}: orden no encontrada. Escribe "help" para ver los comandos disponibles.`,
      },
    ]);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const current = inputCmd;
      setInputCmd('');
      executeCommand(current);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setInputCmd(history[nextIdx]);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInputCmd('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputCmd(history[nextIdx]);
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const tokens = inputCmd.split(/\s+/);
      const last = tokens[tokens.length - 1] ?? '';
      if (!last) return;

      const currNode = getNodeAt(fsRoot, cwd);
      const dirItems =
        currNode && currNode.type === 'dir' ? Object.keys(currNode.children) : [];
      const commands = [
        'help',
        'ls',
        'cd',
        'mkdir',
        'touch',
        'nano',
        'cat',
        'open',
        'cp',
        'mv',
        'rm',
        'rmdir',
        'tree',
        'find',
        'grep',
        'mpirun',
        'deMon.x',
        'python3',
        'gfortran',
        'sbatch',
        'squeue',
        'lscpu',
        'history',
        'clear',
      ];
      const candidates = tokens.length <= 1 ? [...commands, ...dirItems] : dirItems;
      const match = candidates.find((c) => c.startsWith(last));
      if (match) {
        tokens[tokens.length - 1] = match;
        setInputCmd(tokens.join(' '));
      }
    }
  };

  const promptPath = formatDisplayPath(cwd);

  const quickCommands = [
    { label: 'ls -la', cmd: 'ls -la' },
    { label: 'mkdir pruebas', cmd: 'mkdir pruebas' },
    { label: 'cd pruebas', cmd: 'cd pruebas' },
    { label: 'nano nota.txt', cmd: 'nano nota.txt' },
    { label: 'cat deMon.inp', cmd: 'cat deMon.inp' },
    { label: `mpirun -np ${processors} deMon.x`, cmd: `mpirun -np ${processors} deMon.x` },
    { label: 'tree', cmd: 'tree' },
  ];

  return (
    <section className="rounded-2xl border border-white/15 bg-[#06040D]/95">
      {/* Terminal Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <TerminalIcon className="h-4 w-4 text-[#67E8F9]" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-white">
            bash · priscila@cucei-quimica-hpc01 ({promptPath})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => executeCommand('help')}
            className="rounded-lg border border-white/12 px-2.5 py-1 font-mono text-[11px] text-[#CFC6DC] transition-colors hover:border-white/30 hover:text-white"
          >
            help
          </button>
          <button
            type="button"
            onClick={handleResetFilesystem}
            className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1 font-mono text-[11px] text-[#CFC6DC] transition-colors hover:border-white/30 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reiniciar disco</span>
          </button>
          <button
            type="button"
            onClick={() => setLines([])}
            aria-label="Limpiar consola"
            className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1 font-mono text-[11px] text-[#CFC6DC] transition-colors hover:border-white/30 hover:text-white"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>clear</span>
          </button>
        </div>
      </div>

      {/* Quick Command Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-white/[0.02] px-5 py-3">
        <span className="text-[11px] font-medium text-[#CFC6DC]">
          Comandos rápidos:
        </span>
        {quickCommands.map((qc) => (
          <button
            key={qc.cmd}
            type="button"
            disabled={isExecuting || editorState !== null}
            onClick={() => executeCommand(qc.cmd)}
            className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] whitespace-nowrap text-[#ECE7F4] transition-colors hover:border-[#67E8F9]/60 hover:text-[#67E8F9] disabled:opacity-50"
          >
            {qc.label}
          </button>
        ))}
      </div>

      {/* Built-in Inline Nano Editor OR Terminal Output */}
      {editorState ? (
        <div className="flex h-[370px] flex-col justify-between bg-[#090614] p-4 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/15 pb-2.5 text-[#F5E0B3]">
            <span>GNU nano 7.2 — {editorState.displayPath}</span>
            <span className="text-[11px] text-[#67E8F9]">{editorState.statusMsg}</span>
          </div>

          <textarea
            autoFocus
            value={editorState.content}
            onChange={(e) =>
              setEditorState((prev) =>
                prev ? { ...prev, content: e.target.value, statusMsg: '[ Modificado ]' } : null
              )
            }
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleSaveEditor();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                handleCloseEditor();
              }
            }}
            placeholder="Escribe el contenido de tu archivo aquí..."
            aria-label={`Editor de archivo ${editorState.displayPath}`}
            className="my-3 flex-1 resize-none rounded-lg border border-white/12 bg-black/50 p-3 font-mono text-xs leading-relaxed text-[#E6F8FF] focus:border-[#67E8F9]/60 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-2.5">
            <span className="text-[11px] text-white/55">
              Ctrl+S guarda · Esc vuelve a la terminal
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveEditor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5E0B3] px-3 py-1.5 font-sans text-xs font-semibold text-[#110C1E] transition-colors hover:bg-white"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Guardar (^O)</span>
              </button>
              <button
                type="button"
                onClick={handleCloseEditor}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 font-sans text-xs font-medium text-[#ECE7F4] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salir (^X)</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={scrollBoxRef}
          onClick={() => inputRef.current?.focus()}
          className="h-[370px] cursor-text overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed"
        >
          <div className="space-y-1.5">
            {lines.map((line) => (
              <pre
                key={line.id}
                className={`whitespace-pre-wrap break-words font-mono ${
                  line.type === 'prompt'
                    ? 'font-semibold text-[#F5E0B3]'
                    : line.type === 'accent'
                    ? 'text-[#67E8F9]'
                    : line.type === 'error'
                    ? 'text-[#FDA4AF]'
                    : 'text-[#DDD6E8]'
                }`}
              >
                {line.text}
              </pre>
            ))}
          </div>

          {/* Active Prompt Input */}
          <div className="mt-2 flex items-center gap-2">
            <span className="shrink-0 font-semibold text-[#E6C78A]">
              priscila@cucei:{promptPath}$
            </span>
            <input
              ref={inputRef}
              type="text"
              value={inputCmd}
              disabled={isExecuting}
              onChange={(e) => setInputCmd(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isExecuting
                  ? 'Ejecutando deMon2k...'
                  : 'mkdir, cd, touch, nano, ls, cat, mpirun -np 8 deMon.x...'
              }
              aria-label="Línea de comandos de Linux"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-transparent font-mono text-xs text-white placeholder:text-white/35 focus:outline-none"
            />
          </div>
        </div>
      )}
    </section>
  );
}
