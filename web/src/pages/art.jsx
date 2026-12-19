// The pictures for "How it works": five small scenes in the site's own papers (kraft, pine, sindoor, marigold).
// Each part that moves has a class (s-…); the page's scroll story animates them when a scene comes up.
// All motion is transform and opacity, so it stays smooth on phones.

const Box = ({ x, y, ribbon, cls }) => (
  <g className={cls}>
    <ellipse cx={x + 50} cy={y + 96} rx="58" ry="8" fill="var(--ink)" opacity="0.12" />
    <rect x={x} y={y + 16} width="100" height="76" rx="6" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2.5" />
    <rect x={x - 8} y={y} width="116" height="24" rx="5" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2.5" />
    <rect x={x + 43} y={y} width="14" height="92" fill={ribbon} />
    <path d={`M${x + 50} ${y} c-18 -22 -36 -6 -22 2 z M${x + 50} ${y} c18 -22 36 -6 22 2 z`} fill={ribbon} stroke="var(--ink)" strokeWidth="2" />
  </g>
);

const Phone = ({ x, y, cls, children }) => (
  <g className={cls}>
    <rect x={x} y={y} width="62" height="110" rx="12" fill="var(--ink)" />
    <rect x={x + 6} y={y + 12} width="50" height="82" rx="5" fill="var(--card)" />
    {children}
  </g>
);

const Coin = ({ x, y, cls }) => (
  <g className={cls}>
    <circle cx={x} cy={y} r="12" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="2" />
    <text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">₹</text>
  </g>
);

const Safe = ({ open }) => (
  <g className="s-safe">
    <ellipse cx="200" cy="250" rx="80" ry="9" fill="var(--ink)" opacity="0.12" />
    <rect x="135" y="104" width="130" height="140" rx="16" fill="var(--pine)" stroke="var(--ink)" strokeWidth="2.5" />
    <rect x="180" y="96" width="40" height="10" rx="5" fill="var(--ink)" />
    {open && <rect x="151" y="120" width="98" height="108" rx="8" fill="var(--ink)" opacity="0.85" className="s-inside" />}
    <g className="s-door">
      <rect x="147" y="116" width="106" height="116" rx="10" fill="var(--pine-dark)" stroke="var(--ink)" strokeWidth="2" />
      <g className="s-dial">
        <circle cx="200" cy="174" r="24" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="2.5" />
        <path d="M200 154 V162 M200 186 V194 M180 174 H188 M212 174 H220" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </g>
  </g>
);

export function SceneAgree() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Your gift and their gift, with arrows showing they swap">
      <Box x={58} y={120} ribbon="var(--pine)" cls="s-box-l" />
      <Box x={242} y={120} ribbon="var(--sindoor)" cls="s-box-r" />
      <text x="108" y="246" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">Your kurta</text>
      <text x="292" y="246" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--ink)">Their lamp</text>
      <path className="s-arrow" d="M112 84 C 150 20, 250 20, 288 84" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 8" />
      <path className="s-arrow-head" d="M278 72 L290 88 L296 68" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path className="s-arrow" d="M288 272 C 250 296, 150 296, 112 272" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 8" />
      <path className="s-arrow-head" d="M122 282 L108 270 L104 290" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {[[160, 112], [344, 112]].map(([cx, cy]) => (
        <g key={cx} className="s-check">
          <circle cx={cx} cy={cy} r="18" fill="var(--pine)" stroke="var(--card)" strokeWidth="3" />
          <path d={`M${cx - 8} ${cy} l6 6 l11 -12`} fill="none" stroke="var(--card)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

export function SceneDeposit() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Coins from both phones go into a locked safe">
      <Phone x={16} y={110} cls="s-phone-l"><text x="47" y="160" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--pine)">You</text><text x="47" y="180" textAnchor="middle" fontSize="13" fill="var(--ink)">₹2,000</text></Phone>
      <Phone x={322} y={110} cls="s-phone-r"><text x="353" y="160" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--sindoor)">Them</text><text x="353" y="180" textAnchor="middle" fontSize="13" fill="var(--ink)">₹1,500</text></Phone>
      <Safe />
      {[0, 1, 2].map((i) => <Coin key={`l${i}`} x={47} y={92 - i * 4} cls="s-coin s-coin-l" />)}
      {[0, 1, 2].map((i) => <Coin key={`r${i}`} x={353} y={92 - i * 4} cls="s-coin s-coin-r" />)}
      <g className="s-lock">
        <rect x="160" y="40" width="80" height="32" rx="16" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M178 52 v-4 a6 6 0 0 1 12 0 v4" fill="none" stroke="var(--pine)" strokeWidth="2.5" />
        <rect x="174" y="52" width="20" height="13" rx="3" fill="var(--pine)" />
        <text x="200" y="62" textAnchor="start" fontSize="13" fontWeight="700" fill="var(--pine)">safe</text>
      </g>
    </svg>
  );
}

const House = ({ x, roof }) => (
  <g>
    <path d={`M${x} 196 L${x + 40} 160 L${x + 80} 196 Z`} fill={roof} stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x={x + 8} y="194" width="64" height="58" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />
    <rect x={x + 30} y="218" width="20" height="34" rx="3" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2" />
  </g>
);
const Parcel = ({ x, y, ribbon, cls }) => (
  <g className={cls}>
    <rect x={x} y={y} width="26" height="22" rx="3" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2" />
    <rect x={x + 10} y={y} width="6" height="22" fill={ribbon} />
  </g>
);

