const palettes = [
  ["#efffff", "#73ffff", "#08dafa", "#0481f6", "#0863c0", "#07289b"],
  ["#fff2ff", "#f9baff", "#d64fff", "#9239fd", "#5622d2", "#360779"],
  ["#fffde4", "#fff198", "#ffcf38", "#ff9500", "#c44b08", "#832302"],
];

export function Loot({ tier }: { tier: number }) {
  const colors = palettes[tier];
  const paint = (i: number) => `url(#j${tier}-${i})`;
  const facet = (points: string, i: number) => (
    <polygon points={points} fill={paint(i)} />
  );
  const spark = "M0 -16 Q1 -2 12 0 Q1 1 0 16 Q-1 1 -12 0 Q-1 -2 0 -16";
  return (
    <svg className="loot" viewBox="0 0 300 216" aria-hidden="true">
      <defs>
        {[
          [0, 2],
          [1, 4],
          [2, 5],
          [0, 1],
          [1, 3],
          [3, 5],
          [0, 2, 4, 1, 0, 3],
          [2, 3, 5],
        ].map((stops, i) => (
          <linearGradient
            key={i}
            id={`j${tier}-${i}`}
            x2={i % 2 ? ".35" : ".85"}
            y2="1"
          >
            {stops.map((c, k) => (
              <stop
                key={k}
                offset={k / (stops.length - 1)}
                stopColor={colors[c]}
              />
            ))}
          </linearGradient>
        ))}
        <linearGradient id="ruby" x2=".7" y2="1">
          <stop stopColor="white" />
          <stop offset=".26" stopColor="#ff6c97" />
          <stop offset=".52" stopColor="#ff1557" />
          <stop offset="1" stopColor="#7a0028" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="currentColor">
        {[112, 92, 76].map((r, i) => (
          <ellipse
            key={r}
            opacity={0.25 + i * 0.24}
            cx="150"
            cy="186"
            rx={r}
            ry={r * 0.14}
            strokeWidth={i === 1 ? 2 : 1}
            strokeDasharray={i === 0 ? "3 5" : undefined}
          />
        ))}
      </g>
      <g className="float">
        {tier === 0 ? (
          <g
            transform="rotate(-9 150 102)"
            stroke="#baffff"
            strokeOpacity=".45"
            strokeLinejoin="round"
          >
            <path
              d="M49 76 90 33H210L251 76 150 176Z"
              strokeWidth="4"
              fill={paint(1)}
            />
            {facet("49,76 90,33 107,76", 4)}
            {facet("90,33 150,33 107,76", 3)}
            {facet("107,76 150,33 193,76", 0)}
            {facet("193,76 150,33 210,33", 4)}
            {facet("193,76 210,33 251,76", 1)}
            {facet("49,76 107,76 150,176", 2)}
            {facet("49,76 127,123 150,176", 4)}
            {facet("107,76 150,176 193,76", 1)}
            {facet("107,76 150,76 127,123", 3)}
            {facet("150,76 193,76 171,123", 2)}
            {facet("127,123 150,176 171,123", 0)}
            {facet("150,176 193,76 251,76", 5)}
            {facet("150,176 171,123 251,76", 4)}
            <path d="M55 76H248M90 34H209" stroke="white" strokeWidth="3" />
          </g>
        ) : tier === 1 ? (
          <g stroke="#ffe3ff" strokeOpacity=".45" strokeLinejoin="round">
            {[-48, 48, -24, 26, 0].map((a, i) => (
              <g
                key={a}
                transform={`translate(${150 + a * 0.53} 172) rotate(${a}) scale(${[0.62, 0.68, 0.8, 0.81, 1][i]})`}
              >
                <path
                  d="M0 0 -38 -26 -38 -110 0 -164 38 -110 38 -26Z"
                  fill={paint(2)}
                  strokeWidth="3"
                />
                {facet("-38,-110 0,-164 -9,-91", 3)}
                {facet("0,-164 38,-110 -9,-91", 4)}
                {facet("-38,-110 -9,-91 -9,-17 -38,-26", 1)}
                {facet("-9,-91 38,-110 38,-26 -9,-17", 2)}
                {facet("38,-110 38,-26 12,-53", 5)}
                {facet("-9,-91 18,-102 -9,-39", 0)}
                {facet("-38,-26 -9,-17 0,0", 0)}
                {facet("-9,-17 38,-26 0,0", 5)}
                <path
                  d="M0 -164 -9 -91V-25"
                  fill="none"
                  strokeWidth="2"
                  stroke="white"
                />
              </g>
            ))}
          </g>
        ) : (
          <g transform="rotate(6 150 95)" strokeLinejoin="round">
            <path
              d="M64 131 75 37 150 106 225 37 236 131Z"
              fill={paint(5)}
              stroke="#ffbc34"
              strokeWidth="5"
            />
            <path
              d="M63 148 38 56 107 98 150 23 193 98 262 56 237 148Q150 180 63 148Z"
              fill={paint(6)}
              stroke="#fff196"
              strokeWidth="4"
            />
            {facet("38,56 108,99 116,142 70,118", 4)}
            {facet("150,23 107,98 150,134", 0)}
            {facet("150,23 193,98 150,134", 2)}
            {facet("262,56 193,98 185,141 231,118", 2)}
            <path
              d="M60 126Q150 155 240 126L237 154Q150 187 63 154Z"
              fill={paint(6)}
              stroke="#ffdb55"
              strokeWidth="4"
            />
            <path
              d="M63 132Q150 161 237 132"
              fill="none"
              stroke="#9c420a"
              strokeWidth="3"
            />
            {[38, 75, 150, 225, 262].map((x, i) => (
              <circle
                key={x}
                cx={x}
                cy={[56, 37, 23, 37, 56][i]}
                r={i === 2 ? 13 : 10}
                fill={paint(0)}
                stroke="#fff698"
                strokeWidth="2"
              />
            ))}
            <path
              d="M150 67 179 108 150 150 121 108Z"
              fill="url(#ruby)"
              stroke={paint(6)}
              strokeWidth="8"
            />
            <path d="M150 77 129 108 150 101Z" fill="#ffd0de" />
            {[86, 214].map((x) => (
              <circle
                key={x}
                cx={x}
                cy="111"
                r="10"
                fill="url(#ruby)"
                stroke="#fff289"
                strokeWidth="3"
              />
            ))}
          </g>
        )}
        {[
          [43, 111, 0.65],
          [244, 41, 0.7],
          [105, 36, 1.12],
          [209, 134, 0.8],
          [69, 53, 0.45],
          [252, 99, 0.37],
          [182, 68, 0.48],
        ].map(([x, y, k]) => (
          <path
            key={x}
            d={spark}
            transform={`translate(${x} ${y}) scale(${k})`}
            fill="white"
          />
        ))}
      </g>
    </svg>
  );
}
