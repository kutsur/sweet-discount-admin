import { Box, CircularProgress } from "@mui/material";
import { Navigate } from "react-router";
import { useMe } from "../../auth/useMe";
import { ForbiddenPage } from "../feedback/ForbiddenPage";
import { ProfileLoadError } from "../feedback/ProfileLoadError";
import { navItemsFor } from "./navConfig";

/** "/" lands on the first section the user's role can open — an owner has no Users page. */
export function HomeRedirect() {
  const { role, isLoading, error, isFetching, refetch } = useMe();

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (role === undefined && error) {
    return <ProfileLoadError error={error} retrying={isFetching} onRetry={() => void refetch()} />;
  }

  const first = navItemsFor(role)[0];
  return first ? <Navigate to={first.path} replace /> : <ForbiddenPage />;
}
