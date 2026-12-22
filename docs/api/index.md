# API reference

Everything is imported from `@sugarcoat.sh/butter`. Import its stylesheet once,
anywhere in your app:

```ts
import "@sugarcoat.sh/butter/style.css";
```

## Scenes

| Name                                                   | What it does                       |
| ------------------------------------------------------ | ---------------------------------- |
| [`createOriginScene()`](/api/scenes#createoriginscene) | Creates a scene to hold your pages |
| [`<OriginScene>`](/api/scenes#originscene)             | Renders it                         |
| [`originView()`](/api/scenes#originview)               | Describes a page to open           |

## Navigation

| Name                                       | What it does                            |
| ------------------------------------------ | --------------------------------------- |
| [`useOrigin()`](/api/navigation#useorigin) | Opens and closes pages from a component |
| [`forward()`](/api/navigation#forward)     | Opens a page on top                     |
| [`back()`](/api/navigation#back)           | Returns to the page underneath          |
| [`replace()`](/api/navigation#replace)     | Opens a page in place of this one       |

## Gestures

| Name                                                                       | What it does                                 |
| -------------------------------------------------------------------------- | -------------------------------------------- |
| [`gesture`](/api/gestures#gesture)                                         | Describes a gesture, step by step            |
| [`<OriginGesture>`](/api/gestures#origingesture)                           | An element with one gesture                  |
| [`<OriginGestureSurface>`](/api/gestures#origingesturesurface)             | An element with several                      |
| [`useOriginGesture()`](/api/gestures#useorigingesture)                     | Adds gestures to an element you already have |
| [`startedIn()`, `nearEdge()`, `atScrollEdge()`](/api/gestures#start-tests) | Ready-made tests for `.from.when()`          |
| [`progress()`, `velocity()`](/api/gestures#release-tests)                  | Ready-made tests for `.complete()`           |
| [`anyOf()`, `allOf()`](/api/gestures#combining-tests)                      | Combine either kind                          |

## Animations

| Name                                                                     | What it does                      |
| ------------------------------------------------------------------------ | --------------------------------- |
| [`slideLeft`, `slideRight`, `fade`](/api/animations#included-animations) | Ready-made animations             |
| [`defineOriginChoreography()`](/api/animations#defineoriginchoreography) | Defines your own                  |
| [`reverseChoreography()`](/api/animations#reversechoreography)           | Turns one around, for going back  |
| [`originDefaults`](/api/animations#origindefaults)                       | The values used when you set none |

[Manual control](/api/manual) covers driving a transition from code, errors, and
debugging. [Types](/api/types) lists the types worth knowing by name.
