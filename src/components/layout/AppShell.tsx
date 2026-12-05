import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import {
  alpha,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/useAuth";
import { useMe } from "../../auth/useMe";
import { logout } from "../../features/auth/logout";
import { ACCENT } from "../../theme/theme";
import { navItemsFor } from "./navConfig";

const DRAWER_WIDTH = 248;
const TOP_BAR_HEIGHT = 56;

/**
 * The console frame. On a desktop the sidebar is always there; on a phone — where a
 * manager signs venues up at the counter — it slides in from a top bar's menu button.
 */
export function AppShell() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const [open, setOpen] = useState(false);

  const sidebar = <Sidebar onNavigate={() => setOpen(false)} />;

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {desktop ? (
        <Box component="nav" sx={{ ...sidebarFrame, position: "fixed", top: 0, bottom: 0, left: 0 }}>
          {sidebar}
        </Box>
      ) : (
        <>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              height: TOP_BAR_HEIGHT,
              px: 1,
              alignItems: "center",
              bgcolor: "primary.main",
              color: "#fff",
              zIndex: theme.zIndex.appBar,
            }}
          >
            <IconButton aria-label="Меню" onClick={() => setOpen(true)} sx={{ color: "#fff" }}>
              <MenuIcon />
            </IconButton>
            <Typography variant="subtitle1" sx={{ color: "#fff" }}>
              Sweet Discount
            </Typography>
          </Stack>
          <Drawer open={open} onClose={() => setOpen(false)} slotProps={{ paper: { sx: sidebarFrame } }}>
            {sidebar}
          </Drawer>
        </>
      )}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          ml: { md: `${DRAWER_WIDTH}px` },
          mt: { xs: `${TOP_BAR_HEIGHT}px`, md: 0 },
          p: { xs: 2, sm: 3, md: 4 },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}

const sidebarFrame = {
  width: DRAWER_WIDTH,
  flexShrink: 0,
  bgcolor: "primary.main",
  color: "#fff",
  display: "flex",
  flexDirection: "column",
} as const;

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { user } = useAuth();
  const { role } = useMe();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    void logout().finally(() => navigate("/login", { replace: true }));
  };

  const initials = user?.display_name
    ? user.display_name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  return (
    <>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", px: 3, py: 3 }}>
        <Box component="img" src="/favicon.svg" alt="" sx={{ width: 28, height: 27, display: "block" }} />
        <Box>
          <Typography variant="subtitle1" sx={{ lineHeight: 1.1, color: "#fff" }}>
            Sweet Discount
          </Typography>
          <Typography variant="caption" sx={{ color: alpha("#fff", 0.55) }}>
            Панель управления
          </Typography>
        </Box>
      </Stack>

      <List sx={{ flexGrow: 1, px: 1.5 }}>
        {navItemsFor(role).map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);
          return (
            <ListItemButton
              key={item.path}
              selected={isActive}
              onClick={() => {
                navigate(item.path);
                onNavigate();
              }}
            >
              <ListItemIcon>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{ primary: { sx: { fontWeight: isActive ? 600 : 500 } } }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: alpha("#fff", 0.1) }} />
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2.5, py: 2 }}>
        <Avatar sx={{ width: 34, height: 34, bgcolor: ACCENT, fontSize: 13, fontWeight: 700 }}>
          {initials}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="body2" noWrap sx={{ color: "#fff", fontWeight: 600 }}>
            {user?.display_name}
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: alpha("#fff", 0.55), display: "block" }}>
            {user?.email}
          </Typography>
        </Box>
        <Tooltip title="Выйти">
          <IconButton
            onClick={handleLogout}
            size="small"
            sx={{
              color: alpha("#fff", 0.7),
              "&:hover": { bgcolor: alpha("#fff", 0.08), color: "#fff" },
            }}
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </>
  );
}
