# Bloch Sphere Simulator

A single-qubit quantum simulator that runs in the browser. It displays pure qubit states on the Bloch sphere and lets you apply single-qubit gates one after another. Several independent states can be shown at once.

> **Note:** The user interface is in Hungarian. In this document, UI labels appear in **bold** exactly as shown on screen, followed by their English meaning.

## Getting started

No installation or internet connection is needed to run the simulator.

1. Download or clone the project:
   ```bash
   git clone https://github.com/dorii21/BlochSphereSimulator.git
   ```
2. Open `index.html` in a WebGL-capable browser (e.g. Chrome).

`index.html` loads its files through relative paths, so keep the folder structure unchanged.

## Usage

The list initially contains one state, **|0⟩ Alapállapot** (ground state).

### States (**Állapotok**)

- The list shows each state's name and Bloch coordinates (x, y, z). The colored dot matches the color of its vector on the sphere (eight colors, repeating).
- Click a row to select a state. Its details appear in the panel below the sphere (**Kiválasztott állapot**, selected state).
- The `×` button deletes a state. All states can be deleted.

To add a state, fill in the **Új kezdőállapot** (new initial state) form and click **Állapot hozzáadása** (add state). The new state is selected automatically.

| Field | Meaning |
|---|---|
| **Név (nem kötelező)** | Name (optional), up to 24 characters |
| **θ polárszög (°)** | Polar angle, 0° ≤ θ ≤ 180° |
| **φ azimutszög (°)** | Azimuthal angle in degrees |

### Gates (**Kapuk**)

Clicking a gate applies it immediately to the selected state. With **Alkalmazás minden állapotra** (apply to all states) checked, it applies to every state.

The buttons are grouped as **Alapkapuk** (basic gates), **Fáziskapuk** (phase gates) and **Forgatás és tetszőleges fázis** (rotation and arbitrary phase). Set the angle for P and the rotation gates in **Szög a P és a forgatási kapukhoz (°)**.

| Gate | Name | Effect |
|---|---|---|
| I | Identity | Leaves the state unchanged (still recorded in the sequence). |
| H | Hadamard | Turns basis states into equal superpositions. |
| X, Y, Z | Pauli gates | 180° rotation about the given axis (up to global phase). |
| S, T | Phase gates | Shift the phase of the \|1⟩ amplitude by π/2 and π/4 (rotation about the z-axis). |
| P(φ) | General phase gate | Applies the given phase to the \|1⟩ amplitude. |
| Rx, Ry, Rz | Rotation gates | Rotate the Bloch vector about the given axis by the given angle. |

P and Rz move the Bloch vector in the same way. They differ only by a global phase: Rz also changes the phase of the \|0⟩ amplitude.

### Gate sequence (**Kapusorozat**)

This box lists, in numbered order, the gates applied to the selected state.

- **Visszavonás** (undo): reverts the last gate of the selected state, repeatable. It affects only the selected state, even if the gate was applied to all states.
- **Kezdőállapot visszaállítása** (reset initial state): restores the selected state's original amplitudes and clears its sequence.
- **Minden törlése** (delete all): removes every state.

### View controls

- Left-drag: rotate
- Right-drag: pan
- Scroll wheel: zoom
- **Nézet visszaállítása** (reset view): returns the camera to its default position

## Theory

The initial state is:

```
|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ) · sin(θ/2)|1⟩
```

The program stores a state as a pair of complex amplitudes, `ψ = α|0⟩ + β|1⟩`, initialized as:

```
α = cos(θ/2)
β = cos(φ)·sin(θ/2) + i·sin(φ)·sin(θ/2)
```

Gates update the amplitudes by 2×2 complex matrix multiplication, and the state is renormalized after each gate.

The Bloch angles and vector are recovered from the current amplitudes:

```
θ = 2 · atan2(|β|, |α|)
φ = arg(β) − arg(α)
r = (sin θ cos φ, sin θ sin φ, cos θ)
```

Global phase does not change the physical state, so only the relative phase matters. At the poles (|0⟩, |1⟩) φ is undefined, and the value displayed there has no physical meaning.

### Measurement probabilities (**Mérési valószínűségek**)

```
P(|0⟩) = |α|²,  P(|1⟩) = |β|²
```

No measurement is performed; the program only computes the theoretical probabilities.

## Limitations

Only pure single-qubit states are supported. Multiple states are separate qubits examined independently: there is no entanglement and there are no mixed states.

## Project structure

| File | Role |
|---|---|
| `index.html` | Page layout: form, gate buttons, controls, sphere and readouts. |
| `style.css` | Pink theme, two-column layout, narrow view (below 650 px), buttons. |
| `main.js` | State management, event handling, gate operations, UI and 3D scene updates. |
| `lib/three.min.js` | [Three.js](https://threejs.org/) r128 (MIT license): 3D rendering with WebGL. |
| `lib/OrbitControls.js` | Three.js camera control add-on. |
