# Test printout — formulas

Formulas in the text: energy is $E = mc^2$, the solution of $ax^2 + bx + c = 0$
is $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$, and $\sum_{k=1}^{n} k = \frac{n(n+1)}{2}$
in the middle of a line too. The letters $\alpha, \beta, \gamma$, the sets
$\mathbb{N} \subset \mathbb{Z} \subset \mathbb{R}$ and $\mathcal{L}$, a function
$\operatorname{sgn} x$.

## Display formulas

$$
\int_{-\infty}^{+\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

$$
\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e
\qquad
\prod_{p\ \text{prime}} \frac{1}{1 - p^{-s}} = \sum_{n=1}^{\infty} \frac{1}{n^s}
$$

In a `math` code block:

```math
\nabla \cdot \mathbf{E} = \frac{\rho}{\varepsilon_0}
```

## Numbered equations

$$
a^2 + b^2 = c^2 \tag{P}
$$

$$
\begin{equation}
F = G \frac{m_1 m_2}{r^2}
\end{equation}
$$

$$
\begin{align}
(a + b)^2 &= a^2 + 2ab + b^2 \\
(a - b)^2 &= a^2 - 2ab + b^2
\end{align}
$$

## Alignments, cases, matrices

$$
\begin{aligned}
f(x) &= (x + 1)^2 \\
     &= x^2 + 2x + 1
\end{aligned}
$$

$$
|x| = \begin{cases}
  x  & \text{if } x \ge 0 \\
  -x & \text{if } x < 0
\end{cases}
$$

$$
A = \begin{pmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \\ 7 & 8 & 9 \end{pmatrix}
\quad
\det \begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc
\quad
I = \begin{bmatrix} 1 & 0 \\ 0 & 1 \end{bmatrix}
$$

## Decorations

$$
\boxed{x = 42}
\qquad
\cancel{5}\,\frac{3}{\cancel{5}}
\qquad
\overbrace{a + b + c}^{\text{sum}}
\qquad
\underbrace{1 + 1 + \cdots + 1}_{n\ \text{times}}
\qquad
A \xrightarrow{\ f\ } B
\qquad
\vec{v},\ \hat{x},\ \bar{y},\ \tilde{z},\ \dot{q}
$$

Colours: $\color{red} red$, $\textcolor{blue}{blue}$, $\colorbox{yellow}{highlighted}$.

## Inside other elements

| Quantity  | Formula        |
|-----------|----------------|
| Area      | $\pi r^2$      |
| Volume    | $\frac{4}{3}\pi r^3$ |

- A list with $x_1, x_2, \ldots, x_n$
- and a fraction $\dfrac{1}{2}$ taller than the text.

> [!NOTE]
> A formula in a callout: $e^{i\pi} + 1 = 0$.

## Edge cases

A wrong formula: $\frac{1}{$ and a command that does not exist: $\nosuchcommand{x}$.

A formula wider than the page, shrunk as much as needed, and a numbered one:

$$
f(x) = a_{0} x^{0} + a_{1} x^{1} + a_{2} x^{2} + a_{3} x^{3} + a_{4} x^{4} + a_{5} x^{5} + a_{6} x^{6} + a_{7} x^{7} + a_{8} x^{8} + a_{9} x^{9} + a_{10} x^{10} + a_{11} x^{11} + a_{12} x^{12} + a_{13} x^{13} + a_{14} x^{14} + a_{15} x^{15} + a_{16} x^{16} + a_{17} x^{17} + a_{18} x^{18} + a_{19} x^{19} + a_{20} x^{20} + a_{21} x^{21} + a_{22} x^{22} + a_{23} x^{23} + a_{24} x^{24} + a_{25} x^{25}
$$

$$
\begin{equation}
g(x) = b_{0} x^{0} + b_{1} x^{1} + b_{2} x^{2} + b_{3} x^{3} + b_{4} x^{4} + b_{5} x^{5} + b_{6} x^{6} + b_{7} x^{7} + b_{8} x^{8} + b_{9} x^{9} + b_{10} x^{10} + b_{11} x^{11} + b_{12} x^{12} + b_{13} x^{13} + b_{14} x^{14} + b_{15} x^{15} + b_{16} x^{16} + b_{17} x^{17} + b_{18} x^{18} + b_{19} x^{19} + b_{20} x^{20} + b_{21} x^{21}
\end{equation}
$$
