export interface DemoPhoto {
  id: string;
  title: string;
  location: string;
  gradient: string;
  description: string;
}

export const demoPhotos: readonly DemoPhoto[] = [
  {
    id: "ember",
    title: "Afterglow",
    location: "Reykjanes · 23:14",
    gradient:
      "radial-gradient(circle at 72% 25%, #ffcc8a 0, #ff774d 18%, transparent 43%), linear-gradient(145deg, #622c54, #171526 72%)",
    description:
      "A warm focus portal demonstrates scale, blur, opacity, and rounded-corner effects.",
  },
  {
    id: "tide",
    title: "Low tide",
    location: "Lofoten · 05:42",
    gradient:
      "radial-gradient(circle at 25% 25%, #b8f2ff 0, #3f9eb8 24%, transparent 48%), linear-gradient(160deg, #123b50, #07131f 72%)",
    description:
      "Swipe left while this view is present to create the next photo as another origin.",
  },
  {
    id: "moss",
    title: "Quiet giant",
    location: "Yakushima · 16:08",
    gradient:
      "radial-gradient(circle at 64% 30%, #d9ff9f 0, #608b52 22%, transparent 45%), linear-gradient(145deg, #294235, #091812 74%)",
    description:
      "The like button is component-local state. Move forward, then return to see the same retained instance and state.",
  },
];
