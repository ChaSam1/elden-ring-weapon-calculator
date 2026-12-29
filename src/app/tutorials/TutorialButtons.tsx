import { memo, useState, type ComponentType } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import type { TutorialDialogProps } from "./TutorialDialog.tsx";
import type { TutorialMode } from "./tutorialContent.ts";
import { BugReportButton } from "../BugReportContact.tsx";

// Neither the reference content nor the guide UI is loaded until requested.
// Keeping the state here also avoids rerendering the weapon table on navigation.
function TutorialButtons() {
  const [mode, setMode] = useState<TutorialMode>();
  const [Guide, setGuide] = useState<ComponentType<TutorialDialogProps>>();
  const [error, setError] = useState(false);
  const close = () => setMode(undefined);
  const open = (next: TutorialMode) => {
    setMode(next);
    setError(false);
    if (!Guide) {
      void import("./TutorialDialog.tsx")
        .then((module) => setGuide(() => module.default))
        .catch(() => setError(true));
    }
  };
  return (
    <>
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ mr: "auto" }}>
          Need help using the calculator?
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => open("simple")}
          aria-haspopup="dialog"
        >
          Simple tutorial
        </Button>
        <Button
          variant="outlined"
          size="small"
          onClick={() => open("advanced")}
          aria-haspopup="dialog"
        >
          Advanced tutorial
        </Button>
        <BugReportButton />
      </Box>
      {mode &&
        (Guide ? (
          <Guide mode={mode} onClose={close} onModeChange={setMode} />
        ) : (
          <Dialog
            open
            onClose={close}
            fullWidth
            maxWidth="sm"
            aria-labelledby="err-tutorial-loading-title"
          >
            <DialogTitle id="err-tutorial-loading-title">
              {mode === "simple" ? "Simple tutorial" : "Advanced tutorial"}
            </DialogTitle>
            <DialogContent>
              {error ? (
                <Alert severity="error">
                  The tutorial could not load. Refresh the page and try again. The calculator
                  remains available.
                </Alert>
              ) : (
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, py: 2 }}>
                  <CircularProgress size={22} />
                  <Typography>Loading tutorial…</Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={close}>Close</Button>
            </DialogActions>
          </Dialog>
        ))}
    </>
  );
}

export default memo(TutorialButtons);
