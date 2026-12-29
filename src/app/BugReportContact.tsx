import { memo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Typography,
} from "@mui/material";

const email = "feinticesportscoaching@gmail.com";
const reportEmail = `mailto:${email}?subject=${encodeURIComponent(
  "Reforged Weapon Calculator bug report",
)}`;

function ContactDetails() {
  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      <Typography variant="body2">
        Found a bug, an error, an incorrect weapon value or another issue with the calculator?
        Please contact the maintainer.
      </Typography>
      <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
        <strong>Discord:</strong> feint1c
      </Typography>
      <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
        <strong>Email:</strong> <Link href={reportEmail}>{email}</Link>
      </Typography>
      <Typography variant="caption" color="text.secondary">
        If possible, include the Reforged version, weapon and affinity, upgrade level, attributes,
        rune bonuses, hand setting, expected and actual values, and a screenshot or steps to
        reproduce the issue.
      </Typography>
    </Box>
  );
}

export const BugReportContact = memo(function BugReportContact() {
  return (
    <Box
      component="section"
      aria-labelledby="err-bug-report-heading"
      sx={{ borderTop: 1, borderColor: "divider", pt: 2, pb: 1, textAlign: "center" }}
    >
      <Typography
        id="err-bug-report-heading"
        component="h2"
        variant="subtitle1"
        sx={{ mb: 1, fontWeight: 600 }}
      >
        Bug reports &amp; feedback
      </Typography>
      <ContactDetails />
    </Box>
  );
});

export const BugReportButton = memo(function BugReportButton() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="outlined" size="small" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Report a problem
      </Button>
      {open && (
        <Dialog
          open
          onClose={close}
          fullWidth
          maxWidth="sm"
          aria-labelledby="err-bug-report-dialog-title"
        >
          <DialogTitle id="err-bug-report-dialog-title">Bug reports &amp; feedback</DialogTitle>
          <DialogContent>
            <ContactDetails />
          </DialogContent>
          <DialogActions>
            <Button onClick={close}>Close</Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
});
