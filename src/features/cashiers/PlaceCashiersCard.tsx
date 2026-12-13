import DeleteIcon from "@mui/icons-material/Delete";
import {
  Button,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { ErrorAlert } from "../../components/feedback/ErrorAlert";
import { useAddCashier, useCashiers, useRemoveCashier } from "./queries";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface PlaceCashiersCardProps {
  placeId: string;
  readOnly?: boolean;
}

/** Who hands offers over at this place's till: added by email, they see only «Выдача по коду». */
export function PlaceCashiersCard({ placeId, readOnly }: PlaceCashiersCardProps) {
  const cashiers = useCashiers(placeId);
  const add = useAddCashier(placeId);
  const remove = useRemoveCashier(placeId);
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);

  const submit = () => {
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value)) {
      setInvalid(true);
      return;
    }
    add.mutate(value, { onSuccess: () => setEmail("") });
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6">Кассиры</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Входят по коду из письма и видят только «Выдачу по коду» — без скидок и статистики.
      </Typography>

      <ErrorAlert error={cashiers.error ?? add.error ?? remove.error} />

      {cashiers.data && cashiers.data.length > 0 ? (
        <List dense disablePadding sx={{ mb: 2 }}>
          {cashiers.data.map((cashier) => (
            <ListItem
              key={cashier.user_id}
              disableGutters
              secondaryAction={
                readOnly ? null : (
                  <IconButton
                    edge="end"
                    aria-label={`Убрать кассира ${cashier.email}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(cashier.user_id)}
                  >
                    <DeleteIcon />
                  </IconButton>
                )
              }
            >
              <ListItemText
                primary={cashier.display_name || cashier.email}
                secondary={cashier.display_name ? cashier.email : null}
              />
            </ListItem>
          ))}
        </List>
      ) : (
        !cashiers.isLoading && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Кассиров пока нет.
          </Typography>
        )
      )}

      {!readOnly && (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "flex-start" } }}>
          <TextField
            label="Почта кассира"
            size="small"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setInvalid(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            error={invalid}
            helperText={invalid ? "Проверьте почту" : " "}
            sx={{ flex: 1 }}
          />
          <Button variant="outlined" onClick={submit} disabled={add.isPending}>
            Добавить
          </Button>
        </Stack>
      )}
    </Paper>
  );
}
