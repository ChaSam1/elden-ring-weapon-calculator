import {
  investmentMinimums,
  maxInvestedAttribute,
  type AttributeInvestment,
} from "../calculator/attributeInvestment.ts";
import { AttributeInvestmentPanel } from "./AttributeInvestmentPanel.tsx";
import { useHelpTitle, controlDescriptions, attributeDescriptions } from "./controlHelp.ts";
import { memo } from "react";
import {
  Box,
  Checkbox,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
} from "@mui/material";
import { allAttributes, type Attribute, type Attributes } from "../calculator/calculator.ts";
import NumberTextField from "./NumberTextField.tsx";
import { getAttributeLabel, maxRegularUpgradeLevel, toSpecialUpgradeLevel } from "./uiUtils.ts";

interface AttributeInputProps {
  attribute: Attribute;
  value: number;
  min: number;
  max: number;
  onAttributeChanged(attribute: Attribute, value: number): void;
}

/**
 * Form control for picking the value of a single attribute (str/dex/int/fai/arc)
 */
const AttributeInput = memo(function AttributeInput({
  attribute,
  value,
  min,
  max,
  onAttributeChanged,
}: AttributeInputProps) {
  const help = useHelpTitle();
  return (
    <NumberTextField
      key={attribute}
      title={help(attributeDescriptions[attribute])}
      label={getAttributeLabel(attribute)}
      size="small"
      variant="outlined"
      value={value}
      min={min}
      max={max}
      onChange={(newValue) => onAttributeChanged(attribute, newValue)}
    />
  );
});

interface WeaponLevelInputProps {
  upgradeLevel: number;
  maxUpgradeLevel?: number;
  onUpgradeLevelChanged(upgradeLevel: number): void;
}

/**
 * Form control for picking the weapon upgrade level (+1, +2, etc.)
 */
