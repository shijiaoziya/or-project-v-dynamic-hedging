# Project V 技术讲义：基于时序情景预测的衍生品动态对冲与组合优化

> **阅读对象与编写原则**  
> 本讲义面向具备微积分、线性代数与概率论基础、无金融学先修背景的数学专业读者。全文从第一性原理出发，采用**形式化定义 → 数学推导与等价证明 → 离散化数值实现与会计恒等式**的结构展开。

---

## 第 1 章 金融标的、衍生品定价与交易摩擦的数学定义

### 1.1 现货资产、总回报净值与无量纲收益率口径
设离散交易日历为 $t \in \{0, 1, \dots, T_{\max}\}$，每日时间步长 $\Delta t = \frac{1}{252}$（年化交易日数基准）。

1. **红利再投资总回报净值（Dividend-Reinvested Total Return NAV）**  
   设标的现货在 $t$ 日的除息收盘价为 $P_t$，当日现金分红为 $D_t \ge 0$。若直接使用裸价 $P_t$ 计算收益率，会在除息日引入大小为 $-D_t / P_{t-1}$ 的确定性负向跳变，破坏随机过程平稳性并低估高股息资产真实回报。定义红利再投资总回报净值过程 $N_t$：
   $$N_t = N_{t-1} \cdot \frac{P_t + D_t}{P_{t-1}}, \quad N_0 = 1$$
   对应的 $h$ 日对数收益率为 $r_t^{(h)} = \ln(N_t / N_{t-h})$，简单收益率为 $R_t^{(h)} = \exp(r_t^{(h)}) - 1$。本项目现货底仓为华泰柏瑞上证红利 ETF（`510880`），对冲参照标的为上证 50ETF（`510050`），两者均采用红利再投资总回报净值计算收益率。

