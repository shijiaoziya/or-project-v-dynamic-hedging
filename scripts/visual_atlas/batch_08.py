"""Batch 08 (atlas_077 - atlas_088): Ch 3.3 DRO, Ch 3.4 SOCP & Hysteresis, Ch 3.5 VSS.

Generates 12 crisp single-concept 1x1 PNG figures into `docs/figures/`.
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch

from scripts.visual_atlas.tv_engine import (
    BG_3B1B,
    BLUE,
    DOWN,
    GOLD,
    GRID_3B1B,
    MUTED,
    MUTED_3B1B,
    PANEL,
    PURPLE,
    TEXT,
    TEXT_3B1B,
    UP,
    configure_matplotlib,
    load_champion_daily,
    save_fig,
    setup_3b1b_canvas,
    setup_tv_canvas,
)


def _norm_pdf(x: np.ndarray, mu: float, sigma: float) -> np.ndarray:
    return np.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * np.sqrt(2.0 * np.pi))


# ---------------------------------------------------------------------------
# 1. atlas_077_wasserstein_earth_mover.png
# ---------------------------------------------------------------------------
def build_atlas_077() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(9.5, 5.4),
        title="Wasserstein-1 推土机距离",
        subtitle="总搬运功 $\\Sigma m \\cdot d \\leq \\rho$",
    )
    fig.subplots_adjust(top=0.81, bottom=0.14, left=0.07, right=0.96)

    x = np.linspace(-4.2, 3.8, 500)
    p_hat = 0.65 * _norm_pdf(x, 0.3, 0.85) + 0.35 * _norm_pdf(x, -1.0, 0.65)
    q_worst = 0.55 * _norm_pdf(x, -0.5, 0.85) + 0.45 * _norm_pdf(x, -2.1, 0.72)

    ax.fill_between(x, 0, p_hat, color=BLUE, alpha=0.28)
    ax.plot(x, p_hat, color=BLUE, lw=2.5, label="历史分布 $\\hat{P}$")

    ax.fill_between(x, 0, q_worst, color=UP, alpha=0.24)
    ax.plot(x, q_worst, color=UP, lw=2.5, ls="--", label="最坏分布 $Q$")

    # Earth-mover transport arrows from P_hat to Q
    arrow_pairs = [
        (0.65, 0.31, -0.25, 0.31, 0.25),
        (-0.20, 0.24, -1.25, 0.24, 0.22),
        (-1.10, 0.16, -2.25, 0.16, 0.20),
    ]
    for x1, y1, x2, y2, rad in arrow_pairs:
        arr = FancyArrowPatch(
            (x1, y1),
            (x2, y2),
            connectionstyle=f"arc3,rad={rad}",
            arrowstyle="-|>,head_length=7,head_width=4",
            color=GOLD,
            lw=2.0,
        )
        ax.add_patch(arr)

    ax.text(-0.75, 0.38, "搬运距离 $d$", color=GOLD, fontsize=10.5, fontweight="bold", ha="center")
    ax.text(0.85, 0.33, "$\\hat{P}$ (历史)", color=BLUE, fontsize=10.5, fontweight="bold", ha="left")
    ax.text(-2.75, 0.26, "$Q$ (最坏)", color=UP, fontsize=10.5, fontweight="bold", ha="right")

    badge = FancyBboxPatch(
        (1.45, 0.31),
        2.05,
        0.095,
        boxstyle="round,pad=0.02,rounding_size=0.03",
        facecolor="#162032",
        edgecolor=GOLD,
        lw=1.4,
    )
    ax.add_patch(badge)
    ax.text(2.475, 0.357, "$W_1(\\hat{P}, Q) \\leq \\rho$", color=TEXT_3B1B, fontsize=11, fontweight="bold", ha="center", va="center")

    ax.set_xlim(-4.2, 3.8)
    ax.set_ylim(0, 0.44)
    ax.set_xlabel("收益率 r", fontsize=10)
    ax.set_ylabel("密度", fontsize=10)
    ax.set_yticks([])
    return save_fig(fig, "atlas_077_wasserstein_earth_mover.png")


# ---------------------------------------------------------------------------
# 2. atlas_078_adversary_ball_cauchy_schwarz.png
# ---------------------------------------------------------------------------
def build_atlas_078() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(8.4, 6.2),
        title="半径 ρ 扰动圆盘 · 最坏对手",
        subtitle="Cauchy–Schwarz 等号成立: $-x^T \\delta^* = \\rho \\|x\\|_2$",
    )
    fig.subplots_adjust(top=0.82, bottom=0.10, left=0.08, right=0.95)

    rho = 1.0
    disk = Circle((0, 0), rho, facecolor=BLUE, alpha=0.14, edgecolor=BLUE, lw=2.0, ls="--")
    ax.add_patch(disk)
    ax.scatter([0], [0], color=TEXT_3B1B, s=45, zorder=6)

    # Holding vector x (upper-right)
    ang = np.deg2rad(35)
    ux, uy = np.cos(ang), np.sin(ang)
    ax.add_patch(FancyArrowPatch((0, 0), (1.55 * ux, 1.55 * uy), arrowstyle="-|>", mutation_scale=20, color=BLUE, lw=3.0))
    ax.text(1.58 * ux + 0.06, 1.58 * uy, "持仓 x", color=BLUE, fontsize=11.5, fontweight="bold", va="center")

    # Worst adversary delta* = -rho * x / ||x||
    ax.add_patch(FancyArrowPatch((0, 0), (-rho * ux, -rho * uy), arrowstyle="-|>", mutation_scale=20, color=UP, lw=3.2))
    ax.scatter([-rho * ux], [-rho * uy], color=UP, s=65, zorder=7)
    ax.text(-rho * ux - 0.12, -rho * uy - 0.14, "最坏 δ*", color=UP, fontsize=11.5, fontweight="bold", ha="right")

    # Suboptimal perturbation delta'
    ang_alt = np.deg2rad(-155)
    ax.add_patch(FancyArrowPatch((0, 0), (rho * np.cos(ang_alt), rho * np.sin(ang_alt)), arrowstyle="-|>", mutation_scale=15, color=MUTED_3B1B, lw=1.6, ls=":"))
    ax.text(rho * np.cos(ang_alt) - 0.08, rho * np.sin(ang_alt) + 0.10, "一般 δ", color=MUTED_3B1B, fontsize=9.5, ha="right")

    # Collinear axis line
    t_line = np.linspace(-1.35, 1.35, 2)
    ax.plot(t_line * ux, t_line * uy, color=GOLD, lw=1.0, ls=":", alpha=0.6)

    # Radius label
    ax.add_patch(FancyArrowPatch((0, 0), (0, rho), arrowstyle="<->", mutation_scale=14, color=GOLD, lw=1.6))
    ax.text(0.06, 0.55, "r = ρ", color=GOLD, fontsize=10.5, fontweight="bold")

    ax.set_aspect("equal", adjustable="box")
    ax.set_xlim(-1.65, 1.85)
    ax.set_ylim(-1.25, 1.25)
    ax.set_xticks([])
    ax.set_yticks([])
    return save_fig(fig, "atlas_078_adversary_ball_cauchy_schwarz.png")


# ---------------------------------------------------------------------------
# 3. atlas_079_parabola_vs_v_friction.png
# ---------------------------------------------------------------------------
def build_atlas_079() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(9.5, 5.4),
        title="光滑惩罚 y=x² vs 尖底静摩擦 y=ρ|x|",
        subtitle="光滑零点一吹就滑 · 尖底零点死死锁住",
    )
    fig.subplots_adjust(top=0.81, bottom=0.14, left=0.09, right=0.96)

    x = np.linspace(-1.15, 1.15, 400)
    rho = 0.85
    y_para = x ** 2
    y_vee = rho * np.abs(x)

    ax.plot(x, y_para, color=GOLD, lw=2.3, ls="--", label="y = x² (光滑)")
    ax.plot(x, y_vee, color=DOWN, lw=3.0, label="y = ρ|x| (尖底)")

    # Ball on V cusp (locked)
    ax.scatter([0], [0], color=DOWN, s=110, zorder=7, edgecolors="#ffffff", linewidth=1.2)
    ax.text(0.0, 0.18, "锁死 x=0", color=DOWN, fontsize=10.5, fontweight="bold", ha="center")

    # Sliding ball on parabola
    xs = 0.42
    ax.scatter([xs], [xs ** 2], color=UP, s=95, zorder=7, edgecolors="#ffffff", linewidth=1.0)
    arr = FancyArrowPatch(
        (0.06, 0.03),
        (xs - 0.04, xs ** 2 - 0.01),
        connectionstyle="arc3,rad=-0.18",
        arrowstyle="-|>",
        mutation_scale=16,
        color=UP,
        lw=2.0,
    )
    ax.add_patch(arr)
    ax.text(xs + 0.06, xs ** 2 - 0.02, "微风即滑", color=UP, fontsize=10.5, fontweight="bold")

    # Slope tags
    ax.text(-0.82, rho * 0.82 + 0.12, "斜率 -ρ", color=DOWN, fontsize=9.5, fontweight="bold", ha="center")
    ax.text(0.82, rho * 0.82 + 0.12, "斜率 +ρ", color=DOWN, fontsize=9.5, fontweight="bold", ha="center")

    ax.legend(loc="upper center", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    ax.set_xlim(-1.15, 1.15)
    ax.set_ylim(-0.08, 1.32)
    ax.set_xlabel("仓位 x", fontsize=10)
    ax.set_ylabel("惩罚成本 y", fontsize=10)
    return save_fig(fig, "atlas_079_parabola_vs_v_friction.png")


# ---------------------------------------------------------------------------
# 4. atlas_080_kkt_2d_friction_disk.png
# ---------------------------------------------------------------------------
def build_atlas_080() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(8.4, 6.2),
        title="二维 KKT 静摩擦圆盘 (r = 0.05)",
        subtitle="圆内拉扯力不足 → 锁零 · 冲破圆盘 → 开仓",
    )
    fig.subplots_adjust(top=0.82, bottom=0.10, left=0.08, right=0.95)

    r_disk = 0.05
    disk = Circle((0, 0), r_disk, facecolor=GOLD, alpha=0.14, edgecolor=GOLD, lw=2.3, ls="-")
    ax.add_patch(disk)
    ax.scatter([0], [0], color=TEXT_3B1B, s=55, zorder=7)
    ax.text(0.003, -0.007, "x=0", color=TEXT_3B1B, fontsize=9.5, fontweight="bold")

    # Calm day vector: 0.0180 < 0.05
    ang_calm = np.deg2rad(145)
    c_len = 0.0180
    cx, cy = c_len * np.cos(ang_calm), c_len * np.sin(ang_calm)
    ax.add_patch(FancyArrowPatch((0, 0), (cx, cy), arrowstyle="-|>", mutation_scale=16, color=DOWN, lw=2.8))
    ax.scatter([cx], [cy], color=DOWN, s=55, zorder=7)
    ax.text(cx - 0.004, cy + 0.008, "平静日 0.0180\n(稳锁圆内)", color=DOWN, fontsize=10, fontweight="bold", ha="center")

    # Crisis day vector: 0.0720 > 0.05
    ang_crisis = np.deg2rad(28)
    k_len = 0.0720
    kx, ky = k_len * np.cos(ang_crisis), k_len * np.sin(ang_crisis)
    ax.add_patch(FancyArrowPatch((0, 0), (kx, ky), arrowstyle="-|>", mutation_scale=18, color=UP, lw=3.0))
    ax.scatter([kx], [ky], color=UP, s=65, zorder=7)
    ax.text(kx - 0.002, ky + 0.007, "危机日 0.0720\n(冲破开仓)", color=UP, fontsize=10.5, fontweight="bold", ha="center")

    ax.text(0.0, -r_disk - 0.009, "静摩擦阈值 r = 0.05", color=GOLD, fontsize=10, fontweight="bold", ha="center")

    ax.set_aspect("equal", adjustable="box")
    ax.set_xlim(-0.075, 0.088)
    ax.set_ylim(-0.068, 0.068)
    ax.set_xlabel("对偶分量 $g_1$", fontsize=9.5)
    ax.set_ylabel("对偶分量 $g_2$", fontsize=9.5)
    return save_fig(fig, "atlas_080_kkt_2d_friction_disk.png")


# ---------------------------------------------------------------------------
# 5. atlas_081_auto_vol_gating.png
# ---------------------------------------------------------------------------
def build_atlas_081() -> Path:
    df = load_champion_daily().copy()
    hedge = (df["x_fut"].abs() + df["x_put"].abs()).to_numpy() * 100.0
    df["date"].to_numpy()
    zero_pct = float((hedge == 0).mean() * 100.0)

    fig, ax = setup_tv_canvas(
        figsize=(10.5, 5.4),
        title="自动波动率门控 · 全样本对冲仓位",
        subtitle=f"平静期 {zero_pct:.1f}% 天数零对冲 · 危机期瞬时拉满盾牌",
    )
    fig.subplots_adjust(top=0.81, bottom=0.14, left=0.06, right=0.92)

    idx = np.arange(len(hedge))
    ax.fill_between(idx, 0, hedge, color=UP, alpha=0.35, step="post")
    ax.step(idx, hedge, where="post", color=UP, lw=1.4, label="总对冲比例 (%)")

    # Highlight calm zero-hedge baseline
    ax.axhline(0, color=DOWN, lw=2.0, alpha=0.85, label=f"零对冲平静期 ({zero_pct:.1f}%)")

    # Annotate two major spikes
    top_idx = int(np.argmax(hedge))
    ax.scatter([top_idx], [hedge[top_idx]], color=GOLD, s=45, zorder=6)
    ax.text(top_idx, hedge[top_idx] + 3.0, f"危机拉满 {hedge[top_idx]:.0f}%", color=GOLD, fontsize=9.5, fontweight="bold", ha="center")

    # Clean xticks by year
    years = df["date"].dt.year.to_numpy()
    tick_pos, tick_lbl = [], []
    seen = set()
    for i, yr in enumerate(years):
        if yr not in seen:
            seen.add(yr)
            tick_pos.append(i)
            tick_lbl.append(str(yr))
    ax.set_xticks(tick_pos)
    ax.set_xticklabels(tick_lbl, color=MUTED)

    ax.yaxis.tick_right()
    ax.yaxis.set_label_position("right")
    ax.set_ylabel("对冲比例 (%)", color=TEXT)
    ax.set_ylim(-3, max(45.0, float(hedge.max()) * 1.16))
    ax.set_xlim(0, len(hedge) - 1)
    ax.legend(loc="upper left", frameon=True, facecolor=PANEL, edgecolor=MUTED, labelcolor=TEXT)
    return save_fig(fig, "atlas_081_auto_vol_gating.png")


# ---------------------------------------------------------------------------
# 6. atlas_082_3d_icecream_socp_cone.png
# ---------------------------------------------------------------------------
def build_atlas_082() -> Path:
    configure_matplotlib()
    fig = plt.figure(figsize=(8.6, 6.4), dpi=200, facecolor=BG_3B1B)
    ax = fig.add_subplot(111, projection="3d", facecolor=BG_3B1B)
    fig.subplots_adjust(top=0.84, bottom=0.06, left=0.04, right=0.96)

    fig.suptitle("二阶锥 (SOCP) 几何体", x=0.04, y=0.96, ha="left", va="top", fontsize=13.5, fontweight="bold", color=TEXT_3B1B)
    fig.text(0.04, 0.895, "$\\sqrt{x_1^2 + x_2^2} \\leq t$ · 冰淇淋甜筒", ha="left", va="top", fontsize=9.5, color=MUTED_3B1B)

    r_vals = np.linspace(0.0, 1.15, 36)
    theta = np.linspace(0.0, 2.0 * np.pi, 64)
    R, TH = np.meshgrid(r_vals, theta)
    X = R * np.cos(TH)
    Y = R * np.sin(TH)
    Z = R  # t = sqrt(x1^2 + x2^2)

    ax.plot_surface(X, Y, Z, color=BLUE, alpha=0.28, linewidth=0, antialiased=True)
    ax.plot_wireframe(X, Y, Z, rstride=6, cstride=6, color=DOWN, alpha=0.35, lw=0.7)

    # Clear cross-section rings
    for t_ring in (0.4, 0.8, 1.15):
        xc = t_ring * np.cos(theta)
        yc = t_ring * np.sin(theta)
        zc = np.full_like(theta, t_ring)
        ax.plot(xc, yc, zc, color=GOLD, lw=2.0)

    # Apex at origin
    ax.scatter([0], [0], [0], color=UP, s=80, zorder=10)
    ax.text(0.08, 0.08, -0.05, "锥顶 (0,0,0)", color=UP, fontsize=10, fontweight="bold")
    ax.text(0.85, 0.0, 1.22, "截面圆 r=t", color=GOLD, fontsize=9.5, fontweight="bold")

    # Clean 3D panes
    for pane in (ax.xaxis.pane, ax.yaxis.pane, ax.zaxis.pane):
        pane.fill = False
        pane.set_edgecolor(GRID_3B1B)
    ax.grid(True, color=GRID_3B1B, lw=0.5)
    ax.tick_params(colors=MUTED_3B1B, labelsize=8)
    ax.set_xlabel("$x_1$", color=TEXT_3B1B, labelpad=6)
    ax.set_ylabel("$x_2$", color=TEXT_3B1B, labelpad=6)
    ax.set_zlabel("$t$", color=TEXT_3B1B, labelpad=4)
    ax.view_init(elev=22, azim=38)
    return save_fig(fig, "atlas_082_3d_icecream_socp_cone.png")


# ---------------------------------------------------------------------------
# 7. atlas_083_socp_616vars_608cons_blueprint.png
# ---------------------------------------------------------------------------
def build_atlas_083() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(10.2, 4.8),
        title="单日 SOCP 规模解剖 · 616 变量 / 608 约束",
        subtitle="结构化稀疏矩阵 · 毫秒级内点法求解",
    )
    fig.subplots_adjust(top=0.79, bottom=0.16, left=0.12, right=0.96)

    # Normalize each bar to 100% width with exact counts labeled
    bars = [
        (
            "608 约束",
            0.25,
            [
                ("情景线性约束 600", 600 / 608 * 100, BLUE),
                ("锥+预算 8", 8 / 608 * 100, GOLD),
            ],
        ),
        (
            "616 变量",
            0.70,
            [
                ("情景松弛 $s_i$ 300", 300 / 616 * 100, DOWN),
                ("对偶差值 $u_i$ 300", 300 / 616 * 100, PURPLE),
                ("仓位+锥 16", 16 / 616 * 100, UP),
            ],
        ),
    ]

    bar_h = 0.24
    for row_label, y0, segments in bars:
        left = 0.0
        for seg_label, width, col in segments:
            rect = FancyBboxPatch(
                (left + 0.3, y0),
                max(width - 0.6, 1.5),
                bar_h,
                boxstyle="round,pad=0.0,rounding_size=0.02",
                facecolor=col,
                alpha=0.82,
                edgecolor=BG_3B1B,
                lw=1.5,
            )
            ax.add_patch(rect)
            cx = left + width * 0.5
            if width >= 12.0:
                ax.text(cx, y0 + bar_h * 0.5, seg_label, color="#ffffff", fontsize=10, fontweight="bold", ha="center", va="center")
            else:
                ax.text(cx, y0 + bar_h + 0.04, seg_label, color=col, fontsize=9.5, fontweight="bold", ha="center", va="bottom")
            left += width
        ax.text(-1.5, y0 + bar_h * 0.5, row_label, color=TEXT_3B1B, fontsize=11.5, fontweight="bold", ha="right", va="center")

    ax.set_xlim(0, 100)
    ax.set_ylim(0.08, 1.12)
    ax.set_yticks([])
    ax.set_xlabel("占比 (%)", fontsize=10)
    return save_fig(fig, "atlas_083_socp_616vars_608cons_blueprint.png")


# ---------------------------------------------------------------------------
# 8. atlas_084_two_line_defense_synergy.png
# ---------------------------------------------------------------------------
def build_atlas_084() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(10.4, 5.2),
        title="双道防线协同滤噪",
        subtitle="内层 DRO 静摩擦 + 外层非对称滞回",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.05, right=0.96)

    t = np.linspace(0, 10, 300)
    # Raw noisy market risk signal
    raw = 0.03 * np.sin(5.5 * t) + 0.02 * np.cos(11 * t)
    raw += np.where((t > 4.2) & (t < 7.5), 0.22, 0.0)
    raw += np.where((t > 5.0) & (t < 6.4), 0.06, 0.0)

    # Layer 1: DRO friction deadzone (suppresses small noise < 0.08)
    layer1 = np.where(raw > 0.08, raw, 0.0)

    # Layer 2: Asymmetric hysteresis (clean flat steps)
    layer2 = np.zeros_like(t)
    cur = 0.0
    for i, val in enumerate(layer1):
        if cur == 0.0 and val >= 0.15:
            cur = 0.24
        elif cur > 0.0 and val <= 0.03:
            cur = 0.0
        layer2[i] = cur

    ax.plot(t, raw * 100, color=MUTED_3B1B, lw=1.2, alpha=0.85, label="原始波动信号")
    ax.plot(t, layer1 * 100, color=BLUE, lw=1.8, ls="--", label="内层: DRO静摩擦")
    ax.step(t, layer2 * 100, where="post", color=UP, lw=2.8, label="外层: 滞回输出")

    # Shield badges
    ax.axhline(8.0, color=GOLD, lw=1.1, ls=":", alpha=0.8)
    ax.text(0.2, 9.0, "内层门控 r=0.05", color=GOLD, fontsize=9.5, fontweight="bold")
    ax.text(2.1, 3.8, "平抑毛刺 → 零换手", color=DOWN, fontsize=10, fontweight="bold")
    ax.text(5.85, 25.5, "锁稳盾牌 24%", color=UP, fontsize=10.5, fontweight="bold", ha="center")

    ax.set_xlim(0, 10)
    ax.set_ylim(-6, 33)
    ax.set_xlabel("交易时间", fontsize=10)
    ax.set_ylabel("信号 / 仓位 (%)", fontsize=10)
    ax.legend(loc="upper left", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, "atlas_084_two_line_defense_synergy.png")


# ---------------------------------------------------------------------------
# 9. atlas_085_thermostat_hysteresis.png
# ---------------------------------------------------------------------------
def build_atlas_085() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(9.5, 5.4),
        title="恒温器双阈值防抖原理",
        subtitle="26°C 开机 · 24°C 关机 · 杜绝 25°C 反复开关",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.10, right=0.95)

    # Deadband [24, 26]
    ax.axvspan(24, 26, color=GOLD, alpha=0.13)
    ax.text(25.0, 0.50, "25°C 防抖区\n(维持原态)", color=GOLD, fontsize=10.5, fontweight="bold", ha="center", va="center")

    # Forward path (heating -> 26°C ON)
    ax.plot([22.0, 26.0, 26.0, 28.0], [0.0, 0.0, 1.0, 1.0], color=UP, lw=3.0, label="升温路径 (26°C 开)")
    # Return path (cooling -> 24°C OFF)
    ax.plot([28.0, 24.0, 24.0, 22.0], [1.0, 1.0, 0.0, 0.0], color=DOWN, lw=3.0, ls="--", label="降温路径 (24°C 关)")

    # Directional arrows
    ax.add_patch(FancyArrowPatch((24.4, 0.0), (25.4, 0.0), arrowstyle="-|>", mutation_scale=18, color=UP, lw=2.2))
    ax.add_patch(FancyArrowPatch((26.0, 0.28), (26.0, 0.72), arrowstyle="-|>", mutation_scale=18, color=UP, lw=2.2))
    ax.add_patch(FancyArrowPatch((25.6, 1.0), (24.6, 1.0), arrowstyle="-|>", mutation_scale=18, color=DOWN, lw=2.2))
    ax.add_patch(FancyArrowPatch((24.0, 0.72), (24.0, 0.28), arrowstyle="-|>", mutation_scale=18, color=DOWN, lw=2.2))

    ax.set_xlim(22.0, 28.0)
    ax.set_ylim(-0.15, 1.22)
    ax.set_yticks([0, 1])
    ax.set_yticklabels(["关机 (0)", "开机 (1)"], color=TEXT_3B1B, fontweight="bold")
    ax.set_xlabel("室温 (°C)", fontsize=10)
    ax.legend(loc="upper left", frameon=True, facecolor="#162032", edgecolor=GRID_3B1B, labelcolor=TEXT_3B1B)
    return save_fig(fig, "atlas_085_thermostat_hysteresis.png")


# ---------------------------------------------------------------------------
# 10. atlas_086_asymmetric_caliper_15_3_20_3.png
# ---------------------------------------------------------------------------
def build_atlas_086() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(10.4, 5.0),
        title="非对称滞回物理游标卡尺",
        subtitle="快加慢减 · 干净清零 (15% / +3% / -20% / 3%)",
    )
    fig.subplots_adjust(top=0.80, bottom=0.16, left=0.05, right=0.96)

    # Main caliper ruler bar [0%, 35%]
    ruler = FancyBboxPatch((0, 0.42), 35, 0.14, boxstyle="round,pad=0,rounding_size=0.02", facecolor="#1e293b", edgecolor=MUTED_3B1B, lw=1.4)
    ax.add_patch(ruler)

    # Tick marks every 5%
    for v in range(0, 36, 5):
        ax.plot([v, v], [0.42, 0.37], color=MUTED_3B1B, lw=1.2)
        ax.text(v, 0.33, f"{v}%", color=MUTED_3B1B, fontsize=9, ha="center", va="top")

    # Current holding anchor at h = 25% showing asymmetric jaws: -20% (down to 5%) and +3% (up to 28%)
    h_cur = 25.0
    ax.plot([h_cur, h_cur], [0.42, 0.56], color=TEXT_3B1B, lw=2.5)
    ax.text(h_cur, 0.59, "当前仓位 h", color=TEXT_3B1B, fontsize=9.5, fontweight="bold", ha="center")

    # Wide left jaw (-20% slow exit)
    ax.add_patch(FancyArrowPatch((h_cur, 0.72), (5.0, 0.72), arrowstyle="<->", mutation_scale=16, color=BLUE, lw=2.4))
    ax.text(15.0, 0.77, "-20% 慢速减仓", color=BLUE, fontsize=10.5, fontweight="bold", ha="center")

    # Narrow right jaw (+3% fast add)
    ax.add_patch(FancyArrowPatch((h_cur, 0.72), (28.0, 0.72), arrowstyle="<->", mutation_scale=14, color=UP, lw=2.4))
    ax.text(28.5, 0.77, "+3% 极速加仓", color=UP, fontsize=10.5, fontweight="bold", ha="left")

    # Entry threshold 15% and Exit 3%
    for val, lbl, col, y_txt in [
        (3.0, "3% 干净清仓", DOWN, 0.12),
        (15.0, "15% 入场门槛", GOLD, 0.12),
    ]:
        ax.plot([val, val], [0.20, 0.27], color=col, lw=2.5, ls="--")
        ax.plot([val, val], [0.42, 0.56], color=col, lw=2.5, ls="--")
        ax.scatter([val], [0.49], color=col, s=70, zorder=7)
        ax.text(val, y_txt, lbl, color=col, fontsize=10.5, fontweight="bold", ha="center")

    ax.set_xlim(-1.5, 36.5)
    ax.set_ylim(0.05, 0.92)
    ax.set_yticks([])
    ax.set_xticks([])
    return save_fig(fig, "atlas_086_asymmetric_caliper_15_3_20_3.png")


# ---------------------------------------------------------------------------
# 11. atlas_087_6day_hysteresis_trajectory.png
# ---------------------------------------------------------------------------
def build_atlas_087() -> Path:
    fig, ax = setup_tv_canvas(
        figsize=(9.8, 5.4),
        title="6日真实阶梯执行轨迹",
        subtitle="目标仓位 vs 非对称滞回实际执行",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.08, right=0.92)

    days = np.arange(1, 7)
    target = np.array([10, 22, 28, 20, 6, 2], dtype=float)
    actual = np.array([0, 22, 28, 28, 6, 0], dtype=float)

    ax.plot(days, target, color=GOLD, lw=2.0, ls="--", marker="o", markersize=8, markerfacecolor=PANEL, label="目标信号 (%)")
    ax.step(days, actual, where="mid", color=UP, lw=3.0, label="实际执行 (%)")
    ax.scatter(days, actual, color=UP, s=65, zorder=7)

    for d, t_val, a_val in zip(days, target, actual):
        if d == 6:
            ax.text(d, a_val - 1.6, f"{a_val:.0f}%", color=UP, fontsize=10, fontweight="bold", ha="center", va="top")
            ax.text(d, t_val + 1.4, f"目标 {t_val:.0f}%", color=GOLD, fontsize=9, ha="center")
        else:
            ax.text(d, a_val + 1.8, f"{a_val:.0f}%", color=UP, fontsize=10, fontweight="bold", ha="center")
            if abs(t_val - a_val) > 0.5:
                offset = -3.0 if d == 4 else 2.0
                ax.text(d, t_val + offset, f"目标 {t_val:.0f}%", color=GOLD, fontsize=9, ha="center")

    # Key 2-4 char annotations
    ax.text(1.0, 4.2, "D1: <15%锁0", color=DOWN, fontsize=9, fontweight="bold", ha="center")
    ax.text(4.0, 31.8, "D4: 滞回锁28%", color=UP, fontsize=9.5, fontweight="bold", ha="center")
    ax.text(6.0, 6.2, "D6: <3%清零", color=DOWN, fontsize=9, fontweight="bold", ha="center")

    ax.set_xticks(days)
    ax.set_xticklabels([f"D{d}" for d in days], color=TEXT, fontweight="bold")
    ax.yaxis.tick_right()
    ax.yaxis.set_label_position("right")
    ax.set_ylabel("对冲比例 (%)", color=TEXT)
    ax.set_xlim(0.5, 6.5)
    ax.set_ylim(-4, 36)
    ax.legend(loc="upper left", frameon=True, facecolor=PANEL, edgecolor=MUTED, labelcolor=TEXT)
    return save_fig(fig, "atlas_087_6day_hysteresis_trajectory.png")


# ---------------------------------------------------------------------------
# 12. atlas_088_umbrella_ws_rp_eev_staircase.png
# ---------------------------------------------------------------------------
def build_atlas_088() -> Path:
    fig, ax = setup_3b1b_canvas(
        figsize=(9.6, 5.4),
        title="带伞决策理论阶梯: WS ≤ RP ≤ EEV",
        subtitle="Birge–Louveaux 不等式 · 0% ≤ 1.82% ≤ 10%",
    )
    fig.subplots_adjust(top=0.80, bottom=0.14, left=0.09, right=0.95)

    labels = ["WS\n(完美先知)", "RP\n(随机规划)", "EEV\n(均值决策)"]
    vals = [0.0, 1.82, 10.0]
    cols = [DOWN, BLUE, UP]
    xs = [1.0, 2.5, 4.0]
    w = 0.85

    for x, val, col, lbl in zip(xs, vals, cols, labels):
        h_draw = max(val, 0.25)  # visible thin baseline for 0%
        rect = FancyBboxPatch(
            (x - w / 2, 0.0),
            w,
            h_draw,
            boxstyle="round,pad=0,rounding_size=0.08",
            facecolor=col,
            alpha=0.82,
            edgecolor="#ffffff",
            lw=1.0,
        )
        ax.add_patch(rect)
        ax.text(x, h_draw + 0.35, f"{val:.2f}%" if val == 1.82 else f"{val:.0f}%", color=col, fontsize=12.5, fontweight="bold", ha="center")

    # EVPI bracket (WS -> RP)
    ax.plot([1.45, 2.05], [0.0, 0.0], color=MUTED_3B1B, lw=1.0, ls=":")
    ax.add_patch(FancyArrowPatch((1.85, 0.0), (1.85, 1.82), arrowstyle="<->", mutation_scale=14, color=GOLD, lw=1.8))
    ax.text(1.74, 0.91, "EVPI\n1.82%", color=GOLD, fontsize=9.5, fontweight="bold", ha="right", va="center")

    # VSS bracket (RP -> EEV)
    ax.plot([2.95, 3.55], [1.82, 1.82], color=MUTED_3B1B, lw=1.0, ls=":")
    ax.add_patch(FancyArrowPatch((3.35, 1.82), (3.35, 10.0), arrowstyle="<->", mutation_scale=16, color=GOLD, lw=2.2))
    ax.text(3.24, 5.91, "VSS\n8.18%", color=GOLD, fontsize=10.5, fontweight="bold", ha="right", va="center")

    ax.set_xticks(xs)
    ax.set_xticklabels(labels, color=TEXT_3B1B, fontsize=10.5, fontweight="bold")
    ax.set_xlim(0.2, 4.8)
    ax.set_ylim(0, 12.0)
    ax.set_ylabel("期望损失 (%)", fontsize=10)
    return save_fig(fig, "atlas_088_umbrella_ws_rp_eev_staircase.png")


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------
def build_all() -> list[Path]:
    """Generate all 12 figures in Batch 08."""
    return [
        build_atlas_077(),
        build_atlas_078(),
        build_atlas_079(),
        build_atlas_080(),
        build_atlas_081(),
        build_atlas_082(),
        build_atlas_083(),
        build_atlas_084(),
        build_atlas_085(),
        build_atlas_086(),
        build_atlas_087(),
        build_atlas_088(),
    ]