const WeaponLevelInput = memo(function WeaponLevelInput({
  upgradeLevel,
  maxUpgradeLevel = maxRegularUpgradeLevel,
  onUpgradeLevelChanged,
}: WeaponLevelInputProps) {
  const help = useHelpTitle();
  return (
    <FormControl
      fullWidth
      title={help(
        "Choose the upgrade level for normal (+25) and special (+10) weapons. Base damage and scaling change with upgrades.",
      )}
    >
      <InputLabel id="upgradeLevelLabel">Weapon Level</InputLabel>
      <Select
        labelId="upgradeLevelLabel"
        label="Weapon Level"
        size="small"
        value={Math.min(upgradeLevel, maxUpgradeLevel)}
        onChange={(evt) => onUpgradeLevelChanged(+evt.target.value)}
      >
        {Array.from({ length: maxUpgradeLevel + 1 }, (_, upgradeLevelOption) => (
          <MenuItem key={upgradeLevelOption} value={upgradeLevelOption}>
            {maxUpgradeLevel === maxRegularUpgradeLevel
              ? `+${upgradeLevelOption} / +${toSpecialUpgradeLevel(upgradeLevelOption)}`
              : `+${upgradeLevelOption}`}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
});

interface BooleanInputProps {
  label: string;
  checked: boolean;
  onChange(checked: boolean): void;
}

/**
 * Form control for one of the weapon list checkboxes (two handing, show split damage)
 */
const BooleanInput = memo(function BooleanInput({ label, checked, onChange }: BooleanInputProps) {
  const help = useHelpTitle();
  return (
    <FormControlLabel
      label={label}
      title={help(controlDescriptions[label])}
      sx={{ mr: 0 }}
      control={
        <Checkbox
          size="small"
          checked={checked}
          name={label}
          onChange={(evt) => onChange(evt.currentTarget.checked)}
        />
      }
    />
  );
});

interface Props {
  showControlHelp: boolean;
  onShowControlHelpChanged(value: boolean): void;
  backgroundCalculations: boolean;
  onBackgroundCalculationsChanged(value: boolean): void;
  showScalingEfficiency: boolean;
  showScalingTooltips: boolean;
  onShowScalingEfficiencyChanged(value: boolean): void;
  onShowScalingTooltipsChanged(value: boolean): void;
  breakpoint: "md" | "lg";
  attributes: Attributes;
  attributeInvestment: AttributeInvestment;
  investmentObjectives: { ar: boolean; spell: boolean; status: boolean };
  onAttributeInvestmentChanged(value: AttributeInvestment): void;
  onResetOffensiveAttributes(): void;
  twoHanding: boolean;
  upgradeLevel: number;
  maxUpgradeLevel?: number;
  splitDamage: boolean;
  showBaseDamage: boolean;
  groupWeaponTypes: boolean;
  numericalScaling: boolean;
  showScalingAsPercent: boolean;
  includeArcaneBonus: boolean;
  showIncludeArcaneBonus: boolean;
  onAttributeChanged(attribute: Attribute, value: number): void;
  onTwoHandingChanged(twoHanding: boolean): void;
  onUpgradeLevelChanged(upgradeLevel: number): void;
  onSplitDamageChanged(splitDamage: boolean): void;
  onShowBaseDamageChanged(showBaseDamage: boolean): void;
  onShowScalingAsPercentChanged(showScalingAsPercent: boolean): void;
  onGroupWeaponTypesChanged(groupWeaponTypes: boolean): void;
  onNumericalScalingChanged(numericalScaling: boolean): void;
  onIncludeArcaneBonusChanged(includeArcaneBonus: boolean): void;
}

/**
 * Form controls for entering player attributes, basic filters, and display options
 */
function WeaponListSettings({
  showControlHelp,
  onShowControlHelpChanged,
  backgroundCalculations,
  onBackgroundCalculationsChanged,
  showScalingEfficiency,
  showScalingTooltips,
  onShowScalingEfficiencyChanged,
  onShowScalingTooltipsChanged,
  breakpoint,
  attributes,
  attributeInvestment,
  investmentObjectives,
  onAttributeInvestmentChanged,
  onResetOffensiveAttributes,
  twoHanding,
  upgradeLevel,
  maxUpgradeLevel,
  splitDamage,
  showBaseDamage,
  groupWeaponTypes,
  numericalScaling,
  showScalingAsPercent,
  includeArcaneBonus,
  showIncludeArcaneBonus,
  onAttributeChanged,
  onTwoHandingChanged,
  onUpgradeLevelChanged,
  onSplitDamageChanged,
  onShowBaseDamageChanged,
  onShowScalingAsPercentChanged,
  onGroupWeaponTypesChanged,
  onNumericalScalingChanged,
  onIncludeArcaneBonusChanged,
}: Props) {
  return (
    <Box
      display="grid"
      sx={(theme) => ({
        gap: 2,
        gridTemplateColumns: "1fr",
        alignItems: "start",
        [theme.breakpoints.up(breakpoint)]: {
          gridTemplateColumns: "320px 120px auto",
        },
      })}
    >
      <Box display="grid" sx={{ gap: 2, gridTemplateColumns: "1fr 1fr 1fr" }}>
        {allAttributes.map((attribute) => (
          <AttributeInput
            key={attribute}
            attribute={attribute}
            value={attributes[attribute]}
            min={investmentMinimums(attributeInvestment)[attribute]}
            max={maxInvestedAttribute(attributes, attributeInvestment, attribute)}
            onAttributeChanged={onAttributeChanged}
          />
        ))}
      </Box>

      <WeaponLevelInput
        upgradeLevel={upgradeLevel}
        maxUpgradeLevel={maxUpgradeLevel}
        onUpgradeLevelChanged={onUpgradeLevelChanged}
      />

      <Box
        display="grid"
        sx={(theme) => ({
          mt: -1,
          columnGap: 2,
          gridTemplateColumns: "1fr auto",
          [theme.breakpoints.up("sm")]: {
            gridTemplateColumns: "1fr 1fr",
          },
          [theme.breakpoints.up(breakpoint)]: {
            gridTemplateColumns: "1fr 1fr auto",
            justifySelf: "start",
          },
        })}
      >
        <BooleanInput label="Two handing" checked={twoHanding} onChange={onTwoHandingChanged} />
        <BooleanInput
          label="Group by type"
          checked={groupWeaponTypes}
          onChange={onGroupWeaponTypesChanged}
        />
        <BooleanInput
          label="Numeric scaling"
          checked={numericalScaling}
          onChange={onNumericalScalingChanged}
        />
        <BooleanInput
          label="Show damage split"
          checked={splitDamage}
          onChange={onSplitDamageChanged}
        />
        <BooleanInput
          label="Split base and scaling damage"
          checked={showBaseDamage}
          onChange={onShowBaseDamageChanged}
        />
        <BooleanInput
          label="Show scaling damage as percentage"
          checked={showScalingAsPercent}
          onChange={onShowScalingAsPercentChanged}
        />
        {showIncludeArcaneBonus && (
          <BooleanInput
            label="Include Arcane buildup bonus"
            checked={includeArcaneBonus}
            onChange={onIncludeArcaneBonusChanged}
          />
        )}
        <BooleanInput
          label="Scaling efficiency colours"
          checked={showScalingEfficiency}
          onChange={onShowScalingEfficiencyChanged}
        />
        <BooleanInput
          label="Scaling efficiency tooltips"
          checked={showScalingTooltips}
          onChange={onShowScalingTooltipsChanged}
        />
        <BooleanInput
          label="Background calculations"
          checked={backgroundCalculations}
          onChange={onBackgroundCalculationsChanged}
        />
        <BooleanInput
          label="Calculator help tooltips"
          checked={showControlHelp}
          onChange={onShowControlHelpChanged}
        />
      </Box>
      <AttributeInvestmentPanel
        attributes={attributes}
        investment={attributeInvestment}
        objectives={investmentObjectives}
        onChange={onAttributeInvestmentChanged}
        onReset={onResetOffensiveAttributes}
      />
    </Box>
  );
}

export default memo(WeaponListSettings);