2. **交叉对冲（Cross-Hedging）与名义本金归一化**  
   由于中国内地交易所尚未挂牌针对上证红利指数的期权或期货，本项目采用关联度较高的上证 50 衍生品进行交叉对冲。由于 `510880` 净值量级 $N_t^{\text{spot}}$ 与 `510050` 市场价格 $S_t$ 量级不同，所有头寸与损益统一归一化为**每 1 元名义本金的无量纲收益率**。设 $x_t = [x_t^{\text{fut}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^2$ 表示以当日名义本金计量的衍生品持仓比例向量，则未来 $h$ 日组合总收益率为：
   $$W_t^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t$$
   其中 $h_t^{(s)} = \exp(r_{\text{spot}, t \to t+h}^{(s)}) - 1$，$\Sigma_{t,s} \in \mathbb{R}^{1 \times 2}$ 为情景 $s$ 下两项衍生品的单位名义本金损益。

### 1.2 股指期货与无套利持有成本定理
欧式远期/理论期货合约是在未来到期日 $T$ 以约定价格交付标的一单位的协议。设无风险连续复利年化利率为 $r_f > 0$（以 1 年期 SHIBOR 为主源、2 年期国债收益率为备源），剩余期限 $\tau_t = (T - t)/252 \ge 0$。

**命题 1（无分红资产持有成本定价）**：在无套利假设下，理论期货价格满足：
$$F_t = S_t e^{r_f \tau_t}$$
*证明概要*：若 $F_t > S_t e^{r_f \tau_t}$，可在 $t$ 时刻以利率 $r_f$ 借入现金 $S_t$ 买入 1 单位现货，同时做空 1 单位期货；至到期日 $T$ 交割现货收款 $F_t$ 并偿还本息 $S_t e^{r_f \tau_t}$，锁定无风险正利润 $F_t - S_t e^{r_f \tau_t} > 0$。反向不等式同理可证。$\blacksquare$

定义市场实际基差为 $B_t = S_t - F_t^{\text{mkt}}$，当 $B_t > 0$ 时称为贴水（Discount），反之为升水（Premium）。在情景 $s$ 下，单位名义本金期货在 $t \to t+h$ 区间的无量纲损益为：
$$\Sigma_{t,\text{fut}}^{(s)} = \frac{S_{t+h}^{(s)} e^{r_f \tau_{t+h}} - S_t e^{r_f \tau_t}}{S_t}$$

### 1.3 欧式看跌期权与 Black–Scholes 定价方程
欧式看跌期权（European Put）是到期日损益为非线性凸函数 $\Phi(S_T) = (K - S_T)^+ = \max(K - S_T, 0)$ 的衍生契约，其中 $K > 0$ 为行权价。本项目取近月平值合约（$K = S_t$ 在月度建仓日锁定）。

假设风险中性概率测度 $\mathbb{Q}$ 下标的资产服从几何布朗运动 $\mathrm{d}S_u = r_f S_u \,\mathrm{d}u + \sigma S_u \,\mathrm{d}W_u^{\mathbb{Q}}$，其中 $\sigma > 0$ 为年化波动率。由 Feynman–Kac 定理与风险中性定价公式，时刻 $t$ 的期权公允价格为折现条件期望：
$$P_{\text{BS}}(S, K, \tau, r_f, \sigma) = e^{-r_f \tau} \mathbb{E}^{\mathbb{Q}}\big[(K - S_T)^+ \mid S_t = S\big] = K e^{-r_f \tau} \Phi(-d_2) - S \Phi(-d_1)$$
其中 $\Phi(\cdot)$ 为标准正态累积分布函数，且：
$$d_1 = \frac{\ln(S/K) + (r_f + \frac{1}{2}\sigma^2)\tau}{\sigma \sqrt{\tau}}, \quad d_2 = d_1 - \sigma \sqrt{\tau}$$
当 $\tau \le 0$ 时严格取到期边界值 $\max(K - S, 0)$；当 $\sigma \le 0$ 时取贴现内在价值 $\max(K e^{-r_f \tau} - S, 0)$。对数价格敏感度（Greeks）解析表达式如下：
$$\Delta_P = \frac{\partial P_{\text{BS}}}{\partial S} = \Phi(d_1) - 1 \in [-1, 0], \quad \Gamma_P = \frac{\partial^2 P_{\text{BS}}}{\partial S^2} = \frac{\phi(d_1)}{S \sigma \sqrt{\tau}} > 0, \quad \mathcal{V}_P = \frac{\partial P_{\text{BS}}}{\partial \sigma} = S \phi(d_1) \sqrt{\tau} > 0$$
由 $\Gamma_P > 0$ 可知期权价格关于标的现价呈严格凸性，标的暴跌时 $|\Delta_P|$ 单调趋近于 1，提供非线性尾部保护。情景 $s$ 下单位名义本金看跌期权的损益为：
$$\Sigma_{t,\text{put}}^{(s)} = \frac{P_{\text{BS}}(S_{t+h}^{(s)}, K, \tau_{t+h}, r_f, \sigma_{50, t+h}^{(s)} + \delta_{\text{VRP}}) - P_{\text{BS}}(S_t, K, \tau_t, r_f, \sigma_{50, t} + \delta_{\text{VRP}})}{S_t}$$
其中 $\delta_{\text{VRP}} \ge 0$ 为外生波动率风险溢价（VRP = $\text{IV} - \text{RV}$），基准设为 $0$，敏感性测试取 $\{0\%, 2\%, 4\%\}$。

### 1.4 交易摩擦折算与月度合约展期算子
1. **无量纲交易成本向量 $c_t \in \mathbb{R}_+^2$ 与平方根市场冲击**：
   - 期货：$c_{\text{fut}} = (\text{fee}_{\text{bps}} + \text{slippage}_{\text{bps}}) \times 10^{-4}$（基准取 $(0.4 + 0.75) \times 10^{-4} = 1.15 \times 10^{-4}$）；
   - 期权：$c_{\text{put}, t} = \frac{2.0 / \text{unit}_t + 1.5 \times 0.0001}{S_t}$（按 2 元/张手续费、合约实时乘数 $\text{unit}_t$ [常规 10,000 份，除权合约取交易所调整值]、1.5 Tick 滑点折算为名义本金比例）；
   - 市场冲击：回测结算在基础线性滑点上额外计入平方根 ADV 市场冲击项 $\eta \cdot \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,j}, 0)} \cdot \text{traded}_{t,j}$（$\eta = 0.10$，$\text{part}_{t,j}$ 为当日换手张数占 20 日滚动日均成交量 $\text{ADV}_{20}$ 的比例）。
