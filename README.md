# Lunar Grid: Energy Bastion

This folder contains a clean-room HTML5 remake inspired by the crawled 4399 game `122704` (`守卫月球能源`).

Scope for this standalone rebuild:

- Modern browser version using canvas and ES modules
- Reactor-defense gameplay instead of a direct Flash port
- Data-driven enemy waves and threat escalation
- Keyboard, mouse, and touch movement support
- Local best score with no external dependencies or build step

This remake uses the crawled metadata as a reference point for theme and pacing. It does not depend on decompiled Flash source.

## Demo

![Lunar Grid: Energy Bastion gameplay demo](docs/demo-screenshot.png)

The demo screenshot is generated from the reproducible scene at `?demo=1`, which freezes a curated late-wave defense snapshot for documentation and previews.

## Run locally

From `/Users/tanqinyang/Desktop/crawler/remakes/lunar-grid-energy-bastion`:

```bash
python3 -m http.server 8765
```

Then open:

```text
http://127.0.0.1:8765/
```

## Controls

- `WASD` or arrow keys: move
- `Space`: fire
- Mouse or touch drag: steer
- `P`: pause
- `Enter`: start or restart

## Public Title

- Product name: `Lunar Grid: Energy Bastion`
- Original crawl reference: `122704 守卫月球能源`
