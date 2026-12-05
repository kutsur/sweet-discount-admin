import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Alert, Box, Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../../api/envelope";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import { PageHeader } from "../../components/layout/PageHeader";
import { validationDetail } from "../../lib/formErrors";
import { emptyWeekSchedule, type WeekSchedule } from "../../lib/weeklySchedule";
import { usePublicCities } from "../cities/queries";
import { PlaceFields } from "../places/PlaceFields";
import { usePlaceForm, type PlaceBody } from "../places/usePlaceForm";
import { useOnboardVenue, type OnboardingResult } from "./api";
import {
  EMPTY_OFFER,
  isOfferError,
  offerDraftErrors,
  offerDraftToRequest,
  type OfferDraft,
} from "./offerDraft";
import { OfferQuickFields } from "./OfferQuickFields";
import { EMPTY_OWNER, ownerDraftError, type OwnerDraft } from "./ownerDraft";
import { OwnerFields } from "./OwnerFields";

const LAST_CITY_KEY = "onboarding.cityId";

function readLastCity(): string {
  try {
    return localStorage.getItem(LAST_CITY_KEY) ?? "";
  } catch {
    return "";
  }
}

function rememberCity(cityId: string) {
  try {
    localStorage.setItem(LAST_CITY_KEY, cityId);
  } catch {
    // A private window: the next sign-up just asks for the city again.
  }
}

/** A new venue is open every day 09:00–21:00 until the seller says otherwise. */
function defaultOpeningHours(): WeekSchedule {
  const schedule = emptyWeekSchedule({ start: "09:00", end: "21:00" });
  for (const day of Object.values(schedule)) day.enabled = true;
  return schedule;
}

/**
 * Quick onboarding: a city manager at the venue's counter, usually on a phone, signs it
 * up in one go — the place with its photo, its first offer and its owner. The place is
 * published at once. Remounted (key) to sign up the next venue.
 */
export function OnboardingPage() {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<OnboardingResult | null>(null);

  return (
    <Box sx={{ maxWidth: 720 }}>
      <PageHeader
        title="Подключить заведение"
        subtitle="Заведение, первая акция и собственник — за один раз. Заведение сразу появится в приложении."
      />
      {result ? (
        <OnboardingDone
          result={result}
          onNext={() => {
            setResult(null);
            setRound((value) => value + 1);
          }}
        />
      ) : (
        <OnboardingForm key={round} onDone={setResult} />
      )}
    </Box>
  );
}