2. **月度合约锁定与强制展期算子**：
   按照交易所到期规则，上交所 50ETF 期权到期日为该自然月第 4 个星期三，中金所 `IH`/`IF` 股指期货到期日为第 3 个星期五（遇节假日顺延，代码均直接锚定交易所真实 `expire_date`）。设展期阈值 $L = 5$ 个交易日，定义展期日集合 $\mathcal{R} = \{t : T_{\text{active}} - t \le 5\}$：
   - **非展期日（$t \notin \mathcal{R}$）**：维持合约 $(K, T_{\text{active}})$ 不变，剩余期限 $\tau_t = (T_{\text{active}} - t)/252$ 逐日递减，有效继承仓位 $x_{t-1}^{\text{eff}} = x_{t-1}$；
   - **展期日（$t \in \mathcal{R}$）**：旧合约在 $t$ 日收盘强制全额平仓结算，产生平仓成本 $\sum_j c_{t,j} |x_{t-1,j}|$，继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$；随后锚定下一有效月份新合约 $(K_{\text{new}} = S_t, T_{\text{next}})$ 从零建仓。

---

## 第 2 章 条件波动率预测与无泄漏情景生成

### 2.1 为什么 GJR-GARCH 必须拟合在日频收益率上？
设日频对数收益率为 $r_\tau^{(1)} = \ln(N_\tau / N_{\tau-1})$，5 日重叠对数收益率为 $r_\tau^{(5)} = \sum_{k=0}^4 r_{\tau-k}^{(1)}$。即便 $r_\tau^{(1)}$ 为零自相关白噪声，相邻 5 日重叠收益率共享 4 个共同项，其一阶理论自相关系数为：
$$\rho_1(r_\tau^{(5)}) = \frac{\mathrm{Cov}(r_\tau^{(5)}, r_{\tau-1}^{(5)})}{\mathrm{Var}(r_\tau^{(5)})} = \frac{4}{5} = 0.80$$
即重叠 5 日序列必然呈现强 MA(4) 自相关，直接喂给 GARCH 模型会导致极大似然估计参数严重偏误及不收敛。因此，**GJR-GARCH(1,1)-$t$** 必须拟合在日频序列 $r_\tau^{(1)}$ 上：
$$\sigma_{1,\tau}^2 = \omega + (\alpha + \gamma \mathbf{1}_{\{r_{\tau-1}^{(1)} < 0\}}) (r_{\tau-1}^{(1)})^2 + \beta \sigma_{1,\tau-1}^2$$
其中 $\gamma > 0$ 刻画负向收益率冲击对波动率的非对称放大效应（杠杆效应）。在 $t$ 日，对未来 5 个交易日递归预测日条件方差并累加：
$$\hat{\sigma}_{t+5|t} = \sqrt{\sum_{h=1}^5 \mathbb{E}_t[\sigma_{1, t+h}^2]}$$
当单次极大似然不收敛或平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta \ge 0.999$ 被违背时，自动回退至严格因果指数加权移动平均（EWMA，衰减系数 $\lambda_{\text{ewma}} = 0.94$）：$\hat{\sigma}_{t+5|t}^{\text{ewma}} = \sqrt{5\,\sigma_{1,t}^2}$。

### 2.2 Chronos-Bolt 与 9 分位网格退化问题
1. **9 分位点网格无法支撑 95% CVaR 的数学原因**：  
   若直接取 `Chronos-Bolt` 原生 9 个等概率分位点（$S = 9$，单点概率 $p_s = 1/9 \approx 11.11\%$），由于 $p_s > 1 - \beta = 5\%$，Rockafellar–Uryasev 变分目标中的最差 5% 条件期望退化为单一边界分位点（即 10% 分位数），无法刻画 5% 极端左尾，且难以覆盖期权非线性凸性区间。
