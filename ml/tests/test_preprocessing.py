import numpy as np

from src.evaluation.metrics import mae, mape, rmse
from src.preprocessing.pipeline import StandardScaler, chronological_split, missing_mask, sliding_windows


def test_window_shapes():
    x = np.random.rand(100, 5)
    xi, yo = sliding_windows(x, 12, 12)
    assert xi.shape == (77, 12, 5) and yo.shape == (77, 12, 5)
    assert np.allclose(xi[0], x[:12]) and np.allclose(yo[0], x[12:24])


def test_split_is_chronological_and_complete():
    x = np.arange(1000).reshape(-1, 1).astype(float)
    s = chronological_split(x)
    assert len(s.train) + len(s.val) + len(s.test) == 1000
    assert s.train.max() < s.val.min() < s.test.min()


def test_scaler_fit_on_train_only_ignores_missing():
    x = np.array([[0.0], [50.0], [70.0]])
    m = missing_mask(x)
    sc = StandardScaler().fit(x, m)
    assert sc.mean == 60.0
    assert np.allclose(sc.inverse(sc.transform(x)), x)


def test_metrics_respect_mask():
    p, t = np.array([50., 10.]), np.array([60., 0.])
    mask = np.array([True, False])
    assert mae(p, t, mask) == 10.0 and rmse(p, t, mask) == 10.0
    assert round(mape(p, t, mask), 2) == 16.67
