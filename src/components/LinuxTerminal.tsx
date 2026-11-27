import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Terminal as TerminalIcon, Trash2 } from 'lucide-react';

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

type VirtualDir = '~' | '~/adft_hfc' | '~/adft_hfc/fullerenos' | '~/adft_hfc/modulo_fortran';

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
print(f"Error relativo promedio: {statistics.mean(errors):.2f}%")`;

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
  const [cwd, setCwd] = useState<VirtualDir>('~/adft_hfc');
  const [inputCmd, setInputCmd] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [hasRunOut, setHasRunOut] = useState<boolean>(true);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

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
      text: 'Entorno deMon2k ADFT cargado. Escribe "help" o selecciona un comando rápido arriba.',
    },
  ]);

  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const runTimersRef = useRef<number[]>([]);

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

  const virtualFiles = useMemo(() => {
    const base: Record<string, string> = {
      'deMon.inp': demonInputFile,
      'analizar_hfc.py': PYTHON_SCRIPT_SNIPPET,
      'run_demon.slurm': slurmContent,
      'resultados_hfc.csv': csvContent,
      'modulo_fortran/hfc_adft.f90': FORTRAN_HFC_SNIPPET,
      'modulo_fortran/Makefile': 'FC=mpif90\nFFLAGS=-O3 -march=native\nall:\n\t$(FC) $(FFLAGS) -c hfc_adft.f90',
      'fullerenos/N_C60.xyz': '61\nN@C60 centro encapsulado\nN 0.000 0.000 0.000\n...',
      'fullerenos/N_C70.xyz': '71\nN@C70 centro encapsulado\nN 0.000 0.000 0.000\n...',
      'fullerenos/N_C84.xyz': '85\nN@C84 centro encapsulado\nN 0.000 0.000 0.000\n...',
      'fullerenos/N_C120.xyz': '121\nN@C120 centro encapsulado\nN 0.000 0.000 0.000\n...',
    };
    if (hasRunOut) {
      base['deMon.out'] = demonOutContent;
    }
    return base;
  }, [demonInputFile, slurmContent, csvContent, demonOutContent, hasRunOut]);

  const resolvePath = (arg: string): string => {
    const cleaned = arg.trim().replace(/^\.\//, '');
    if (cwd === '~/adft_hfc') return cleaned;
    if (cwd === '~/adft_hfc/fullerenos') return `fullerenos/${cleaned}`;
    if (cwd === '~/adft_hfc/modulo_fortran') return `modulo_fortran/${cleaned}`;
    if (cwd === '~' && cleaned.startsWith('adft_hfc/')) {
      return cleaned.replace(/^adft_hfc\//, '');
    }
    return cleaned;
  };

  const appendLines = (newLines: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev.slice(-140),
      ...newLines.map((l) => ({ ...l, id: nextId() })),
    ]);
  };

  const runDeMonInTerminal = (np: number) => {
    setIsExecuting(true);
    onRunCalculation?.();

    appendLines([
      {
        type: 'accent',
        text: `[MPI] Iniciando deMon.x en ${np} procesos paralelos para ${moleculeName} (${formula})...`,
      },
    ]);

    const t1 = window.setTimeout(() => {
      appendLines([
        {
          type: 'output',
          text: `  Lectura de entrada: VXCTYPE=${functional}, BASIS=${basisSet}, AUXIS=${auxBasis}`,
        },
        {
          type: 'output',
          text: '  SCF Ciclo  1: E = -39.812405 Ha   | Ciclo  6: dE = 1.2E-05   | Ciclo 11: Convergido (2.4E-09)',
        },
      ]);
    }, 260);

    const t2 = window.setTimeout(() => {
      setHasRunOut(true);
      const summary = nucleiResults.map((n) => {
        const aG = (n.calcIsoMHz * GHZ_TO_GAUSS).toFixed(2);
        return `  -> ${n.isotope}${n.element}: A_iso = ${n.calcIsoMHz.toFixed(2)} MHz (${aG} G) | Fermi = ${n.fermiMHz.toFixed(2)} MHz`;
      });
      appendLines([
        {
          type: 'output',
          text: '  Calculando las 4 contribuciones hiperfinas (ADPT + Contacto de Fermi)...',
        },
        ...summary.map((s) => ({ type: 'accent' as const, text: s })),
        {
          type: 'output',
          text: `  Salida escrita en deMon.out (${adftTimeSec.toFixed(2)} s). Terminación normal.`,
        },
      ]);
      setIsExecuting(false);
    }, 620);

    runTimersRef.current.push(t1, t2);
  };

  const executeCommand = (rawCommand: string) => {
    const cmd = rawCommand.trim();
    if (!cmd || isExecuting) return;

    setHistory((prev) => [cmd, ...prev.filter((c) => c !== cmd).slice(0, 29)]);
    setHistoryIdx(-1);

    appendLines([{ type: 'prompt', text: `priscila@cucei:${cwd}$ ${cmd}` }]);

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    const parts = cmd.split(/\s+/);
    const bin = parts[0];
    const args = parts.slice(1);

    if (bin === 'help' || bin === 'ayuda') {
      appendLines([
        {
          type: 'output',
          text: [
            'Comandos disponibles en el entorno Linux de deMon2k:',
            '  ls [-la]                   Lista archivos y carpetas del proyecto',
            '  cd <carpeta>               Cambia de directorio (fullerenos, modulo_fortran, ..)',
            '  cat <archivo>              Muestra contenido (deMon.inp, deMon.out, analizar_hfc.py, ...)',
            '  grep <patron> <archivo>    Filtra líneas (ej. grep A_iso deMon.out)',
            '  mpirun -np 8 deMon.x       Ejecuta el cálculo ADFT paralelo en deMon2k',
            '  python3 analizar_hfc.py    Ejecuta el script estadístico de errores',
            '  gfortran / make            Compila el módulo Fortran 90 de constantes hiperfinas',
            '  sbatch run_demon.slurm     Envía trabajo a la cola Slurm del clúster',
            '  pwd | whoami | lscpu       Información del sistema y nodos CPU',
            '  clear                      Limpia la pantalla de la terminal',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (bin === 'pwd') {
      const abs =
        cwd === '~'
          ? '/home/priscila'
          : cwd.replace('~', '/home/priscila');
      appendLines([{ type: 'output', text: abs }]);
      return;
    }

    if (bin === 'whoami') {
      appendLines([{ type: 'output', text: 'priscila' }]);
      return;
    }

    if (bin === 'hostname') {
      appendLines([{ type: 'output', text: 'cucei-quimica-hpc01' }]);
      return;
    }

    if (bin === 'uname') {
      appendLines([
        {
          type: 'output',
          text: 'Linux cucei-quimica-hpc01 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux',
        },
      ]);
      return;
    }

    if (bin === 'date') {
      appendLines([{ type: 'output', text: new Date().toString() }]);
      return;
    }

    if (bin === 'lscpu') {
      appendLines([
        {
          type: 'output',
          text: [
            'Architecture:           x86_64',
            `CPU(s):                 32 (asignados a MPI: ${processors})`,
            'Model name:             AMD EPYC 7543P 32-Core Processor',
            'L3 cache:               256 MiB',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (bin === 'echo') {
      appendLines([{ type: 'output', text: args.join(' ') }]);
      return;
    }

    if (bin === 'cd') {
      const target = args[0] ?? '~';
      if (target === '~' || target === '') {
        setCwd('~');
      } else if (target === '..') {
        if (cwd === '~/adft_hfc/fullerenos' || cwd === '~/adft_hfc/modulo_fortran') {
          setCwd('~/adft_hfc');
        } else {
          setCwd('~');
        }
      } else if (target === 'adft_hfc' || target === '~/adft_hfc') {
        setCwd('~/adft_hfc');
      } else if (
        (cwd === '~/adft_hfc' && (target === 'fullerenos' || target === 'fullerenos/')) ||
        target === '~/adft_hfc/fullerenos'
      ) {
        setCwd('~/adft_hfc/fullerenos');
      } else if (
        (cwd === '~/adft_hfc' &&
          (target === 'modulo_fortran' || target === 'modulo_fortran/')) ||
        target === '~/adft_hfc/modulo_fortran'
      ) {
        setCwd('~/adft_hfc/modulo_fortran');
      } else {
        appendLines([
          { type: 'error', text: `bash: cd: ${target}: No existe el archivo o el directorio` },
        ]);
      }
      return;
    }

    if (bin === 'ls' || bin === 'll') {
      const longMode = bin === 'll' || args.some((a) => a.includes('l'));
      if (cwd === '~') {
        appendLines([
          {
            type: 'output',
            text: longMode
              ? 'drwxr-xr-x 4 priscila quimica 4096 nov 26 20:05 adft_hfc/'
              : 'adft_hfc/',
          },
        ]);
        return;
      }
      if (cwd === '~/adft_hfc/fullerenos') {
        appendLines([
          {
            type: 'output',
            text: longMode
              ? [
                  '-rw-r--r-- 1 priscila quimica 3120 nov 26 19:40 N_C60.xyz',
                  '-rw-r--r-- 1 priscila quimica 3640 nov 26 19:40 N_C70.xyz',
                  '-rw-r--r-- 1 priscila quimica 4350 nov 26 19:40 N_C84.xyz',
                  '-rw-r--r-- 1 priscila quimica 6210 nov 26 19:40 N_C120.xyz',
                ].join('\n')
              : 'N_C60.xyz  N_C70.xyz  N_C84.xyz  N_C120.xyz',
          },
        ]);
        return;
      }
      if (cwd === '~/adft_hfc/modulo_fortran') {
        appendLines([
          {
            type: 'output',
            text: longMode
              ? [
                  '-rw-r--r-- 1 priscila quimica  842 nov 26 19:20 Makefile',
                  '-rw-r--r-- 1 priscila quimica 5410 nov 26 19:20 hfc_adft.f90',
                ].join('\n')
              : 'Makefile  hfc_adft.f90',
          },
        ]);
        return;
      }
      const outEntry = hasRunOut
        ? ['-rw-r--r-- 1 priscila quimica 4182 nov 26 20:06 deMon.out']
        : [];
      appendLines([
        {
          type: 'output',
          text: longMode
            ? [
                '-rw-r--r-- 1 priscila quimica  640 nov 26 20:05 deMon.inp',
                ...outEntry,
                '-rwxr-xr-x 1 priscila quimica  920 nov 26 19:50 analizar_hfc.py',
                '-rw-r--r-- 1 priscila quimica  284 nov 26 19:50 resultados_hfc.csv',
                '-rw-r--r-- 1 priscila quimica  210 nov 26 19:50 run_demon.slurm',
                'drwxr-xr-x 2 priscila quimica 4096 nov 26 19:40 fullerenos/',
                'drwxr-xr-x 2 priscila quimica 4096 nov 26 19:20 modulo_fortran/',
              ].join('\n')
            : `deMon.inp  ${hasRunOut ? 'deMon.out  ' : ''}analizar_hfc.py  resultados_hfc.csv  run_demon.slurm  fullerenos/  modulo_fortran/`,
        },
      ]);
      return;
    }

    if (bin === 'cat' || bin === 'head' || bin === 'tail') {
      const fileArg = args[0];
      if (!fileArg) {
        appendLines([{ type: 'error', text: `${bin}: falta el nombre del archivo` }]);
        return;
      }
      const key = resolvePath(fileArg);
      const content = virtualFiles[key];
      if (!content) {
        appendLines([
          { type: 'error', text: `${bin}: ${fileArg}: No existe el archivo o el directorio` },
        ]);
        return;
      }
      const fileLines = content.split('\n');
      const sliced =
        bin === 'head'
          ? fileLines.slice(0, 8).join('\n')
          : bin === 'tail'
          ? fileLines.slice(-8).join('\n')
          : content;
      appendLines([{ type: 'output', text: sliced }]);
      return;
    }

    if (bin === 'grep') {
      const ignoreCase = args.includes('-i');
      const filteredArgs = args.filter((a) => !a.startsWith('-'));
      const pattern = filteredArgs[0]?.replace(/^["']|["']$/g, '');
      const fileArg = filteredArgs[1] ?? 'deMon.out';
      if (!pattern) {
        appendLines([{ type: 'error', text: 'Uso: grep [-i] <patron> <archivo>' }]);
        return;
      }
      const key = resolvePath(fileArg);
      const content = virtualFiles[key];
      if (!content) {
        appendLines([{ type: 'error', text: `grep: ${fileArg}: Archivo no encontrado` }]);
        return;
      }
      const matches = content.split('\n').filter((line) => {
        return ignoreCase
          ? line.toLowerCase().includes(pattern.toLowerCase())
          : line.includes(pattern);
      });
      appendLines([
        {
          type: matches.length > 0 ? 'accent' : 'output',
          text:
            matches.length > 0
              ? matches.join('\n')
              : `(Sin coincidencias para "${pattern}" en ${fileArg})`,
        },
      ]);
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
      runDeMonInTerminal(validNp);
      return;
    }

    if (bin === 'python3' || bin === 'python') {
      const script = args[0];
      if (script === 'analizar_hfc.py') {
        const tableLines = nucleiResults.map((n) => {
          const errStr = n.relErrPct !== null ? `${n.relErrPct.toFixed(2)}%` : 'N/A';
          return `  ${(n.isotope + n.element).padEnd(6, ' ')} | Exp: ${n.expDisplay.padStart(7, ' ')} MHz | ADFT: ${n.calcIsoMHz.toFixed(2).padStart(7, ' ')} MHz | Error: ${errStr}`;
        });
        appendLines([
          {
            type: 'accent',
            text: [
              `[analizar_hfc.py] Resumen estadístico para ${moleculeName} (${formula}):`,
              ...tableLines,
            ].join('\n'),
          },
        ]);
      } else {
        appendLines([
          { type: 'error', text: `python3: no se puede abrir '${script ?? ''}': No existe el archivo` },
        ]);
      }
      return;
    }

    if (bin === 'gfortran' || bin === 'mpif90' || bin === 'make') {
      appendLines([
        {
          type: 'accent',
          text: 'mpif90 -O3 -march=native -c hfc_adft.f90\n[OK] Módulo Fortran 90 (hfc_adft.o) compilado sin errores.',
        },
      ]);
      return;
    }

    if (bin === 'sbatch') {
      appendLines([
        {
          type: 'accent',
          text: `Submitted batch job 48291 on partition cucei-chem (${processors} MPI tasks, ${formula})`,
        },
      ]);
      return;
    }

    if (bin === 'squeue') {
      appendLines([
        {
          type: 'output',
          text: [
            '  JOBID PARTITION     NAME     USER ST       TIME  NODES NODELIST(REASON)',
            `  48291 cucei-che adft_hfc priscila  R       0:${String(Math.round(adftTimeSec)).padStart(2, '0')}      1 compute-01`,
          ].join('\n'),
        },
      ]);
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

      const candidates = [
        'help',
        'ls',
        'cd',
        'cat',
        'grep',
        'mpirun',
        'deMon.x',
        'python3',
        'gfortran',
        'sbatch',
        'squeue',
        'lscpu',
        'clear',
        'deMon.inp',
        'deMon.out',
        'analizar_hfc.py',
        'resultados_hfc.csv',
        'run_demon.slurm',
        'fullerenos',
        'modulo_fortran',
      ];
      const match = candidates.find((c) => c.startsWith(last));
      if (match) {
        tokens[tokens.length - 1] = match;
        setInputCmd(tokens.join(' '));
      }
    }
  };

  const quickCommands = [
    { label: 'ls -la', cmd: 'ls -la' },
    { label: 'cat deMon.inp', cmd: 'cat deMon.inp' },
    { label: `mpirun -np ${processors} deMon.x`, cmd: `mpirun -np ${processors} deMon.x` },
    { label: 'grep A_iso deMon.out', cmd: 'grep A_iso deMon.out' },
    { label: 'python3 analizar_hfc.py', cmd: 'python3 analizar_hfc.py' },
    { label: 'cat modulo_fortran/hfc_adft.f90', cmd: 'cat modulo_fortran/hfc_adft.f90' },
  ];

  return (
    <section className="rounded-2xl border border-white/15 bg-[#06040D]/95">
      {/* Terminal Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <TerminalIcon className="h-4 w-4 text-[#67E8F9]" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-white">
            bash · priscila@cucei-quimica-hpc01 ({cwd})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => executeCommand('help')}
            className="rounded-lg border border-white/12 px-2.5 py-1 font-mono text-[11px] text-[#CFC6DC] transition-colors hover:border-white/30 hover:text-white"
          >
            help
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
            disabled={isExecuting}
            onClick={() => executeCommand(qc.cmd)}
            className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] whitespace-nowrap text-[#ECE7F4] transition-colors hover:border-[#67E8F9]/60 hover:text-[#67E8F9] disabled:opacity-50"
          >
            {qc.label}
          </button>
        ))}
      </div>

      {/* Interactive Terminal Screen */}
      <div
        ref={scrollBoxRef}
        onClick={() => inputRef.current?.focus()}
        className="h-[340px] cursor-text overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed"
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
            priscila@cucei:{cwd}$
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
                : 'Escribe un comando (ej. ls, cat deMon.inp, mpirun -np 8 deMon.x)'
            }
            aria-label="Línea de comandos de Linux"
            spellCheck={false}
            autoComplete="off"
            className="w-full bg-transparent font-mono text-xs text-white placeholder:text-white/35 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
