"""Generate 6 publication-grade 300 DPI mathematical principle figures for docs/study_guide.md."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import patches
from scipy.special import gamma as sp_gamma
from scipy.special import ndtr, stdtr

from hedging.pricing.black_scholes import bs_put_greeks, bs_put_price

# Global publication styling
plt.rcParams.update(
    {
        "font.sans-serif": ["Microsoft YaHei", "SimHei", "DejaVu Sans"],
        "axes.unicode_minus": False,
        "figure.dpi": 300,
        "savefig.dpi": 300,
        "axes.titlesize": 11.5,
        "axes.titleweight": "bold",
        "axes.labelsize": 10,
        "xtick.labelsize": 9,
        "ytick.labelsize": 9,
        "legend.fontsize": 8.5,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.alpha": 0.25,
        "grid.linestyle": "--",
    }
)

NAVY = "#1f4e79"
CRIMSON = "#c0392b"
TEAL = "#16a085"
AMBER = "#d35400"
SLATE = "#5d6d7e"
PURPLE = "#6c3483"
LIGHT_BG = "#f8f9fa"

ROOT = Path(__file__).resolve().parents[1]
FIG_DIR = ROOT / "docs" / "figures"


def _norm_pdf(x: np.ndarray) -> np.ndarray:
    return np.exp(-0.5 * x * x) / np.sqrt(2.0 * np.pi)


def build_fig1_lognormal_ito() -> None:
    """Fig 1: (a) Convexity of e^X & Jensen gap, (b) Volatility drag, (c) Lognormal S_T & Phi(-d2)."""
    fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.8))

    # --- Panel (a): Convexity of e^x and Jensen Gap ---
    ax = axes[0]
    x = np.linspace(-1.05, 1.05, 400)
    y = np.exp(x)
    delta = 0.70
    x1, x2 = -delta, delta
    y1, y2 = np.exp(x1), np.exp(x2)
    y_mid_chord = 0.5 * (y1 + y2)
    y_mid_curve = np.exp(0.0)

    ax.plot(x, y, color=NAVY, lw=2.2, label=r"凸函数 $y = e^x$")
    ax.plot([x1, x2], [y1, y2], color=AMBER, lw=1.8, ls="--", label="对称两点连线（弦）")
    ax.scatter([x1, x2], [y1, y2], color=AMBER, s=40, zorder=5)
    ax.scatter([0.0], [y_mid_chord], color=CRIMSON, s=50, zorder=6, label=r"弦中点 $\mathbb{E}[e^X]$")
    ax.scatter([0.0], [y_mid_curve], color=TEAL, s=50, zorder=6, label=r"曲线中点 $e^{\mathbb{E}[X]}$")

    ax.annotate(
        "",
        xy=(0.0, y_mid_chord),
        xytext=(0.0, y_mid_curve),
        arrowprops={"arrowstyle": "<->", "color": CRIMSON, "lw": 1.6},
    )
    ax.annotate(
        "Jensen 放大间隙\n" + r"$+\frac{1}{2}\sigma^2\tau$",
        xy=(0.0, 0.5 * (y_mid_chord + y_mid_curve)),
        xytext=(-0.48, 1.38),
        color=CRIMSON,
        fontsize=8.5,
        va="center",
        ha="center",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
    )
    ax.text(
        0.42,
        0.52,
        "对偶：$\\ln S$ 严格上凹，产生\nItô 修正项 $-\\frac{1}{2}\\sigma^2\\tau$",
        fontsize=8,
        color=SLATE,
        ha="center",
        bbox={"boxstyle": "round,pad=0.3", "fc": LIGHT_BG, "ec": "#d0d7de"},
    )
    ax.set_title("(a) 指数凸性与 Itô 修正间隙")
    ax.set_xlabel(r"对数变动 $X = \ln(S_T/S_t) - \mu_\tau$")
    ax.set_ylabel(r"价格倍数 $e^X$")
    ax.set_ylim(0.25, 2.95)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.9)

    # --- Panel (b): Volatility Drag (1+delta)(1-delta) = 1 - delta^2 ---
    ax = axes[1]
    d_grid = np.linspace(0.0, 0.50, 300)
    wealth = 1.0 - d_grid**2
    ax.axhline(1.0, color=SLATE, lw=1.3, ls="--", label="算术平均基准 (1.00)")
    ax.plot(d_grid * 100, wealth, color=NAVY, lw=2.3, label=r"复利净值 $(1+\delta)(1-\delta)=1-\delta^2$")
    ax.fill_between(d_grid * 100, wealth, 1.0, color=CRIMSON, alpha=0.14, label=r"波动率损耗 $\delta^2$")

    for d_pt, offset_y in [(0.20, -0.035), (0.40, -0.042)]:
        w_pt = 1.0 - d_pt**2
        ax.scatter([d_pt * 100], [w_pt], color=CRIMSON, s=45, zorder=5)
        ax.annotate(
            f"$\\delta={int(d_pt*100)}\\% \\Rightarrow {w_pt:.2f}$\n(净亏 {d_pt**2*100:.0f}%)",
            xy=(d_pt * 100, w_pt),
            xytext=(d_pt * 100 - 11, w_pt + offset_y),
            fontsize=8,
            color=CRIMSON,
            arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.0},
        )

    ax.set_title("(b) 先涨后跌的复利波动率损耗")
    ax.set_xlabel(r"单期对称涨跌幅 $\delta$ (%)")
    ax.set_ylabel("两期复利净值倍数")
    ax.set_xlim(0, 50)
    ax.set_ylim(0.70, 1.06)
    ax.legend(loc="lower left", frameon=True, facecolor="white", framealpha=0.9)

    # --- Panel (c): Lognormal Density of S_T & Exercise Region S_T < K ---
    ax = axes[2]
    s0, k_strike, tau, rf, sigma = 3.00, 3.00, 30.0 / 252.0, 0.02, 0.20
    mu_ln = np.log(s0) + (rf - 0.5 * sigma**2) * tau
    sd_ln = sigma * np.sqrt(tau)

    s_grid = np.linspace(2.30, 3.85, 500)
    pdf_s = _norm_pdf((np.log(s_grid) - mu_ln) / sd_ln) / (s_grid * sd_ln)

    ax.plot(s_grid, pdf_s, color=NAVY, lw=2.2, label=r"$S_T$ 对数正态密度")
    mask_itm = s_grid <= k_strike
    ax.fill_between(
        s_grid[mask_itm],
        0.0,
        pdf_s[mask_itm],
        color=CRIMSON,
        alpha=0.25,
        label=r"行权区域 $S_T < K$ (面积 $=\Phi(-d_2)$)",
    )
    ax.axvline(k_strike, color=CRIMSON, lw=1.5, ls="--")
    e_st = s0 * np.exp(rf * tau)
    ax.axvline(e_st, color=TEAL, lw=1.4, ls=":", label=rf"$\mathbb{{E}}^{{\mathbb{{Q}}}}[S_T]={e_st:.3f}$")
    ax.annotate(
        r"$K=3.00$",
        xy=(k_strike, 2.05),
        xytext=(k_strike - 0.14, 2.15),
        fontsize=8.2,
        color=CRIMSON,
        ha="right",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 0.9},
    )
    ax.annotate(
        rf"$\mathbb{{E}}^{{\mathbb{{Q}}}}[S_T]={e_st:.3f}$",
        xy=(e_st, 1.80),
        xytext=(e_st + 0.14, 1.80),
        fontsize=8.2,
        color=TEAL,
        ha="left",
        arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 0.9},
    )

    d2 = (np.log(s0 / k_strike) + (rf - 0.5 * sigma**2) * tau) / sd_ln
    d2_disp = 0.0 if abs(d2) < 5e-5 else d2
    prob_ex = float(ndtr(-d2))
    ax.text(
        2.74,
        0.72,
        f"行权概率\n$\\Phi(-d_2)={prob_ex*100:.2f}\\%$\n($d_2={d2_disp:.4f}$)",
        fontsize=8.5,
        color=CRIMSON,
        ha="center",
        bbox={"boxstyle": "round,pad=0.3", "fc": "white", "ec": CRIMSON, "alpha": 0.9},
    )
    ax.set_title(r"(c) 期权到期价格分布与行权概率")
    ax.set_xlabel(r"到期标的现价 $S_T$ (元/份)")
    ax.set_ylabel("概率密度")
    ax.set_xlim(2.30, 3.85)
    ax.set_ylim(0, 2.75)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9)

    fig.tight_layout(w_pad=2.2)
    fig.savefig(FIG_DIR / "sg_fig1_lognormal_ito.png", bbox_inches="tight")
    plt.close(fig)


def build_fig2_bs_payoff_greeks() -> None:
    """Fig 2: (a) Payoff vs BS Put & convexity surplus, (b) Delta & Gamma, (c) P_BS(sigma) -> IV."""
    fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.8))
    k_strike, tau, rf, sigma = 3.00, 30.0 / 252.0, 0.02, 0.20

    # --- Panel (a): Payoff vs BS curve & ATM tangent ---
    ax = axes[0]
    s_grid = np.linspace(2.60, 3.40, 300)
    payoff = np.maximum(k_strike - s_grid, 0.0)
    p_bs = bs_put_price(s_grid, k_strike, tau, rf, sigma)

    p0 = float(bs_put_price(3.00, k_strike, tau, rf, sigma))
    g0 = bs_put_greeks(3.00, k_strike, tau, rf, sigma)
    delta0 = float(g0["delta"])
    tangent = p0 + delta0 * (s_grid - 3.00)

    ax.plot(s_grid, payoff, color=SLATE, lw=1.6, ls="--", label=r"到期损益 $\max(K-S_T, 0)$")
    ax.plot(s_grid, p_bs, color=NAVY, lw=2.3, label=r"30 日期权公允价 $P_{\mathrm{BS}}(S_t)$")
    ax.plot(s_grid, tangent, color=AMBER, lw=1.6, ls=":", label=r"ATM 切线 ($S_0=3.00$)")

    for s_pt, lbl_dx, lbl_dy in [(2.85, -0.02, 0.055), (3.15, -0.05, 0.055)]:
        p_pt = float(bs_put_price(s_pt, k_strike, tau, rf, sigma))
        t_pt = p0 + delta0 * (s_pt - 3.00)
        surplus_pct = (p_pt - t_pt) / 3.00 * 100.0
        ax.plot([s_pt, s_pt], [t_pt, p_pt], color=CRIMSON, lw=2.0)
        ax.scatter([s_pt, s_pt], [t_pt, p_pt], color=CRIMSON, s=28, zorder=5)
        ax.annotate(
            f"$S={s_pt:.2f}$\n凸性超额 $+{surplus_pct:.2f}\\%$",
            xy=(s_pt, 0.5 * (p_pt + t_pt)),
            xytext=(s_pt + lbl_dx, p_pt + lbl_dy),
            fontsize=8,
            color=CRIMSON,
            ha="center",
            arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.0},
        )

    ax.set_title(r"(a) 期权价格凸性与非对称尾部保护")
    ax.set_xlabel(r"标的现价 $S_t$ (元/份)")
    ax.set_ylabel(r"期权价格 / 损益 (元/份)")
    ax.set_ylim(-0.04, 0.45)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9)

    # --- Panel (b): Delta and Gamma ---
    ax = axes[1]
    greeks = bs_put_greeks(s_grid, k_strike, tau, rf, sigma)
    delta_arr = greeks["delta"]
    gamma_arr = greeks["gamma"]

    l1 = ax.plot(s_grid, delta_arr, color=NAVY, lw=2.2, label=r"$\Delta_P = -\Phi(-d_1) \in [-1, 0]$")
    ax.set_ylabel(r"$\Delta_P$ (无量纲)", color=NAVY)
    ax.tick_params(axis="y", labelcolor=NAVY)
    ax.set_ylim(-1.08, 0.08)

    ax2 = ax.twinx()
    ax2.spines["top"].set_visible(False)
    l2 = ax2.plot(s_grid, gamma_arr, color=CRIMSON, lw=2.0, ls="-.", label=r"$\Gamma_P = \partial^2 P_{\mathrm{BS}}/\partial S_t^2 > 0$")
    ax2.set_ylabel(r"$\Gamma_P$ (元$^{-1}$)", color=CRIMSON)
    ax2.tick_params(axis="y", labelcolor=CRIMSON)
    ax2.set_ylim(-0.1, 2.35)
    ax2.grid(False)

    ax.axvline(k_strike, color=SLATE, lw=1.1, ls="--", alpha=0.7)
    ax.scatter([3.00], [delta0], color=NAVY, s=35, zorder=5)
    ax2.scatter([3.00], [float(g0["gamma"])], color=CRIMSON, s=35, zorder=5)
    ax2.text(
        3.02,
        float(g0["gamma"]) + 0.08,
        rf"ATM $\Gamma_P={float(g0['gamma']):.2f}$",
        fontsize=8,
        color=CRIMSON,
    )

    lines = l1 + l2
    labels = [line.get_label() for line in lines]
    ax.legend(lines, labels, loc="upper left", frameon=True, facecolor="white", framealpha=0.9)
    ax.set_title(r"(b) $\Delta_P$ 敏感度与 $\Gamma_P$ 凸性")
    ax.set_xlabel(r"标的现价 $S_t$ (元/份)")

    # --- Panel (c): Strictly increasing P_BS(sigma) -> unique IV ---
    ax = axes[2]
    sig_grid = np.linspace(0.02, 0.50, 300)
    p_vs_sig = bs_put_price(3.00, k_strike, tau, rf, sig_grid)
    p_mkt = float(bs_put_price(3.00, k_strike, tau, rf, 0.20))

    ax.plot(sig_grid * 100, p_vs_sig, color=NAVY, lw=2.3, label=r"$P_{\mathrm{BS}}(\sigma)$ ($\mathcal{V}_P > 0$)")
    ax.plot([2, 20], [p_mkt, p_mkt], color=CRIMSON, lw=1.5, ls="--")
    ax.plot([20, 20], [0.0, p_mkt], color=CRIMSON, lw=1.5, ls="--")
    ax.scatter([20], [p_mkt], color=CRIMSON, s=55, zorder=6, label=r"唯一逆解 $\sigma_{\mathrm{IV}}=20.0\%$")

    ax.annotate(
        rf"给定市场价 $P^{{\mathrm{{mkt}}}}={p_mkt:.4f}$" + "\n唯一反推隐含波动率",
        xy=(20, p_mkt),
        xytext=(24, p_mkt - 0.045),
        fontsize=8.3,
        color=CRIMSON,
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": CRIMSON, "alpha": 0.9},
    )

    ax.set_title(r"(c) Vega 恒正与隐含波动率 $\sigma_{\mathrm{IV}}$ 唯一性")
    ax.set_xlabel(r"年化波动率 $\sigma$ (%)")
    ax.set_ylabel(r"BS 看跌期权价格 $P_{\mathrm{BS}}$ (元/份)")
    ax.set_xlim(2, 50)
    ax.set_ylim(0.0, 0.22)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.9)

    fig.tight_layout(w_pad=2.2)
    fig.savefig(FIG_DIR / "sg_fig2_bs_payoff_greeks.png", bbox_inches="tight")
    plt.close(fig)


def build_fig3_overlap_and_fhs() -> None:
    """Fig 3: (a) 5-day overlap timeline rho_1=0.80, (b) S=9 quantile vs S=300 Paired FHS."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.0))

    # --- Panel (a): 5-day overlapping blocks ---
    ax = axes[0]
    ax.set_xlim(-0.4, 6.4)
    ax.set_ylim(-0.3, 3.2)
    ax.axis("off")

    labels = [r"$r_{\tau-5}^{(1)}$", r"$r_{\tau-4}^{(1)}$", r"$r_{\tau-3}^{(1)}$", r"$r_{\tau-2}^{(1)}$", r"$r_{\tau-1}^{(1)}$", r"$r_{\tau}^{(1)}$"]

    # Highlight shared 4-day overlap box
    overlap_box = patches.FancyBboxPatch(
        (0.92, 0.55),
        4.16,
        1.85,
        boxstyle="round,pad=0.06,rounding_size=0.1",
        fc="#fdebd0",
        ec=AMBER,
        lw=1.6,
        ls="--",
    )
    ax.add_patch(overlap_box)
    ax.text(
        3.0,
        2.62,
        r"4 个完全相同的日频重叠项 ($\rho_1 = 4/5 = 0.80 \Rightarrow$ 伪 MA(4))",
        ha="center",
        va="bottom",
        fontsize=9.2,
        color=AMBER,
        fontweight="bold",
    )

    # Top row: r_{tau-1}^{(5)} covers indices 0..4
    ax.text(-0.35, 2.0, r"$r_{\tau-1}^{(5)}$", fontsize=10.5, fontweight="bold", color=NAVY, va="center")
    for idx in range(5):
        fc = "#d6eaf8" if idx == 0 else "#f5cba7"
        ec = NAVY if idx == 0 else AMBER
        rect = patches.FancyBboxPatch(
            (idx + 0.05, 1.72),
            0.88,
            0.55,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            fc=fc,
            ec=ec,
            lw=1.3,
        )
        ax.add_patch(rect)
        ax.text(idx + 0.49, 2.0, labels[idx], ha="center", va="center", fontsize=9.5)

    # Bottom row: r_{tau}^{(5)} covers indices 1..5
    ax.text(-0.35, 0.95, r"$r_{\tau}^{(5)}$", fontsize=10.5, fontweight="bold", color=TEAL, va="center")
    for idx in range(1, 6):
        fc = "#d1f2eb" if idx == 5 else "#f5cba7"
        ec = TEAL if idx == 5 else AMBER
        rect = patches.FancyBboxPatch(
            (idx + 0.05, 0.67),
            0.88,
            0.55,
            boxstyle="round,pad=0.02,rounding_size=0.06",
            fc=fc,
            ec=ec,
            lw=1.3,
        )
        ax.add_patch(rect)
        ax.text(idx + 0.49, 0.95, labels[idx], ha="center", va="center", fontsize=9.5)

    ax.text(
        3.0,
        0.12,
        "结论：GJR-GARCH 必须拟合在日频 $r_\\tau^{(1)}$ 上，再递推 5 日条件方差",
        ha="center",
        va="center",
        fontsize=9,
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.3", "fc": LIGHT_BG, "ec": "#d0d7de"},
    )
    ax.set_title("(a) 5 日重叠收益率的自相关陷阱")

    # --- Panel (b): S=9 Quantile Grid vs S=300 Paired FHS ---
    ax = axes[1]
    npz_path = ROOT / "data" / "processed" / "scenarios_chronos_bolt.npz"
    if npz_path.exists():
        scen = np.load(npz_path)["scenarios"][-1]
        r_spot = scen[:, 0] * 100.0
        r_50 = scen[:, 1] * 100.0
    else:
        rng = np.random.default_rng(42)
        cov = np.array([[2.2, 1.7], [1.7, 2.5]])
        pts = rng.multivariate_normal([0.0, 0.0], cov, size=300)
        r_spot, r_50 = pts[:, 0], pts[:, 1]

    order = np.argsort(r_spot)
    tail_idx = order[:15]
    body_idx = order[15:]

    ax.scatter(
        r_50[body_idx],
        r_spot[body_idx],
        s=22,
        color=NAVY,
        alpha=0.55,
        label=r"Paired FHS ($S=300$, 正常样本 285 个)",
    )
    ax.scatter(
        r_50[tail_idx],
        r_spot[tail_idx],
        s=36,
        color=CRIMSON,
        alpha=0.9,
        label=r"最差 5% 尾部 ($15$ 个情景, $\mathrm{CVaR}_{0.95}$)",
    )

    # Overlay S=9 quantile grid (11.11% each > 5%) along empirical marginal rank
    q_probs = np.linspace(0.1, 0.9, 9)
    q_r50 = np.quantile(r_50, q_probs)
    q_rspot = np.quantile(r_spot, q_probs)
    ax.scatter(
        q_r50,
        q_rspot,
        s=110,
        marker="D",
        fc="none",
        ec=AMBER,
        lw=2.0,
        zorder=6,
        label=r"$S=9$ 原生分位点 ($1/9=11.11\% > 5\%$)",
    )
    ax.axhline(r_spot[tail_idx[-1]], color=CRIMSON, lw=1.2, ls="--", alpha=0.7)
    ax.text(
        float(np.max(r_50)) * 0.95,
        r_spot[tail_idx[-1]] - 0.55,
        r"5% 尾损分界线",
        color=CRIMSON,
        fontsize=8.3,
        ha="right",
        va="top",
    )

    ax.set_title("(b) 9 分位网格退化 vs $S=300$ 成对历史残差自助法")
    ax.set_xlabel(r"50ETF 5 日对数收益率情景 $r_{50, t+5}^{(s)}$ (%)")
    ax.set_ylabel(r"红利 ETF 5 日对数收益率情景 $r_{\mathrm{spot}, t+5}^{(s)}$ (%)")
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.9)

    fig.tight_layout(w_pad=2.2)
    fig.savefig(FIG_DIR / "sg_fig3_overlap_and_fhs.png", bbox_inches="tight")
    plt.close(fig)


