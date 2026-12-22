# Scenes

A scene holds the pages that are open, remembers how to go back, and animates
between them.

## createOriginScene()

<<< @/examples/api/scenes.ts#create

<!-- fields: CreateOriginSceneOptions -->

| Option    | Type                   | Default  |                                                                                          |
| --------- | ---------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `initial` | `OriginView` or a list | Required | The page to start on. A list starts several independent pages, each with its own history |
| `debug`   | `boolean`              | `false`  | Records [timings and warnings](/api/manual#debugging)                                    |

Create it outside the component that renders it if anything else needs it.
Scenes share nothing, so an app may have as many as it likes.

## \<OriginScene> {#originscene}

Renders a scene. It fills its parent, which must have a size.

```vue-html
<OriginScene :scene="scene" />
```

<!-- fields: OriginSceneProps -->

| Prop    | Type          | Default  |                            |
| ------- | ------------- | -------- | -------------------------- |
| `scene` | `OriginScene` | Required | From `createOriginScene()` |
| `as`    | `string`      | `"div"`  | The HTML tag to render     |

Use `as="main"` when the scene is the main content of the document and nothing
around it is a `<main>` already.

The name works as a type too: `OriginScene` is what `createOriginScene()` returns.

## originView()

Describes a page: a component, its props, and optionally a name.

<<< @/examples/api/scenes.ts#view

| Argument    | Type        |                                         |
| ----------- | ----------- | --------------------------------------- |
| `component` | `Component` | The Vue component to show               |
| `props`     | Its props   | Checked against the component           |
| `options`   | See below   | Labels for you to recognise the page by |

<!-- fields: OriginViewOptions -->

| Option | Default              |                                                                 |
| ------ | -------------------- | --------------------------------------------------------------- |
| `name` | The component's name | Shown in warnings, and as `data-origin-view` on the page        |
| `key`  | `name`, or `"view"`  | Starts the page's `nodeKey`. Set it to tell similar pages apart |

This only describes the page. Each time you open it, the scene creates a new
instance, and keeps that instance until you go back from it.

## What happens to the pages underneath

They stay mounted, but hidden and unreachable by touch, keyboard, or screen
reader. Their state, text fields, and scroll positions are kept, and their timers
and watchers keep running. Nothing is ever removed to save memory, so avoid
stacking pages without end.

## Scenes inside pages

A page may contain a scene of its own, for example a carousel:

```vue-html
<section class="carousel">
  <OriginScene :scene="slides" />
</section>
```

Components always act on the nearest scene around them. When a touch could start
a gesture in both, the inner one takes it, even if its `.navigate()` then returns
`null`. Use `.from` to leave the outer scene somewhere to start.
