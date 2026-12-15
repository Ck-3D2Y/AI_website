# The Thinking Machine — How AI Came to Be

An interactive 3D scrollytelling explorable tracing how artificial intelligence evolved from mechanical computers to modern neural architectures.

## Features
- **Apple-Inspired Flow UI (`js/flow-engine.js`)**: A sticky full-viewport 3D studio stage driven by a 480-frame deterministic scroll timeline with keyframes, interpolated diff-frames, and `prefers-reduced-motion` support.
- **Custom 3D Hardware Renderer (`js/renderer-3d.js`)**: Zero-dependency 3D perspective & Phong-lit renderer with drag-to-orbit camera controls and exploded-view scroll animations:
  1. **1843–1936 · Analytical Engine & Turing Tape**: Meshed brass gears and interactive binary tape head.
  2. **1951 · Ferranti Mark 1**: Opening vacuum-tube mainframe rack with a 3D Checkers search tree.
  3. **1958 · Mark I Perceptron**: Exploded 3-layer hardware with a 4×4 photocell retina and motorized potentiometer dials.
  4. **1986–2012 · Backpropagation Lattice**: Multi-layer 3D silicon planes with forward and backward gradient waves.
  5. **Today · Transformers**: 3D self-attention core with interactive token-to-token attention beams.
- **Hack Club Explorables Ready**: Play-first interactions, zero AI-generated images, and zero build dependencies.

## Local Preview
```bash
python3 -m http.server 8765
```
Open `http://localhost:8765`.
