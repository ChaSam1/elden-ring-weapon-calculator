import { useHelpTitle, controlDescriptions } from "./controlHelp.ts";
import { memo } from "react";
import { Checkbox, FormControlLabel } from "@mui/material";

interface Props {
  showIncludeDLC: boolean;
  effectiveOnly: boolean;
  includeDLC: boolean;
  includeTarnished: boolean;
  onIncludeTarnishedChanged(includeTarnished: boolean): void;
  onEffectiveOnlyChanged(effectiveOnly: boolean): void;
  onIncludeDLCChanged(includeDLC: boolean): void;
}

/**
 * Other filters in the left shelf
 */
function MiscFilterPicker({
  showIncludeDLC,
  effectiveOnly,
  includeDLC,
  includeTarnished,
  onIncludeTarnishedChanged,
  onEffectiveOnlyChanged,
  onIncludeDLCChanged,
}: Props) {
  const help = useHelpTitle();
  return (
    <div>
      {showIncludeDLC && (
        <FormControlLabel
          label="Include DLC weapons"
          title={help(controlDescriptions["Include DLC weapons"])}
          sx={{ display: "block", mr: 0, my: "-4px" }}
          control={
            <Checkbox
              size="small"
              checked={includeDLC}
              name="Include DLC weapons"
              onChange={(evt) => onIncludeDLCChanged(evt.currentTarget.checked)}
            />
          }
        />
      )}
      <FormControlLabel
        label="Include Tarnished weapons"
        title={help(controlDescriptions["Include Tarnished Packed Edition weapons"])}
        sx={{ display: "block", mr: 0, my: "-4px" }}
        control={
          <Checkbox
            size="small"
            checked={includeTarnished}
            onChange={(evt) => onIncludeTarnishedChanged(evt.currentTarget.checked)}
          />
        }
      />
      <FormControlLabel
        label="Effective only"
        title={help(controlDescriptions["Effective only"])}
        sx={{ display: "block", mr: 0, my: "-4px" }}
        control={
          <Checkbox
            size="small"
            checked={effectiveOnly}
            name="Effective only"
            onChange={(evt) => onEffectiveOnlyChanged(evt.currentTarget.checked)}
          />
        }
      />
    </div>
  );
}

export default memo(MiscFilterPicker);