2. **Chronos-Bolt 条件波动尺度 + 成对历史标准化残差自助法（Paired FHS，$S=300$）**：  
   在每个调仓日 $t$，对 `510880` 与 `510050` 分别输入过去 252 个交易日的对数 5 日实现波动率序列 $\ln \text{RV}_{5,\tau}$，由 `Chronos-Bolt` 输出第 5 步条件中位数并取指数还原得到 $\hat{\sigma}_{\text{spot}, t+5|t}$ 与 $\hat{\sigma}_{50, t+5|t}$。随后计算历史向后 5 日收益率的事前标准化残差，并**以真实平值看跌期权隐含波动率 `iv_atm_put` 的 5 日对数变化为主锚**（仅在 `2015-02-10` 之前无期权上市历史及 5 日衔接过渡期回退至 `dlog_vol_50`，消除跨序列阶跃跳变）：
   $$z_\tau^{\text{spot}} = \frac{r_\tau^{(5),\text{spot}}}{\hat{\sigma}_{\text{spot}, \tau|\tau-5}^{\text{ex-ante}}}, \quad z_\tau^{50} = \frac{r_\tau^{(5),50}}{\hat{\sigma}_{50, \tau|\tau-5}^{\text{ex-ante}}}, \quad \Delta \ln \sigma_{50,\tau} = \ln\left(\frac{\text{IV}_{\text{atm}, \tau}}{\text{IV}_{\text{atm}, \tau-5}}\right)$$
   从过去 $W = 500$ 个交易日残差池（$\tau \in [t - W + 1, t]$，严格无前视泄漏）中**按同一历史日期成对有放回抽取** $S = 300$ 组三元组，还原平值波动率情景后再通过 `compute_contract_scenario_iv` 按当日锁定合约自身隐含波动率 `opt_iv[t]` 做乘性比例外推（避免深度实值期权产生虚构 IV Crush）：
   $$r_{\text{spot}, t+5}^{(s)} = z_\tau^{\text{spot}} \hat{\sigma}_{\text{spot}, t+5|t}, \quad r_{50, t+5}^{(s)} = z_\tau^{50} \hat{\sigma}_{50, t+5|t}, \quad \sigma_{\text{contract}, t+5}^{(s)} = \text{clip}\!\left(\sigma_{\text{opt}, t} \cdot \frac{\text{IV}_{\text{atm}, t}\exp(\Delta \ln \sigma_{50,\tau})}{\text{IV}_{\text{atm}, t}},\; \sigma_{\text{floor}},\; \sigma_{\max}\right)$$
   该方法天然保留两资产协方差结构与杠杆效应，且使 SAA、GJR-GARCH 与 Chronos-Bolt 在完全相同的样本外残差池上公平对比。在 `M6d`（`IF` / `IH+IF`）拓展中，`IF` 期货情景采用**与 `IH` 完全一致的 `Chronos-Bolt-Tiny + Paired FHS` 方法论**（对 `IF` 5 日对数已实现波动率 $\ln \text{RV}_{5,\tau}^{\text{IF}}$ 因果预测并与 `scenarios_chronos_bolt.npz` 同种子成对抽样）。

---

## 第 3 章 凸优化建模、等价证明与拓展模型

### 3.1 $L_1$ 换手成本的线性化与互补性条件
引入买入增量 $u_t^+ \ge \mathbf{0}$ 与卖出增量 $u_t^- \ge \mathbf{0}$，令持仓状态转移满足：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \in \mathbb{R}_+^2$$
**命题 2（互补性条件）**：当目标函数包含 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 且 $\alpha c_{t,j} > 0$ 时，任何全局最优解必满足 $u_{t,j}^+ \cdot u_{t,j}^- = 0$，从而 $u_{t,j}^+ + u_{t,j}^- = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$。  
*证明*：若存在分量满足 $\delta = \min(u_{t,j}^+, u_{t,j}^-) > 0$，则构造新解 $\tilde{u}_{t,j}^+ = u_{t,j}^+ - \delta \ge 0,\; \tilde{u}_{t,j}^- = u_{t,j}^- - \delta \ge 0$。新解保持 $x_t$ 与所有组合收益及约束完全不变，而目标函数严格下降 $2 \alpha c_{t,j} \delta > 0$，与最优性矛盾。$\blacksquare$

