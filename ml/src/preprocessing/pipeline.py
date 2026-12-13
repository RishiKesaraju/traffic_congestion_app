"""Leakage-safe preprocessing for speed matrices of shape (time, sensors)."""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class Splits:
    train: np.ndarray
    val: np.ndarray
    test: np.ndarray


@dataclass
class StandardScaler:
    """Mean/std fitted on TRAINING data only, ignoring missing entries."""
    mean: float = 0.0
    std: float = 1.0

    def fit(self, x: np.ndarray, mask: np.ndarray) -> "StandardScaler":
        valid = x[mask]
        self.mean, self.std = float(valid.mean()), float(valid.std() or 1.0)
        return self

    def transform(self, x: np.ndarray) -> np.ndarray:
        return (x - self.mean) / self.std

    def inverse(self, x: np.ndarray) -> np.ndarray:
        return x * self.std + self.mean


def missing_mask(x: np.ndarray, missing_value: float = 0.0) -> np.ndarray:
    """True where a reading is valid. Zero speeds are sensor dropouts, not real standstills."""
    return ~np.isnan(x) & (x != missing_value)


def chronological_split(x: np.ndarray, train: float = 0.7, val: float = 0.1) -> Splits:
    n = len(x)
    a, b = int(n * train), int(n * (train + val))
    return Splits(x[:a], x[a:b], x[b:])


def sliding_windows(x: np.ndarray, input_steps: int, output_steps: int) -> tuple[np.ndarray, np.ndarray]:
    """x: (T, N) -> inputs (S, input_steps, N), targets (S, output_steps, N), S = T - in - out + 1."""
    t = len(x)
    s = t - input_steps - output_steps + 1
    if s <= 0:
        raise ValueError("Series too short for the requested window sizes")
    idx = np.arange(input_steps + output_steps)[None, :] + np.arange(s)[:, None]
    w = x[idx]                                  # (S, in+out, N)
    return w[:, :input_steps], w[:, input_steps:]
