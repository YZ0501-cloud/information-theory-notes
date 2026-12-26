"""Binary entropy for Bernoulli(p), measured in bits."""
import math


def binary_entropy(p):
    if not math.isfinite(p) or not 0 <= p <= 1:
        raise ValueError("p must be finite and between 0 and 1")
    if p in (0, 1):
        return 0.0
    return -p * math.log2(p) - (1 - p) * math.log2(1 - p)


def calculate(p):
    return {
        "p": p,
        "entropy": binary_entropy(p),
        "curve": [
            {"x": i / 200, "y": binary_entropy(i / 200)}
            for i in range(201)
        ],
    }


if __name__ == "__main__":
    for p in (0, 0.1, 0.2, 0.5, 0.8, 0.9, 1):
        print(f"p={p:.2f}, h2(p)={binary_entropy(p):.6f} bits")