### 3.2 主线三大凸优化模型（COPT 求解）
在固定名义本金口径下，情景 $s$ 组合收益率为 $W^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t$，均值为 $\bar{W}(x_t) = \frac{1}{S}\sum_{s=1}^S W^{(s)}(x_t)$。所有主线模型共用纯防守仓位约束与线性保证金约束：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \ge \mathbf{0}, \quad x_t^{\text{fut}} \in [-1, 0], \quad x_t^{\text{put}} \in [0, 1]$$
$$0.12 |x_t^{\text{fut}}| + \frac{P_t}{S_t} x_t^{\text{put}} \le 0.30$$
（实现中将 $x_t^{\text{fut}} = x_t^{\text{fut}+} - x_t^{\text{fut}-}$ 线性拆分为非负变量以统一兼容后续多单放宽实验。）

1. **最小方差 QP / 标准差 SOCP**（对称二次风险度量）：
   $$\min_{x_t, u_t^+, u_t^-} \;\; \frac{1}{S}\sum_{s=1}^S \big(W^{(s)}(x_t) - \bar{W}(x_t)\big)^2 + \alpha c_t^\top (u_t^+ + u_t^-)$$
   （对应一阶标准差 SOCP 形式将首项替换为 $\frac{1}{\sqrt{S}}\|W(x_t) - \bar{W}(x_t)\mathbf{1}\|_2$，使风险与交易成本同为一阶齐次量纲。）
2. **目标下行半方差 QP / 下行标准差 SOCP**（$\tau = 0$，非对称二阶惩罚）：
   $$\min_{x_t, u_t^+, u_t^-, d} \;\; \frac{1}{S}\sum_{s=1}^S d_s^2 + \alpha c_t^\top (u_t^+ + u_t^-), \quad \text{s.t.} \; d_s \ge -W^{(s)}(x_t), \; d_s \ge 0$$
   由于目标函数关于 $d_s \ge 0$ 严格递增，最优解必达到紧致界 $d_s^* = (-W^{(s)}(x_t))^+ = \max(0, -W^{(s)}(x_t))$。
3. **Rockafellar–Uryasev 95% CVaR LP**（$\beta = 0.95$，一致性左尾风险度量）：
   $$\min_{x_t, u_t^+, u_t^-, \eta, z} \;\; \eta + \frac{1}{(1-\beta)S}\sum_{s=1}^S z_s + \alpha c_t^\top (u_t^+ + u_t^-), \quad \text{s.t.} \; z_s \ge -W^{(s)}(x_t) - \eta, \; z_s \ge 0$$
   由 Rockafellar & Uryasev (2000) 定理，上述线性规划的最优目标首项精确等于组合损失分布 $-W(x_t)$ 在置信水平 $\beta$ 下的条件风险价值 $\text{CVaR}_\beta$，且最优 $\eta^*$ 对应 $\text{VaR}_\beta$。

