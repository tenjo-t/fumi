---
components:
  Counter: ./Counter.vue
  Tip: /.fumi/Tip.vue
---

# Price {{ 1 + 1 }}

<Counter label="block" :initial="3" big />

Inline <Counter label="inline" :items='["a", "b"]' /> text.

<Counter
  label="multi"
  :initial="5"
/>

<Tip>

**bold** and [home](../index.md)

</Tip>

- item <Counter label="list" />

`<Counter />`

```html
<Counter @click="x" /> {{ y }}
```

<my-element>custom</my-element>

![pic](./pic.svg)

- 1
- 2
- 3
- 4
- 5
- 6
- 7
- 8
- 9
- 10
- 11
- 12
- 13
- 14
- 15
- 16
- 17
- 18
- 19
- 20
