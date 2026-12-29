import { useHelpTitle } from "../controlHelp.ts";
import { Component, lazy, memo, Suspense, useCallback, useState, type ReactNode } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import type { InsightsToolsProps } from "./WeaponInsights.tsx";

export type { InsightsToolsProps } from "./WeaponInsights.tsx";
const LazyInsights = lazy(() =>
  import("./WeaponInsights.tsx").then((module) => ({ default: module.InsightsDialog })),
);

// A failed lazy chunk (for example after a deployment) must not crash the table.
class ToolsBoundary extends Component<
  { children: ReactNode; open: boolean; onClose: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Dialog open={this.props.open} onClose={this.props.onClose}>
        <DialogTitle>Weapon Tools</DialogTitle>
        <DialogContent>
          <Alert severity="error">Unable to load Weapon Tools. Reload the page to try again.</Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={this.props.onClose}>Close</Button>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </DialogActions>
      </Dialog>
    );
  }
}

export const InsightsTools = memo(function InsightsTools(props: InsightsToolsProps) {
  const help = useHelpTitle();
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button
        title={help(
          "Open weapon AR graphs, attribute contributions, pinned comparisons, numeric filters and CSV export.",
        )}
        size="small"
        variant="outlined"
        onClick={() => {
          setHasOpened(true);
          setOpen(true);
        }}
      >
        Weapon Tools{props.pinnedRows.length ? ` (${props.pinnedRows.length} pinned)` : ""}
      </Button>
      {hasOpened && (
        <ToolsBoundary open={open} onClose={close}>
          <Suspense
            fallback={
              <Dialog open={open} onClose={close}>
                <DialogTitle>Loading Weapon Tools</DialogTitle>
                <DialogContent>
                  <CircularProgress size={24} aria-label="Loading Weapon Tools" />
                </DialogContent>
                <DialogActions>
                  <Button onClick={close}>Close</Button>
                </DialogActions>
              </Dialog>
            }
          >
            <LazyInsights {...props} open={open} onClose={close} />
          </Suspense>
        </ToolsBoundary>
      )}
    </>
  );
});
