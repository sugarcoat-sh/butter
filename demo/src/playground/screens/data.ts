export interface Item {
  title: string;
  subtitle: string;
  hue: number;
}

export const items: readonly Item[] = [
  { title: "Croissant", subtitle: "Laminated, buttery, 27 layers", hue: 32 },
  { title: "Éclair", subtitle: "Choux, crème pâtissière, glaze", hue: 18 },
  { title: "Macaron", subtitle: "Almond meringue shells", hue: 330 },
  { title: "Madeleine", subtitle: "Shell-shaped sponge", hue: 45 },
  { title: "Mille-feuille", subtitle: "Puff pastry and cream", hue: 55 },
  { title: "Tarte Tatin", subtitle: "Upside-down caramel apple", hue: 12 },
  { title: "Canelé", subtitle: "Caramelised rum custard", hue: 24 },
  { title: "Paris-Brest", subtitle: "Praline cream ring", hue: 38 },
  { title: "Opéra", subtitle: "Coffee, ganache, almond sponge", hue: 270 },
];

export const itemAt = (index: number) => items[index % items.length]!;
