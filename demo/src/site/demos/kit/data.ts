export interface Pastry {
  id: string;
  name: string;
  note: string;
  emoji: string;
  hue: number;
  price: number;
  story: string;
}

export const pastries: readonly Pastry[] = [
  {
    id: "croissant",
    name: "Croissant",
    note: "27 laminated layers",
    emoji: "🥐",
    hue: 38,
    price: 4.2,
    story:
      "Three days of folding cold butter into dough. Shatters at the edges, pulls apart in honeycomb at the centre.",
  },
  {
    id: "canele",
    name: "Canelé",
    note: "Caramelised rum custard",
    emoji: "🍮",
    hue: 24,
    price: 3.8,
    story:
      "Baked in copper until the shell turns to dark caramel. Inside: a soft, vanilla-flecked custard.",
  },
  {
    id: "fraisier",
    name: "Fraisier",
    note: "Strawberries, mousseline",
    emoji: "🍰",
    hue: 352,
    price: 6.5,
    story:
      "Genoise, kirsch syrup and a wall of halved strawberries held in place by a cloud of crème mousseline.",
  },
  {
    id: "doughnut",
    name: "Brioche doughnut",
    note: "Raspberry glaze",
    emoji: "🍩",
    hue: 330,
    price: 3.9,
    story:
      "Proved overnight, fried to order, glazed while warm. The glaze sets into a thin, crackling shell.",
  },
  {
    id: "tatin",
    name: "Tarte Tatin",
    note: "Upside-down caramel apple",
    emoji: "🥧",
    hue: 16,
    price: 5.8,
    story:
      "Apples cooked down in butter and sugar, covered in pastry, baked, and flipped at the last second.",
  },
  {
    id: "baguette",
    name: "Baguette",
    note: "Crackling crust, open crumb",
    emoji: "🥖",
    hue: 32,
    price: 3.5,
    story:
      "Long, cold fermentation for flavour; a hot, steamy oven for the crust that sings as it cools.",
  },
  {
    id: "cookie",
    name: "Brown-butter cookie",
    note: "Sea salt, dark chocolate",
    emoji: "🍪",
    hue: 28,
    price: 2.9,
    story:
      "Butter browned until nutty, rested dough, pulled from the oven while the centre is still soft.",
  },
  {
    id: "cupcake",
    name: "Vanilla cupcake",
    note: "Ermine frosting",
    emoji: "🧁",
    hue: 300,
    price: 4.1,
    story:
      "An old-fashioned cooked-flour frosting: silkier than buttercream and only just sweet.",
  },
  {
    id: "pretzel",
    name: "Butter pretzel",
    note: "Lye-dipped, flaky salt",
    emoji: "🥨",
    hue: 26,
    price: 3.2,
    story:
      "Dipped before baking for the deep mahogany crust, then split and filled with a slab of salted butter.",
  },
  {
    id: "waffle",
    name: "Liège waffle",
    note: "Pearl sugar",
    emoji: "🧇",
    hue: 44,
    price: 4.4,
    story:
      "A yeasted brioche dough studded with pearl sugar that caramelises on the iron.",
  },
];

export const pastryAt = (index: number) =>
  pastries[((index % pastries.length) + pastries.length) % pastries.length]!;

export const price = (value: number) => `$${value.toFixed(2)}`;