export function SceneCourier() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="One courier van picks up both parcels on the same day; your address card is locked">
      <path d="M0 262 H400" stroke="var(--ink-soft)" strokeWidth="2.5" strokeDasharray="14 10" />
      <House x={6} roof="var(--pine)" />
      <House x={314} roof="var(--sindoor)" />
      <Parcel x={88} y={230} ribbon="var(--pine)" cls="s-parcel-l" />
      <Parcel x={286} y={230} ribbon="var(--sindoor)" cls="s-parcel-r" />
      <g className="s-truck">
        <rect x="140" y="196" width="88" height="52" rx="6" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />
        <path d="M228 210 H250 L266 228 V248 H228 Z" fill="var(--pine)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="236" y="215" width="13" height="11" rx="2" fill="var(--card)" />
        <text x="184" y="228" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--pine)">courier</text>
        <circle cx="164" cy="252" r="10" fill="var(--ink)" /><circle cx="164" cy="252" r="4" fill="var(--kraft)" />
        <circle cx="246" cy="252" r="10" fill="var(--ink)" /><circle cx="246" cy="252" r="4" fill="var(--kraft)" />
      </g>
      <g className="s-card">
        <rect x="112" y="26" width="176" height="96" rx="12" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />
        <text x="130" y="52" fontSize="13" fontWeight="700" fill="var(--ink)">Your address</text>
        <rect x="130" y="64" width="110" height="9" rx="4.5" fill="var(--kraft)" />
        <rect x="130" y="80" width="84" height="9" rx="4.5" fill="var(--kraft)" />
        <text x="130" y="108" fontSize="12" fill="var(--ink-soft)">Only the courier sees it</text>
        <g className="s-padlock">
          <path d="M252 76 v-8 a10 10 0 0 1 20 0 v8" fill="none" stroke="var(--pine)" strokeWidth="3.5" />
          <rect x="246" y="74" width="32" height="24" rx="5" fill="var(--pine)" />
          <circle cx="262" cy="85" r="3.5" fill="var(--card)" />
        </g>
      </g>
    </svg>
  );
}

export function SceneCheck() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="An opened parcel with the lamp inside, a 48 hour timer and two buttons: looks right, or problem">
      <ellipse cx="150" cy="232" rx="78" ry="9" fill="var(--ink)" opacity="0.12" />
      <g className="s-lamp">
        <path d="M122 92 L178 92 L192 136 L108 136 Z" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="146" y="136" width="8" height="50" fill="var(--ink)" />
        <g className="s-glow" opacity="0">
          <path d="M150 70 V56 M112 80 L102 70 M188 80 L198 70" stroke="var(--marigold)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      </g>
      <rect x="92" y="150" width="116" height="80" rx="6" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2.5" />
      <rect x="143" y="150" width="14" height="80" fill="var(--sindoor)" />
      <g className="s-lid">
        <rect x="84" y="136" width="132" height="18" rx="4" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2.5" />
      </g>
      <g transform="translate(316 92)">
        <circle r="40" fill="var(--card)" stroke="var(--kraft)" strokeWidth="9" />
        <circle className="s-ring" r="40" fill="none" stroke="var(--pine)" strokeWidth="9" strokeLinecap="round" transform="rotate(-90)" pathLength="100" strokeDasharray="100 100" />
        <text y="2" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)">48</text>
        <text y="18" textAnchor="middle" fontSize="11" fill="var(--ink-soft)">hours</text>
      </g>
      <g className="s-btn s-btn-ok">
        <rect x="246" y="170" width="140" height="40" rx="20" fill="var(--pine)" />
        <path d="M266 190 l6 6 l11 -12" fill="none" stroke="var(--card)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <text x="334" y="195" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--card)">It matches</text>
      </g>
      <g className="s-btn">
        <rect x="246" y="218" width="140" height="40" rx="20" fill="var(--card)" stroke="var(--sindoor)" strokeWidth="2.5" />
        <text x="316" y="243" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--sindoor)">Problem</text>
      </g>
    </svg>
  );
}

export function SceneBack() {
  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Coins fly out of the safe back to your phone: plus 2,000 rupees">
      <g transform="translate(-70 0)"><Safe open /></g>
      {[0, 1, 2, 3].map((i) => <Coin key={i} x={130} y={174} cls="s-coin s-coin-back" />)}
      <Phone x={300} y={96} cls="s-phone-back">
        <text x="331" y="128" textAnchor="middle" fontSize="11" fill="var(--ink-soft)">Paid back</text>
        <text className="s-plus" x="331" y="154" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--pine)">+₹2,000</text>
        <rect x="307" y="168" width="48" height="14" rx="7" fill="var(--pine)" opacity="0.15" />
        <text x="331" y="179" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--pine)">UPI / card</text>
      </Phone>
      <g className="s-cal">
        <rect x="292" y="230" width="78" height="44" rx="8" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
        <rect x="292" y="230" width="78" height="12" rx="6" fill="var(--sindoor)" />
        <text x="331" y="264" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">Bank: 5–7 days</text>
      </g>
    </svg>
  );
}
