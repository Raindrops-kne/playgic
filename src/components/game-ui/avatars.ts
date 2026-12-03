export type AvatarMood = 'idle' | 'thinking' | 'surprised' | 'win';
export type AvatarKind = 'you' | 'ai' | 'rival';

function eyes(mood: AvatarMood, left: number, right: number, y: number): string {
  if (mood === 'win') {
    return `<path d="M${left - 4} ${y + 1} q4 -5 8 0" fill="none" stroke="#1c1917" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M${right - 4} ${y + 1} q4 -5 8 0" fill="none" stroke="#1c1917" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  if (mood === 'surprised') {
    return `<circle cx="${left}" cy="${y}" r="3.2" fill="#1c1917"/>
      <circle cx="${right}" cy="${y}" r="3.2" fill="#1c1917"/>
      <circle cx="${left}" cy="${y - 0.8}" r="1" fill="#fff"/>
      <circle cx="${right}" cy="${y - 0.8}" r="1" fill="#fff"/>`;
  }
  const dy = mood === 'thinking' ? -2.4 : 0;
  return `<ellipse cx="${left}" cy="${y + dy}" rx="2.2" ry="${mood === 'thinking' ? 1.4 : 2.3}" fill="#1c1917"/>
    <ellipse cx="${right}" cy="${y + dy}" rx="2.2" ry="${mood === 'thinking' ? 1.4 : 2.3}" fill="#1c1917"/>`;
}

function mouth(mood: AvatarMood): string {
  if (mood === 'surprised') return `<ellipse cx="32" cy="40" rx="3.2" ry="3.6" fill="#9a3412"/>`;
  if (mood === 'thinking') return `<path d="M28 40 h8" stroke="#9a3412" stroke-width="1.5" stroke-linecap="round"/>`;
  if (mood === 'win') return `<path d="M26 38 q6 7 12 0" fill="none" stroke="#9a3412" stroke-width="1.7" stroke-linecap="round"/>`;
  return `<path d="M27 38 q5 4 10 0" fill="none" stroke="#9a3412" stroke-width="1.5" stroke-linecap="round"/>`;
}

function human(kind: 'you' | 'rival', mood: AvatarMood): string {
  const shirt = kind === 'you' ? '#9a3412' : '#1d4e89';
  const shirtHi = kind === 'you' ? '#c2410c' : '#3b82c4';
  const hair = kind === 'you' ? '#6b3a22' : '#1c1917';
  const hairHi = kind === 'you' ? '#a16207' : '#44403c';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="skin-${kind}" cx="38%" cy="32%" r="70%">
        <stop offset="0" stop-color="#ffe0c2"/>
        <stop offset="1" stop-color="#e0a57a"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="30" fill="#f3e6c4"/>
    <circle cx="32" cy="32" r="28" fill="#fff8ea"/>
    <path d="M12 34c2-16 10-24 20-24s18 8 20 24c-6-8-14-10-20-10s-14 2-20 10z" fill="${hair}"/>
    <path d="M16 28c4-10 10-14 16-14 2 0 4 .4 6 1-6 1-12 5-16 13-2 0-4 0-6 0z" fill="${hairHi}" opacity="0.55"/>
    <circle cx="18" cy="36" r="3.2" fill="#f3c7a1"/>
    <circle cx="46" cy="36" r="3.2" fill="#f3c7a1"/>
    <circle cx="32" cy="35" r="13.5" fill="url(#skin-${kind})"/>
    <ellipse cx="24" cy="39" rx="2.2" ry="1.3" fill="#e8a090" opacity="0.7"/>
    <ellipse cx="40" cy="39" rx="2.2" ry="1.3" fill="#e8a090" opacity="0.7"/>
    ${eyes(mood, 27, 37, 34)}
    ${mouth(mood)}
    <path d="M14 52c6 8 30 8 36 0v10H14z" fill="${shirt}"/>
    <path d="M20 54c6 5 18 5 24 0" fill="none" stroke="${shirtHi}" stroke-width="2" opacity="0.7"/>
    <path d="M28 50h8l-1.5 6h-5z" fill="#f3e6c4"/>
    <circle cx="32" cy="51" r="1.6" fill="#fde68a"/>
  </svg>`;
}

function robot(mood: AvatarMood): string {
  const visor = mood === 'surprised' ? '#fb7185' : mood === 'win' ? '#86efac' : mood === 'thinking' ? '#fde68a' : '#7dd3fc';
  const brow = mood === 'thinking' ? `<path d="M20 26 l8 3 M44 26 l-8 3" stroke="#e2e8f0" stroke-width="1.4" stroke-linecap="round"/>` : '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#0b1726"/>
    <circle cx="32" cy="32" r="27" fill="#16324a"/>
    <rect x="29.2" y="7" width="5.6" height="8" rx="2" fill="#94a3b8"/>
    <circle cx="32" cy="6.5" r="3.4" fill="#fbbf24"/>
    <circle cx="31" cy="5.6" r="1.1" fill="#fff" opacity="0.8"/>
    <rect x="15" y="19" width="34" height="28" rx="9" fill="#0f172a" stroke="#e2e8f0" stroke-width="1.6"/>
    <rect x="18" y="22" width="28" height="16" rx="6" fill="#1e293b"/>
    <rect x="20" y="25" width="24" height="10" rx="4" fill="${visor}"/>
    <rect x="22" y="26.2" width="10" height="2.2" rx="1" fill="#fff" opacity="0.45"/>
    ${eyes(mood, 27, 37, 30)}
    ${brow}
    ${mouth(mood)}
    <rect x="20" y="46" width="24" height="9" rx="3" fill="#334155"/>
    <circle cx="26" cy="50.5" r="1.3" fill="#fde68a"/>
    <circle cx="32" cy="50.5" r="1.3" fill="#86efac"/>
    <circle cx="38" cy="50.5" r="1.3" fill="#7dd3fc"/>
  </svg>`;
}

export function avatarMarkup(kind: AvatarKind, mood: AvatarMood): string {
  if (kind === 'ai') return robot(mood);
  return human(kind, mood);
}

export function avatarSvg(kind: AvatarKind, mood: AvatarMood): SVGSVGElement {
  const holder = document.createElement('div');
  holder.innerHTML = avatarMarkup(kind, mood);
  const svg = holder.querySelector('svg');
  if (!svg) throw new Error('avatar svg missing');
  return svg;
}
