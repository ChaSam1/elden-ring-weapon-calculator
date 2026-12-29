/*
 * Components used to render certain data cells in the weapon table
 *
 * These are implemented as memozied components because they often don't update when the rest
 * of the table does, so it's performant to be able to skip over them when e.g. only attack
 * power changes.
 */
import { memo, createContext, useContext, type ReactNode } from "react";
import type { ScalingEfficiencyDisplay } from "../../calculator/scalingEfficiency.ts";
import { Box, Link, Typography } from "@mui/material";
import RemoveIcon from "@mui/icons-material/Remove";
import type { Weapon, Attribute } from "../../calculator/calculator.ts";
import { getAttributeLabel } from "../uiUtils.ts";

export const ScalingEfficiencyContext = createContext({
  colours: true,
  tooltips: true,
});
type EfficiencyGetter = () => ScalingEfficiencyDisplay | undefined;
function EfficiencyText({
  efficiency,
  originalTitle,
  children,
}: {
  efficiency?: EfficiencyGetter;
  originalTitle?: string;
  children: ReactNode;
}) {
  const { colours, tooltips } = useContext(ScalingEfficiencyContext);
  const info = colours ? efficiency?.() : undefined;
  if (!info && (!tooltips || !efficiency))
    return originalTitle ? <span title={originalTitle}>{children}</span> : <>{children}</>;
  const populateTitle = (element: HTMLSpanElement) => {
    const detail = tooltips ? (info ?? efficiency?.())?.title : undefined;
    const title = [originalTitle, detail].filter(Boolean).join("\n\n");
    if (title) element.title = title;
    else element.removeAttribute("title");
  };
  return (
    <span
      className={info ? `err-scaling-${info.stage}` : undefined}
      title={originalTitle}
      ref={(element) => {
        if (!element) return;
        // Reset imperatively populated text when the cell receives new inputs.
        if (originalTitle) element.title = originalTitle;
        else element.removeAttribute("title");
        if (element.matches(":hover") || element === element.ownerDocument.activeElement)
          populateTitle(element);
      }}
      onMouseEnter={tooltips ? (event) => populateTitle(event.currentTarget) : undefined}
      onFocus={tooltips ? (event) => populateTitle(event.currentTarget) : undefined}
      onTouchStart={tooltips ? (event) => populateTitle(event.currentTarget) : undefined}
    >
      {children}
    </span>
  );
}
export const blankIcon = <RemoveIcon color="disabled" fontSize="small" />;

/**
 * @returns the given value truncated to an integer
 */
export function round(value: number) {
  // Add a small offset to prevent off-by-ones due to floating point error
  return Math.floor(value + 0.000000001);
}

/**
 * Component that displays the weapon name as a wiki link.
 */
export const WeaponNameRenderer = memo(function WeaponNameRenderer({
  weapon,
  upgradeLevel,
}: {
  weapon: Weapon;
  upgradeLevel: number;
}) {
  const text = `${weapon.name}${upgradeLevel > 0 ? ` +${upgradeLevel}` : ""}`;
  return (
    <Box>
      {weapon.url ? (
        <Link
          variant="button"
          underline="hover"
          href={weapon.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text}
        </Link>
      ) : (
        <Typography variant="button">{text}</Typography>
      )}
      {weapon.variant && (
        <Typography component="span" variant="body2">
          {" "}
          ({weapon.variant})
        </Typography>
      )}
    </Box>
  );
});

/**
 * Component that displays the scaling for an attribute on a weapon.
 */
export const ScalingRenderer = memo(function ScalingRenderer({
  weapon: { attributeScaling, scalingTiers },
  upgradeLevel,
  attribute,
  numerical,
  efficiency,
}: {
  weapon: Weapon;
  upgradeLevel: number;
  attribute: Attribute;
  numerical?: boolean;
  efficiency?: EfficiencyGetter;
}) {
  const scalingValue = attributeScaling[upgradeLevel][attribute];
  return scalingValue ? (
    <EfficiencyText
      efficiency={efficiency}
      originalTitle={`${Math.round(scalingValue * 1000000) / 10000}%`}
    >
      {numerical
        ? `${Math.round(scalingValue * 10000) / 100}`
        : scalingTiers.find(([value]) => scalingValue >= value)?.[1]}
    </EfficiencyText>
  ) : (
    blankIcon
  );
});

/**
 * Component that displays an attribute of a weapon.
 */
export const AttributeRequirementRenderer = memo(function AttributeRequirementRenderer({
  weapon: { requirements },
  attribute,
  ineffective,
}: {
  weapon: Weapon;
  attribute: Attribute;
  ineffective: boolean;
}) {
  const requirement = requirements[attribute] ?? 0;
  if (requirement === 0) {
    return blankIcon;
  }

  if (ineffective) {
    return (
      <Typography
        component="span"
        variant="inherit"
        sx={{ color: (theme) => theme.palette.error.main }}
        aria-label={
          `${requirement}. Unable to wield this weapon effectively with present` +
          ` ${getAttributeLabel(attribute)} stat`
        }
      >
        {requirement}
      </Typography>
    );
  }

  return <>{requirement}</>;
});

