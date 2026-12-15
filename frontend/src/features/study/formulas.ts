export const SHEETS = [
  {
    id: "maths",
    label: "Mathematics",
    text: `**Derivatives**

$$\\frac{d}{dx}x^n = n x^{n-1} \\qquad \\frac{d}{dx}e^x = e^x \\qquad \\frac{d}{dx}\\ln x = \\frac{1}{x}$$

**Product and chain rule**

$$(uv)' = u'v + uv' \\qquad \\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}$$

**Integration by parts**

$$\\int u\\,dv = uv - \\int v\\,du$$

**Mean value theorem**

$$f'(c) = \\frac{f(b)-f(a)}{b-a}$$

**Eigenvalues of a matrix**

$$\\det(A - \\lambda I) = 0$$`,
  },
  {
    id: "physics",
    label: "Physics",
    text: `**Photon energy**

$$E = h\\nu = \\frac{hc}{\\lambda}$$

**de Broglie wavelength**

$$\\lambda = \\frac{h}{p}$$

**Uncertainty principle**

$$\\Delta x\\,\\Delta p \\ge \\frac{\\hbar}{2}$$

**Young's double slit, fringe width**

$$\\beta = \\frac{\\lambda D}{d}$$`,
  },
  {
    id: "electrical",
    label: "Electrical",
    text: `**Ohm's law and power**

$$V = IR \\qquad P = VI = I^2R$$

**Kirchhoff's laws**

$$\\sum I_{in} = \\sum I_{out} \\qquad \\sum V_{loop} = 0$$

**RMS value of a sine wave**

$$V_{rms} = \\frac{V_m}{\\sqrt{2}}$$

**Impedance of a series RLC circuit**

$$Z = \\sqrt{R^2 + (X_L - X_C)^2}$$

**Resonant frequency**

$$f_0 = \\frac{1}{2\\pi\\sqrt{LC}}$$`,
  },
] as const;
