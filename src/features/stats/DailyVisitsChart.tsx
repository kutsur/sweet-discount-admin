import { Box, Stack, Typography } from "@mui/material";
import { useState } from "react";
import type { DayVisits } from "./api";
import { OUTCOMES } from "./outcomes";

const HEIGHT = 200;
const AXIS = 22;
const TOP = 12;
const GAP = 2;
const GUTTER = 28;

function dayLabel(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(day)}.${month}`;
}

function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

/** Claims taken each day, stacked by what became of them, with a per-day hover card. */
export function DailyVisitsChart({ days }: { days: DayVisits[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...days.map((day) => day.taken)));
  const plot = HEIGHT - AXIS - TOP;
  const slot = 100 / Math.max(days.length, 1);
  const labelEvery = Math.ceil(days.length / 8);
  const active = hover === null ? null : days[hover];

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
        {OUTCOMES.map((outcome) => (
          <Stack key={outcome.key} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: outcome.color }} />
            <Typography variant="caption" color="text.secondary">
              {outcome.label}
            </Typography>
          </Stack>
        ))}
      </Stack>

      <Box sx={{ position: "relative", pl: `${GUTTER}px` }} onMouseLeave={() => setHover(null)}>
        <Box
          component="svg"
          sx={{ position: "absolute", left: 0, top: 0 }}
          width={GUTTER}
          height={HEIGHT}
          aria-hidden
        >
          {[0, 0.5, 1].map((fraction) => (
            <text
              key={fraction}
              x={GUTTER - 6}
              y={TOP + plot - fraction * plot + 4}
              fontSize="10"
              fill="#8a9099"
              textAnchor="end"
            >
              {Math.round(max * fraction)}
            </text>
          ))}
        </Box>
        <svg width="100%" height={HEIGHT} role="img" aria-label="Брони и коды по дням">
          {[0, 0.5, 1].map((fraction) => {
            const y = TOP + plot - fraction * plot;
            return <line key={fraction} x1="0" x2="100%" y1={y} y2={y} stroke="#e6e8eb" strokeWidth="1" />;
          })}
          {days.map((day, index) => {
            let base = TOP + plot;
            const x = `${index * slot + slot * 0.18}%`;
            const width = `${slot * 0.64}%`;
            const segments = OUTCOMES.filter((outcome) => day[outcome.key] > 0);
            const first = index === 0;
            const last = index === days.length - 1;
            return (
              <g key={day.date} onMouseEnter={() => setHover(index)}>
                <rect
                  x={`${index * slot}%`}
                  y="0"
                  width={`${slot}%`}
                  height={TOP + plot}
                  fill="transparent"
                />
                {segments.map((outcome, position) => {
                  const height = Math.max((day[outcome.key] / max) * plot - GAP, 1);
                  base -= height + GAP;
                  const top = position === segments.length - 1;
                  return (
                    <rect
                      key={outcome.key}
                      x={x}
                      y={base + GAP}
                      width={width}
                      height={height}
                      rx={top ? 3 : 0}
                      fill={outcome.color}
                      opacity={hover === null || hover === index ? 1 : 0.45}
                    />
                  );
                })}
                {index % labelEvery === 0 && (
                  <text
                    x={
                      first
                        ? `${index * slot}%`
                        : last
                          ? `${(index + 1) * slot}%`
                          : `${index * slot + slot / 2}%`
                    }
                    y={HEIGHT - 6}
                    fontSize="10"
                    fill="#8a9099"
                    textAnchor={first ? "start" : last ? "end" : "middle"}
                  >
                    {dayLabel(day.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {active && hover !== null && (
          <Box
            sx={{
              position: "absolute",
              top: 0,
              left: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${Math.min(Math.max((hover + 0.5) * slot, 12), 88) / 100})`,
              transform: "translateX(-50%)",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              boxShadow: 2,
              px: 1.5,
              py: 1,
              pointerEvents: "none",
              minWidth: 140,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {dayLabel(active.date)} · взяли {active.taken}
            </Typography>
            {OUTCOMES.map((outcome) => (
              <Stack key={outcome.key} direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Box sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: outcome.color }} />
                <Typography variant="caption" sx={{ flexGrow: 1 }}>
                  {outcome.label}
                </Typography>
                <Typography variant="caption">{active[outcome.key]}</Typography>
              </Stack>
            ))}
          </Box>
        )}
      </Box>
    </Stack>
  );
}
