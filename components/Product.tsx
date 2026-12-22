import type { BrandId } from "@/lib/samples";

// Each product is drawn around 0,0 in a box about 200 wide and 270 tall, lit from the left.

function Pouch() {
  return (
    <g>
      <path d="M-84-122Q0-132 84-122L92 118Q0 134-92 118Z" fill="#d7263d" />
      <path d="M40-110L85-104L92 118Q70 123 44 125Q54 0 40-110Z" fill="#a81529" />
      <path d="M-84-122Q0-132 84-122L85-98Q0-108-85-98Z" fill="#8f0f22" />
      <path d="M-70-88Q-78 20-76 104" stroke="#ff7a86" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".7" />
      <ellipse cx="0" cy="44" rx="62" ry="46" fill="#ffc526" />
      {[[-30, 36, 17], [4, 24, 19], [32, 46, 16], [-6, 58, 18], [-36, 62, 12], [22, 72, 12]].map(([x, y, r]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={r} fill="#fff3d9" />
          <path d={`M${x - r * 0.7} ${y - r * 0.6}Q${x + r * 0.5} ${y - r * 0.5} ${x + r * 0.55} ${y + r * 0.75}A${r} ${r} 0 0 0 ${x - r * 0.7} ${y - r * 0.6}`} fill="#e2a45c" />
        </g>
      ))}
      <text x="0" y="-44" textAnchor="middle" fontSize="42" fontWeight="800" fill="#fff">Chatak</text>
      <text x="0" y="-20" textAnchor="middle" fontSize="16" fontWeight="600" fill="#ffd98a">Masala makhana</text>
      <text x="0" y="112" textAnchor="middle" fontSize="13" fontWeight="600" fill="#ffd98a">80 g</text>
    </g>
  );
}

function Candle() {
  return (
    <g>
      <path d="M0-134C22-108 20-84 0-78C-20-84-20-106 0-134Z" fill="#ffb347" />
      <path d="M0-112C10-98 9-86 0-82C-9-86-9-98 0-112Z" fill="#fff1b8" />
      <path d="M0-82V-52" stroke="#3a1c10" strokeWidth="4" />
      <path d="M-82-58H82V104Q82 122 62 122H-62Q-82 122-82 104Z" fill="#c4682f" />
      <path d="M-72-42H72V102Q72 112 60 112H-60Q-72 112-72 102Z" fill="#f7dcb4" />
      <path d="M36-58H82V104Q82 122 62 122H28Q46 40 36-58Z" fill="#8d4218" opacity=".55" />
      <ellipse cx="0" cy="-58" rx="82" ry="15" fill="#e08a4c" />
      <ellipse cx="0" cy="-57" rx="70" ry="10" fill="#ffe9c4" />
      <rect x="-54" y="-18" width="108" height="92" rx="4" fill="#fffaf2" />
      <text x="0" y="24" textAnchor="middle" fontSize="36" fontWeight="700" fill="#14505c">Sanjh</text>
      <text x="0" y="48" textAnchor="middle" fontSize="14" fontWeight="600" fill="#8d4218">Mogra candle</text>
      <path d="M-70-30V84" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".55" />
    </g>
  );
}

function Tin() {
  return (
    <g>
      <path d="M-86-84H86V108Q0 132-86 108Z" fill="#2456b8" />
      <path d="M40-84H86V108Q66 116 40 119Z" fill="#183d8a" />
      <path d="M-92-112H92V-82Q0-64-92-82Z" fill="#ff6a3d" />
      <path d="M40-112H92V-82Q68-75 40-73Z" fill="#cf4417" />
      <ellipse cx="0" cy="-112" rx="92" ry="15" fill="#ff8a63" />
      <circle cx="0" cy="22" r="58" fill="#fff" />
      <path d="M-34-2Q-60-8-56 34Q-44 46-34 28Z" fill="#8a4b1f" />
      <path d="M34-2Q60-8 56 34Q44 46 34 28Z" fill="#8a4b1f" />
      <path d="M-36 14Q-34-22 0-22Q34-22 36 14Q38 58 0 60Q-38 58-36 14Z" fill="#d99a55" />
      <ellipse cx="0" cy="38" rx="20" ry="16" fill="#fbe6c8" />
      <circle cx="-15" cy="12" r="5" fill="#2a1608" />
      <circle cx="15" cy="12" r="5" fill="#2a1608" />
      <path d="M-8 28Q0 24 8 28Q6 38 0 38Q-6 38-8 28Z" fill="#2a1608" />
      <path d="M0 38V44M-8 46Q-3 50 0 44Q3 50 8 46" stroke="#2a1608" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <text x="0" y="-42" textAnchor="middle" fontSize="36" fontWeight="800" fill="#fff">Bholu</text>
      <text x="0" y="104" textAnchor="middle" fontSize="15" fontWeight="600" fill="#cfe4ff">Dog biscuits</text>
      <path d="M-74-64V84" stroke="#6f9bee" strokeWidth="6" strokeLinecap="round" opacity=".7" />
    </g>
  );
}

export function Product({ id }: { id: BrandId }) {
  return id === "snack" ? <Pouch /> : id === "candle" ? <Candle /> : <Tin />;
}
