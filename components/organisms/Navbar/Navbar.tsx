"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import MenuIcon from "@mui/icons-material/Menu";
import { AccountMenu } from "@/components/molecules/AccountMenu";
import { getEntityConfig } from "@/lib/entities/registry";

const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
};

interface NavbarProps {
  onMenuClick?: () => void;
}

type NavbarPropsReadonly = Readonly<NavbarProps>;

/**
 * Barra superior: menú (móvil), título, menú de cuenta (tono y tema dentro).
 */
export function Navbar({ onMenuClick }: NavbarPropsReadonly) {
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const title =
    PAGE_TITLES[pathname] ??
    getEntityConfig(pathname.replace(/^\//, ""))?.title ??
    "prisma-core-v2";

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        px: { xs: 1.5, sm: 2 },
        py: { xs: 1, sm: 1.5 },
        borderBottom: 1,
        borderColor: "divider",
        flexShrink: 0,
        flexWrap: "wrap",
        transition: "background-color 0.35s ease-out, border-color 0.35s ease-out",
        ...(theme.palette.mode === "light" && {
          backgroundColor: "rgba(255, 255, 255, 0.5)",
          backdropFilter: "blur(8px)",
        }),
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
        {isMobile && (
          <IconButton
            onClick={onMenuClick}
            color="inherit"
            aria-label="Abrir menú de navegación"
            sx={{ flexShrink: 0 }}
          >
            <MenuIcon />
          </IconButton>
        )}
        <Typography
          variant="h6"
          component="h1"
          fontWeight={600}
          sx={{ textWrap: "balance", flex: "1 1 auto", minWidth: 0 }}
        >
          {title}
        </Typography>
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
        <AccountMenu />
      </Box>
    </Box>
  );
}
