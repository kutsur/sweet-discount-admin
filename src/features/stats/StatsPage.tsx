import {
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import { PageHeader } from "../../components/layout/PageHeader";
import { fetchPlaces } from "../places/api";
import { useVisitStats, type DayVisits, type VisitCounts } from "./api";
import { DailyVisitsChart } from "./DailyVisitsChart";
import { OUTCOMES, shareOf } from "./outcomes";

type Period = "7" | "30" | "90" | "custom";

function isoDay(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function daysBack(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days + 1);
  return isoDay(date);
}

/** Up to 100 places the caller operates: an owner's own, a manager's city's. */
function usePlaceOptions() {
  return useQuery({
    queryKey: ["places", "options"],
    queryFn: () => fetchPlaces({ limit: 100, offset: 0 }),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Visits: how many guests took a box or a code, and how many came for it — the number
 * a venue judges the service by. For an owner it covers their own places only.
 */
export function StatsPage() {
  const today = isoDay(new Date());
  const [period, setPeriod] = useState<Period>("30");
  const [customFrom, setCustomFrom] = useState(daysBack(30));
  const [customTo, setCustomTo] = useState(today);
  const [placeId, setPlaceId] = useState("");
  const [showTable, setShowTable] = useState(false);

  const from = period === "custom" ? customFrom : daysBack(Number(period));
  const to = period === "custom" ? customTo : today;
  const places = usePlaceOptions();
  const stats = useVisitStats({ from, to, placeId });
  const placeList = places.data?.items ?? [];

  return (
    <Box sx={{ maxWidth: 960 }}>
      <PageHeader title="Статистика" subtitle="Сколько гостей взяли бокс или код и сколько из них пришли." />

      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2, alignItems: { md: "center" } }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={period}
          onChange={(_event, next: Period | null) => next && setPeriod(next)}
        >
          <ToggleButton value="7">7 дней</ToggleButton>
          <ToggleButton value="30">30 дней</ToggleButton>
          <ToggleButton value="90">90 дней</ToggleButton>
          <ToggleButton value="custom">Период</ToggleButton>
        </ToggleButtonGroup>
        {period === "custom" && (
          <Stack direction="row" spacing={1}>
            <TextField
              type="date"
              size="small"
              label="С"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              type="date"
              size="small"
              label="По"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
        )}
        {placeList.length > 1 && (
          <TextField
            select
            size="small"
            label="Заведение"
            value={placeId}
            onChange={(event) => setPlaceId(event.target.value)}
            sx={{ minWidth: 220 }}
          >
            <MenuItem value="">Все заведения</MenuItem>
            {placeList.map((place) => (
              <MenuItem key={place.id} value={place.id}>
                {place.name}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>

      <ErrorAlert error={stats.error} />

      {stats.data && (
        <Stack spacing={2}>
          <Totals counts={stats.data.totals} />

          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="h6">По дням</Typography>
              <Button size="small" onClick={() => setShowTable((value) => !value)}>
                {showTable ? "Показать график" : "Показать таблицей"}
              </Button>
            </Stack>
            {stats.data.totals.taken === 0 ? (
              <Typography color="text.secondary">За этот период броней и кодов не было.</Typography>
            ) : showTable ? (
              <DaysTable days={stats.data.days} />
            ) : (
              <DailyVisitsChart days={stats.data.days} />
            )}
          </Paper>

          {stats.data.offers.length > 0 && (
            <Paper sx={{ p: { xs: 2, sm: 3 } }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                По акциям
              </Typography>
              <Box sx={{ overflowX: "auto" }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Акция</TableCell>
                      <TableCell align="right">Взяли</TableCell>
                      {OUTCOMES.map((outcome) => (
                        <TableCell key={outcome.key} align="right">
                          {outcome.label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {stats.data.offers.map((offer) => (
                      <TableRow key={offer.discount_id}>
                        <TableCell>
                          {offer.title}
                          <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                            {offer.kind === "surprise_box" ? "Бокс" : "Скидка"} · {offer.place_name}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">{offer.taken}</TableCell>
                        {OUTCOMES.map((outcome) => (
                          <TableCell key={outcome.key} align="right">
                            {offer[outcome.key]}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          )}
        </Stack>
      )}
    </Box>
  );
}

function Totals({ counts }: { counts: VisitCounts }) {
  const tiles = [
    { label: "Взяли", value: counts.taken, note: "броней и кодов" },
    ...OUTCOMES.map((outcome) => ({
      label: outcome.label,
      value: counts[outcome.key],
      note: shareOf(counts, outcome.key) ?? "ещё действуют",
      color: outcome.color,
    })),
  ];

  return (
    <Box
      sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(5, 1fr)" } }}
    >
      {tiles.map((tile, index) => (
        <Paper
          key={tile.label}
          sx={{ p: 2, gridColumn: { xs: index === 0 ? "1 / -1" : "auto", sm: "auto" } }}
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            {"color" in tile && (
              <Box sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: tile.color }} />
            )}
            <Typography variant="body2" color="text.secondary">
              {tile.label}
            </Typography>
          </Stack>
          <Typography variant="h4" sx={{ my: 0.5 }}>
            {tile.value}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {tile.note}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
}

function DaysTable({ days }: { days: DayVisits[] }) {
  return (
    <Box sx={{ overflowX: "auto", maxHeight: 360 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>День</TableCell>
            <TableCell align="right">Взяли</TableCell>
            {OUTCOMES.map((outcome) => (
              <TableCell key={outcome.key} align="right">
                {outcome.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {[...days].reverse().map((day) => (
            <TableRow key={day.date}>
              <TableCell>{day.date.split("-").reverse().join(".")}</TableCell>
              <TableCell align="right">{day.taken}</TableCell>
              {OUTCOMES.map((outcome) => (
                <TableCell key={outcome.key} align="right">
                  {day[outcome.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
