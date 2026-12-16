/** Distância (px) em volta do rótulo do nome em que o mouse já conta como "perto". */
export const NAME_LABEL_MARGIN = 40;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** true se o ponto (x, y) está dentro do retângulo expandido por `margin` (limites inclusivos). */
export function isNearRect(rect: Box, x: number, y: number, margin: number): boolean {
  return (
    x >= rect.left - margin &&
    x <= rect.right + margin &&
    y >= rect.top - margin &&
    y <= rect.bottom + margin
  );
}
