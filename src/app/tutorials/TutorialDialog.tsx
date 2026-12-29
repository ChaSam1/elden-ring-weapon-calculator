import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  advancedTopics,
  searchTutorialTopics,
  simpleSteps,
  type TutorialMode,
  type TutorialSection,
} from "./tutorialContent.ts";

export interface TutorialDialogProps {
  mode: TutorialMode;
  onClose: () => void;
  onModeChange: (mode: TutorialMode) => void;
}

function SectionContent({ section }: { section: TutorialSection }) {
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Typography component="h3" variant="h6">
        {section.title}
      </Typography>
      <Typography variant="body1">{section.intro}</Typography>
      <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.5 }}>
        {section.details.map((detail) => (
          <Box component="div" key={detail.label}>
            <Typography component="dt" variant="subtitle2" color="primary.main">
              {detail.label}
            </Typography>
            <Typography component="dd" variant="body2" sx={{ m: 0, mt: 0.5, lineHeight: 1.65 }}>
              {detail.text}
            </Typography>
          </Box>
        ))}
      </Box>
      {section.example && (
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 1.5 }}>
          <Typography variant="subtitle2">Example</Typography>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {section.example}
          </Typography>
        </Box>
      )}
      {section.tip && <Alert severity="info">{section.tip}</Alert>}
    </Box>
  );
}

export default function TutorialDialog({ mode, onClose, onModeChange }: TutorialDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState("");
  const [topicId, setTopicId] = useState(advancedTopics[0].id);
  const topics = searchTutorialTopics(query);
  const topic = topics.find((item) => item.id === topicId) ?? topics[0];
  const topicIndex = topic ? topics.indexOf(topic) : -1;
  const simple = mode === "simple";
  const last = step === simpleSteps.length - 1;
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      scroll="paper"
      aria-labelledby="err-tutorial-title"
    >
      <DialogTitle id="err-tutorial-title" sx={{ pb: 1 }}>
        {simple ? "Simple tutorial" : "Advanced tutorial"}
      </DialogTitle>
      <Box sx={{ px: 3, pb: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {simple
            ? "A quick walkthrough to compare and optimize your first weapon."
            : "Searchable reference for calculator controls, formulas, optimization and limitations."}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Button
            size="small"
            variant={simple ? "contained" : "outlined"}
            aria-pressed={simple}
            onClick={() => onModeChange("simple")}
          >
            Simple tutorial
          </Button>
          <Button
            size="small"
            variant={!simple ? "contained" : "outlined"}
            aria-pressed={!simple}
            onClick={() => onModeChange("advanced")}
          >
            Advanced tutorial
          </Button>
        </Box>
      </Box>
      <Divider />
      {simple ? (
        <Box sx={{ px: 3, pt: 2, pb: 1 }}>
          <Typography variant="caption" aria-live="polite">
            Step {step + 1} of {simpleSteps.length}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={(100 * (step + 1)) / simpleSteps.length}
            aria-label="Tutorial progress"
            sx={{ mt: 0.75, mb: 1.5 }}
          />
          <TextField
            select
            fullWidth
            size="small"
            label="Step"
            value={step}
            onChange={(event) => setStep(Number(event.target.value))}
          >
            {simpleSteps.map((item, index) => (
              <MenuItem key={item.id} value={index}>
                {index + 1}. {item.title}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      ) : (
        <Box sx={{ px: 3, pt: 2, pb: 1, display: "grid", gap: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <TextField
              fullWidth
              size="small"
              label="Search tutorial"
              placeholder="e.g. rune budget, numeric scaling, locks"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && <Button onClick={() => setQuery("")}>Clear</Button>}
          </Box>
          <Typography variant="caption" aria-live="polite">
            {topics.length} of {advancedTopics.length} topics
            {topic ? ` · Topic ${topicIndex + 1}` : ""}
          </Typography>
          {topic && (
            <TextField
              select
              fullWidth
              size="small"
              label="Topic"
              value={topic.id}
              onChange={(event) => setTopicId(event.target.value)}
            >
              {topics.map((item) => (
                <MenuItem key={item.id} value={item.id} sx={{ whiteSpace: "normal" }}>
                  {item.title}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>
      )}
      <DialogContent key={simple ? simpleSteps[step].id : topic?.id ?? "empty"} sx={{ pt: 2 }}>
        {simple ? (
          <SectionContent section={simpleSteps[step]} />
        ) : topic ? (
          <SectionContent section={topic} />
        ) : (
          <Alert severity="info">
            No topics match your search. Try fewer words or clear the search.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 0.5, px: 2, pb: 2 }}>
        {simple ? (
          <>
            <Button disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
              Back
            </Button>
            <Button
              variant="contained"
              onClick={() => (last ? onClose() : setStep((value) => value + 1))}
            >
              {last ? "Finish" : "Next"}
            </Button>
          </>
        ) : (
          <>
            <Button
              disabled={topicIndex <= 0}
              onClick={() => setTopicId(topics[topicIndex - 1].id)}
            >
              Previous topic
            </Button>
            <Button
              disabled={topicIndex < 0 || topicIndex >= topics.length - 1}
              onClick={() => setTopicId(topics[topicIndex + 1].id)}
            >
              Next topic
            </Button>
          </>
        )}
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
