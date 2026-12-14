import { Box, CircularProgress } from "@mui/material";
import { Outlet } from "react-router";
import { ForbiddenPage } from "../components/feedback/ForbiddenPage";
import { ProfileLoadError } from "../components/feedback/ProfileLoadError";
import { hasRole, type Role } from "./roles";
import { useMe } from "./useMe";

/** Route guard: renders the nested routes only for the given roles. A UX boundary, not a security one. */
export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const { role, isLoading, error, isFetching, refetch } = useMe();

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  // No role because /me failed, not because the account lacks it.
  if (role === undefined && error) {
    return <ProfileLoadError error={error} retrying={isFetching} onRetry={() => void refetch()} />;
  }

  if (!hasRole(role, roles)) {
    return <ForbiddenPage />;
  }

  return <Outlet />;
}