def build_fig4_risk_measures_cvar() -> None:
    """Fig 4: (a) MV vs SemiVar vs 95% CVaR penalty regions, (b) Rockafellar-Uryasev F(eta)."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.0))

    # --- Panel (a): Return distribution & 3 risk measure penalty regions ---
    ax = axes[0]
    w = np.linspace(-8.0, 8.0, 500)
    # Slightly left-skewed mixture density for illustrative clarity
    pdf = 0.85 * _norm_pdf((w - 0.4) / 2.0) / 2.0 + 0.15 * _norm_pdf((w + 2.6) / 1.8) / 1.8

    ax.plot(w, pdf, color=NAVY, lw=2.2, label="组合收益率分布 $W$")
    # 5% VaR threshold on this distribution (approx -4.0%)
    cdf = np.cumsum(pdf) * (w[1] - w[0])
    var_w = float(w[np.searchsorted(cdf, 0.05)])

    ax.fill_between(w[w <= var_w], 0, pdf[w <= var_w], color=CRIMSON, alpha=0.32, label=r"95% CVaR 惩罚区 (最差 5% 左尾)")
    ax.fill_between(
        w[(w > var_w) & (w < 0.0)],
        0,
        pdf[(w > var_w) & (w < 0.0)],
        color=AMBER,
        alpha=0.22,
        label=r"下行半方差惩罚区 ($W < 0$)",
    )
    ax.fill_between(
        w[w >= 0.0],
        0,
        pdf[w >= 0.0],
        color=TEAL,
        alpha=0.14,
        label=r"MV 额外误罚区 ($W > 0$ 上行收益)",
    )
    ax.axvline(0.0, color=SLATE, lw=1.2, ls="--")
    ax.axvline(var_w, color=CRIMSON, lw=1.4, ls="--")
    ax.text(var_w - 0.2, 0.11, r"$-\mathrm{VaR}_{0.95}$", color=CRIMSON, fontsize=8.5, ha="right")

    ax.set_title("(a) MV、下行半方差与 95% CVaR 惩罚区域对比")
    ax.set_xlabel("组合收益率 $W$ (%)")
    ax.set_ylabel("概率密度")
    ax.set_ylim(0, 0.24)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9)

    # --- Panel (b): Rockafellar-Uryasev F(eta) ---
    ax = axes[1]
    rng = np.random.default_rng(7)
    losses = rng.normal(loc=0.0, scale=2.2, size=300)  # % losses
    beta = 0.95
    eta_grid = np.linspace(-2.0, 7.5, 400)
    f_eta = np.array([eta + np.mean(np.maximum(losses - eta, 0.0)) / (1.0 - beta) for eta in eta_grid])

    idx_min = int(np.argmin(f_eta))
    eta_star = float(eta_grid[idx_min])
    cvar_star = float(f_eta[idx_min])

    ax.plot(eta_grid, f_eta, color=NAVY, lw=2.3, label=r"$F(\eta) = \eta + \frac{1}{15}\sum_{s=1}^{300}\max(L^{(s)}-\eta, 0)$")
    ax.scatter([eta_star], [cvar_star], color=CRIMSON, s=80, marker="*", zorder=6, label=r"极小点 $(\eta^*=\mathrm{VaR}_{0.95},\, \mathrm{CVaR}_{0.95})$")
    ax.plot([eta_star, eta_star], [3.5, cvar_star], color=CRIMSON, lw=1.3, ls="--")
    ax.plot([-2.0, eta_star], [cvar_star, cvar_star], color=CRIMSON, lw=1.3, ls="--")

    ax.annotate(
        r"左侧斜率 $F'_-(\eta) < 0$",
        xy=(0.2, float(f_eta[np.searchsorted(eta_grid, 0.2)])),
        xytext=(0.95, 12.2),
        fontsize=8.5,
        color=AMBER,
        arrowprops={"arrowstyle": "->", "color": AMBER, "lw": 1.1},
    )
    ax.annotate(
        r"右侧斜率 $F'_+(\eta) > 0 \to 1$",
        xy=(5.8, float(f_eta[np.searchsorted(eta_grid, 5.8)])),
        xytext=(4.3, 8.8),
        fontsize=8.5,
        color=TEAL,
        arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 1.1},
    )

    ax.set_title("(b) Rockafellar–Uryasev 分段线性凸函数 $F(\\eta)$")
    ax.set_xlabel(r"阈值变量 $\eta$ (损失率 %)")
    ax.set_ylabel(r"目标函数值 $F(\eta)$ (%)")
    ax.set_xlim(-2.0, 7.5)
    ax.set_ylim(3.5, 17.5)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9)

    fig.tight_layout(w_pad=2.2)
    fig.savefig(FIG_DIR / "sg_fig4_risk_measures_cvar.png", bbox_inches="tight")
    plt.close(fig)


def build_fig5_dro_deadzone() -> None:
    """Fig 5: (a) Wasserstein-1 DRO cone corner & deadzone, (b) Volatility-gated hedging activation."""
    fig, axes = plt.subplots(1, 2, figsize=(13.5, 5.0))

    # --- Panel (a): Wasserstein-1 DRO cone corner & deadzone ---
    ax = axes[0]
    x = np.linspace(-0.6, 0.6, 400)
    rho = 1.2
    # Weak signal: |R'(0)| = 0.7 <= rho = 1.2 -> locked at x*=0
    obj_weak = 1.0 + 0.7 * x + 0.5 * x**2 + rho * np.abs(x)
    # Strong crisis signal: |R'(0)| = 2.0 > rho = 1.2 -> escapes deadzone to x* < 0
    obj_strong = 1.0 + 2.0 * x + 1.4 * x**2 + rho * np.abs(x)

    ax.plot(x, rho * np.abs(x), color=SLATE, lw=1.5, ls="--", label=r"DRO 锥惩罚 $\rho\|x\|_2$ (原点尖角)")
    ax.plot(x, obj_weak, color=TEAL, lw=2.2, label=r"平静低波信号 $|R'(0)| \leq \rho \Rightarrow x^* = 0$ (零仓位死区)")
    ax.plot(x, obj_strong, color=NAVY, lw=2.2, label=r"高波危机信号 $|R'(0)| > \rho \Rightarrow x^* \neq 0$ (触发对冲)")

    ax.scatter([0.0], [1.0], color=TEAL, s=65, zorder=6)
    idx_s = int(np.argmin(obj_strong))
    ax.scatter([x[idx_s]], [obj_strong[idx_s]], color=CRIMSON, s=65, zorder=6)

    ax.annotate(
        r"原点尖角方向导数 $+\rho$" + "\n完全锁死微弱噪声建仓",
        xy=(0.0, 1.0),
        xytext=(0.14, 0.48),
        fontsize=8.3,
        color=TEAL,
        arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 1.1},
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": TEAL, "alpha": 0.92},
    )
    ax.annotate(
        r"突破死区阈值" + "\n激活危机对冲 $x^*$",
        xy=(x[idx_s], obj_strong[idx_s]),
        xytext=(-0.54, 0.25),
        fontsize=8.3,
        color=CRIMSON,
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": CRIMSON, "alpha": 0.92},
    )

    ax.set_title("(a) Wasserstein-1 DRO 尖角正则与零仓位死区")
    ax.set_xlabel("衍生品持仓 $x$")
    ax.set_ylabel("DRO 目标函数值")
    ax.set_ylim(-0.05, 2.55)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92)

    # --- Panel (b): Volatility-gated hedging activation mechanism ---
    ax = axes[1]
    vol_ann = np.linspace(10.0, 46.0, 360)
    vol_crit = 22.0

    # Nominal CVaR (rho=0): stays heavily hedged even in calm markets -> continuous carry/theta drag
    norm_nominal = 0.56 + 0.24 * (1.0 - np.exp(-(vol_ann - 10.0) / 14.0))
    # Wasserstein-1 DRO-CVaR (rho=0.05): exact zero deadzone below vol_crit, rapid activation above
    excess = np.maximum(vol_ann - vol_crit, 0.0)
    norm_dro = 0.78 * (1.0 - np.exp(-excess / 9.5))

    ax.axvspan(10.0, vol_crit, color="#e8f8f5", alpha=0.65, label=r"低波平静休眠区 ($\|\nabla\mathcal{R}(0)\|_2 \leq \rho$)")
    ax.axvspan(vol_crit, 46.0, color="#fdedec", alpha=0.55, label=r"高波危机激活区 ($\|\nabla\mathcal{R}(0)\|_2 > \rho$)")
    ax.axvline(vol_crit, color=CRIMSON, lw=1.5, ls="--")

    ax.plot(vol_ann, norm_nominal, color=AMBER, lw=2.0, ls="--", label=r"名义 CVaR ($\rho=0$，全天候高仓位)")
    ax.plot(vol_ann, norm_dro, color=NAVY, lw=2.5, label=r"Wasserstein-1 DRO-CVaR ($\rho=0.05$)")

    ax.scatter([vol_crit], [0.0], color=CRIMSON, s=60, zorder=6)
    ax.annotate(
        r"休眠期 $\|x^*\|_2 = 0$" + "\n零贴水与零权利金拖累",
        xy=(16.0, 0.02),
        xytext=(11.2, 0.28),
        fontsize=8.3,
        color=TEAL,
        arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 1.1},
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": TEAL, "alpha": 0.92},
    )
    ax.annotate(
        "危机高波迅速激活对冲\n锁定极端左尾回撤保护",
        xy=(33.0, float(norm_dro[np.searchsorted(vol_ann, 33.0)])),
        xytext=(27.5, 0.22),
        fontsize=8.3,
        color=NAVY,
        arrowprops={"arrowstyle": "->", "color": NAVY, "lw": 1.1},
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": NAVY, "alpha": 0.92},
    )

    ax.set_title("(b) DRO 波动率自动门控机制：平时休眠、危机激活")
    ax.set_xlabel(r"预测年化波动率水平 $\hat{\sigma}_{\mathrm{ann}}$ (%)")
    ax.set_ylabel(r"最优对冲仓位范数 $\|x_t^*\|_2$")
    ax.set_xlim(10.0, 46.0)
    ax.set_ylim(-0.05, 1.05)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    fig.tight_layout(w_pad=2.2)
    fig.savefig(FIG_DIR / "sg_fig5_dro_deadzone.png", bbox_inches="tight")
    plt.close(fig)


def build_fig6_daily_mtm_and_roll() -> None:
    """Fig 6: Clean 1-panel daily chronological MTM, rollover, optimization, cost, and NAV flow."""
    fig, ax = plt.subplots(figsize=(14.5, 4.4))
    ax.set_xlim(0, 15.2)
    ax.set_ylim(0, 4.6)
    ax.axis("off")

    steps = [
        (
            0.25,
            "① 盘中/收盘盯市 (MTM)",
            "按昨日合约 $(K_{t-1}, T_{t-1})$\n与持仓 $x_{t-1}$ 结算当日\n真实毛收益率 $R_t^{\\mathrm{gross}}$",
            "#eaf2f8",
            NAVY,
        ),
        (
            3.25,
            "② 盘后展期判定 ($t \\in \\mathcal{R}$?)",
            "是 ($T_{\\mathrm{active}}-t \\leq 5$)：\n全平旧仓扣 $C_t^{\\mathrm{roll}}$，重置\n$x_{t-1}^{\\mathrm{eff}}=\\mathbf{0}$；否：$x_{t-1}^{\\mathrm{eff}}=x_{t-1}$",
            "#fef5e7",
            AMBER,
        ),
        (
            6.25,
            "③ 凸优化求解新仓位",
            "基于当日因果情景 $(h_t, \\Sigma_t)$\n求解凸优化模型 (LP / QP / SOCP)\n输出最优目标持仓 $x_t$",
            "#e8f8f5",
            TEAL,
        ),
        (
            9.25,
            "④ 扣除线性调仓成本",
            "按线性费率 $c_{t,j}|x_{t,j}-x_{t-1,j}^{\\mathrm{eff}}|$\n计算当日调仓成本 $C_t^{\\mathrm{rebal}}$\n汇总两类衍生品换手摩擦",
            "#fdedec",
            CRIMSON,
        ),
        (
            12.25,
            "⑤ 净收益复利更新净值",
            "$C_t^{\\mathrm{total}} = C_t^{\\mathrm{roll}} + C_t^{\\mathrm{rebal}}$\n$R_t^{\\mathrm{net}} = R_t^{\\mathrm{gross}} - C_t^{\\mathrm{total}}$\n$V_t = V_{t-1}(1 + R_t^{\\mathrm{net}})$",
            "#f4ecf7",
            PURPLE,
        ),
    ]

    box_w, box_h = 2.65, 2.55
    box_y = 1.05
    for idx, (x0, title, body, fc, ec) in enumerate(steps):
        rect = patches.FancyBboxPatch(
            (x0, box_y),
            box_w,
            box_h,
            boxstyle="round,pad=0.06,rounding_size=0.14",
            fc=fc,
            ec=ec,
            lw=1.8,
        )
        ax.add_patch(rect)
        ax.text(
            x0 + box_w / 2.0,
            box_y + box_h - 0.35,
            title,
            ha="center",
            va="top",
            fontsize=9.5,
            fontweight="bold",
            color=ec,
        )
        ax.text(
            x0 + box_w / 2.0,
            box_y + box_h / 2.0 - 0.22,
            body,
            ha="center",
            va="center",
            fontsize=8.3,
            color="#212529",
            linespacing=1.45,
        )
        if idx < len(steps) - 1:
            ax.annotate(
                "",
                xy=(steps[idx + 1][0] - 0.08, box_y + box_h / 2.0),
                xytext=(x0 + box_w + 0.08, box_y + box_h / 2.0),
                arrowprops={"arrowstyle": "->", "color": SLATE, "lw": 2.0},
            )

    ax.text(
        7.6,
        4.22,
        "逐日盯市回测（Daily MTM）严格时序执行与资金守恒流程",
        ha="center",
        va="center",
        fontsize=12,
        fontweight="bold",
        color=NAVY,
    )
    ax.text(
        7.6,
        0.38,
        "闭环校验：当日收盘净值 $V_t$ 与新持仓 $x_t$ 传入第 $t+1$ 日步骤 ①（严格零前视泄漏，资金守恒误差 $<10^{-10}$）",
        ha="center",
        va="center",
        fontsize=8.8,
        color=SLATE,
        bbox={"boxstyle": "round,pad=0.3", "fc": LIGHT_BG, "ec": "#d0d7de"},
    )

    fig.tight_layout()
    fig.savefig(FIG_DIR / "sg_fig6_daily_mtm_and_roll.png", bbox_inches="tight")
    plt.close(fig)


def build_fig7_compounding_short_basis() -> None:
    """Fig 7: (a) Discrete->continuous compounding, (b) Short margin vs notional, (c) Bid-ask & backwardation."""
    fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.9))

    # --- Panel (a): Discrete compounding converging to e^(r*tau) ---
    ax = axes[0]
    r_rate, tau = 0.30, 3.0
    n_vals = [1, 4, 12, 252]
    n_labels = ["年复利\n$n=1$", "季复利\n$n=4$", "月复利\n$n=12$", "日复利\n$n=252$", "连续复利\n$n\\to\\infty$"]
    vals = [(1.0 + r_rate / n) ** (n * tau) for n in n_vals]
    cont_val = float(np.exp(r_rate * tau))
    all_vals = vals + [cont_val]
    x_pos = np.arange(len(all_vals))
    colors = [SLATE, NAVY, TEAL, AMBER, CRIMSON]

    bars = ax.bar(x_pos, all_vals, width=0.56, color=colors, alpha=0.88, edgecolor="#212529", lw=0.8)
    ax.axhline(cont_val, color=CRIMSON, lw=1.4, ls="--", alpha=0.85, label=f"连续复利极限 $e^{{r\\tau}} = {cont_val:.4f}$")
    for bar, v in zip(bars, all_vals, strict=True):
        ax.text(
            bar.get_x() + bar.get_width() / 2.0,
            v + 0.015,
            f"{v:.4f}",
            ha="center",
            va="bottom",
            fontsize=8.3,
            fontweight="bold",
            color="#212529",
        )
    ax.set_xticks(x_pos)
    ax.set_xticklabels(n_labels, fontsize=8.3)
    ax.set_ylim(2.05, 2.58)
    ax.set_ylabel("终值倍数 $(1 + r/n)^{n\\tau}$")
    ax.set_title(f"(a) 离散复利收敛于连续复利 ($r={int(r_rate*100)}\\%,\\,\\tau={int(tau)}$ 年)")
    ax.legend(loc="lower right", frameon=True, facecolor="white", framealpha=0.92)

    # --- Panel (b): Short selling & 12% margin vs notional P&L ---
    ax = axes[1]
    categories = ["现货多头\n(100% 名义)", "IH 空头\n($x^{\\mathrm{fut}}=-0.5$)", "保证金占用\n(12% 比例)"]
    notionals = [100.0, 50.0, 6.0]
    bar_colors = [NAVY, TEAL, AMBER]
    y_pos = np.arange(len(categories))
    bars_b = ax.barh(y_pos, notionals, height=0.48, color=bar_colors, alpha=0.88, edgecolor="#212529", lw=0.8)
    labels_b = ["100M 元 (100%)", "50M 元名义空头", "6M 元 (仅占名义 12%)"]
    for bar, lbl in zip(bars_b, labels_b, strict=True):
        ax.text(
            bar.get_width() + 2.0,
            bar.get_y() + bar.get_height() / 2.0,
            lbl,
            va="center",
            ha="left",
            fontsize=8.3,
            fontweight="bold",
            color="#212529",
        )
    ax.set_yticks(y_pos)
    ax.set_yticklabels(categories, fontsize=8.5)
    ax.invert_yaxis()
    ax.set_xlim(0, 148)
    ax.set_xlabel("资金规模（百万元 RMB）")
    ax.set_title("(b) 期货做空杠杆与 12% 保证金占用")
    ax.text(
        74,
        2.38,
        "若现货下跌 $-10\\%$：\n• 现货多头亏损 $-10\\%$（$-10$M）\n• 空头名义端盈利 $+10\\%$（组合 $+5\\%=+5$M）\n• 保证金视角收益率 $+5/6 = +83.3\\%$",
        fontsize=8.0,
        color="#212529",
        ha="center",
        va="center",
        bbox={"boxstyle": "round,pad=0.35", "fc": LIGHT_BG, "ec": TEAL, "lw": 1.2},
    )
    ax.set_ylim(2.95, -0.55)

    # --- Panel (c): Bid-Ask Spread & Backwardation Convergence ---
    ax = axes[2]
    tau_grid = np.linspace(0.0, 20.0, 100)
    spot_line = np.full_like(tau_grid, 3.00)
    fut_line = 2.97 + 0.03 * (tau_grid / 20.0)
    ax.plot(tau_grid, spot_line, color=NAVY, lw=2.2, ls="-", label="现货 $S_t = 3.00$（横盘不变）")
    ax.plot(tau_grid, fut_line, color=CRIMSON, lw=2.3, label="贴水期货 $F_t^{\\mathrm{mkt}}: 2.97 \\to 3.00$")
    ax.fill_between(tau_grid, fut_line, spot_line, color=CRIMSON, alpha=0.12, label="贴水基差收敛亏损 $-1.00\\%$")
    ax.scatter([0, 20], [2.97, 3.00], color=CRIMSON, s=45, zorder=5)
    ax.annotate(
        "开空建仓 $F_0^{\\mathrm{mkt}}=2.97$\n(贴水 $-0.03$)",
        xy=(0, 2.97),
        xytext=(1.8, 2.984),
        fontsize=8.0,
        color=CRIMSON,
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
    )
    ax.annotate(
        "到期收敛 $F_T = S_T = 3.00$\n空头固定亏损 $-1.00\\%$",
        xy=(20, 3.00),
        xytext=(10.2, 3.012),
        fontsize=8.0,
        color=CRIMSON,
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
    )
    # Inset box for Bid-Ask spread
    ax.text(
        11.8,
        2.956,
        "盘口买卖价差冲击：\n买一 $2.999$ | 中间价 $3.000$ | 卖一 $3.001$\n单边半价差滑点 $= 0.001 / 3.000 = 3.3\\,\\mathrm{bps}$",
        fontsize=7.8,
        color=SLATE,
        ha="center",
        va="center",
        bbox={"boxstyle": "round,pad=0.3", "fc": LIGHT_BG, "ec": "#d0d7de"},
    )
    ax.set_xlim(-1.0, 21.5)
    ax.set_ylim(2.942, 3.028)
    ax.set_xlabel("距离交割日时间 $t$（交易日）")
    ax.set_ylabel("价格水平")
    ax.set_title("(c) 盘口滑点与贴水基差收敛损耗")
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig7_compounding_short_basis.png", bbox_inches="tight")
    plt.close(fig)


def build_fig8_prob_expectation_calculus() -> None:
    """Fig 8: (a) Put payoff vs Theta decay curves, (b) BS IV inversion."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): Option payoff vs pre-expiry time-value curves (Theta decay) ---
    ax = axes[0]
    k_strike, r_rf, sig_iv = 3.00, 0.02, 0.24
    s_grid = np.linspace(2.40, 3.60, 260)
    payoff_0d = np.maximum(k_strike - s_grid, 0.0)
    p_5d = np.array([bs_put_price(float(s), k_strike, 5.0 / 252.0, r_rf, sig_iv) for s in s_grid])
    p_15d = np.array([bs_put_price(float(s), k_strike, 15.0 / 252.0, r_rf, sig_iv) for s in s_grid])
    p_30d = np.array([bs_put_price(float(s), k_strike, 30.0 / 252.0, r_rf, sig_iv) for s in s_grid])

    ax.axvspan(2.40, 2.95, color="#fdf2f2", alpha=0.55)
    ax.axvspan(3.05, 3.60, color="#eaf2f8", alpha=0.55)
    ax.axvline(k_strike, color=SLATE, lw=1.2, ls=":")
    ax.plot(s_grid, p_30d, color=NAVY, lw=2.2, label=r"$\tau = 30\mathrm{d}$ (时间价值最厚)")
    ax.plot(s_grid, p_15d, color=TEAL, lw=2.0, label=r"$\tau = 15\mathrm{d}$")
    ax.plot(s_grid, p_5d, color=AMBER, lw=2.0, label=r"$\tau = 5\mathrm{d}$")
    ax.plot(s_grid, payoff_0d, color=CRIMSON, lw=2.2, ls="--", label=r"$\tau = 0\mathrm{d}$ 到期内在价值 $\max(K-S,0)$")

    ax.annotate(
        r"$\Theta_P$ 时间价值临期加速衰减" + "\n" + r"($30\mathrm{d}\to 15\mathrm{d}\to 5\mathrm{d}\to 0\mathrm{d}$)",
        xy=(k_strike, float(bs_put_price(k_strike, k_strike, 5.0 / 252.0, r_rf, sig_iv))),
        xytext=(3.28, 0.28),
        ha="center",
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "white", "ec": CRIMSON, "lw": 0.9},
    )
    ax.text(2.65, 0.56, "实值 ITM\n($K > S$)", ha="center", fontsize=8.0, color=CRIMSON, fontweight="bold")
    ax.text(
        3.00,
        0.56,
        "平值 ATM\n($K = S$)",
        ha="center",
        fontsize=8.0,
        color=SLATE,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.18", "fc": "white", "ec": "none", "alpha": 0.9},
    )
    ax.text(3.35, 0.56, "虚值 OTM\n($K < S$)", ha="center", fontsize=8.0, color=NAVY, fontweight="bold")
    ax.set_title(r"(a) 看跌期权到期折线与 $\Theta_P$ 时间价值衰减")
    ax.set_xlabel("标的价格 $S$（行权价 $K=3.00$）")
    ax.set_ylabel("期权价格 $P$")
    ax.set_xlim(2.40, 3.60)
    ax.set_ylim(-0.02, 0.64)
    ax.legend(loc="lower left", frameon=True, facecolor="white", framealpha=0.92, fontsize=7.8)

    # --- Panel (b): BS Put price vs sigma & unique IV inversion ---
    ax = axes[1]
    sig_grid = np.linspace(0.05, 0.55, 250)
    s_spot, k_opt, tau_opt = 3.00, 2.95, 30.0 / 252.0
    p_vals = np.array([bs_put_price(s_spot, k_opt, tau_opt, r_rf, float(sig)) for sig in sig_grid])
    iv_sol = 0.24
    p_mkt = float(bs_put_price(s_spot, k_opt, tau_opt, r_rf, iv_sol))

    ax.plot(sig_grid * 100, p_vals, color=NAVY, lw=2.4, label=r"$P_{\mathrm{BS}}(\sigma)$ 严格单调递增 ($\mathcal{V}>0$)")
    ax.axhline(p_mkt, color=CRIMSON, lw=1.6, ls="--", label=f"市场成交价 $P^{{\\mathrm{{mkt}}}}={p_mkt:.4f}$")
    ax.scatter([iv_sol * 100], [p_mkt], color=CRIMSON, s=60, zorder=6)
    ax.axvline(iv_sol * 100, color=CRIMSON, lw=1.1, ls=":", alpha=0.85)
    ax.annotate(
        f"唯一反演隐含波动率\n$\\sigma_{{\\mathrm{{IV}}}} = {iv_sol*100:.0f}\\%$",
        xy=(iv_sol * 100, p_mkt),
        xytext=(34.5, p_mkt - 0.045),
        fontsize=8.3,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.3},
        bbox={"boxstyle": "round,pad=0.28", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 0.9},
    )
    ax.set_title(r"(b) 市场价反推唯一隐含波动率 $\sigma_{\mathrm{IV}}$")
    ax.set_xlabel("波动率参数 $\\sigma$（%）")
    ax.set_ylabel("看跌期权理论价格 $P_{\\mathrm{BS}}$")
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig8_prob_expectation_calculus.png", bbox_inches="tight")
    plt.close(fig)


