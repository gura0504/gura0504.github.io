import { experiences, profile, skillDomains } from '../../../data/profile';
import type { MaruShaftStats, ProjectSummary, ThemeMode } from '../../../lib/osBus';
import { MARU_PET_COMBO_TARGET, getMaruRank } from '../maru/maruState';

export interface TermLine {
  id: number;
  kind: 'normal' | 'cmd' | 'accent' | 'warn' | 'err';
  text: string;
  href?: string;
  linkLabel?: string;
}

export type TermEffect =
  | { type: 'clear' }
  | { type: 'openUrl'; url: string }
  | { type: 'navigate'; url: string }
  | { type: 'scrollTo'; id: string }
  | { type: 'toggleTheme' }
  | { type: 'toggleCrt' }
  | { type: 'openSynth'; autoPlay: boolean }
  | { type: 'petMaru' }
  | { type: 'launchMaruShaft' };

export interface CommandContext {
  projects: ProjectSummary[];
  maruStats: MaruShaftStats;
  theme: ThemeMode;
  crt: boolean;
  compactViewport: boolean;
}

export interface CommandResult {
  lines: Omit<TermLine, 'id'>[];
  effects: TermEffect[];
}

export const QUICK_COMMANDS = [
  'ls',
  'ls -a',
  'open bridge',
  'open news',
  'neofetch',
  'maru',
  'exp',
  'synth',
  'theme',
  'crt',
  'help',
];

