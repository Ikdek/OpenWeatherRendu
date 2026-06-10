import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
  Path,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
  Circle as SvgCircle,
  Text as SvgText,
} from 'react-native-svg';
import { convertTemp, formatHour } from '../utils/helpers';

const H = 104;
const PT = 18; // padding top (space for temp labels)
const PB = 20; // padding bottom (space for time labels)
const PH = 10; // horizontal padding

export default function TempChart({ data, unit, width }) {
  const W = width;

  const chart = useMemo(() => {
    if (!data || data.length < 2) return null;

    const plotW = W - PH * 2;
    const plotH = H - PT - PB;
    const temps = data.map((d) => d.temp);
    const minT = Math.min(...temps) - 0.5;
    const maxT = Math.max(...temps) + 0.5;

    const xOf = (i) => PH + (i / (data.length - 1)) * plotW;
    const yOf = (t) => PT + plotH - ((t - minT) / (maxT - minT)) * plotH;

    const pts = data.map((d, i) => ({ x: xOf(i), y: yOf(d.temp), temp: d.temp, time: d.time }));

    let line = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const cx = ((a.x + b.x) / 2).toFixed(1);
      line += ` C ${cx},${a.y.toFixed(1)} ${cx},${b.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
    }
    const fill =
      `${line} L ${pts[pts.length - 1].x.toFixed(1)},${H - PB}` +
      ` L ${PH},${H - PB} Z`;

    // Labels every 6 hours
    const labelPts = pts.filter((_, i) => i % 6 === 0);

    return { pts, line, fill, labelPts };
  }, [data, W]);

  if (!chart) return null;

  return (
    <View>
      <Svg width={W} height={H}>
        <Defs>
          <SvgGradient id="tFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
            <Stop offset="100%" stopColor="#ffffff" stopOpacity="0.01" />
          </SvgGradient>
        </Defs>

        {/* Filled area */}
        <Path d={chart.fill} fill="url(#tFill)" />

        {/* Curve line */}
        <Path
          d={chart.line}
          fill="none"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Current hour: outer glow + dot */}
        <SvgCircle cx={chart.pts[0].x} cy={chart.pts[0].y} r="9" fill="white" opacity="0.12" />
        <SvgCircle cx={chart.pts[0].x} cy={chart.pts[0].y} r="4.5" fill="white" opacity="0.95" />

        {/* Labels */}
        {chart.labelPts.map((p, i) => {
          // Clamp x so text doesn't overflow edges
          const lx = Math.max(PH + 12, Math.min(p.x, W - PH - 12));
          return (
            <React.Fragment key={i}>
              <SvgText
                x={lx}
                y={p.y - 7}
                textAnchor="middle"
                fill="rgba(255,255,255,0.88)"
                fontSize="10"
                fontWeight="600"
              >
                {convertTemp(p.temp, unit)}°
              </SvgText>
              <SvgText
                x={lx}
                y={H - 4}
                textAnchor="middle"
                fill="rgba(255,255,255,0.38)"
                fontSize="9.5"
              >
                {i === 0 ? 'Maint.' : formatHour(p.time)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