def build_fig9_cov_student_t_garch() -> None:
    """Fig 9: (a) 5x5 overlap covariance grid, (b) Normal vs Student-t(4) tail, (c) EWMA decay & half-life."""
    fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.9))

    # --- Panel (a): 5x5 Overlap Covariance Grid ---
    ax = axes[0]
    grid = np.zeros((5, 5))
    for i in range(4):
        grid[i + 1, i] = 1.0  # r_{t-1} = (d_{t-4}..d_t), r_t = (d_{t-3}..d_{t+1}) -> 4 overlaps

    ax.imshow(grid, cmap="Blues", vmin=0, vmax=1.35, aspect="equal")
    for r_idx in range(5):
        for c_idx in range(5):
            is_overlap = grid[r_idx, c_idx] > 0.5
            txt = r"$\sigma_0^2$" if is_overlap else "0"
            col = "white" if is_overlap else SLATE
            fw = "bold" if is_overlap else "normal"
            ax.text(c_idx, r_idx, txt, ha="center", va="center", color=col, fontsize=10, fontweight=fw)

    ax.set_xticks(range(5))
    ax.set_yticks(range(5))
    ax.set_xticklabels([f"$d_{{{k}}}$" for k in range(1, 6)], fontsize=9)
    ax.set_yticklabels([f"$d_{{{k}}}$" for k in range(5)], fontsize=9)
    ax.set_xticks(np.arange(-0.5, 5, 1), minor=True)
    ax.set_yticks(np.arange(-0.5, 5, 1), minor=True)
    ax.grid(which="minor", color="#b0bec5", linestyle="-", linewidth=1.0)
    ax.grid(which="major", visible=False)
    ax.set_xlabel(r"$r_{\tau}^{(5)} = \sum_{k=1}^{5} d_k$ 组成日")
    ax.set_ylabel(r"$r_{\tau-1}^{(5)} = \sum_{k=0}^{4} d_k$ 组成日")
    ax.set_title(r"(a) $5\times 5$ 重叠协方差矩阵：$\rho_1 = \frac{4}{5} = 0.80$")

    # --- Panel (b): Normal vs Student-t(nu=4) left tail ---
    ax = axes[1]

    z = np.linspace(-5.0, 5.0, 500)
    nu = 4.0
    t_coef = sp_gamma((nu + 1) / 2.0) / (np.sqrt(nu * np.pi) * sp_gamma(nu / 2.0))
    # Standardize Student-t(4) to unit variance? Keep raw t(4) density as standard comparison
    pdf_norm = _norm_pdf(z)
    pdf_t = t_coef * (1.0 + z**2 / nu) ** (-(nu + 1.0) / 2.0)

    ax.plot(z, pdf_norm, color=NAVY, lw=2.0, ls="--", label=r"正态分布 $\mathcal{N}(0, 1)$")
    ax.plot(z, pdf_t, color=CRIMSON, lw=2.3, label=r"Student-$t$ ($\nu=4$) 肥尾分布")
    mask_tail = z <= -3.0
    ax.fill_between(z[mask_tail], pdf_norm[mask_tail], pdf_t[mask_tail], color=CRIMSON, alpha=0.28, label="左尾崩盘概率放大区 ($z\\leq -3$)")
    p_norm_3 = float(ndtr(-3.0))
    p_t_3 = float(stdtr(nu, -3.0))
    ratio_3 = p_t_3 / p_norm_3
    ax.annotate(
        f"$z \\leq -3$ 尾概率：\n正态 {p_norm_3*100:.2f}% vs $t_4$ {p_t_3*100:.2f}%\n(肥尾高出 {ratio_3:.1f} 倍!)",
        xy=(-3.3, 0.012),
        xytext=(-4.7, 0.14),
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.3", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 1.0},
    )
    ax.set_title("(b) 正态分布 vs Student-$t$($\\nu=4$) 左尾肥尾对比")
    ax.set_xlabel("标准化残差 $z$")
    ax.set_ylabel("概率密度")
    ax.set_ylim(0, 0.44)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9, fontsize=8.0)

    # --- Panel (c): EWMA Exponential Decay & Shock Half-Life Comparison ---
    ax = axes[2]
    lags = np.arange(0, 41, dtype=float)
    lam_fast = 0.94
    lam_slow = 0.97
    decay_fast = lam_fast**lags
    decay_slow = lam_slow**lags

    hl_fast = float(np.log(0.5) / np.log(lam_fast))
    hl_slow = float(np.log(0.5) / np.log(lam_slow))
    w5_fast = float(1.0 - lam_fast**5)

    ax.plot(lags, decay_fast, color=CRIMSON, lw=2.4, label=rf"基准 EWMA ($\lambda = 0.94$，$t_{{1/2}} = {hl_fast:.2f}$ 日)")
    ax.plot(lags, decay_slow, color=TEAL, lw=2.1, ls="--", label=rf"慢衰减 EWMA ($\lambda = 0.97$，$t_{{1/2}} = {hl_slow:.2f}$ 日)")
    ax.axhline(0.5, color="#7f8c8d", lw=1.2, ls=":", label="50% 冲击半衰期参考线")

    ax.plot([hl_fast, hl_fast], [0.0, 0.5], color=CRIMSON, lw=1.0, ls=":", alpha=0.8)
    ax.plot([hl_slow, hl_slow], [0.0, 0.5], color=TEAL, lw=1.0, ls=":", alpha=0.8)
    ax.scatter([hl_fast, hl_slow], [0.5, 0.5], color=[CRIMSON, TEAL], s=48, zorder=5)

    ax.annotate(
        rf"$t_{{1/2}} = {hl_fast:.2f}$ 日",
        xy=(hl_fast, 0.5),
        xytext=(2.0, 0.35),
        fontsize=8.2,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
    )
    ax.annotate(
        rf"$t_{{1/2}} = {hl_slow:.2f}$ 日",
        xy=(hl_slow, 0.5),
        xytext=(24.5, 0.62),
        fontsize=8.2,
        color=TEAL,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 1.1},
    )

    ax.text(
        0.04,
        0.06,
        (
            rf"$\lambda = 0.94$：近 5 日累计权重 {w5_fast * 100:.2f}%"
            "\n"
            r"严格因果先验（ex-ante）方差分母 $\hat{\sigma}_t^2$"
            "\n"
            "驱动 Paired FHS 残差标准化"
        ),
        transform=ax.transAxes,
        fontsize=8.0,
        color=NAVY,
        va="bottom",
        ha="left",
        bbox={"boxstyle": "round,pad=0.35", "fc": LIGHT_BG, "ec": NAVY, "lw": 1.0},
    )

    ax.set_title("(c) EWMA 指数权重衰减与冲击半衰期对比")
    ax.set_xlabel("滞后天数 $k$（交易日）")
    ax.set_ylabel(r"归一化冲击衰减权重 $\lambda^k$")
    ax.set_xlim(0, 40)
    ax.set_ylim(0, 1.06)
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig9_cov_student_t_garch.png", bbox_inches="tight")
    plt.close(fig)


