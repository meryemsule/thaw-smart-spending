import React from "react";
import Svg, {
  Defs,
  ClipPath,
  Path,
  Rect,
  Ellipse,
  LinearGradient,
  Stop,
  Circle,
} from "react-native-svg";
export function Jar({ percent }: { percent: number }) {
  const uid = React.useId().replace(/[^a-z0-9]/gi, "");
  const y = 111 - Math.max(0, Math.min(100, percent)) * 0.81;
  const shape =
    "M32 22H88V31Q104 37 104 50V96Q104 111 89 111H31Q16 111 16 96V50Q16 37 32 31Z";
  return (
    <Svg
      width={110}
      height={110}
      viewBox="0 0 120 120"
      style={{ alignSelf: "center" }}
    >
      <Defs>
        <ClipPath id={"jar" + uid}>
          <Path d={shape} />
        </ClipPath>
        <LinearGradient id={"water" + uid} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#95dcec" />
          <Stop offset="100%" stopColor="#649ede" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={60} cy={112} rx={44} ry={6} fill="#659dcf" opacity={0.16} />
      <Path
        d={shape}
        stroke="#98b9d8"
        strokeWidth={2}
        fill="#ddecfb"
        fillOpacity={0.6}
      />
      {percent > 0 && (
        <Path
          clipPath={"url(#jar" + uid + ")"}
          d={`M10 ${y}q21 -8 50 0t50 0v95H10Z`}
          fill={"url(#water" + uid + ")"}
        />
      )}
      <Path
        d="M26 90V51Q26 44 35 40"
        stroke="#fff"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
        opacity={0.76}
      />
      <Rect x={26} y={12} width={68} height={15} rx={6} fill="#7598be" />
      <Rect x={45} y={16} width={30} height={4} rx={2} fill="#44698e" />
      <Circle
        cx={61}
        cy={70}
        r={21}
        fill="#ffe4a8"
        stroke="#f6c773"
        strokeWidth={3}
      />
      <Path
        d="M61 55L65 65L76 66L67 74L70 84L61 78L52 84L55 74L46 66L57 65Z"
        fill="#dc9c4a"
      />
    </Svg>
  );
}
