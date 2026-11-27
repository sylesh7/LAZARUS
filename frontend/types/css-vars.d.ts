import "react";

// Allow CSS custom properties (e.g. style={{ "--drift-x": "7.4%" }}) used throughout the design.
declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