def build_fig10_lora_and_causal_split() -> None:
    """Fig 10: (a) LoRA low-rank bypass, (b) Causal F_t + Purge/Embargo."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): LoRA low-rank matrix decomposition ---
    ax = axes[0]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")

    # Input x
    ax.add_patch(patches.FancyBboxPatch((0.5, 3.2), 1.4, 1.4, boxstyle="round,pad=0.1", fc=LIGHT_BG, ec=NAVY, lw=1.6))
    ax.text(1.2, 3.9, "输入 $x$\n($\\mathbb{R}^d$)", ha="center", va="center", fontsize=8.5, fontweight="bold", color=NAVY)

    # Frozen W0
    ax.add_patch(patches.FancyBboxPatch((3.3, 4.7), 2.8, 2.3, boxstyle="round,pad=0.1", fc="#eaf2f8", ec=SLATE, lw=1.8))
    ax.text(4.7, 5.85, "冻结主干权重 $W_0$\n($d \\times d$，参数锁定)", ha="center", va="center", fontsize=8.5, fontweight="bold", color=SLATE)

    # Trainable LoRA A * B
    ax.add_patch(patches.FancyBboxPatch((3.1, 1.1), 1.2, 1.9, boxstyle="round,pad=0.08", fc="#fef5e7", ec=AMBER, lw=1.8))
    ax.text(3.7, 2.05, "$A$\n$d\\times r$", ha="center", va="center", fontsize=8.3, fontweight="bold", color=AMBER)

    ax.add_patch(patches.FancyBboxPatch((5.0, 1.4), 1.4, 1.3, boxstyle="round,pad=0.08", fc="#fef5e7", ec=AMBER, lw=1.8))
    ax.text(5.7, 2.05, "$B$\n$r\\times d$", ha="center", va="center", fontsize=8.3, fontweight="bold", color=AMBER)

    # Plus circle & output
    ax.add_patch(patches.Circle((7.5, 3.9), 0.45, fc="#e8f8f5", ec=TEAL, lw=1.8))
    ax.text(7.5, 3.9, "$+$", ha="center", va="center", fontsize=14, fontweight="bold", color=TEAL)

    ax.add_patch(patches.FancyBboxPatch((8.4, 3.2), 1.3, 1.4, boxstyle="round,pad=0.1", fc="#e8f8f5", ec=TEAL, lw=1.6))
    ax.text(9.05, 3.9, "输出 $h$\n$W_0 x + ABx$", ha="center", va="center", fontsize=8.2, fontweight="bold", color=TEAL)

    # Arrows
    for (x1, y1), (x2, y2) in [
        ((1.95, 4.2), (3.25, 5.8)),
        ((1.95, 3.6), (3.05, 2.05)),
        ((4.35, 2.05), (4.95, 2.05)),
        ((6.15, 5.8), (7.2, 4.2)),
        ((6.45, 2.05), (7.2, 3.6)),
        ((7.98, 3.9), (8.35, 3.9)),
    ]:
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1), arrowprops={"arrowstyle": "->", "color": "#34495e", "lw": 1.4})

    ax.text(
        5.0,
        0.35,
        "低秩旁路 ($r \\ll d$)：仅微调极少参数，防止小样本过拟合",
        ha="center",
        va="center",
        fontsize=8.3,
        color=CRIMSON,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 1.0},
    )
    ax.set_title("(a) LoRA 低秩矩阵分解旁路微调")

    # --- Panel (b): Causal information wall F_t + Purge/Embargo ---
    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")

    # Top row: Strict causal split
    ax.text(0.4, 6.8, "正确做法：严格因果过滤 $\\mathcal{F}_t$ + 净空缓冲", fontsize=9.0, fontweight="bold", color=TEAL)
    ax.add_patch(patches.Rectangle((0.4, 5.0), 4.0, 1.2, fc="#eaf2f8", ec=NAVY, lw=1.5))
    ax.text(2.4, 5.6, "训练集 (Train)\n仅使用 $s \\leq t$ 信息", ha="center", va="center", fontsize=8.3, color=NAVY, fontweight="bold")

    ax.add_patch(patches.Rectangle((4.45, 5.0), 1.75, 1.2, fc="#fef9e7", ec=AMBER, lw=1.5, hatch="//"))
    ax.text(
        5.32,
        5.6,
        "Purge +\nEmbargo",
        ha="center",
        va="center",
        fontsize=7.8,
        color=AMBER,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.18", "fc": "white", "ec": "none", "alpha": 0.92},
    )

    ax.add_patch(patches.Rectangle((6.25, 5.0), 3.25, 1.2, fc="#e8f8f5", ec=TEAL, lw=1.5))
    ax.text(7.88, 5.6, "验证/测试集 (OOS)\n严格盲测未来", ha="center", va="center", fontsize=8.3, color=TEAL, fontweight="bold")

    ax.plot([4.42, 4.42], [4.5, 6.5], color=CRIMSON, lw=2.2, ls="--")
    ax.text(4.42, 4.2, "信息墙 $\\mathcal{F}_t$", ha="center", va="top", fontsize=8.2, color=CRIMSON, fontweight="bold")

    # Bottom row: Look-ahead leakage
    ax.text(0.4, 3.0, "错误做法：随机打乱 / 偷看全样本分布（前视泄漏）", fontsize=9.0, fontweight="bold", color=CRIMSON)
    ax.add_patch(patches.Rectangle((0.4, 1.2), 9.1, 1.2, fc="#fdf2f2", ec=CRIMSON, lw=1.5))
    ax.text(4.95, 1.8, "未来标签与波动率特征渗入训练窗口 $\\Rightarrow$ 虚高回测收益（OOS 失效）", ha="center", va="center", fontsize=8.1, color=CRIMSON, fontweight="bold")
    ax.annotate(
        "",
        xy=(2.5, 1.15),
        xytext=(7.4, 1.15),
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.6, "connectionstyle": "arc3,rad=-0.20"},
    )
    ax.set_title("(b) 因果信息墙 $\\mathcal{F}_t$ 与 Purge & Embargo 防泄漏")

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig10_lora_and_causal_split.png", bbox_inches="tight")
    plt.close(fig)


def build_fig15_paired_fhs_and_iv_scale() -> None:
    """Fig 15: (a) Paired FHS vs shuffled sampling, (b) Deep ITM multiplicative IV scaling vs overwrite."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): Paired FHS vs Independent Shuffled Sampling ---
    ax = axes[0]
    rng = np.random.default_rng(42)
    z_50 = rng.normal(0.0, 0.014, 180)
    crash_z = np.array([-0.048, -0.042, -0.036, -0.031, -0.052])
    r_50_paired = np.concatenate([z_50, crash_z])
    d_iv_paired = -4.8 * r_50_paired + rng.normal(0.0, 0.035, len(r_50_paired))
    d_iv_paired[-5:] += np.array([0.14, 0.11, 0.09, 0.08, 0.16])

    r_50_shuf = r_50_paired.copy()
    d_iv_shuf = rng.permutation(d_iv_paired)

    ax.scatter(r_50_shuf * 100, d_iv_shuf * 100, color=SLATE, alpha=0.35, s=20, marker="x", label="独立打乱采样（破坏联合尾部）")
    ax.scatter(r_50_paired * 100, d_iv_paired * 100, color=NAVY, alpha=0.70, s=22, label="同日密封信封 Paired FHS（保留联动）")
    ax.scatter(crash_z * 100, d_iv_paired[-5:] * 100, color=CRIMSON, s=55, zorder=6, label="同步暴跌 + 隐含波动率飙升联合尾部")

    ax.axhline(0, color="#bdc3c7", lw=0.8)
    ax.axvline(0, color="#bdc3c7", lw=0.8)
    ax.annotate(
        "同日暴跌与 $\\Delta\\ln\\mathrm{IV}$ 飙升\n共现（独立打乱会漏掉）",
        xy=(-4.2, 32.5),
        xytext=(-1.6, 35.0),
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.1},
    )
    ax.set_ylim(-28, 49)
    ax.set_title("(a) “同日密封信封” Paired FHS vs 独立打乱采样")
    ax.set_xlabel("50ETF 日对数收益 $r_{50}$ (%)")
    ax.set_ylabel("隐含波动率对数变动 $\\Delta\\ln\\mathrm{IV}$ (%)")
    ax.legend(loc="lower left", frameon=True, facecolor="white", framealpha=0.9, fontsize=7.8)

    # --- Panel (b): IV Smile Multiplicative Ratio Extrapolation vs Direct Overwrite ---
    ax = axes[1]
    moneyness = np.array([0.85, 0.90, 0.95, 1.00, 1.05, 1.10, 1.15])
    iv_hist = np.array([102.0, 89.0, 82.5, 80.0, 87.5, 104.0, 141.0 / 1.10])
    iv_mult = iv_hist * 1.10
    iv_overwrite = iv_mult.copy()
    iv_overwrite[-2:] = 88.0

    ax.plot(moneyness * 100, iv_hist, color=SLATE, lw=1.7, ls=":", marker="o", ms=4.5, label="昨日完整微笑曲线 (ATM=80%)")
    ax.plot(moneyness * 100, iv_mult, color=NAVY, lw=2.3, marker="s", ms=5, label="乘性比例外推（ATM=88%, ITM=141%）")
    ax.plot(moneyness[-3:] * 100, iv_overwrite[-3:], color=CRIMSON, lw=2.3, ls="--", marker="^", ms=6, label="直接平值覆盖（强行压成 ATM=88%!）")

    ax.annotate(
        "深度实值直接覆盖平值 IV：\n$141\\%$ 微笑偏度被强行压成 $88\\%$\n产生虚假波动率骤降！",
        xy=(115, 88.0),
        xytext=(92.0, 74.5),
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 0.9},
    )
    ax.set_title("(b) 深度实值合约：乘性比例外推 vs 直接平值覆盖")
    ax.set_xlabel("价值状态 $K/S$（%）")
    ax.set_ylabel("隐含波动率 IV（%）")
    ax.set_ylim(68.0, 158.0)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92, fontsize=7.8)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig15_paired_fhs_and_iv_scale.png", bbox_inches="tight")
    plt.close(fig)