### 3.3 拓展模型数学形式（M6a–M6c）
1. **Wasserstein-1 分布鲁棒优化（M6a）**：依据 Esfahani & Kuhn (2018) 与 Gao & Kleywegt (2023) 的 Wasserstein-1 分布鲁棒凸对偶定理，当经验情景分布存在半径为 $\rho > 0$ 的 1-Wasserstein 分布偏移时，CVaR 目标下的最坏情况期望损失等价于引入有效半径 $\tilde{\rho} = \rho / (1 - \beta)$ 的持仓 $\ell_2$ 范数正则惩罚 $\rho \|x_t\|_2$（实现中由参数 `dro_rho` 直接控制正则强度）。
2. **多步前瞻滚动优化 MPC（M6b，$H = 3$）**：以 1 交易日为步长同时决策路径 $(x_{t|t}, x_{t+1|t}, x_{t+2|t})$ 并仅执行 $x_{t|t}$，目标函数为：
   $$\min_{\{x_{t+k|t}, u_{t+k}^\pm, v_{t+k}^\pm\}_{k=0}^{H-1}} \;\; \sum_{k=0}^{H-1} \left(\frac{1}{H}\mathcal{R}\big(W(x_{t+k|t})\big) + \alpha c_t^\top (u_{t+k}^+ + u_{t+k}^- + v_{t+k}^+ + v_{t+k}^-)\right)$$
   其中 $k \ge 1$ 的未来展期日仅由当日确定性交易所合约剩余交易日（`ih_tte_days[t]` / `opt_tte_days[t]`）因果推算（零未来表行泄漏）。若 $t + k \in \mathcal{R}$ 为已知展期日，则**断开状态继承**，强制引入平仓变量 $v_{t+k}^+ - v_{t+k}^- = x_{t+k-1|t}$ 与从零开新仓 $x_{t+k|t} = u_{t+k}^+ - u_{t+k}^-$，两笔均计入交易成本。该形式具有精确数学性质：在非展期窗口与单步模型完全等价，而在展期前 $H-1$ 个交易日平滑分摊双边展期成本、提前收缩待展期仓位。
3. **允许牛市多单对照（M6c）**：放宽约束至 $x_t^{\text{fut}} \in [-1, +0.3]$，并在目标函数引入期望收益项 $-\lambda \bar{W}(x_t)$（$\lambda \ge 0$），实证检验均值估计误差对样本外净值与换手的影响。

---

## 第 4 章 逐日盯市回测会计恒等式与评价指标

在真实回测中，每日执行顺序为**先按昨日锁定合约 $(K_{t-1}, T_{t-1})$ 与持仓 $x_{t-1}$ 结算当日 1 日真实市场盈亏，再于盘后触发展期与调仓**：

1. **逐日毛收益率（真实期货与期权盯市口径）**：
   $$R_t^{\text{gross}} = R_t^{\text{spot}} + x_{t-1}^{\text{fut}} \, r_t^{\text{fut, real}} + x_{t-1}^{\text{put}} \, \frac{P_{\text{mkt}, t}^{\text{held}} - P_{\text{mkt}, t-1}}{S_{t-1}}$$
   其中 $R_t^{\text{spot}} = N_t^{\text{spot}} / N_{t-1}^{\text{spot}} - 1$ 为红利再投资总回报净值简单收益率；$r_t^{\text{fut, real}}$ 为中金所真实连续合约同合约收盘收益率（`ih_ret_1d` / `if_ret_1d`，展期日按同一旧合约当日收盘价结算）；$P_{\text{mkt}, t}^{\text{held}}$ 为昨日锁定旧期权合约 $(K_{t-1}, T_{t-1})$ 在今日的真实市场收盘价——在 `atm_put_schedule` 合约选择本身 BS 回退率为 **`0.00%`（0/2,701 日）**，仅在少数展期日平仓旧实值合约且供应商缺失当日报价时触发结算价/BS 回退（全样本 **`0.42%`（11/2,649 日，即 11/140 次展期平仓）**）。
2. **交易成本、合约乘数 `opt_unit` 与净收益率**：
   - 合约乘数 `opt_unit`（`M`/`A` 分红除权调整合约为供应商回填的除权后乘数）用于将每张期权固定手续费折算为相对现货的线性成本率 $c_{\text{put}, t} = (\text{fee}_{\text{cny}} / \text{opt\_unit}_t + \text{slip\_px}) / S_t$，以及计算期权 ADV 参与度 $\text{part}_{\text{put}, t} = (\text{traded\_put}_t \cdot \text{notional}) / (S_t \cdot \text{opt\_unit}_t \cdot \text{ADV}_{\text{put}, t})$。
   - 若 $t \in \mathcal{R}$ 触发展期，先扣除平旧仓线性成本与平方根市场冲击 $\sum_j \big(c_{t,j} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,j}, 0)}\big) |x_{t-1,j}|$，且令 $x_{t-1}^{\text{eff}} = \mathbf{0}$；否则 $x_{t-1}^{\text{eff}} = x_{t-1}$。
   - 求解今日最优仓位 $x_t$ 后扣除调仓线性成本与平方根市场冲击 $\sum_j \big(c_{t,j} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,j}, 0)}\big) |x_{t,j} - x_{t-1,j}^{\text{eff}}|$。
   - 净收益率满足资金守恒恒等式 $R_t^{\text{net}} = R_t^{\text{gross}} - C_t^{\text{total}}$，复利净值递推为 $V_t = V_{t-1}(1 + R_t^{\text{net}})$。
