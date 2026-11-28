import { useHelpTitle } from "./controlHelp.ts";
import { IconButton, Toolbar, Typography } from "@mui/material";
import GitHubIcon from "@mui/icons-material/GitHub";
import MenuIcon from "@mui/icons-material/MenuRounded";
import { memo } from "react";

interface Props {
  menuOpen: boolean;
  onMenuOpenChanged(menuOpen: boolean): void;
}

/**
 * The main toolbar that has the app name, dark mode toggle, and a link to the GitHub repository
 */
function AppBar({ menuOpen, onMenuOpenChanged }: Props) {
  const help = useHelpTitle();
  return (
    <Toolbar>
      <IconButton
        size="large"
        color="inherit"
        edge="start"
        role="checkbox"
        aria-label="Show Menu"
        title={help("Show or hide the weapon and affinity filter sidebar.")}
        aria-checked={menuOpen}
        sx={{ mr: 1 }}
        onClick={() => onMenuOpenChanged(!menuOpen)}
      >
        <MenuIcon />
      </IconButton>

      <Typography variant="h1" component="span" sx={{ flexGrow: 1 }}>
        Elden&nbsp;Ring Reforged Weapon&nbsp;Calculator
      </Typography>

      <IconButton
        size="large"
        color="inherit"
        edge="end"
        aria-label="GitHub Repository"
        title={help("Open the source repository, documentation and changelog on GitHub.")}
        href="https://github.com/ChaSam1/elden-ring-weapon-calculator/tree/reforged-v2.3.10.1"
        target="_blank"
        rel="noopener noreferrer"
      >
        <GitHubIcon />
      </IconButton>
    </Toolbar>
  );
}

export default memo(AppBar);
