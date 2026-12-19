// Flat 2D guesthouse scenes (spec sections 6 and 7): plain colored shapes,
// one per hidden group, cosmetic only. Layered parts so real art can replace
// each shape later without touching the screens.

import type { GroupId } from '../../engine/types';
import { PALETTE as C } from './theme';

export function Scene({ group }: { group: GroupId }) {
  return (
    <div className="scene">
      <svg viewBox="0 0 360 130" role="img" aria-label={`${group} guesthouse`}>
        <rect x="0" y="0" width="360" height="130" fill={C.sky} />
        <circle cx="310" cy="28" r="14" fill={C.gold} opacity="0.7" />
        {group === 'exotic' && <Exotic />}
        {group === 'pristine' && <Pristine />}
        {group === 'cozy' && <Cozy />}
        {group === 'heritage' && <Heritage />}
      </svg>
    </div>
  );
}

function Exotic() {
  return (
    <g>
      <rect x="0" y="96" width="360" height="34" fill={C.water} />
      <rect x="90" y="74" width="180" height="22" rx="11" fill={C.dark} />
      <rect x="104" y="52" width="150" height="26" rx="6" fill={C.wall} />
      <polygon points="104,52 179,34 254,52" fill={C.roof} />
      <rect x="128" y="60" width="18" height="14" rx="3" fill={C.sky} />
      <rect x="162" y="60" width="18" height="14" rx="3" fill={C.sky} />
      <rect x="196" y="60" width="18" height="14" rx="3" fill={C.sky} />
      <circle cx="280" cy="86" r="5" fill={C.terracotta} opacity="0.6" />
      <circle cx="60" cy="90" r="4" fill={C.terracotta} opacity="0.4" />
    </g>
  );
}

function Pristine() {
  return (
    <g>
      <rect x="120" y="30" width="110" height="90" fill={C.wall} />
      <rect x="120" y="30" width="110" height="8" fill={C.dark} />
      <rect x="132" y="46" width="16" height="18" fill={C.sky} />
      <rect x="158" y="46" width="16" height="18" fill={C.sky} />
      <rect x="184" y="46" width="16" height="18" fill={C.sky} />
      <rect x="132" y="76" width="16" height="18" fill={C.sky} />
      <rect x="158" y="76" width="16" height="18" fill={C.sky} />
      <rect x="184" y="76" width="16" height="18" fill={C.sky} />
      <rect x="212" y="82" width="18" height="38" fill={C.dark} />
      <rect x="70" y="104" width="14" height="16" fill={C.sage} />
      <circle cx="77" cy="100" r="12" fill={C.sage} opacity="0.8" />
    </g>
  );
}

function Cozy() {
  return (
    <g>
      <polygon points="175,26 245,72 105,72" fill={C.roof} />
      <rect x="118" y="72" width="114" height="48" fill={C.wall} />
      <rect x="128" y="60" width="10" height="16" fill={C.dark} />
      <rect x="158" y="86" width="20" height="34" fill={C.terracotta} />
      <circle cx="170" cy="102" r="2" fill={C.gold} />
      <rect x="200" y="84" width="20" height="16" fill={C.sky} />
      <rect x="66" y="98" width="16" height="22" fill={C.sage} opacity="0.7" />
      <circle cx="74" cy="94" r="10" fill={C.sage} opacity="0.8" />
      <circle cx="288" cy="108" r="8" fill={C.sage} opacity="0.5" />
    </g>
  );
}

function Heritage() {
  return (
    <g>
      <rect x="96" y="44" width="168" height="76" fill={C.wall} />
      <polygon points="180,18 240,46 120,46" fill={C.roof} />
      <rect x="120" y="88" width="120" height="8" fill={C.dark} />
      <rect x="128" y="60" width="10" height="28" fill={C.cream} />
      <rect x="150" y="60" width="10" height="28" fill={C.cream} />
      <rect x="200" y="60" width="10" height="28" fill={C.cream} />
      <rect x="222" y="60" width="10" height="28" fill={C.cream} />
      <rect x="168" y="88" width="24" height="32" fill={C.dark} />
      <rect x="96" y="44" width="168" height="6" fill={C.dark} opacity="0.3" />
    </g>
  );
}