3. **评价指标**：由 `src/hedging/backtest/metrics.py` 统一计算年化复合收益（CAGR）、年化波动率 $\sigma_{\text{ann}}$、最大回撤（MaxDD）、夏普比率（Sharpe）、索提诺比率（Sortino）、卡玛比率（Calmar = $\text{CAGR}/|\text{MaxDD}|$）、日 95% CVaR、年化换手率与累计成本，并通过扫描 $\alpha$ 绘制“年化净收益/成本 – 年化波动率”有效前沿。

---

## 第 5 章 模块化架构、数据边界说明与 Git 协作规范

### 5.1 数据源与实盘覆盖边界
本项目全部主线与拓展回测均基于四源真实对齐日频数据（零前视泄漏，零缺失日）：
- **现货与基准**：华泰柏瑞上证红利 ETF（`510880`）与华夏上证 50ETF（`510050`）红利再投资总回报净值（TR NAV），预热期起自 `2012-01-04`，全量面板共 **3,453 个交易日**。
- **真实衍生品数据**：中金所上证 50 股指期货（`IH`）与沪深 300 股指期货（`IF`）全部合约日线（同合约收盘价计算连续收益率、展期零跳变、20 日滚动成交量 ADV）、上交所 50ETF 期权日线（含 `M`/`A` 分红除权调整合约 `option_close_price * contract_unit`）与真实收盘/结算隐含波动率（IV），以及 1 年期 SHIBOR / 2 年期中债国债无风险利率。
- **规范回测窗口**：四源 100% 重叠全样本区间为 `2015-05-04` 至 `2026-03-26`（**2,649 个交易日**），其中 `2024-01-02` 至 `2026-03-26`（**538 个交易日**）为单次使用严格样本外留出集（Strict OOS）。

### 5.2 模块契约与 M1–M6 里程碑

| 里程碑 | 分支与标签 | 代码模块 | 验收门控 |
| :--- | :--- | :--- | :--- |
| **M1–Gate 2** | `feat/m1-data-pipeline`, `feat/gate1-2-real-data-ml4t` | `configs/setup.yaml`, `src/hedging/data/` | 无前视特征测试、3,453 行实盘对齐零缺口、展期零跳变 $<10^{-12}$ |
| **M2** | `feat/m2-pricing-rollover` | `src/hedging/pricing/` | BS 价格/Greeks 与 `QuantLib` 误差 $<10^{-6}$、展期 `tau_days > 5` |
| **M3–Gate 3** | `feat/m3-scenarios`, `feat/gate3-forecast-validation` | `src/hedging/forecasting/` | SAA / GJR-GARCH / Chronos-Bolt `(2649, 300, 3)` 情景、DM/Kupiec/CRPS 验证 |
| **M4** | `feat/m4-copt-optimizers` | `src/hedging/optimization/solvers.py` | DPP 编译、COPT/CLARABEL 与 `skfolio` 单期截面交叉校验误差 $<10^{-4}$ |
| **M5** | `feat/m5-backtest-frontier` | `src/hedging/backtest/`, `scripts/run_m5_backtest.py` | 资金守恒 $<10^{-10}$、7 策略回测、50 点有效前沿与图 1–4 |
| **M6 & Gate 5** | `feat/m6-extensions` | `optimization/mpc.py`, `backtest/overfitting_audit.py`, `scripts/run_m6_extensions.py`, `scripts/run_gate5_audit.py` | DRO 单调性、MPC 展期断链双边计费、牛市多单、IH vs IF 对比、DSR/CSCV-PBO/BH-FDR 审计与图 5–8 |

