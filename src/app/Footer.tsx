import { memo } from "react";
import { Link, Typography } from "@mui/material";

function Footer() {
  return (
    <Typography component="div" variant="body1" align="center">
      <h1 style={{ display: "inline", font: "inherit", margin: 0, padding: 0 }}>
        ELDEN RING Reforged Weapon Calculator — compare and optimize weapons for Reforged.
      </h1>
      <br />
      Original calculator by{" "}
      <Link
        href="https://github.com/ThomasJClark/elden-ring-weapon-calculator"
        target="_blank"
        rel="noopener noreferrer"
      >
        Tom Clark
      </Link>
      {" · Upstream fork by "}
      <Link
        href="https://github.com/ManDude/elden-ring-weapon-calculator"
        target="_blank"
        rel="noopener noreferrer"
      >
        ManDude
      </Link>
      {" · Current fork maintained by "}
      <Link
        href="https://github.com/ChaSam1/elden-ring-weapon-calculator"
        target="_blank"
        rel="noopener noreferrer"
      >
        ChaSam1
      </Link>
      <br />
      ELDEN RING is a trademark of FromSoftware.
    </Typography>
  );
}

export default memo(Footer);
