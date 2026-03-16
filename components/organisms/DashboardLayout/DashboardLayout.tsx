"use client";

import React, { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import { useTheme } from "@mui/material/styles";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/organisms/Sidebar";
import { Navbar } from "@/components/organisms/Navbar";

const SIDEBAR_COLLAPSED_KEY = "prisma-core-v2-sidebar-collapsed";

function getStoredSidebarCollapsed(): boolean {
  if (globalThis.window === undefined) return false;
  try {
    const v = globalThis.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return v === "true";
  } catch {
    return false;
  }
}

/**
 * Layout dashboard: sidebar + navbar + área principal. Responsive: sidebar temporal en móvil; colapsable en desktop.
 */
export function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const isAuthPage = pathname !== undefined && pathname.startsWith("/auth");
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(getStoredSidebarCollapsed());
  }, []);

  const handleCollapsedChange = useCallback((collapsed: boolean) => {
    setSidebarCollapsed(collapsed);
    try {
      globalThis.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      /* ignore */
    }
  }, []);

  if (isAuthPage) {
    return <Box sx={{ minHeight: "100vh" }}>{children}</Box>;
  }

  const content = (
    <>
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      <Box
        component="div"
        sx={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          overflowX: "hidden",
          overflowY: "auto",
        }}
      >
        {children}
      </Box>
    </>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        maxWidth: "100%",
        overflow: "hidden",
        overflowX: "hidden",
      }}
    >
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          py: { xs: 1, sm: isLight ? 2 : 0 },
          px: { xs: 1, sm: isLight ? 2 : 0 },
        }}
      >
        {isLight ? (
          <Paper
            component="div"
            elevation={0}
            sx={{
              flex: 1,
              borderRadius: 3,
              overflow: "hidden",
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            {content}
          </Paper>
        ) : (
          <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            {content}
          </Box>
        )}
      </Box>
    </Box>
  );
}