def build_fig16_ru_20scen_slopes() -> None:
    """Fig 16: (a) 20 sorted loss scenarios, (b) Rockafellar-Uryasev piecewise-linear F(eta) & slopes."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    losses = np.array(
        [-4, -3, -2, -2, -1, -1, 0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12],
        dtype=float,
    ) / 100.0
    scen_idx = np.arange(1, 21)

    # --- Panel (a): 20 sorted loss scenarios bar chart ---
    ax = axes[0]
    bar_colors = [SLATE if i < 18 else (AMBER if i == 18 else CRIMSON) for i in range(20)]
    ax.bar(scen_idx, losses * 100, color=bar_colors, alpha=0.88, edgecolor="#212529", lw=0.7)
    ax.axhline(0.0, color="#7f8c8d", lw=0.9)
    ax.axhline(9.0, color=AMBER, lw=1.6, ls="--", label=r"$\mathrm{VaR}_{0.95} = 9\%$（第 19 大亏损）")
    ax.axhline(12.0, color=CRIMSON, lw=1.6, ls=":", label=r"$\mathrm{CVaR}_{0.95} = 12\%$（最差 $5\%$ 即第 20 情景）")

    ax.annotate(
        "最差 $5\\%$ 尾部 ($s=20$)\n亏损 $12\\%$，即 $\\mathrm{CVaR}_{0.95}=12\\%$",
        xy=(20, 12.0),
        xytext=(12.2, 10.6),
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.26", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 0.9},
    )
    ax.annotate(
        "$s=19$ 锚定\n$\\mathrm{VaR}_{0.95}=9\\%$",
        xy=(19, 9.0),
        xytext=(12.8, 7.2),
        fontsize=7.9,
        color=AMBER,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": AMBER, "lw": 1.1},
    )
    ax.set_xticks([1, 5, 10, 15, 18, 19, 20])
    ax.set_ylim(-5.2, 14.2)
    ax.set_title("(a) 20 个排序亏损情景与最差 5% 尾部")
    ax.set_xlabel("排序情景编号 $s$（从小到大）")
    ax.set_ylabel("情景亏损率 $L^{(s)}$（%）")
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.92, fontsize=7.8)

    # --- Panel (b): Rockafellar-Uryasev piecewise-linear F(eta) ---
    ax = axes[1]
    eta_grid = np.linspace(0.045, 0.14, 500)
    f_eta = eta_grid + np.sum(np.maximum(losses[:, None] - eta_grid[None, :], 0.0), axis=0) / (0.05 * 20.0)

    ax.plot(eta_grid * 100, f_eta * 100, color=NAVY, lw=2.4, label=r"$F(\eta)=\eta+\frac{1}{0.05\times 20}\sum_{s=1}^{20}\max(L^{(s)}-\eta,0)$")
    ax.axvspan(9.0, 12.0, color=TEAL, alpha=0.14, label=r"平底谷底 $\eta^*\in[9\%, 12\%]$，最小值 $=12\%$")
    ax.plot([9.0, 12.0], [12.0, 12.0], color=TEAL, lw=4.0, zorder=5)
    ax.scatter([9.0, 12.0], [12.0, 12.0], color=CRIMSON, s=55, zorder=6)

    slope_notes = [
        (5.55, 18.6, "斜率 $1-4=-3$", SLATE, "left"),
        (6.85, 15.6, "斜率 $-2$", SLATE, "center"),
        (8.05, 13.5, "斜率 $-1$", AMBER, "center"),
        (10.5, 12.55, "斜率 $=0$（谷底）", TEAL, "center"),
        (12.6, 13.7, "斜率 $=+1$", NAVY, "right"),
    ]
    for sx, sy, stxt, scol, sha in slope_notes:
        ax.text(
            sx,
            sy,
            stxt,
            ha=sha,
            fontsize=7.8,
            color=scol,
            fontweight="bold",
            bbox={"boxstyle": "round,pad=0.14", "fc": "white", "ec": "none", "alpha": 0.88},
        )

    ax.annotate(
        r"左端点 $\eta^* = \mathrm{VaR}_{0.95} = 9\%$" + "\n" + r"最低高度 $= \mathrm{CVaR}_{0.95} = 12\%$",
        xy=(9.0, 12.0),
        xytext=(5.8, 10.6),
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 0.9},
    )
    ax.set_xlim(4.5, 14.0)
    ax.set_ylim(9.8, 20.5)
    ax.set_title("(b) Rockafellar–Uryasev 分段斜率与平底谷底")
    ax.set_xlabel("阈值变量 $\\eta$（%）")
    ax.set_ylabel("目标函数 $F(\\eta)$（%）")
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.92, fontsize=7.6)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig16_ru_20scen_slopes.png", bbox_inches="tight")
    plt.close(fig)


def build_fig11_convex_lp_socp_basics() -> None:
    """Fig 11: (a) 2D feasible polygon, (b) L1 split & T-5 roll, (c) Myopic vs 2-period look-ahead."""
    fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.9))

    # --- Panel (a): 2D Hedging Feasible Polygon ---
    ax = axes[0]
    poly_pts = np.array([[-1.0, 0.0], [0.0, 0.0], [0.0, 1.0], [-1.0, 1.0]])
    ax.add_patch(patches.Polygon(poly_pts, closed=True, fc=TEAL, alpha=0.18, ec=NAVY, lw=2.0, label="纯防守与保证金可行域 ($\\leq 30\\%$)"))

    ax.scatter([-0.5], [0.5], color=CRIMSON, s=65, zorder=6, label="1 亿元实例点 $(-0.5, 0.5)$")
    ax.annotate(
        "1 亿元账户实例 $(-0.5, 0.5)$：\n期货保证金 $600$ 万 ($6\\%$)\n+ 期权权利金 $132$ 万 ($1.32\\%$)\n$= 7.32\\% \\leq 30\\%$（严格可行）",
        xy=(-0.5, 0.5),
        xytext=(-0.95, 0.14),
        fontsize=7.8,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "white", "ec": CRIMSON, "lw": 1.0},
    )
    ax.scatter([-1.0], [1.0], color=NAVY, s=45, zorder=5)
    ax.text(-0.96, 1.04, "极端角点 $(-1,1)$ 占 $14.64\\%$", fontsize=7.8, color=NAVY)
    ax.set_xlim(-1.12, 0.12)
    ax.set_ylim(-0.08, 1.15)
    ax.set_xlabel("期货对冲比例 $x^{\\mathrm{fut}} \\in [-1, 0]$")
    ax.set_ylabel("期权保护比例 $x^{\\mathrm{put}} \\in [0, 1]$")
    ax.set_title("(a) 二维仓位可行域与 30% 保证金上限")
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.9, fontsize=7.8)

    # --- Panel (b): L1 Turnover Split + T-5 Two-Period Roll Coupling ---
    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")

    ax.add_patch(patches.FancyBboxPatch((0.4, 4.7), 9.2, 2.5, boxstyle="round,pad=0.1", fc="#eaf2f8", ec=NAVY, lw=1.6))
    ax.text(5.0, 6.75, "1. $L_1$ 绝对值线性化拆解（引入非负变量 $u^+, u^- \\geq 0$）", ha="center", va="center", fontsize=8.4, fontweight="bold", color=NAVY)
    ax.text(
        5.0,
        5.55,
        "$x_t - x_{t-1}^{\\mathrm{eff}} = u_t^+ - u_t^-$\n换手成本：$\\sum c_k (u_{t,k}^+ + u_{t,k}^-) = \\sum c_k |\\Delta x_{t,k}|$",
        ha="center",
        va="center",
        fontsize=8.2,
        color="#212529",
        linespacing=1.45,
    )

    ax.add_patch(patches.FancyBboxPatch((0.4, 0.9), 9.2, 3.1, boxstyle="round,pad=0.1", fc="#fef5e7", ec=AMBER, lw=1.6))
    ax.text(5.0, 3.55, "2. $T-5$ 换月期两期展期耦合约束", ha="center", va="center", fontsize=8.4, fontweight="bold", color=AMBER)
    ax.add_patch(patches.FancyBboxPatch((0.8, 1.35), 3.4, 1.5, boxstyle="round,pad=0.08", fc="white", ec=CRIMSON, lw=1.3))
    ax.text(2.5, 2.1, "近月合约 ($t \\leq T-5$)\n$x^{(1)}$ 强制清零归位", ha="center", va="center", fontsize=8.0, color=CRIMSON, fontweight="bold")
    ax.add_patch(patches.FancyBboxPatch((5.8, 1.35), 3.4, 1.5, boxstyle="round,pad=0.08", fc="white", ec=TEAL, lw=1.3))
    ax.text(7.5, 2.1, "次月合约 ($t > T-5$)\n$x^{(2)}$ 平滑接续对冲", ha="center", va="center", fontsize=8.0, color=TEAL, fontweight="bold")
    ax.annotate("", xy=(5.7, 2.1), xytext=(4.3, 2.1), arrowprops={"arrowstyle": "->", "color": AMBER, "lw": 2.0})
    ax.set_title("(b) $L_1$ 绝对值拆解与 $T-5$ 展期耦合")

    # --- Panel (c): Myopic (5d) vs Two-period Look-ahead (5d + 10d roll) ---
    ax = axes[2]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")

    ax.text(0.4, 6.9, "单期短视策略（仅看近 5 日，忽略到期换月）", fontsize=8.7, fontweight="bold", color=SLATE)
    ax.add_patch(patches.FancyBboxPatch((0.5, 5.1), 3.6, 1.2, boxstyle="round,pad=0.08", fc="#f2f4f4", ec=SLATE, lw=1.5))
    ax.text(2.3, 5.7, "第 1 段：5 日 CVaR\n(权重 1.00)", ha="center", va="center", fontsize=8.1, color=SLATE, fontweight="bold")
    ax.add_patch(patches.FancyBboxPatch((5.2, 5.1), 4.2, 1.2, boxstyle="round,pad=0.08", fc="#fdf2f2", ec=CRIMSON, lw=1.4, ls="--"))
    ax.text(7.3, 5.7, "盲区：未预判 $T-5$ 换月冲击\n导致到期前集中大额换仓", ha="center", va="center", fontsize=7.9, color=CRIMSON)

    ax.text(0.4, 3.6, "两期前瞻滚动时域（$0.25\\,\\mathrm{CVaR}_5 + 0.75\\,\\mathrm{CVaR}_{10}$）", fontsize=8.7, fontweight="bold", color=NAVY)
    ax.add_patch(patches.FancyBboxPatch((0.5, 1.7), 3.2, 1.3, boxstyle="round,pad=0.08", fc="#eaf2f8", ec=NAVY, lw=1.8))
    ax.text(2.1, 2.35, "近端 5 日风险\n$0.25\\cdot\\mathrm{CVaR}_5$", ha="center", va="center", fontsize=8.1, color=NAVY, fontweight="bold")

    ax.add_patch(patches.FancyBboxPatch((4.2, 1.7), 1.4, 1.3, boxstyle="round,pad=0.08", fc="#fef5e7", ec=AMBER, lw=1.6))
    ax.text(4.9, 2.35, "$T-5$\n换月耦合", ha="center", va="center", fontsize=7.9, color=AMBER, fontweight="bold")

    ax.add_patch(patches.FancyBboxPatch((6.1, 1.7), 3.3, 1.3, boxstyle="round,pad=0.08", fc="#e8f8f5", ec=TEAL, lw=1.8))
    ax.text(7.75, 2.35, "远端 10 日风险\n$0.75\\cdot\\mathrm{CVaR}_{10}$", ha="center", va="center", fontsize=8.1, color=TEAL, fontweight="bold")

    ax.annotate("", xy=(4.15, 2.35), xytext=(3.75, 2.35), arrowprops={"arrowstyle": "->", "color": AMBER, "lw": 1.6})
    ax.annotate("", xy=(6.05, 2.35), xytext=(5.65, 2.35), arrowprops={"arrowstyle": "->", "color": TEAL, "lw": 1.6})
    ax.text(5.0, 0.7, "平滑分摊换月成本，兼顾短期波动与中期展期风险", ha="center", fontsize=8.1, color=NAVY, fontweight="bold")
    ax.set_title("(c) 单期 5 日短视 vs 两期前瞻滚动时域")

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig11_convex_lp_socp_basics.png", bbox_inches="tight")
    plt.close(fig)


def build_fig12_ru_cvar_and_wasserstein() -> None:
    """Fig 12: (a) Wasserstein-1 earth mover, (b) Static friction |x|, (c) 3D ice-cream SOCP cone."""
    fig = plt.figure(figsize=(15.5, 5.0))

    # --- Panel (a): Wasserstein-1 "Earth Mover" Optimal Transport ---
    ax1 = fig.add_subplot(1, 3, 1)
    x_emp = np.array([-3.0, -1.5, 0.0, 1.5, 3.0])
    w_emp = np.array([0.12, 0.22, 0.32, 0.22, 0.12])
    x_worst = x_emp + 0.85

    ax1.bar(x_emp - 0.18, w_emp, width=0.34, color=NAVY, alpha=0.80, label="经验分布 $\\hat{\\mathbb{P}}_N$（原始沙堆）")
    ax1.bar(x_worst + 0.18, w_emp, width=0.34, color=CRIMSON, alpha=0.65, label="最坏分布 $\\mathbb{Q}$（搬运后沙堆）")
    for xe, xw, we in zip(x_emp, x_worst, w_emp, strict=True):
        ax1.annotate(
            "",
            xy=(xw + 0.18, we + 0.015),
            xytext=(xe - 0.18, we + 0.015),
            arrowprops={"arrowstyle": "->", "color": AMBER, "lw": 1.5},
        )
    ax1.text(
        0.5,
        0.382,
        "总搬运功 $W_1(\\mathbb{Q}, \\hat{\\mathbb{P}}_N) = \\sum p_{ij}\\|\\xi_i - \\xi'_j\\| \\leq \\rho$",
        ha="center",
        fontsize=8.1,
        color=AMBER,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.3", "fc": "#fef5e7", "ec": AMBER, "lw": 1.0},
    )
    ax1.set_title("(a) Wasserstein-1 “推土机”最优传输球")
    ax1.set_xlabel("损失情景位置 $\\xi$")
    ax1.set_ylabel("概率质量 $p_i$")
    ax1.set_ylim(0, 0.51)
    ax1.legend(loc="upper center", ncol=2, frameon=True, facecolor="white", framealpha=0.9, fontsize=7.5)

    # --- Panel (b): Smooth parabola vs Sharp corner static friction ---
    ax2 = fig.add_subplot(1, 3, 2)
    x_c = np.linspace(-1.0, 1.0, 300)
    rho_fric = 0.6
    y_quad = x_c**2
    y_abs = rho_fric * np.abs(x_c)

    ax2.plot(x_c, y_quad, color=SLATE, lw=2.0, ls="--", label=r"光滑抛物线 $y=x^2$（原点导数为 0，微拉即滑）")
    ax2.plot(x_c, y_abs, color=CRIMSON, lw=2.4, label=rf"尖角绝对值 $y=\rho|x|$ ($\rho={rho_fric}$)")
    ax2.scatter([0.0], [0.0], color=CRIMSON, s=55, zorder=6)
    ax2.annotate(
        "次微分静摩擦区间 $[-\\rho, +\\rho]$\n当 $|g + u| \\leq \\rho$ 时不调仓区间锁死 $x^*=0$",
        xy=(0.0, 0.0),
        xytext=(0.0, 0.62),
        ha="center",
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.3", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 1.0},
    )
    ax2.set_title("(b) 光滑二次惩罚 vs 尖角静摩擦不调仓区间")
    ax2.set_xlabel("交易调仓量 $\\Delta x$")
    ax2.set_ylabel("惩罚成本")
    ax2.set_ylim(-0.05, 1.08)
    ax2.legend(loc="upper center", frameon=True, facecolor="white", framealpha=0.9, fontsize=7.7)

    # --- Panel (c): 3D Ice-cream Second-Order Cone ---
    ax3 = fig.add_subplot(1, 3, 3, projection="3d")
    theta = np.linspace(0, 2 * np.pi, 60)
    t_vals = np.linspace(0, 1.0, 25)
    TH, TT = np.meshgrid(theta, t_vals)
    X1 = TT * np.cos(TH)
    X2 = TT * np.sin(TH)
    ax3.plot_surface(X1, X2, TT, cmap="GnBu", alpha=0.65, edgecolor="none")
    ax3.plot_wireframe(X1, X2, TT, rstride=6, cstride=8, color=NAVY, alpha=0.35, lw=0.7)
    ax3.set_title("(c) 三维二阶锥 (SOCP) 冰淇淋蛋筒\n$\\sqrt{x_1^2 + x_2^2} \\leq t$")
    ax3.set_xlabel("$x_1$")
    ax3.set_ylabel("$x_2$")
    ax3.set_zlabel("$t$")
    ax3.set_xticks([-1.0, -0.5, 0.0, 0.5, 1.0])
    ax3.set_yticks([-1.0, -0.5, 0.0, 0.5, 1.0])
    ax3.set_zticks([0.0, 0.5, 1.0])
    ax3.view_init(elev=22, azim=35)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig12_ru_cvar_and_wasserstein.png", bbox_inches="tight")
    plt.close(fig)


def build_fig17_hysteresis_6day() -> None:
    """Fig 17: (a) Thermostat dual-threshold vs single-threshold chatter, (b) 6-day asymmetric hysteresis trajectory."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): Thermostat Dual-Threshold vs Single-Threshold Chatter ---
    ax = axes[0]
    t_h = np.linspace(0, 24, 180)
    temp = 24.0 + 2.2 * np.sin(t_h * 0.42) + 0.55 * np.sin(t_h * 2.5)

    # Single threshold at 24.0
    sw_single = (temp >= 24.0).astype(float)
    # Dual threshold: turn ON >= 25.5, turn OFF <= 22.5
    sw_dual = np.zeros_like(temp)
    state = 0.0
    for i, val in enumerate(temp):
        if state == 0.0 and val >= 25.5:
            state = 1.0
        elif state == 1.0 and val <= 22.5:
            state = 0.0
        sw_dual[i] = state

    ax.axhspan(22.5, 25.5, color=TEAL, alpha=0.12, label="滞回维持不动带 $[22.5^\\circ\\mathrm{C}, 25.5^\\circ\\mathrm{C}]$")
    ax.axhline(25.5, color=CRIMSON, lw=1.2, ls="--", label="开机上限 $25.5^\\circ\\mathrm{C}$ / 关机下限 $22.5^\\circ\\mathrm{C}$")
    ax.axhline(22.5, color=TEAL, lw=1.2, ls="--")
    ax.axhline(24.0, color=SLATE, lw=1.0, ls=":", label="单阈值基准 $24.0^\\circ\\mathrm{C}$")
    ax.plot(t_h, temp, color=NAVY, lw=2.0, label="室温波动信号")

    # Show switch states at bottom band (mapped to y in [19.8, 21.0])
    ax.step(t_h, 19.6 + 0.9 * sw_single, where="post", color=AMBER, lw=1.5, label="单阈值开关（高频抖动）")
    ax.step(t_h, 18.2 + 0.9 * sw_dual, where="post", color=TEAL, lw=2.1, label="滞回双阈值开关（平稳运行）")

    ax.text(1.0, 20.65, "单阈值：频繁启停", fontsize=7.6, color=AMBER, fontweight="bold")
    ax.text(1.0, 19.25, "滞回双阈值：平稳少切换", fontsize=7.6, color=TEAL, fontweight="bold")
    ax.set_xlim(0, 24)
    ax.set_ylim(17.8, 30.8)
    ax.set_title("(a) 恒温器双阈值防频繁启停示意图")
    ax.set_xlabel("时间 $t$（小时）")
    ax.set_ylabel("温度信号 / 开关状态")
    ax.legend(loc="upper right", frameon=True, facecolor="white", framealpha=0.92, fontsize=7.3)

    # --- Panel (b): 6-day Asymmetric Hysteresis Dynamic Trajectory ---
    ax = axes[1]
    days = np.array([1, 2, 3, 4, 5, 6])
    raw_sig = np.array([10, 22, 28, 20, 6, 2])
    exec_pos = np.array([0, 22, 28, 28, 6, 0])

    ax.plot(days, raw_sig, color=SLATE, lw=1.8, ls="--", marker="o", ms=5, label="原始目标信号 $|x^{\\mathrm{raw}}|$")
    ax.step(days, exec_pos, where="mid", color=NAVY, lw=2.5, label="实际执行仓位 $|x^{\\mathrm{exec}}|$")
    ax.scatter(days, exec_pos, color=CRIMSON, s=48, zorder=6)
    ax.axhline(15, color=TEAL, lw=1.2, ls=":", label="严进门槛 15%")
    ax.axhline(3, color=AMBER, lw=1.2, ls=":", label="净退门槛 3%")

    day_notes = [
        (1, 0, "D1: 10%<15%\n维持不动(0%)", (1.18, 5.2), True),
        (2, 22, "D2: 22%>=15%\n严进开仓 22%", (1.58, 25.5), False),
        (3, 28, "D3: +6%>=3%\n快加至 28%", (2.90, 30.0), False),
        (4, 28, "D4: -8%<20%\n慢减维持 28%", (4.45, 30.0), False),
        (5, 6, "D5: -22%>=20%\n慢减至 6%", (4.65, 11.2), True),
        (6, 0, "D6: 2%<=3%\n净退清零 0%", (5.45, -3.5), True),
    ]
    for d, y, txt, (tx, ty), use_arrow in day_notes:
        ax.annotate(
            txt,
            xy=(d, y),
            xytext=(tx, ty),
            ha="center",
            va="bottom",
            fontsize=7.3,
            color="#212529",
            bbox={"boxstyle": "round,pad=0.16", "fc": "white", "ec": "none", "alpha": 0.88},
            arrowprops={"arrowstyle": "->", "color": SLATE, "lw": 0.9} if use_arrow else None,
        )

    ax.set_xticks(days)
    ax.set_xticklabels([f"第{d}天" for d in days])
    ax.set_xlim(0.45, 6.55)
    ax.set_ylim(-4.8, 39.5)
    ax.set_ylabel("绝对仓位比例（%）")
    ax.set_title("(b) 非对称滞回带连续 6 日动态轨迹（严进/快加/慢减/净退）")
    ax.legend(loc="upper center", ncol=2, frameon=True, facecolor="white", framealpha=0.92, fontsize=7.5)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig17_hysteresis_6day.png", bbox_inches="tight")
    plt.close(fig)


