import { back, slideRight, type UseOrigin } from "@sugarcoat.sh/butter";

let watcher: CloseWatcher | undefined;

export function answerSystemBack(origin: UseOrigin) {
  watcher?.destroy();
  if (!("CloseWatcher" in window) || !origin.canGoBack.value) return;
  watcher = new CloseWatcher();
  watcher.onclose = () => origin.tryPerform(back(slideRight));
}
