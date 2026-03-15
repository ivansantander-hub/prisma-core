"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import TableChartRoundedIcon from "@mui/icons-material/TableChartRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

const SIDEBAR_WIDTH = 260;
export const SIDEBAR_WIDTH_COLLAPSED = 72;
const SIDEBAR_WIDTH_MOBILE = 280;

const navItems = [
  { label: "Dashboard", href: "/", icon: <DashboardRoundedIcon /> },
  { label: "Usuarios", href: "/users", icon: <PeopleRoundedIcon /> },
  { label: "DataGrid", href: "/grid", icon: <TableChartRoundedIcon /> },
  { label: "Audit logs", href: "/audit-logs", icon: <HistoryRoundedIcon /> },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
  /** Solo desktop: sidebar colapsado (solo iconos) */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

type SidebarPropsReadonly = Readonly<SidebarProps>;

/**
 * Sidebar: desktop = permanente y colapsable; móvil = drawer temporal.
 * Light = gradiente por tono + texto blanco; dark = superficie por tono.
 */
export function Sidebar({
  open = true,
  onClose,
  collapsed = false,
  onCollapsedChange,
}: SidebarPropsReadonly) {
  const pathname = usePathname();
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isNarrow = !isMobile && collapsed;
  let drawerWidth = SIDEBAR_WIDTH;
  if (isMobile) drawerWidth = SIDEBAR_WIDTH_MOBILE;
  else if (isNarrow) drawerWidth = SIDEBAR_WIDTH_COLLAPSED;

  const drawer = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        py: 2,
        px: isNarrow ? 1 : 1.5,
        color: isLight ? "#fff" : "inherit",
        width: drawerWidth,
        minWidth: drawerWidth,
        overflow: "hidden",
        transition: theme.transitions.create(["width", "minWidth", "padding"], {
          duration: theme.transitions.duration.standard,
          easing: theme.transitions.easing.easeInOut,
        }),
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: isNarrow ? "center" : "flex-start",
          px: isNarrow ? 0 : 2,
          py: 1.5,
          minHeight: 48,
        }}
      >
        {isNarrow ? (
          <Typography
            component={Link}
            href="/"
            variant="overline"
            onClick={isMobile ? onClose : undefined}
            sx={{
              fontWeight: 700,
              textDecoration: "none",
              color: "inherit",
              letterSpacing: "0.05em",
              fontSize: "0.7rem",
            }}
            aria-label="prisma-core-v2"
          >
            PC
          </Typography>
        ) : (
          <Typography
            component={Link}
            href="/"
            variant="h6"
            onClick={isMobile ? onClose : undefined}
            sx={{
              fontWeight: 700,
              textDecoration: "none",
              color: "inherit",
              letterSpacing: "-0.02em",
            }}
          >
            prisma-core-v2
          </Typography>
        )}
      </Box>
      <List sx={{ flex: 1, pt: 1, overflow: "hidden" }} role="navigation">
        {navItems.map(({ label, href, icon }) => {
          const active =
            pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <ListItemButton
              key={href}
              component={Link}
              href={href}
              selected={active}
              onClick={isMobile ? onClose : undefined}
              sx={{
                mx: 0.5,
                mb: 0.5,
                justifyContent: isNarrow ? "center" : "flex-start",
                px: isNarrow ? 1 : 2,
                ...(isLight && active && {
                  borderRadius: "12px",
                }),
              }}
              aria-current={active ? "page" : undefined}
              aria-label={isNarrow ? label : undefined}
            >
              <ListItemIcon
                sx={{
                  minWidth: isNarrow ? 0 : 40,
                  color: "inherit",
                  justifyContent: "center",
                }}
                aria-hidden
              >
                {icon}
              </ListItemIcon>
              {!isNarrow && (
                <ListItemText
                  primary={label}
                  sx={{
                    "& .MuiListItemText-primary": {
                      fontWeight: active ? 600 : 400,
                    },
                  }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>
      <Box
        sx={{
          px: 1,
          py: 1,
          borderTop: 1,
          borderColor: isLight ? "rgba(255,255,255,0.2)" : "divider",
          display: "flex",
          alignItems: "center",
          justifyContent: isNarrow ? "center" : "flex-start",
        }}
      >
        {isNarrow ? (
          onCollapsedChange && (
            <IconButton
              size="small"
              onClick={() => onCollapsedChange(false)}
              color="inherit"
              aria-label="Expandir barra lateral"
              sx={{ opacity: isLight ? 0.9 : 0.8 }}
            >
              <ChevronRightRoundedIcon />
            </IconButton>
          )
        ) : (
          <>
            <Typography
              variant="caption"
              sx={{
                opacity: isLight ? 0.9 : 0.7,
                px: 1.5,
                flex: 1,
                display: "block",
              }}
            >
              Tema y tono en menú de cuenta
            </Typography>
            {onCollapsedChange && (
              <IconButton
                size="small"
                onClick={() => onCollapsedChange(true)}
                color="inherit"
                aria-label="Colapsar barra lateral"
                sx={{ opacity: isLight ? 0.9 : 0.8 }}
              >
                <ChevronLeftRoundedIcon />
              </IconButton>
            )}
          </>
        )}
      </Box>
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          "& .MuiDrawer-paper": {
            width: SIDEBAR_WIDTH_MOBILE,
            boxSizing: "border-box",
          },
        }}
        aria-label="Navegación principal"
      >
        {drawer}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          minWidth: drawerWidth,
          maxWidth: drawerWidth,
          boxSizing: "border-box",
          top: 0,
          mt: 0,
          overflow: "hidden",
          transition: theme.transitions.create("width", {
            duration: theme.transitions.duration.standard,
            easing: theme.transitions.easing.easeInOut,
          }),
        },
      }}
      aria-label="Navegación principal"
    >
      {drawer}
    </Drawer>
  );
}

export const SIDEBAR_WIDTH_PX = SIDEBAR_WIDTH;