### 5.3 Git 版本控制工作流
`main` 分支仅保留全量 `pytest` 与 `ruff` 通过的稳定提交。每个里程碑独立从 `main` 创建 `feat/*` 分支开发，通过测试后执行 `git merge --no-ff` 并打上语义化标签推送远端。

---

## 参考文献

1. Alexander, S., Coleman, T. F., & Li, Y. (2006). *Minimizing CVaR and VaR for a portfolio of derivatives*. Journal of Banking & Finance, 30(2), 583–605.
2. Ansari, A. F., et al. (2024). *Chronos: Learning the Language of Time Series*. Transactions on Machine Learning Research (`arXiv:2403.07815`).
3. Barkhagen, M., & Blomvall, J. (2016). *Modeling and evaluation of the option book hedging problem using stochastic programming*. Quantitative Finance, 16(2), 259–273.
4. Bertsimas, D., Shtern, S., & Sturt, B. (2023). *A Data-Driven Approach to Multistage Stochastic Linear Optimization*. Management Science, 69(1), 51–74.
5. Esfahani, P. M., & Kuhn, D. (2018). *Data-driven distributionally robust optimization using the Wasserstein metric: performance guarantees and tractable reformulations*. Mathematical Programming, 171(1–2), 115–166; Gao, R., & Kleywegt, A. J. (2023). *Distributionally Robust Stochastic Optimization with Wasserstein Distance*. Mathematics of Operations Research, 48(2), 603–655.
6. Blomvall, J., & Hagenbjörk, J. (2022). *Reducing transaction costs for interest rate risk hedging with stochastic programming*. European Journal of Operational Research, 302(3), 1282–1293.
7. Bühler, H., Gonon, L., Teichmann, J., & Wood, B. (2019). *Deep Hedging*. Quantitative Finance, 19(8), 1271–1291.
8. Elmachtoub, A. N., & Grigas, P. (2022). *Smart "Predict, then Optimize"*. Management Science, 68(1), 9–26.
9. Fishburn, P. C. (1977). *Mean-risk analysis with risk associated with below-target returns*. American Economic Review, 67(2), 116–126.
10. Lapan, H., Moschini, G., & Hanson, S. D. (1991). *Production, hedging, and speculative decisions with options and futures markets*. American Journal of Agricultural Economics, 73(1), 66–74.
11. Lien, D., & Tse, Y. K. (2000, 2001, 2002). *Hedging downside risk with futures contracts* (*Applied Financial Economics*); *Hedging downside risk: futures vs. options* (*IREF*); *Some recent developments in futures hedging* (*Journal of Economic Surveys*).
12. Markowitz, H. (1959). *Portfolio Selection: Efficient Diversification of Investments*; Markowitz et al. (1993), *Annals of Operations Research*.
13. Rockafellar, R. T., & Uryasev, S. (2000, 2002). *Optimization of Conditional Value-at-Risk*. Journal of Risk / Journal of Banking & Finance.
14. Topaloglou, N., Vladimirou, H., & Zenios, S. A. (2002, 2011). *CVaR models with selective hedging for international asset allocation*. Journal of Banking & Finance.
15. 黄金波、李仲飞（2017）. 《分布不确定下的风险对冲策略及其效用》. 《中国管理科学》.
16. 柴尚蕾、郭崇慧（2012）. 《基于Mean-CVaR约束的股指期货动态套期保值模型研究》. 《管理工程学报》.
17. 任光宇、韩立岩（2012）. 《基于最小下偏矩的动态期货跳跃套期保值策略》. 《系统工程》, 30(11).
18. 华泰期货量化团队（2024）：《红利指数的基差择时对冲策略》；国泰君安期货（2019）：《领口式期权的套保策略指数Collar》。