def build_fig13_hysteresis_and_vss_intuition() -> None:
    """Fig 13: (a) Two-scenario umbrella decision risk bars, (b) Birge-Louveaux WS<=RP<=EEV decomposition."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): Two-scenario umbrella decision comparison ---
    ax = axes[0]
    labels_a = ["全知先知\n(WS)", "两期随机规划\n(RP)", "均值方案\n(EEV)"]
    vals_a = [0.00, 1.82, 10.00]
    cols_a = [TEAL, NAVY, CRIMSON]
    x_a = np.arange(len(labels_a))
    bars_a = ax.bar(x_a, vals_a, width=0.50, color=cols_a, alpha=0.88, edgecolor="#212529", lw=0.9)

    for bar, v in zip(bars_a, vals_a, strict=True):
        ax.text(bar.get_x() + bar.get_width() / 2.0, v + 0.25, f"{v:.2f}%", ha="center", va="bottom", fontsize=9.2, fontweight="bold")

    ax.annotate(
        "均值误判不带伞\n遭遇暴雨损失 10.00%",
        xy=(2, 10.00),
        xytext=(1.15, 8.2),
        ha="center",
        fontsize=8.0,
        color=CRIMSON,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": CRIMSON, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "#fdf2f2", "ec": CRIMSON, "lw": 0.9},
    )
    ax.annotate(
        "随机规划权衡双情景\n随身备伞降至 1.82%",
        xy=(1, 2.45),
        xytext=(0.55, 5.1),
        ha="center",
        fontsize=8.0,
        color=NAVY,
        fontweight="bold",
        arrowprops={"arrowstyle": "->", "color": NAVY, "lw": 1.2},
        bbox={"boxstyle": "round,pad=0.28", "fc": "#eaf2f8", "ec": NAVY, "lw": 0.9},
    )
    ax.set_xticks(x_a)
    ax.set_xticklabels(labels_a, fontsize=9.0)
    ax.set_ylim(0, 11.8)
    ax.set_ylabel("预期风险目标（%）")
    ax.set_title("(a) 双情景“带伞决策”风险对比（WS / RP / EEV）")

    # --- Panel (b): Birge-Louveaux Staircase & EVPI / VSS Decomposition ---
    ax = axes[1]
    x_b = np.array([0, 1, 2])
    vals_b = np.array([0.00, 1.82, 10.00])
    ax.step(x_b, vals_b, where="mid", color=NAVY, lw=2.4)
    ax.scatter(x_b, vals_b, color=cols_a, s=80, zorder=6)

    # EVPI bracket (RP - WS = 1.82%)
    ax.annotate("", xy=(0.5, 1.82), xytext=(0.5, 0.00), arrowprops={"arrowstyle": "<->", "color": AMBER, "lw": 1.8})
    ax.text(0.54, 0.91, "EVPI $= \\mathrm{RP}-\\mathrm{WS} = 1.82\\%$\n(完美信息期望价值)", va="center", fontsize=8.0, color=AMBER, fontweight="bold")

    # VSS bracket (EEV - RP = 8.18%)
    ax.annotate("", xy=(1.5, 10.00), xytext=(1.5, 1.82), arrowprops={"arrowstyle": "<->", "color": PURPLE, "lw": 1.8})
    ax.text(1.46, 5.91, "VSS $= \\mathrm{EEV}-\\mathrm{RP} = 8.18\\%$\n(随机规划真实价值)", ha="right", va="center", fontsize=8.0, color=PURPLE, fontweight="bold")

    ax.text(
        1.0,
        10.7,
        "全样本 1,995 个交易日严格 0 次违约：$\\mathrm{WS}_t \\leq \\mathrm{RP}_t \\leq \\mathrm{EEV}_t$",
        ha="center",
        fontsize=8.2,
        color=TEAL,
        fontweight="bold",
        bbox={"boxstyle": "round,pad=0.28", "fc": "#e8f8f5", "ec": TEAL, "lw": 0.9},
    )
    ax.set_xticks(x_b)
    ax.set_xticklabels(["WS (0.00%)", "RP (1.82%)", "EEV (10.00%)"], fontsize=9.0)
    ax.set_xlim(-0.35, 2.35)
    ax.set_ylim(-0.6, 11.8)
    ax.set_ylabel("目标值（%）")
    ax.set_title(r"(b) Birge–Louveaux 阶梯不等式与 EVPI / VSS 分解")

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig13_hysteresis_and_vss_intuition.png", bbox_inches="tight")
    plt.close(fig)


def build_fig18_hwm_maxdd_scaling() -> None:
    """Fig 18: (a) Compounding NAV vs HWM & MaxDD, (b) Drawdown recovery asymmetry & annualization scaling."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): NAV vs HWM & MaxDD ---
    ax = axes[0]
    t = np.arange(0, 101)
    rng = np.random.default_rng(7)
    rets = rng.normal(0.0008, 0.009, len(t))
    rets[35:48] = -0.013
    rets[48:65] = 0.008
    nav = np.cumprod(1.0 + rets)
    hwm = np.maximum.accumulate(nav)
    dd = (hwm - nav) / hwm
    idx_dd = int(np.argmax(dd))
    max_dd = float(dd[idx_dd])

    ax.plot(t, nav, color=NAVY, lw=2.2, label="复利净值曲线 $\\mathrm{NAV}_t$")
    ax.step(t, hwm, where="post", color=TEAL, lw=1.8, ls="--", label="历史最高水位线 $\\mathrm{HWM}_t$")
    ax.fill_between(t, nav, hwm, color=CRIMSON, alpha=0.14, label="回撤区间")
    ax.annotate("", xy=(idx_dd, nav[idx_dd]), xytext=(idx_dd, hwm[idx_dd]),
                arrowprops={"arrowstyle": "<->", "color": CRIMSON, "lw": 2.0})
    ax.text(
        idx_dd + 2.5,
        0.5 * (nav[idx_dd] + hwm[idx_dd]) + 0.015,
        f"最大回撤\n$\\mathrm{{MaxDD}}={max_dd*100:.1f}\\%$",
        color=CRIMSON,
        fontsize=8.3,
        fontweight="bold",
        ha="left",
        va="center",
        bbox={"boxstyle": "round,pad=0.22", "fc": "white", "ec": CRIMSON, "alpha": 0.92, "lw": 0.8},
    )
    ax.set_title("(a) 复利净值、高水位线 HWM 与最大回撤")
    ax.set_xlabel("交易日 $t$")
    ax.set_ylabel("单位净值")
    ax.legend(loc="lower right", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    # --- Panel (b): Drawdown Recovery Asymmetry + Annualization Scaling ---
    ax = axes[1]
    dd_grid = np.linspace(0.0, 0.72, 300)
    rec_gain = dd_grid / (1.0 - dd_grid)

    ax.plot(dd_grid * 100, rec_gain * 100, color=CRIMSON, lw=2.4, label=r"回本所需涨幅 $\frac{d}{1-d}$")
    ax.plot(dd_grid * 100, dd_grid * 100, color=SLATE, lw=1.4, ls="--", label="对称线性参考线 ($y=d$)")

    for d_pt, col, (dx, dy) in [(0.20, TEAL, (-7, 36)), (0.50, CRIMSON, (-14, 38))]:
        g_pt = d_pt / (1.0 - d_pt)
        ax.scatter([d_pt * 100], [g_pt * 100], color=col, s=55, zorder=6)
        ax.annotate(
            f"跌 $-{int(d_pt*100)}\\%$ 需涨 $+{g_pt*100:.0f}\\%$ 回本",
            xy=(d_pt * 100, g_pt * 100),
            xytext=(d_pt * 100 + dx, g_pt * 100 + dy),
            fontsize=8.0,
            color=col,
            fontweight="bold",
            arrowprops={"arrowstyle": "->", "color": col, "lw": 1.1},
        )

    ax.text(
        26,
        198,
        "年化尺度法则（独立同分布近似）：\n"
        r"$\bullet$ 年化收益：$\mu_{\mathrm{ann}} \approx \bar{r}\times 252$（线性累加）" + "\n"
        r"$\bullet$ 年化波动率：$\sigma_{\mathrm{ann}} = \sigma_{\mathrm{daily}}\times \sqrt{252}$（方差累加）",
        ha="left",
        va="center",
        fontsize=7.9,
        color=NAVY,
        bbox={"boxstyle": "round,pad=0.32", "fc": LIGHT_BG, "ec": NAVY, "lw": 0.9},
    )
    ax.set_xlim(0, 75)
    ax.set_ylim(0, 265)
    ax.set_title(r"(b) 回撤修复不对称性与年化尺度 ($\times 252$ vs $\times \sqrt{252}$)")
    ax.set_xlabel("净值回撤幅度 $d$（%）")
    ax.set_ylabel("回本所需涨幅（%）")
    ax.legend(loc="lower right", frameon=True, facecolor="white", framealpha=0.92, fontsize=8.0)

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig18_hwm_maxdd_scaling.png", bbox_inches="tight")
    plt.close(fig)


def build_fig14_hwm_qlike_pbo_intuition() -> None:
    """Fig 14: (a) QLIKE asymmetric penalty, (b) CSCV-PBO combinatorial schematic."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))

    # --- Panel (a): QLIKE Asymmetric Penalty Curve ---
    ax = axes[0]
    r_grid = np.linspace(0.25, 4.3, 400)
    qlike = r_grid - np.log(r_grid) - 1.0
    ax.plot(r_grid, qlike, color=NAVY, lw=2.4, label=r"$\mathrm{QLIKE}(r) = r - \ln r - 1$")

    pts = [
        (0.667, "高估 50% ($r=0.667$)\n$f=0.072$（惩罚温和）", TEAL, (0.82, 0.55)),
        (1.0, "完美预测 ($r=1$)\n$f=0$", NAVY, (1.05, 0.25)),
        (2.0, "低估 50% ($r=2$)\n$f=0.307$（4.3 倍惩罚!）", AMBER, (2.30, 0.34)),
        (4.0, "暴跌严重低估 ($r=4$)\n$f=1.614$（悬崖爆炸）", CRIMSON, (2.55, 1.48)),
    ]
    for rv, lbl, col, (tx, ty) in pts:
        fv = rv - np.log(rv) - 1.0
        ax.scatter([rv], [fv], color=col, s=55, zorder=6)
        ax.annotate(
            lbl,
            xy=(rv, fv),
            xytext=(tx, ty),
            fontsize=7.9,
            color=col,
            fontweight="bold",
            bbox={"boxstyle": "round,pad=0.20", "fc": "white", "ec": col if rv == 0.667 else "none", "alpha": 0.90, "lw": 0.8},
            arrowprops={"arrowstyle": "->", "color": col, "lw": 1.1},
        )

    ax.set_title("(a) QLIKE 非对称悬崖曲线 ($r = \\mathrm{RV}^2 / \\hat{\\sigma}^2$)")
    ax.set_xlabel("真实/预测方差比 $r = \\mathrm{RV}^2 / \\hat{\\sigma}^2$")
    ax.set_ylabel("QLIKE 损失 $f(r)$")
    ax.set_ylim(-0.08, 1.85)
    ax.legend(loc="upper left", frameon=True, facecolor="white", framealpha=0.9, fontsize=8.0)

    # --- Panel (b): CSCV-PBO Combinatorial Block-Splitting ---
    ax = axes[1]
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")

    ax.text(5.0, 7.25, "1. 将全样本切分为 $N$ 个等长连续时间块 ($B_1 \\dots B_N$)", ha="center", fontsize=8.5, fontweight="bold", color=NAVY)
    for k in range(6):
        x0 = 0.7 + k * 1.45
        fc = "#eaf2f8" if k in (0, 2, 4) else "#fef5e7"
        ec = NAVY if k in (0, 2, 4) else AMBER
        role = "IS" if k in (0, 2, 4) else "OOS"
        ax.add_patch(patches.Rectangle((x0, 5.7), 1.3, 1.0, fc=fc, ec=ec, lw=1.5))
        ax.text(x0 + 0.65, 6.2, f"$B_{k+1}$\n({role})", ha="center", va="center", fontsize=8.0, fontweight="bold", color=ec)

    ax.text(5.0, 4.95, "2. 枚举对称组合 $\\binom{N}{N/2}$ 次 IS/OOS 划分（含 Purge & Embargo）", ha="center", fontsize=8.3, color=SLATE, fontweight="bold")
    ax.annotate("", xy=(5.0, 4.15), xytext=(5.0, 4.65), arrowprops={"arrowstyle": "->", "color": SLATE, "lw": 1.6})

    ax.add_patch(patches.FancyBboxPatch((0.8, 2.3), 8.4, 1.75, boxstyle="round,pad=0.1", fc=LIGHT_BG, ec=PURPLE, lw=1.6))
    ax.text(
        5.0,
        3.18,
        "3. 检验每组划分中「样本内排名第 1 的策略 ($\\mathrm{IS}\\#1$)」\n在对应样本外 (OOS) 的排名是否落入后 50%（中位数以下）",
        ha="center",
        va="center",
        fontsize=8.3,
        color="#212529",
        linespacing=1.45,
    )

    ax.add_patch(patches.FancyBboxPatch((1.3, 0.55), 7.4, 1.15, boxstyle="round,pad=0.08", fc="#fdf2f2", ec=CRIMSON, lw=1.5))
    ax.text(
        5.0,
        1.12,
        "过拟合概率 $\\mathrm{PBO} = \\mathbb{P}(\\mathrm{Rank}_{\\mathrm{OOS}}(\\mathrm{IS}\\#1) < 50\\%)$\n目标：$\\mathrm{PBO} < 0.50$（越低越稳健，拒绝“样本内最优策略”）",
        ha="center",
        va="center",
        fontsize=8.2,
        color=CRIMSON,
        fontweight="bold",
        linespacing=1.4,
    )
    ax.set_title("(b) CSCV-PBO 组合对称交叉验证防过拟合")

    fig.tight_layout(pad=1.3)
    fig.savefig(FIG_DIR / "sg_fig14_hwm_qlike_pbo_intuition.png", bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    build_fig1_lognormal_ito()
    build_fig2_bs_payoff_greeks()
    build_fig3_overlap_and_fhs()
    build_fig4_risk_measures_cvar()
    build_fig5_dro_deadzone()
    build_fig6_daily_mtm_and_roll()
    build_fig7_compounding_short_basis()
    build_fig8_prob_expectation_calculus()
    build_fig9_cov_student_t_garch()
    build_fig10_lora_and_causal_split()
    build_fig11_convex_lp_socp_basics()
    build_fig12_ru_cvar_and_wasserstein()
    build_fig13_hysteresis_and_vss_intuition()
    build_fig14_hwm_qlike_pbo_intuition()
    build_fig15_paired_fhs_and_iv_scale()
    build_fig16_ru_20scen_slopes()
    build_fig17_hysteresis_6day()
    build_fig18_hwm_maxdd_scaling()
    print(f"Generated 18 figures in {FIG_DIR}")


if __name__ == "__main__":
    main()