export function evaluateTerminalCommand(raw: string, ctx: CommandContext): CommandResult {
  const trimmed = raw.trim();
  if (!trimmed) return { lines: [], effects: [] };

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').toLowerCase();

  if (cmd === 'help' || cmd === '?') {
    return {
      lines: [
        { kind: 'accent', text: 'AVAILABLE COMMANDS:' },
        { kind: 'normal', text: '  ls [-a] / projects List deployed apps & hidden files' },
        { kind: 'normal', text: '  open <bridge|news> Launch a live app in a new tab' },
        { kind: 'normal', text: '  neofetch           Display system & engineer specs' },
        { kind: 'normal', text: '  whoami             Short bio & contact details' },
        { kind: 'normal', text: '  exp / skills / edu Jump to career, stack, or education' },
        { kind: 'normal', text: '  resume             Open sanitized printable resume page' },
        { kind: 'normal', text: '  life / live        Flip to Side B // After Hours & Live Archive' },
        { kind: 'normal', text: '  synth / play       Toggle KELVIN SOUNDS midnight lo-fi deck' },
        { kind: 'normal', text: '  theme              Switch between Midnight OS & Zine Paper' },
        { kind: 'normal', text: '  crt                Toggle retro CRT scanlines' },
        { kind: 'normal', text: '  maru / cat         Pet Maru (MARU-OS companion)' },
        { kind: 'normal', text: '  clear              Clear terminal buffer' },
      ],
      effects: [],
    };
  }

  if (cmd === 'clear' || cmd === 'cls') {
    return { lines: [], effects: [{ type: 'clear' }] };
  }

  if (cmd === 'ls' || cmd === 'projects') {
    const showHidden = arg.includes('-a') || arg.includes('--all') || arg === 'all';
    const lines: Omit<TermLine, 'id'>[] = [
      { kind: 'accent', text: `MOUNTED PORTALS (${ctx.projects.length} LIVE):` },
      ...ctx.projects.map((p) => ({
        kind: 'normal' as const,
        text: `  [${p.status}] ${p.codename.padEnd(18)} → ${p.title}  (run: open ${p.cliAlias})`,
        href: p.liveUrl,
        linkLabel: 'LAUNCH ↗',
      })),
    ];

    if (showHidden) {
      if (ctx.maruStats.unlocked) {
        lines.push({
          kind: 'accent',
          text: `  [★SECRET] .maru_shaft.exe    → BEST B${String(Math.max(1, ctx.maruStats.bestFloor)).padStart(2, '0')}F · ${ctx.maruStats.bestFish} 🐟 (run: open maru)`,
        });
      } else {
        lines.push({
          kind: 'warn',
          text: `  [LOCKED]  .maru_shaft.exe    → SLEEPING DAEMON (pet Maru ${MARU_PET_COMBO_TARGET}× rapidly to wake)`,
        });
      }
    } else if (!ctx.maruStats.unlocked) {
      lines.push({
        kind: 'normal',
        text: '  (tip: try `ls -a` to inspect hidden system processes)',
      });
    }

    return { lines, effects: [] };
  }

  if (cmd === 'open' || cmd === 'launch' || cmd === 'play') {
    if (cmd === 'play' && !arg) {
      return {
        lines: [{ kind: 'accent', text: 'KELVIN SOUNDS Midnight Lo-Fi Synth Deck mounted.' }],
        effects: [{ type: 'openSynth', autoPlay: true }],
      };
    }

    if (arg === 'maru' || arg === 'maru-shaft' || arg === 'maru_shaft' || arg === '.maru_shaft.exe') {
      if (ctx.maruStats.unlocked) {
        return {
          lines: [{ kind: 'accent', text: 'Booting hidden process MARU_SHAFT.EXE...' }],
          effects: [{ type: 'launchMaruShaft' }],
        };
      }
      return {
        lines: [
          {
            kind: 'warn',
            text: `Permission denied: MARU_KERNEL is asleep. Pet Maru rapidly (${MARU_PET_COMBO_TARGET}×) in the corner to wake her first!`,
          },
        ],
        effects: [],
      };
    }

    const target = ctx.projects.find(
      (p) => p.cliAlias === arg || p.slug.includes(arg) || p.title.toLowerCase().includes(arg)
    );
    if (!arg || !target) {
      const aliases = [...ctx.projects.map((p) => p.cliAlias), ...(ctx.maruStats.unlocked ? ['maru'] : [])];
      return {
        lines: [{ kind: 'warn', text: `Usage: open <${aliases.join(' | ')}>` }],
        effects: [],
      };
    }

    return {
      lines: [
        {
          kind: 'accent',
          text: `Launching ${target.title} (${target.liveUrl})...`,
          href: target.liveUrl,
          linkLabel: 'OPEN AGAIN ↗',
        },
      ],
      effects: [{ type: 'openUrl', url: target.liveUrl }],
    };
  }

  if (cmd === 'whoami') {
    return {
      lines: [
        { kind: 'accent', text: `${profile.fullName} (@${profile.handle})` },
        { kind: 'normal', text: `Role:      ${profile.role}` },
        { kind: 'normal', text: `Base:      ${profile.location} (UTC+8)` },
        { kind: 'normal', text: `Email:     ${profile.email}` },
        { kind: 'normal', text: `GitHub:    ${profile.githubUrl}`, href: profile.githubUrl, linkLabel: 'PROFILE ↗' },
      ],
      effects: [],
    };
  }

  if (cmd === 'neofetch') {
    const daemonLine = ctx.maruStats.unlocked
      ? `ACTIVE (B${String(Math.max(1, ctx.maruStats.bestFloor)).padStart(2, '0')}F · ${getMaruRank(ctx.maruStats.bestFloor, ctx.maruStats.cleared)})`
      : 'SLEEPING (tap×? to wake)';

    return {
      lines: [
        {
          kind: 'accent',
          text: ctx.compactViewport
            ? [
                ' /\\_/\\  gura0504@kelvin-os',
                '( o.o ) ---------------------',
                ' > ^ <  OS: KELVIN.OS v2.7',
                'Base:    Hong Kong (UTC+8)',
                'Exp:     4+ Yrs Full Stack',
                'Degree:  CUHK BEng InfoEng',
                `Daemon:  ${daemonLine}`,
                `Mode:    ${ctx.theme.toUpperCase()} | CRT:${ctx.crt ? 'ON' : 'OFF'}`,
              ].join('\n')
            : [
                '  /\\_/\\   gura0504@kelvin-os',
                ' ( o.o )  --------------------------',
                '  > ^ <   OS:       KELVIN.OS v2.7 (Astro + React 19)',
                '          Host:     Hong Kong (HKT · UTC+8)',
                '          Exp:      4+ Years (GCIS, RHEL, Full Stack)',
                '          Degree:   CUHK BEng InfoEng (Minor CS)',
                '          Portals:  japan-bridge-coach, daily-news-bot',
                `          Daemon:   MARU-OS — ${daemonLine}`,
                `          Theme:    ${ctx.theme.toUpperCase()} | CRT: ${ctx.crt ? 'ON' : 'OFF'}`,
              ].join('\n'),
        },
      ],
      effects: [],
    };
  }

  if (cmd === 'exp' || cmd === 'experience') {
    return {
      lines: [
        { kind: 'accent', text: 'CAREER TIMELINE:' },
        ...experiences.map((e) => ({
          kind: 'normal' as const,
          text: `  [${e.period}] ${e.role} @ ${e.company}`,
        })),
      ],
      effects: [{ type: 'scrollTo', id: 'experience' }],
    };
  }

  if (cmd === 'skills' || cmd === 'stack') {
    return {
      lines: [
        { kind: 'accent', text: 'SKILL DOMAINS:' },
        ...skillDomains.map((d) => ({
          kind: 'normal' as const,
          text: `  ${d.code} ${d.title}: ${d.items.slice(0, 5).join(', ')}...`,
        })),
      ],
      effects: [{ type: 'scrollTo', id: 'skills' }],
    };
  }

  if (cmd === 'edu' || cmd === 'education') {
    return {
      lines: [
        { kind: 'accent', text: profile.education.degree },
        { kind: 'normal', text: `${profile.education.institution} (${profile.education.period})` },
      ],
      effects: [],
    };
  }

  if (cmd === 'resume' || cmd === 'cv') {
    return {
      lines: [
        {
          kind: 'accent',
          text: 'Opening sanitized printable resume (/resume)...',
          href: '/resume',
          linkLabel: 'OPEN /RESUME',
        },
      ],
      effects: [{ type: 'navigate', url: '/resume' }],
    };
  }

  if (cmd === 'life' || cmd === 'live' || cmd === 'side-b' || cmd === 'sideb' || (cmd === 'cd' && arg === '/life')) {
    return {
      lines: [
        {
          kind: 'accent',
          text: 'Flipping cassette to Side B // After Hours (/life)...',
          href: '/life',
          linkLabel: 'OPEN /LIFE',
        },
      ],
      effects: [{ type: 'navigate', url: '/life' }],
    };
  }

  if (cmd === 'theme') {
    const next = ctx.theme === 'midnight' ? 'zine' : 'midnight';
    return {
      lines: [{ kind: 'accent', text: `Theme switched to ${next.toUpperCase()} mode.` }],
      effects: [{ type: 'toggleTheme' }],
    };
  }

  if (cmd === 'crt') {
    const next = !ctx.crt;
    return {
      lines: [{ kind: 'accent', text: `CRT phosphor scanlines ${next ? 'ENABLED' : 'DISABLED'}.` }],
      effects: [{ type: 'toggleCrt' }],
    };
  }

  if (cmd === 'synth' || cmd === 'music') {
    return {
      lines: [{ kind: 'accent', text: 'KELVIN SOUNDS Midnight Lo-Fi Synth Deck mounted.' }],
      effects: [{ type: 'openSynth', autoPlay: false }],
    };
  }

  if (cmd === 'maru' || cmd === 'cat' || cmd === 'meow' || cmd === 'pet') {
    return {
      lines: [
        {
          kind: 'accent',
          text: ctx.maruStats.unlocked
            ? '  /\\_/\\  Purrrr~ (+1 pet! Run `open maru` to launch MARU_SHAFT.EXE)'
            : '  /\\_/\\  Purrrr~ (+1 pet! Tip: petting Maru fast in the corner wakes something up...)',
        },
      ],
      effects: [{ type: 'petMaru' }],
    };
  }

  return {
    lines: [{ kind: 'err', text: `Command not found: ${cmd}. Type \`help\` for available commands.` }],
    effects: [],
  };
}
