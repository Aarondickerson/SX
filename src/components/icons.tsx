import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const Icon = {
  menu: (p: IconProps) => base({ ...p, children: <><path d="M3 6h14M3 10h14M3 14h14" /></> }),
  close: (p: IconProps) => base({ ...p, children: <path d="M5 5l10 10M15 5L5 15" /> }),
  search: (p: IconProps) => base({ ...p, children: <><circle cx="8.5" cy="8.5" r="5" /><path d="M12.5 12.5L17 17" /></> }),
  bell: (p: IconProps) => base({ ...p, children: <><path d="M6 8.5a4 4 0 0 1 8 0c0 3.5 1.3 4.5 1.3 4.5H4.7s1.3-1 1.3-4.5z" /><path d="M8.3 16a1.9 1.9 0 0 0 3.4 0" /></> }),
  chevDown: (p: IconProps) => base({ ...p, children: <path d="M5 8l5 5 5-5" /> }),
  chevRight: (p: IconProps) => base({ ...p, children: <path d="M8 5l5 5-5 5" /> }),
  chevLeft: (p: IconProps) => base({ ...p, children: <path d="M12 5l-5 5 5 5" /> }),
  back: (p: IconProps) => base({ ...p, children: <path d="M16 10H4M9 5l-5 5 5 5" /> }),
  arrow: (p: IconProps) => base({ ...p, children: <path d="M4 10h12M11 5l5 5-5 5" /> }),
  plus: (p: IconProps) => base({ ...p, children: <path d="M10 4v12M4 10h12" /> }),
  check: (p: IconProps) => base({ ...p, children: <path d="M4 10.5l3.5 3.5L16 5.5" /> }),
  pin: (p: IconProps) => base({ ...p, children: <><path d="M10 2.5c-3 0-5 2-5 5 0 4 5 9.5 5 9.5s5-5.5 5-9.5c0-3-2-5-5-5z" /><circle cx="10" cy="7.3" r="1.8" /></> }),
  phone: (p: IconProps) => base({ ...p, children: <path d="M5 3.5h3l1.2 3.2-1.7 1.3a9 9 0 0 0 3.7 3.7l1.3-1.7 3.2 1.2v3a1.4 1.4 0 0 1-1.5 1.4A12 12 0 0 1 3.6 5a1.4 1.4 0 0 1 1.4-1.5z" /> }),
  mail: (p: IconProps) => base({ ...p, children: <><rect x="3" y="4.5" width="14" height="11" rx="2" /><path d="M3.5 6l6.5 4.5L16.5 6" /></> }),
  calendar: (p: IconProps) => base({ ...p, children: <><rect x="3.5" y="4.5" width="13" height="12" rx="2" /><path d="M3.5 8h13M7 3v3M13 3v3" /></> }),
  cake: (p: IconProps) => base({ ...p, children: <><path d="M4 16h12v-4H4z" /><path d="M4 12c1.5 1.5 3 0 4.5 0s3 1.5 4.5 0 2-1.5 3 0M10 4v4" /></> }),
  shield: (p: IconProps) => base({ ...p, children: <path d="M10 2.5l6 2.2v4.5c0 4-3 6.8-6 8.3-3-1.5-6-4.3-6-8.3V4.7z" /> }),
  link: (p: IconProps) => base({ ...p, children: <><path d="M8 11a3 3 0 0 1 0-4l2-2a3 3 0 0 1 4 4l-1 1" /><path d="M12 9a3 3 0 0 1 0 4l-2 2a3 3 0 0 1-4-4l1-1" /></> }),
  info: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="10" r="7.5" /><path d="M10 9v5M10 6.3h.01" /></> }),
  alert: (p: IconProps) => base({ ...p, children: <><path d="M10 3L2.5 16.5h15z" /><path d="M10 8v3.5M10 14h.01" /></> }),
  refresh: (p: IconProps) => base({ ...p, children: <><path d="M15 6a6 6 0 1 0 1.5 4" /><path d="M16.5 3v3.5H13" /></> }),
  filter: (p: IconProps) => base({ ...p, children: <path d="M3 5h14l-5.5 6v4l-3 1.5V11z" /> }),
  home: (p: IconProps) => base({ ...p, children: <><rect x="3" y="3" width="6" height="6" rx="1.5" /><rect x="11" y="3" width="6" height="6" rx="1.5" /><rect x="3" y="11" width="6" height="6" rx="1.5" /><rect x="11" y="11" width="6" height="6" rx="1.5" /></> }),
  patients: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="7" r="3.2" /><path d="M4 16.5c0-3.3 2.7-5 6-5s6 1.7 6 5" /></> }),
  schedule: (p: IconProps) => base({ ...p, children: <><rect x="3.5" y="4.5" width="13" height="12" rx="2" /><path d="M3.5 8h13M7 3v3M13 3v3" /></> }),
  tasks: (p: IconProps) => base({ ...p, children: <><rect x="3.5" y="3.5" width="13" height="13" rx="2" /><path d="M6.5 10l2.2 2.2L14 7" /></> }),
  smile: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="10" r="7" /><path d="M7 9h.01M13 9h.01M7 12a4 4 0 0 0 6 0" /></> }),
  growth: (p: IconProps) => base({ ...p, children: <><path d="M4 14l4-4 3 2 5-6" /><path d="M13 6h3v3" /></> }),
  performance: (p: IconProps) => base({ ...p, children: <><path d="M4 16V9M9 16V5M14 16v-4" /><path d="M4 16h12" /></> }),
  insurance: (p: IconProps) => base({ ...p, children: <><rect x="3" y="5" width="14" height="10" rx="2" /><path d="M3 8.5h14M6.5 12h3" /></> }),
  settings: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="10" r="2.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" /></> }),
  billing: (p: IconProps) => base({ ...p, children: <><rect x="3" y="4.5" width="14" height="11" rx="2" /><path d="M3 8h14" /></> }),
  support: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="10" r="7.5" /><path d="M8 8a2 2 0 0 1 3.4 1.4c0 1.3-1.9 1.6-1.9 2.6M10 14h.01" /></> }),
  inbox: (p: IconProps) => base({ ...p, children: <><rect x="3.5" y="4" width="13" height="12" rx="2" /><path d="M3.5 11.5h3a1 1 0 0 1 1 .72l.25.96a1 1 0 0 0 .97.82h2.56a1 1 0 0 0 .97-.82l.25-.96a1 1 0 0 1 1-.72h3" /></> }),
  service: (p: IconProps) => base({ ...p, children: <><path d="M3.5 15.5h13" /><path d="M5 15.5a5 5 0 0 1 10 0" /><path d="M10 5.5V4.2" /><circle cx="10" cy="3.3" r="0.9" /></> }),
  logout: (p: IconProps) => base({ ...p, children: <><path d="M12 6V4.5a1.5 1.5 0 0 0-1.5-1.5h-5A1.5 1.5 0 0 0 4 4.5v11A1.5 1.5 0 0 0 5.5 17h5A1.5 1.5 0 0 0 12 15.5V14" /><path d="M8 10h8M14 7l3 3-3 3" /></> }),
  lock: (p: IconProps) => base({ ...p, children: <><rect x="4" y="8.5" width="12" height="8" rx="2" /><path d="M6.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5" /></> }),
  dots: (p: IconProps) => base({ ...p, children: <><circle cx="4.5" cy="10" r="1.2" /><circle cx="10" cy="10" r="1.2" /><circle cx="15.5" cy="10" r="1.2" /></> }),
  clock: (p: IconProps) => base({ ...p, children: <><circle cx="10" cy="10" r="7.5" /><path d="M10 6v4l3 2" /></> }),
  cloudOff: (p: IconProps) => base({ ...p, children: <><path d="M6 15h8a3 3 0 0 0 .8-5.9A4.5 4.5 0 0 0 7 7.2" /><path d="M3 3l14 14" /></> }),
  external: (p: IconProps) => base({ ...p, children: <><path d="M11 4h5v5M16 4l-7 7" /><path d="M8 5H5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 5 16h8a1.5 1.5 0 0 0 1.5-1.5V12" /></> }),
};

export function Sparkle({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path d="M10 2l1.5 4.6L16 8l-4.5 1.5L10 14l-1.5-4.5L4 8l4.5-1.4z" />
    </svg>
  );
}

export type IconName = keyof typeof Icon;
