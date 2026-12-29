export function getFlavorColor(name: string): string {
  const n = name.trim().toLowerCase();

  // Pastel Red (colas / coke / pepsi zero)
  if (
    n.includes("coke") ||
    n.includes("pepsi zero") ||
    n.includes("diet pepsi") ||
    n === "pepsi"
  ) {
    return "#F2A6A6";
  }

  // Pastel Maroon/Burgundy (Dr Pepper / Pibb)
  if (n.includes("dr pepper") || n.includes("dr. pepper") || n.includes("pibb")) {
    return "#D8A0A8";
  }

  // Pastel Brown/Caramel (Root Beer)
  if (n.includes("root beer")) {
    return "#D8C3A5";
  }

  // Pastel Mint Green (Sprite / 7Up / Sierra Mist / Starry)
  if (
    n.includes("sprite") ||
    n.includes("7up") ||
    n.includes("7-up") ||
    n.includes("sierra mist") ||
    n.includes("starry")
  ) {
    return "#BFE8D5";
  }

  // Pastel Lime Green (Mountain Dew)
  if (n.includes("mountain dew") || n.includes("mtn dew") || n.includes("baja")) {
    return "#D7E8A8";
  }

  // Pastel Orange
  if (n.includes("orange") || n.includes("fanta orange") || n.includes("crush orange") || n.includes("sunkist")) {
    return "#F7C9A8";
  }

  // Pastel Lavender (grape)
  if (n.includes("grape")) {
    return "#D7C6F3";
  }

  // Pastel Yellow (lemonade)
  if (n.includes("lemonade")) {
    return "#F6E7A8";
  }

  // Pastel Blue (water)
  if (n.includes("water")) {
    return "#BFDDF6";
  }

  // Default: app signature pastel pink
  return "#F4C6D7";
}
