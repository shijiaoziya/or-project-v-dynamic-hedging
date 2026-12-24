"""Generate 6 publication-grade 300 DPI mathematical principle figures for docs/study_guide.md."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import patches
from scipy.special import ndtr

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


def main() -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    build_fig1_lognormal_ito()
    build_fig2_bs_payoff_greeks()
    build_fig3_overlap_and_fhs()
    build_fig4_risk_measures_cvar()
    build_fig5_dro_deadzone()
    build_fig6_daily_mtm_and_roll()
    print(f"Generated 6 figures in {FIG_DIR}")


if __name__ == "__main__":
    main()