function OnboardingForm({ onDone }: { onDone: (result: OnboardingResult) => void }) {
  const onboard = useOnboardVenue();
  const { data: cities, isLoading: citiesLoading } = usePublicCities();

  const [cityId, setCityId] = useState(readLastCity);
  const [cityError, setCityError] = useState<string | null>(null);
  const [offer, setOffer] = useState<OfferDraft>(EMPTY_OFFER);
  const [offerErrors, setOfferErrors] = useState<ReturnType<typeof offerDraftErrors>>({});
  const [offerServerError, setOfferServerError] = useState<string | null>(null);
  const [owner, setOwner] = useState<OwnerDraft>(EMPTY_OWNER);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const state = usePlaceForm({
    values: { name: "", address: "", phone: "", lat: Number.NaN, lon: Number.NaN },
    categories: [],
    schedule: defaultOpeningHours(),
    image: null,
  });

  const cityList = cities?.items ?? [];
  const selectedCity = cityList.find((city) => city.id === cityId);
  // The remembered city may be gone; with a single city there is nothing to pick.
  const effectiveCityId = selectedCity ? cityId : cityList.length === 1 ? cityList[0].id : "";
  const currency = cityList.find((city) => city.id === effectiveCityId)?.currency_code;

  const checkExtras = () => {
    const errors = offerDraftErrors(offer);
    const ownerMessage = ownerDraftError(owner);
    setOfferErrors(errors);
    setOfferServerError(null);
    setOwnerError(ownerMessage);
    return Object.keys(errors).length === 0 && !ownerMessage;
  };

  const save = async (place: PlaceBody) => {
    setCityError(null);
    if (!checkExtras()) return;
    if (!effectiveCityId) {
      setCityError("Выберите город заведения.");
      return;
    }

    try {
      const done = await onboard.mutateAsync({
        place: { ...place, city_id: effectiveCityId },
        offer: offerDraftToRequest(offer),
        owner: owner.enabled ? { email: owner.email.trim(), display_name: owner.displayName.trim() } : null,
      });
      rememberCity(effectiveCityId);
      onDone(done);
    } catch (err) {
      if (err instanceof ApiError && err.code === "validation_failed") {
        const { raw, text } = validationDetail(err);
        if (raw.startsWith("owner.")) {
          setOwnerError(text);
          return;
        }
        if (isOfferError(raw)) {
          setOfferServerError(text);
          return;
        }
      }
      // A manager reaching into a city they don't manage gets 404 — shown below.
      if (err instanceof ApiError && err.code === "place_not_found") return;
      throw err;
    }
  };

  const submitPlace = state.submitWith(save, (field, message) => {
    if (field !== "city_id") return false;
    setCityError(message);
    return true;
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Show every section's mistakes at once, not the place's first and the rest later.
    checkExtras();
    return submitPlace(event);
  };

  const notFound = onboard.error instanceof ApiError && onboard.error.code === "place_not_found";
  const submitting = state.form.formState.isSubmitting;

  return (
    <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
      {notFound && (
        <Alert severity="warning">Подключать заведения можно только в городах, которыми вы управляете.</Alert>
      )}
      <ErrorAlert error={state.generalError} />

      <Section title="Город">
        <TextField
          select
          label="Город"
          fullWidth
          value={effectiveCityId}
          disabled={citiesLoading}
          onChange={(event) => setCityId(event.target.value)}
          error={Boolean(cityError)}
          helperText={cityError ?? "Запомним для следующего подключения."}
        >
          {cityList.map((city) => (
            <MenuItem key={city.id} value={city.id}>
              {city.name} · {city.country_code}
            </MenuItem>
          ))}
        </TextField>
      </Section>

      <Section title="Заведение">
        <PlaceFields
          state={state}
          compactHours
          disabled={submitting}
          fallbackCenter={selectedCity ? { lat: selectedCity.lat, lon: selectedCity.lon } : null}
        />
      </Section>

      <Section title="Первая акция">
        {offerServerError && <Alert severity="error">{offerServerError}</Alert>}
        <OfferQuickFields
          value={offer}
          onChange={(next) => {
            setOffer(next);
            setOfferErrors({});
            setOfferServerError(null);
          }}
          errors={offerErrors}
          currency={currency}
          disabled={submitting}
        />
      </Section>

      <Section title="Собственник">
        <OwnerFields
          value={owner}
          onChange={(next) => {
            setOwner(next);
            setOwnerError(null);
          }}
          error={ownerError}
          disabled={submitting}
        />
      </Section>

      <Button
        type="submit"
        variant="contained"
        size="large"
        disabled={submitting}
        sx={{ alignSelf: { sm: "flex-end" } }}
      >
        Подключить
      </Button>
    </Stack>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2.5}>
        <Typography variant="h6">{title}</Typography>
        {children}
      </Stack>
    </Paper>
  );
}

function OnboardingDone({ result, onNext }: { result: OnboardingResult; onNext: () => void }) {
  const navigate = useNavigate();
  const { place, offer, owner } = result;

  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <CheckCircleIcon color="success" />
          <Typography variant="h6">«{place.name}» подключено и уже в приложении</Typography>
        </Stack>
        {offer && <Typography>Акция: {offer.title}</Typography>}
        {owner && (
          <Typography>
            {owner.created
              ? `Собственник ${owner.email} — новый аккаунт. Пусть войдёт в приложение по этой почте: код придёт в письме.`
              : `Собственник ${owner.email} уже был зарегистрирован — теперь у него доступ к заведению.`}
          </Typography>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Button variant="contained" onClick={onNext}>
            Подключить ещё
          </Button>
          <Button onClick={() => navigate(`/places/${place.id}`)}>Открыть заведение</Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
