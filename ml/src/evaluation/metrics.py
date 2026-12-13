"""Masked metrics. Missing/zero targets must not count as perfect or terrible predictions."""
import numpy as np


def _masked(pred, target, mask):
    pred, target = np.asarray(pred, float), np.asarray(target, float)
    mask = np.asarray(mask, bool) if mask is not None else np.ones_like(target, bool)
    return pred[mask], target[mask]


def mae(pred, target, mask=None) -> float:
    p, t = _masked(pred, target, mask)
    return float(np.abs(p - t).mean())


def rmse(pred, target, mask=None) -> float:
    p, t = _masked(pred, target, mask)
    return float(np.sqrt(((p - t) ** 2).mean()))


def mape(pred, target, mask=None, eps: float = 1.0) -> float:
    """Percentage error. Targets below `eps` (mph) are excluded to avoid division blow-ups."""
    p, t = _masked(pred, target, mask)
    keep = np.abs(t) >= eps
    return float((np.abs(p[keep] - t[keep]) / np.abs(t[keep])).mean() * 100)
