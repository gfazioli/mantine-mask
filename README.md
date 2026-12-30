# Mantine Mask Component

<img alt="Mantine Mask" src="https://mantine-extensions.vercel.app/images/mantine-mask.jpeg" />

<div align="center">
  
  [![NPM version](https://img.shields.io/npm/v/%40gfazioli%2Fmantine-mask?style=for-the-badge)](https://www.npmjs.com/package/@gfazioli/mantine-mask)
  [![NPM Downloads](https://img.shields.io/npm/dm/%40gfazioli%2Fmantine-mask?style=for-the-badge)](https://www.npmjs.com/package/@gfazioli/mantine-mask)
  [![NPM Downloads](https://img.shields.io/npm/dy/%40gfazioli%2Fmantine-mask?style=for-the-badge&label=%20&color=f90)](https://www.npmjs.com/package/@gfazioli/mantine-mask)
  ![NPM License](https://img.shields.io/npm/l/%40gfazioli%2Fmantine-mask?style=for-the-badge)

---

[<kbd> <br/> ❤️ If this component has been useful to you or your team, please consider becoming a sponsor <br/> </kbd>](https://github.com/sponsors/gfazioli?o=esc)  

</div>

<div align="center">
  <p><img src="https://raw.githubusercontent.com/gfazioli/gfazioli/master/glancecard/mantine-mask.svg" width="880" alt="mantine-mask at a glance, refreshed daily: commits, releases, stars, issues and pull requests, a year of commit activity, the weekly rhythm, languages, latest commits and releases, contributors" /><br>
  <sub>Made with <a href="https://github.com/gfazioli/glancecard">glancecard</a> · refreshed daily</sub></p>
</div>

## Overview

This component is created on top of the [Mantine](https://mantine.dev/) library.
It requires **Mantine 9.x** and **React 19**.

[Mantine Mask](https://gfazioli.github.io/mantine-mask/) wraps any React node and renders a radial or linear spotlight via CSS masking. You can drive the spotlight by the cursor (`withCursorMask`) or fix it at coordinates (`maskX`/`maskY`), tune its size (`maskRadius` or `maskRadiusX`/`maskRadiusY`), and control edge softness with `maskFeather` or the transparency start/end stops.

### Features

- **Two variants**: radial (elliptical spotlight) and linear (band/stripe effect)
- **Cursor-follow** or **static** spotlight positioning
- **Responsive `maskRadius`**: accepts Mantine breakpoint objects for viewport-adaptive sizing
- **`Mask.Group`**: compound component to synchronize spotlights across multiple Mask children
- **`maskSmoothing`**: eased multi-stop gradients that eliminate hard edge artifacts
- **`maskTransition`**: smooth fade-in/fade-out when the mask is turned on or off
- **`onPositionChange`**: callback to track spotlight position in real time
- **Activation modes**: always, hover, pointer, focus — with controlled/uncontrolled state
- **Animation**: lerp (smooth easing, the same at any refresh rate) or instant cursor following
- **Touch and keyboard**: the light follows a finger and goes to the element that takes the keyboard focus
- **Reduced motion**: no glide and no fade with `prefers-reduced-motion: reduce`
- **Inversion**: `invertMask` creates hole effects (transparent center, visible outside)
- **Boundary clamping** with configurable padding
- **Content-agnostic**: works with images, cards, text, and any React content

> [!note]
>
> → [Demo and Documentation](https://gfazioli.github.io/mantine-mask/) → [More Mantine Components](https://mantine-extensions.vercel.app/)

## Video tutorial

[![Add a spotlight to your page | Mantine Extensions Tutorial 30](https://i.ytimg.com/vi/ZIbdsW0cFck/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZIbdsW0cFck)

**Add a spotlight to your page** (2:12): install Mask, put the map of 1840 over the map of today, show the old one only in a light that follows the pointer or a finger, set its size with maskRadius and its edge with maskFeather, add a switch that shows the whole map, and stop the light from gliding for people who ask for less motion. More in the [Mantine Extensions Tutorials](https://www.youtube.com/playlist?list=PLdYqZHmBU1Bk) playlist.

## Installation

```sh
npm install @gfazioli/mantine-mask
```  
or 

```sh
yarn add @gfazioli/mantine-mask
```

After installation import package styles at the root of your application:

```tsx
import '@gfazioli/mantine-mask/styles.css';
```

## Usage

```tsx
import { Mask } from '@gfazioli/mantine-mask';
import { Box, Text } from '@mantine/core';

function Demo() {
  return (
    <Mask withCursorMask maskRadius={320}>
      <Box p="lg">
        <Text fw={700}>Spotlight content</Text>
        <Text c="dimmed">Move your cursor to focus this area.</Text>
      </Box>
    </Mask>
  );
}
```
## Sponsor

<div align="center">

[<kbd> <br/> ❤️ If this component has been useful to you or your team, please consider becoming a sponsor <br/> </kbd>](https://github.com/sponsors/gfazioli?o=esc)

</div>

Your support helps me:

- Keep the project actively maintained with timely bug fixes and security updates	
- Add new features, improve performance, and refine the developer experience	
- Expand test coverage and documentation for smoother adoption	
- Ensure long‑term sustainability without relying on ad hoc free time	
- Prioritize community requests and roadmap items that matter most

Open source thrives when those who benefit can give back—even a small monthly contribution makes a real difference. Sponsorships help cover maintenance time, infrastructure, and the countless invisible tasks that keep a project healthy.

Your help truly matters.

💚 [Become a sponsor](https://github.com/sponsors/gfazioli?o=esc) today and help me keep this project reliable, up‑to‑date, and growing for everyone.