/**
 * Component that displays one damage type / status effect / spell scaling of a weapon.
 */
export const AttackPowerRenderer = memo(function AttackPowerRenderer({
  value,
  ineffective,
  efficiency,
}: {
  value?: number;
  ineffective: boolean;
  efficiency?: EfficiencyGetter;
}) {
  if (value == null) {
    return blankIcon;
  }

  if (ineffective) {
    return (
      <Typography
        component="span"
        variant="inherit"
        sx={{ color: (theme) => theme.palette.error.main }}
        aria-label={`${round(value)}. Unable to wield this weapon effectively with present stats`}
      >
        {round(value)}
      </Typography>
    );
  }

  return efficiency ? (
    <EfficiencyText efficiency={efficiency}>{round(value)}</EfficiencyText>
  ) : (
    <>{round(value)}</>
  );
});

/**
 * Component that displays one damage type alongside its base damage.
 */
export const AttackPowerWithBaseRenderer = memo(function AttackPowerWithBaseRenderer({
  value,
  valueBase,
  ineffective,
  efficiency,
}: {
  value?: number;
  valueBase?: number;
  ineffective: boolean;
  efficiency?: EfficiencyGetter;
}) {
  if (value == null || valueBase == null) {
    return blankIcon;
  }

  if (ineffective) {
    return (
      <Typography
        component="span"
        variant="inherit"
        sx={{ color: (theme) => theme.palette.error.main }}
        aria-label={`${round(value)}. Unable to wield this weapon effectively with present stats`}
      >
        <span className="err-split-damage">
          {round(valueBase)} - {-round(value - valueBase)}
        </span>
      </Typography>
    );
  }

  return (
    <span className="err-split-damage">
      {round(valueBase)} +{" "}
      <EfficiencyText efficiency={efficiency}>{round(value - valueBase)}</EfficiencyText>
    </span>
  );
});

/**
 * Component that displays one damage type / status effect / spell scaling of a weapon.
 */
export const ScalingPercentRenderer = memo(function ScalingPercentRenderer({
  value,
  ineffective,
  efficiency,
}: {
  value?: number;
  ineffective: boolean;
  efficiency?: EfficiencyGetter;
}) {
  if (value == null || value == 0) {
    return blankIcon;
  }

  if (ineffective) {
    return (
      <Typography
        component="span"
        variant="inherit"
        sx={{ color: (theme) => theme.palette.error.main }}
        aria-label={`${round(value)}%. Unable to wield this weapon effectively with present stats`}
      >
        {round(value)}%
      </Typography>
    );
  }

  return <EfficiencyText efficiency={efficiency}>{round(value * 10) / 10}%</EfficiencyText>;
});

/**
 * Component that displays one damage type alongside its base damage.
 */
export const ScalingPercentWithBaseRenderer = memo(function ScalingPercentWithBaseRenderer({
  value,
  valueBase,
  ineffective,
  efficiency,
}: {
  value?: number;
  valueBase?: number;
  ineffective: boolean;
  efficiency?: EfficiencyGetter;
}) {
  if (valueBase == null) {
    valueBase = 0;
  }
  if (value == null) {
    value = 0;
  }
  if (valueBase == 0 && value == 0) {
    return blankIcon;
  }

  if (value == 0) {
    return <>{round(valueBase)}</>;
  }

  if (ineffective) {
    return (
      <Typography
        component="span"
        variant="inherit"
        sx={{ color: (theme) => theme.palette.error.main }}
        aria-label={`${round(value)}%. Unable to wield this weapon effectively with present stats`}
      >
        <span className="err-split-damage">
          {round(valueBase)} - {-round(value * 10) / 10}%
        </span>
      </Typography>
    );
  }

  return (
    <span className="err-split-damage">
      {round(valueBase)} +{" "}
      <EfficiencyText efficiency={efficiency}>{round(value * 10) / 10}%</EfficiencyText>
    </span>
  );
});

/**
 * Component that displays one cut rate (guard negation) for a damage type of a weapon. Also guard stability.
 */
export const CutRateRenderer = memo(function CutRateRenderer({ value }: { value?: number }) {
  if (value == null || value == 0) {
    return blankIcon;
  }

  return <span title={`${value}%`}>{`${Math.min(100, Math.round(value * 10) / 10)}%`}</span>;
});

/**
 * Component that displays the range modifier of a weapon.
 */
export const BowDistRenderer = memo(function BowDistRenderer({ value }: { value: number }) {
  if (value == -1) {
    return blankIcon;
  }

  return <>{value + 100}%</>;
});

/**
 * Component that displays the damage bonus vs. a specific type of enemy
 */
export const WeakRateRenderer = memo(function WeakRateRenderer({
  weapon: { weakRate },
  type,
}: {
  weapon: Weapon;
  type: number;
}) {
  if (weakRate[type] == 1) {
    return blankIcon;
  }

  return <>{round((weakRate[type] - 1) * 100 * 100) / 100}%</>;
});
