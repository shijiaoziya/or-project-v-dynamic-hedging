# Project V 技术讲义：基于时序情景预测的衍生品动态对冲与组合优化

> **阅读对象与编写原则**  
> 本讲义面向具备微积分、线性代数与初等概率论基础、无金融学先修背景的数学专业读者。全文从第一性原理出发，采用**形式化定义 → 初等数学推导与等价证明 → 离散化数值实现与会计恒等式**的结构展开。所有数学符号、上下标、希腊字母及英文缩写均在首次出现处给出英文全称、中文含义与量纲，所有求和符号与矩阵向量乘积均在本项目具体设定下显式展开，不引入任何未经证明的高阶黑箱定理。

---

## 第 1 章 金融标的、衍生品定价与交易摩擦的数学定义

### 1.1 现货资产、总回报净值与无量纲收益率口径
设离散交易日历为 $t \in \{0, 1, \dots, T_{\max}\}$（其中 $t$ 为交易日索引，离散整数，单位：交易日；$T_{\max}$ 为样本末日索引，离散整数），每日时间步长为 $\Delta t = \frac{1}{252}$（年化交易日数基准，单位：年/交易日）。

1. **红利再投资总回报净值（Dividend-Reinvested Total Return NAV）**  
   其中 **TR**（Total Return，总回报）与 **NAV**（Net Asset Value，资产净值，无量纲指数）分别指包含现金分红再投资的资产净值口径。设标的现货在 $t$ 日的除息收盘价为 $P_t^{\text{spot}}$（Spot Ex-Dividend Close Price，现货除息收盘价，单位：元/份；上标 `spot` [Spot Asset，现货资产，无量纲标签] 用于与后文期权价格 $P_t^{\text{opt}}$ 严格区分），当日每股现金分红为 $D_t \ge 0$（Dividend，现金分红，单位：元/份）。若直接使用裸价 $P_t^{\text{spot}}$ 计算收益率，会在除息日引入大小为 $-D_t / P_{t-1}^{\text{spot}}$ 的确定性负向跳变，破坏随机过程平稳性并低估高股息资产真实回报。定义红利再投资总回报净值过程 $N_t$（无量纲指数，初始值 $N_0 = 1$）：
   $$N_t = N_{t-1} \cdot \frac{P_t^{\text{spot}} + D_t}{P_{t-1}^{\text{spot}}}, \quad N_0 = 1$$
   **数值示例**：设昨日收盘价 $P_{t-1}^{\text{spot}} = 3.00$ 元/份，今日每股分红 $D_t = 0.15$ 元/份，除息后今日收盘价自然下调至 $P_t^{\text{spot}} = 2.85$ 元/份。此时裸价收益率为 $\frac{2.85 - 3.00}{3.00} = -5.00\%$（虚假亏损），而总回报净值收益率为 $\frac{2.85 + 0.15}{3.00} - 1 = 0.00\%$（真实反映分红前后持有人总财富不变）。

   设持有视界为 $h \in \mathbb{Z}_+$（Horizon，持有期长度，单位：交易日；本项目情景预测主视界取 $h = 5$ 日），对应的 $h$ 日对数收益率 $r_t^{(h)}$（Log Return，无量纲小数）与简单收益率 $R_t^{(h)}$（Simple Return，无量纲小数）定义为：
   $$r_t^{(h)} = \ln\!\left(\frac{N_t}{N_{t-h}}\right), \quad R_t^{(h)} = \exp\!\left(r_t^{(h)}\right) - 1 = \frac{N_t}{N_{t-h}} - 1$$
   本项目现货底仓为华泰柏瑞上证红利 **ETF**（Exchange-Traded Fund，交易型开放式指数基金，代码 `510880`），对冲参照标的为华夏上证 50ETF（代码 `510050`），两者均采用红利再投资总回报净值计算收益率。

2. **交叉对冲（Cross-Hedging）与名义本金归一化**  
   由于中国内地交易所尚未挂牌针对上证红利指数的期权或期货，本项目采用关联度较高的上证 50 衍生品进行交叉对冲。记下标/上标 `fut`（Futures，股指期货，无量纲标签）、`put`（Put Option，看跌期权，无量纲标签）。由于 `510880` 净值量级 $N_t^{\text{spot}}$（现货总回报净值，无量纲）与 `510050` 市场价格 $S_t$（Spot Reference Price，对冲参照标的收盘价，单位：元/份）量级不同，所有头寸与损益统一归一化为**每 1 元名义本金的无量纲收益率**。

   设 $x_t = [x_t^{\text{fut}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^2$ 表示第 $t$ 日收盘调仓后以当日名义本金计量的衍生品持仓比例列向量（无量纲比例，负值表示空头、正值表示多头），其中 $x_t^{\text{fut}}$ 为股指期货名义本金比例，$x_t^{\text{put}}$ 为看跌期权对应标的名义本金比例。设 $s \in \{1, 2, \dots, S\}$（Scenario Index，情景索引，无量纲整数；$S$ 为情景总数，本项目主线取 $S = 300$），则在情景 $s$ 下，未来 $h$ 日组合总收益率 $W_t^{(s)}(x_t)$（Portfolio Wealth Return，无量纲小数）为：
   $$W_t^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t$$
   其中 $h_t^{(s)} = \exp\!\big(r_{\text{spot}, t \to t+h}^{(s)}\big) - 1$ 为情景 $s$ 下现货底仓在 $[t, t+h]$ 区间的简单收益率（无量纲小数），$\Sigma_{t,s} = [\Sigma_{t,s,\text{fut}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 2}$ 为情景 $s$ 下两项衍生品单位名义本金的无量纲损益行向量。将矩阵向量乘积 $\Sigma_{t,s} x_t$ 在本项目主线 2 资产设定下显式展开为：
   $$\Sigma_{t,s} x_t = \Sigma_{t,s,\text{fut}}\, x_t^{\text{fut}} + \Sigma_{t,s,\text{put}}\, x_t^{\text{put}}$$
   而在 `M6d`（里程碑 6d：跨品种期货对冲拓展）的 3 资产设定下，引入上证 50 股指期货 **IH**（SSE 50 Index Futures，上证 50 股指期货，无量纲标签）与沪深 300 股指期货 **IF**（CSI 300 Index Futures，沪深 300 股指期货，无量纲标签）联合看跌期权对冲，此时持仓向量为 $x_t = [x_t^{\text{IH}},\, x_t^{\text{IF}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^3$，单位名义本金损益行向量为 $\Sigma_{t,s} = [\Sigma_{t,s,\text{IH}},\, \Sigma_{t,s,\text{IF}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 3}$，乘积 $\Sigma_{t,s} x_t$ 显式展开为：
   $$\Sigma_{t,s} x_t = \Sigma_{t,s,\text{IH}}\, x_t^{\text{IH}} + \Sigma_{t,s,\text{IF}}\, x_t^{\text{IF}} + \Sigma_{t,s,\text{put}}\, x_t^{\text{put}}$$

### 1.2 股指期货与无套利持有成本定理
欧式远期/理论期货合约是在未来到期日 $T$（Expiry Day，合约到期交易日索引，离散整数）以约定价格交付标的一单位的协议。期货采用**逐日盯市**（**MTM**，Mark-to-Market，每日收盘按结算价结算当日盈亏并划转保证金的会计制度）：做空 1 单位名义本金的期货（$x^{\text{fut}} = -1$），若期货价格从 $F_{t-1}^{\text{mkt}}$ 跌至 $F_t^{\text{mkt}}$，空头当日获得正向现金流 $-(F_t^{\text{mkt}} - F_{t-1}^{\text{mkt}})/F_{t-1}^{\text{mkt}}$；反之则产生负向现金流。

设无风险连续复利年化利率为 $r_f > 0$（Risk-Free Rate，单位：$\text{年}^{-1}$，以 1 年期 **SHIBOR** [Shanghai Interbank Offered Rate，上海银行间同业拆放利率，年化无量纲小数] 为主源、2 年期中债国债收益率为备源），第 $t$ 日距到期日剩余年化期限为 $\tau_t = (T - t)/252 \ge 0$（Time to Expiry，剩余期限，单位：年）。

**命题 1（无分红资产持有成本定价）**：在无套利假设下，理论期货价格 $F_t$（Theoretical Futures Price，单位：元/份，与 $S_t$ 同量纲）满足：
$$F_t = S_t e^{r_f \tau_t}$$
*证明*：若 $F_t > S_t e^{r_f \tau_t}$，可在 $t$ 时刻以利率 $r_f$ 借入现金 $S_t$ 买入 1 单位现货，同时做空 1 单位期货；至到期日 $T$ 交割现货收款 $F_t$ 并偿还本息 $S_t e^{r_f \tau_t}$，锁定无风险正利润 $F_t - S_t e^{r_f \tau_t} > 0$。若 $F_t < S_t e^{r_f \tau_t}$，则反向借入现货卖出并将所得现金 $S_t$ 以利率 $r_f$ 放贷，同时做多期货，到期收款 $S_t e^{r_f \tau_t} - F_t > 0$。因此无套利均衡必有 $F_t = S_t e^{r_f \tau_t}$。$\blacksquare$

定义市场实际基差为 $B_t = S_t - F_t^{\text{mkt}}$（Basis，市场基差，单位：元/份或指数点），其中下标 `mkt`（Market，市场实际口径，无量纲标签）表示交易所真实行情价格。当 $B_t > 0$ 时称为贴水（Backwardation / Discount，期货低于现货），反之为升水（Contango / Premium）。由于到期日 $T$ 必须满足期现收敛 $F_T^{\text{mkt}} = S_T$，当市场长期处于贴水状态（如 $S_t = 3.00,\, F_t^{\text{mkt}} = 2.97,\, B_t = +0.03$ 即贴水 $1\%$）时，即使现货价格 $S_T = 3.00$ 横盘不动，期货价格也必从 $2.97$ 上涨收敛至 $3.00$，导致**期货空头承受固定的贴水收敛亏损** $(2.97 - 3.00)/3.00 = -1.00\%$。

在情景 $s$ 下，单位名义本金期货在 $t \to t+h$ 区间的无量纲损益 $\Sigma_{t,\text{fut}}^{(s)}$（等价于 $\Sigma_{t,s,\text{fut}}$，无量纲小数）由持有成本理论价格变化给出：
$$\Sigma_{t,\text{fut}}^{(s)} = \frac{S_{t+h}^{(s)} e^{r_f \tau_{t+h}} - S_t e^{r_f \tau_t}}{S_t}$$
其中 $S_{t+h}^{(s)}$ 为情景 $s$ 下第 $t+h$ 日的 50ETF 模拟价格（单位：元/份）。

### 1.3 欧式看跌期权与 Black–Scholes 公式的初等微积分推导
1. **期权契约的“权利–义务不对称性”与到期损益**  
   欧式看跌期权（European Put Option）赋予买方在未来到期日 $T$ **以约定行权价 $K > 0$（Strike Price，行权价，单位：元/份）卖出 1 单位标的资产的权利（而非义务）**。卖方则有义务在买方行权时按 $K$ 买入标的，为此买方须在签约时刻 $t$ 向卖方支付一笔不可退还的期初权利金 $P_{\text{BS}} \ge 0$（Premium，期权费/公允价格，单位：元/份）。  
   到期日 $T$ 时，若市场价 $S_T < K$，买方行使权利按 $K$ 卖出并按 $S_T$ 在市场买回，净收益 $K - S_T > 0$；若 $S_T \ge K$，买方放弃行权，收益为 $0$。因此到期损益函数 $g(S_T)$（Payoff Function，单位：元/份；记为 $g$ 以避免与标准正态分布函数 $\Phi$ 混淆）为分段线性凸函数：
   $$g(S_T) = \max(K - S_T, 0) = (K - S_T)\mathbf{1}_{\{S_T < K\}}$$
   其中 $\mathbf{1}_{\{\cdot\}}$ 为示性函数（Indicator Function，条件成立取 1、否则取 0，无量纲）。本项目取近月平值合约（$K = S_t$ 在月度建仓日锁定）。

2. **无套利定价分布、四条第一性原理与 Itô 修正项的初等推导**  
   设当前时刻 $t$ 距到期日剩余年化时间为 $\tau = (T - t)/252 > 0$（单位：年），标的价格波动率为 $\sigma > 0$（Volatility，年化波动率，无量纲小数）。在连续复利无风险利率 $r_f$ 的无套利定价分布 $\mathbb{Q}$（Pricing Distribution，无量纲概率测度）下，标的对数收益率与到期价格满足：
   $$\ln\!\left(\frac{S_T}{S_t}\right) \sim \mathcal{N}\!\left(\Big(r_f - \frac{1}{2}\sigma^2\Big)\tau,\; \sigma^2 \tau\right), \qquad S_T = S_t \exp\!\left(\Big(r_f - \frac{1}{2}\sigma^2\Big)\tau + \sigma\sqrt{\tau}\,Z\right), \quad Z \sim \mathcal{N}(0, 1)$$
   上述核心表达式背后的**四条数学与金融第一性原理**逐一推导如下：
   - **① 几何复利与对数正态性**：将区间 $[t, T]$ 划分为 $n$ 个极短交易步 $\Delta t = \tau / n$，由复利累乘 $S_T = S_t \prod_{i=1}^n e^{r_i}$ 取对数得 $\ln(S_T/S_t) = \sum_{i=1}^n r_i$。由独立同分布小步长求和的**中心极限定理（CLT）**，$\ln(S_T/S_t)$ 趋近正态分布，再取指数还原得 $S_T = S_t \exp(\cdot) > 0$，从结构上保证资产价格严格非负。
   - **② 方差的时间可加性与 $\sigma\sqrt{\tau}$ 尺度**：设 1 个交易年（252 日）对数收益率总方差为 $\sigma^2$，则每小步 $\Delta t$ 的独立方差为 $\sigma^2 \Delta t$。经过总时长 $\tau$ 年（共 $n = \tau / \Delta t$ 步），独立随机增量的方差直接相加：$\mathrm{Var}\!\left(\ln\frac{S_T}{S_t}\right) = n \cdot \sigma^2 \Delta t = \sigma^2 \tau$，因此对数收益率的标准差必然为 $\sigma\sqrt{\tau}$。
   - **③ 配方法求期望、Itô 修正项与三大几何直觉**：先用初等积分配方法计算标准正态变量指数矩（对任意实数 $a \in \mathbb{R}$）：
     $$\mathbb{E}[e^{aZ}] = \int_{-\infty}^{+\infty} e^{az}\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}z^2}\,\mathrm{d}z = e^{\frac{1}{2}a^2} \int_{-\infty}^{+\infty}\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}(z-a)^2}\,\mathrm{d}z = e^{\frac{1}{2}a^2}$$
     令 $\ln(S_T/S_t) = \mu_\tau + \sigma\sqrt{\tau}\,Z$，代入 $a = \sigma\sqrt{\tau}$ 得 $\mathbb{E}^{\mathbb{Q}}[S_T] = S_t e^{\mu_\tau + \frac{1}{2}\sigma^2\tau}$。为使无套利定价分布下标的期望回报率等于无风险利率 $r_f$（即 $\mathbb{E}^{\mathbb{Q}}[S_T] = S_t e^{r_f \tau}$），必须令 $\mu_\tau + \frac{1}{2}\sigma^2\tau = r_f\tau$，解得漂移项 $\mu_\tau = (r_f - \frac{1}{2}\sigma^2)\tau$。  
     **Itô 修正项 $-\frac{1}{2}\sigma^2\tau$ 的二阶 Taylor 推导**：对 $f(S) = \ln S$ 在 $S$ 处做二阶 Taylor 展开：$\Delta \ln S \approx \frac{\Delta S}{S} - \frac{1}{2}\left(\frac{\Delta S}{S}\right)^2$。当价格相对变动 $\frac{\Delta S}{S} = r_f\Delta t + \sigma\sqrt{\Delta t}\,Z_i$ 时，平方项期望为 $\mathbb{E}\!\left[\left(\frac{\Delta S}{S}\right)^2\right] = \sigma^2 \Delta t + o(\Delta t)$，与 $\Delta t$ 同阶；在 $\Delta t \to 0$ 累加 $n = \tau/\Delta t$ 步时该二阶项不会消失，而是精确收敛为 $-\frac{1}{2}\sigma^2\tau$。其背后有**三大纯数学/几何直觉**：
     1. *波动率损耗（Volatility Drag）*：若资产先涨 $+\delta$ 再跌 $-\delta$（算术平均收益率为 $0$），两期复利净值为 $(1+\delta)(1-\delta) = 1 - \delta^2 < 1$，净亏损 $\delta^2$ 正比于波动率平方；
     2. *凹凸性与弦中点（Jensen 不等式）*：$\ln S$ 严格上凹（$f''(S) = -1/S^2 < 0$），对称两点连线（弦）的中点必低于曲线；对偶地，$e^X$ 严格下凸，弦中点比曲线中点高出 $+\frac{1}{2}\sigma^2\tau$（如图 1(a)(b) 所示）；
     3. *高频锯齿穿过弯曲函数与期权 $\Gamma_P$ 同源*：随机锯齿穿过二阶导数非零的弯曲函数时会产生系统性偏置 $\frac{1}{2}f''\sigma^2\tau$——这与后文欧式看跌期权二阶凸性 $\Gamma_P = \frac{\partial^2 P_{\text{BS}}}{\partial S_t^2} > 0$（波动率越大、期权买方因正凸性获得的期望超额保护越高）在数学上完全同源。
   - **④ 动态局部对冲复制消去真实漂移率 $\mu_{\text{real}}$**：构造“1 份看跌期权空头/多头 + $-\Delta_P$ 份标的现货”的瞬时无风险对冲组合 $\Pi_t = P_{\text{BS}}(S_t, t) - \Delta_P S_t$，标的的随机涨跌项在瞬时精确相互抵消，组合确定性收益必等于无风险利率 $r_f$。因此标的资产的真实期望漂移率 $\mu_{\text{real}}$ 被对冲复制完全消去，BS 定价公式中仅出现 $r_f$ 与 $\sigma$。

3. **Black–Scholes 看跌期权公式的五步初等积分推导**  
   基于无套利折现定价原理，时刻 $t$ 基于 **BS**（Black–Scholes，布莱克–斯科尔斯期权定价模型）的期权公允价格等于到期期望损益按无风险利率折现：$P_{\text{BS}} = e^{-r_f\tau}\mathbb{E}^{\mathbb{Q}}[g(S_T)]$。下面仅用初等微积分与正态分布完成全部推导：
   - **第 1 步（标准化随机变量）**：引入标准正态变量 $Z \sim \mathcal{N}(0, 1)$（概率密度函数 $\phi(z) = \frac{1}{\sqrt{2\pi}}e^{-z^2/2}$，累积分布函数 $\Phi(z) = \int_{-\infty}^z \phi(u)\mathrm{d}u$，均无量纲），将 $S_T$ 写为：
     $$S_T(z) = S_t \exp\!\left(\Big(r_f - \frac{1}{2}\sigma^2\Big)\tau + \sigma\sqrt{\tau}\,z\right)$$
   - **第 2 步（求解行权概率边界）**：求解行权条件 $S_T < K$ 等价于对数不等式 $\ln S_t + (r_f - \frac{1}{2}\sigma^2)\tau + \sigma\sqrt{\tau}Z < \ln K$，移项整理得：
     $$S_T < K \iff Z < -d_2, \quad \text{其中 } d_2 = \frac{\ln(S_t/K) + (r_f - \frac{1}{2}\sigma^2)\tau}{\sigma\sqrt{\tau}}$$
     此处 $\Phi(-d_2) = \mathbb{Q}(Z < -d_2) = \mathbb{Q}(S_T < K)$ 的金融含义即为**定价分布下的期权到期行权概率**（无量纲实数 $d_2$，见图 1(c)）。
   - **第 3 步（拆分期望积分与折现因子精确抵消）**：  
     1. *丢弃零损益区域*：当 $Z \ge -d_2$ 时 $S_T \ge K$，期权损益 $g(S_T) = 0$，故积分上限可收紧至 $-d_2$；  
     2. *线性拆分为两项积分 $I_1 - I_2$*：
        $$P_{\text{BS}} = e^{-r_f\tau}\int_{-\infty}^{-d_2} \big(K - S_T(z)\big)\phi(z)\,\mathrm{d}z = \underbrace{e^{-r_f\tau}\int_{-\infty}^{-d_2} K\,\phi(z)\,\mathrm{d}z}_{I_1} - \underbrace{e^{-r_f\tau}\int_{-\infty}^{-d_2} S_T(z)\,\phi(z)\,\mathrm{d}z}_{I_2}$$
     3. *将常数 $K$ 提出 $I_1$*：$I_1 = K e^{-r_f\tau}\int_{-\infty}^{-d_2} \phi(z)\,\mathrm{d}z = K e^{-r_f\tau}\Phi(-d_2)$；  
     4. *将 $S_T(z) = S_t e^{+r_f\tau} e^{-\frac{1}{2}\sigma^2\tau + \sigma\sqrt{\tau}z}$ 代入 $I_2$ 并显式抵消折现因子*：注意折现因子 $e^{-r_f\tau}$ 与价格中的漂移因子 $e^{+r_f\tau}$ 乘积为 $1$（即 $e^{-r_f\tau} \cdot S_t \cdot e^{+r_f\tau} = S_t$），于是：
        $$I_2 = e^{-r_f\tau} \cdot S_t \cdot e^{+r_f\tau} \int_{-\infty}^{-d_2} e^{-\frac{1}{2}\sigma^2\tau + \sigma\sqrt{\tau}z}\,\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}z^2}\,\mathrm{d}z = S_t \int_{-\infty}^{-d_2} e^{-\frac{1}{2}\sigma^2\tau + \sigma\sqrt{\tau}z}\,\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}z^2}\,\mathrm{d}z$$
        即得 $P_{\text{BS}} = K e^{-r_f\tau}\Phi(-d_2) - S_t \int_{-\infty}^{-d_2} e^{-\frac{1}{2}\sigma^2\tau + \sigma\sqrt{\tau}z}\,\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}z^2}\,\mathrm{d}z$。

   ![图1：对数正态密度、Itô 修正间隙与波动率损耗原理图](figures/sg_fig1_lognormal_ito.png)

   - **第 4 步（指数内配平方）**：将第二项被积函数的指数合并并配成完全平方：
     $$-\frac{1}{2}\sigma^2\tau + \sigma\sqrt{\tau}z - \frac{1}{2}z^2 = -\frac{1}{2}\Big(z^2 - 2\sigma\sqrt{\tau}z + \sigma^2\tau\Big) = -\frac{1}{2}\big(z - \sigma\sqrt{\tau}\big)^2$$
   - **第 5 步（换元积分完成）**：令 $y = z - \sigma\sqrt{\tau}$（则 $\mathrm{d}y = \mathrm{d}z$，上限变为 $-d_2 - \sigma\sqrt{\tau} = -d_1$，其中 $d_1 = d_2 + \sigma\sqrt{\tau} = \frac{\ln(S_t/K) + (r_f + \frac{1}{2}\sigma^2)\tau}{\sigma\sqrt{\tau}}$），第二项积分化为 $\int_{-\infty}^{-d_1} \frac{1}{\sqrt{2\pi}}e^{-y^2/2}\mathrm{d}y = \Phi(-d_1)$。最终得到 BS 看跌期权解析定价公式：
     $$P_{\text{BS}}(S_t, K, \tau, r_f, \sigma) = K e^{-r_f \tau} \Phi(-d_2) - S_t \Phi(-d_1)$$
     边界情形：当 $\tau \le 0$ 时取到期损益 $\max(K - S_t, 0)$；当 $\sigma \le 0$ 时取贴现内在价值 $\max(K e^{-r_f \tau} - S_t, 0)$。

4. **Greeks 几何意义、隐含波动率唯一性与数值算例**  
   对上述公式直接求偏导，得到期权价格对标的现价与波动率的敏感度指标（Greeks，希腊字母风险指标）：
   $$\Delta_P = \frac{\partial P_{\text{BS}}}{\partial S_t} = \Phi(d_1) - 1 = -\Phi(-d_1) \in [-1, 0], \quad \Gamma_P = \frac{\partial^2 P_{\text{BS}}}{\partial S_t^2} = \frac{\phi(d_1)}{S_t \sigma \sqrt{\tau}} > 0, \quad \mathcal{V}_P = \frac{\partial P_{\text{BS}}}{\partial \sigma} = S_t \phi(d_1) \sqrt{\tau} > 0$$
   其中 $\Delta_P$（Delta，价格一阶敏感度，无量纲）表示标的价格涨跌 1 元时看跌期权价格的切线斜率；$\Gamma_P$（Gamma，价格二阶凸性敏感度，单位：$[\text{元/份}]^{-1}$）恒正，说明看跌期权价格曲线严格下凸（标的暴跌时切线斜率 $|\Delta_P|$ 迅速趋近于 1 提供全额下行保护，暴涨时 $|\Delta_P|$ 趋近于 0 自动“松手”少亏）；$\mathcal{V}_P$（Vega，波动率一阶敏感度，单位：元/份）恒正，说明 $P_{\text{BS}}$ 是关于 $\sigma \in (0, +\infty)$ 的**严格单调递增连续函数**。由反函数存在定理，给定市场交易价格 $P^{\text{mkt}} \in (\max(K e^{-r_f\tau} - S_t, 0),\, K e^{-r_f\tau})$，方程 $P_{\text{BS}}(S_t, K, \tau, r_f, \sigma) = P^{\text{mkt}}$ 存在**唯一**正实数解 $\sigma_{\text{IV}}$，称为**隐含波动率**（**IV**，Implied Volatility，年化无量纲小数）。对应地，**RV**（Realized Volatility，已实现波动率，年化无量纲小数）度量历史实际波动水平，两者之差定义为波动率风险溢价 **VRP**（Volatility Risk Premium，无量纲年化小数）：$\text{VRP} = \text{IV} - \text{RV}$。

   **具体数值算例（Python 实算校验）**：取平值看跌期权 $S_t = 3.00$ 元、$K = 3.00$ 元、$\tau = 30/252 \approx 0.1190$ 年、$r_f = 0.02$、$\sigma = 0.20$：
   - 计算得 $\sigma\sqrt{\tau} = 0.0690$，$d_2 = 0.0000$（行权概率 $\Phi(-d_2) = 50.00\%$），$d_1 = 0.0690$（$\Phi(-d_1) = 47.25\%$）；
   - 公允权利金 $P_{\text{BS}} = 3.00 e^{-0.02\times 30/252}\times 0.5000 - 3.00 \times 0.4725 = 0.0790$ 元/份（约占现货现价 $2.63\%$）；
   - 敏感度：$\Delta_P = -0.4725$（现货跌 $0.10$ 元时一阶近似涨 $+0.0473$ 元），$\Gamma_P = 1.9225\ \text{元}^{-1}$，$\mathcal{V}_P = 0.4120$ 元/份（年化波动率上升 $+1\%$ 时权利金涨 $+0.00412$ 元）；
   - **非对称凸性保护验证**：若标的瞬间下跌 $-5\%$（$S = 2.85$），精确重定价得 $P_{\text{BS}}(2.85) = 0.1712$ 元，期权盈利 $+0.0923$ 元（占名义本金 $+3.08\%$）；若标的瞬间上涨 $+5\%$（$S = 3.15$），得 $P_{\text{BS}}(3.15) = 0.0282$ 元，期权仅亏损 $-0.0508$ 元（占名义本金 $-1.69\%$）。相比线性一阶近似的对称盈亏 $\pm 2.36\%$，凸性 $\Gamma_P > 0$ 带来了“下跌多赚 $+0.71\%$、上涨少亏 $+0.67\%$”的天然尾部保护（见图 2）。

   ![图2：Black–Scholes 看跌期权凸性、Greeks 敏感度与隐含波动率唯一性](figures/sg_fig2_bs_payoff_greeks.png)

   情景 $s$ 下单位名义本金看跌期权在 $t \to t+h$ 区间的无量纲损益 $\Sigma_{t,\text{put}}^{(s)}$（等价于 $\Sigma_{t,s,\text{put}}$，无量纲小数）为：
   $$\Sigma_{t,\text{put}}^{(s)} = \frac{P_{\text{BS}}\!\left(S_{t+h}^{(s)}, K, \tau_{t+h}, r_f, \sigma_{50, t+h}^{(s)} + \delta_{\text{VRP}}\right) - P_{\text{BS}}\!\left(S_t, K, \tau_t, r_f, \sigma_{50, t} + \delta_{\text{VRP}}\right)}{S_t}$$
   其中 $\sigma_{50, t}$ 与 $\sigma_{50, t+h}^{(s)}$ 分别为当期与情景 $s$ 下的 50ETF 隐含波动率状态（无量纲年化小数），$\delta_{\text{VRP}} \ge 0$ 为外生波动率风险溢价偏移量（无量纲年化小数；基准回测设 $\delta_{\text{VRP}} = 0$，敏感性测试取 $\{0\%, 2\%, 4\%\}$）。

### 1.4 交易摩擦折算与月度合约展期算子
1. **无量纲线性交易成本向量 $c_t = [c_{t,\text{fut}},\, c_{t,\text{put}}]^\top \in \mathbb{R}_+^2$ 与平方根市场冲击**：  
   先定义上标 `eff`（Effective，有效继承仓位状态，无量纲标签；具体展期重置规则见本节第 2 点），记 $x_{t-1,j}^{\text{eff}}$ 为第 $t$ 日调仓前有效继承的资产 $j \in \{\text{fut}, \text{put}\}$ 持仓比例。
   - 期货：$c_{t,\text{fut}} = (\text{fee}_{\text{bps}} + \text{slippage}_{\text{bps}}) \times 10^{-4}$（无量纲比例），其中 **bps**（Basis Points，基点，$1\text{ bps} = 10^{-4}$）为万分之一单位，$\text{fee}_{\text{bps}}$ 为手续费基点数，$\text{slippage}_{\text{bps}}$ 为半价差滑点基点数（基准取 $(0.4 + 0.75) \times 10^{-4} = 1.15 \times 10^{-4}$）；
   - 期权：$c_{t,\text{put}} = \frac{2.0 / \text{unit}_t + 1.5 \times \text{Tick}}{S_t}$（无量纲比例），其中 $\text{unit}_t$（Contract Unit / Multiplier，合约乘数，单位：份/张，常规为 10,000 份/张，分红除权调整合约取交易所调整值），$\text{Tick} = 0.0001$（Minimum Price Tick，最小变动价位，单位：元/份），即按 2.0 元/张固定手续费与 1.5 Tick 半价差滑点折算为名义本金比例。**数值示例**：当 $S_t = 3.00$ 元/份、$\text{unit}_t = 10{,}000$ 份/张时，$c_{t,\text{put}} = \frac{2.0/10000 + 1.5 \times 0.0001}{3.00} = \frac{0.00035}{3.00} = 1.1667 \times 10^{-4}$（约 $1.17\text{ bps}$）；
   - 平方根市场冲击：回测结算在基础线性成本上额外计入平方根 **ADV**（Average Daily Volume，20 日滚动日均成交量，记为 $\text{ADV}_{20}$，单位：张/日）市场冲击项 $\eta \cdot \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,j}, 0)} \cdot \text{traded}_{t,j}$（无量纲成本率），其中 $\eta = 0.10$（Market Impact Coefficient，市场冲击系数，无量纲），$\sigma_{t}^{\text{daily}}$ 为当日日频波动率估计（无量纲小数），$\text{part}_{t,j}$（Participation Rate，当日换手张数占 $\text{ADV}_{20}$ 的比例，无量纲），$\text{traded}_{t,j} = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$（当日名义本金换手比例，无量纲）。**数值示例**：若日波动率 $\sigma_t^{\text{daily}} = 0.015$、成交量占比 $\text{part}_{t,j} = 4\%$，则额外冲击费率为 $0.10 \times 0.015 \times \sqrt{0.04} = 3.00 \times 10^{-4}$（$3.00\text{ bps}$）。

2. **月度合约锁定与强制展期算子**：  
   按照交易所到期规则，上交所 50ETF 期权到期日为该自然月第 4 个星期三，中金所 `IH`/`IF` 股指期货到期日为第 3 个星期五（遇节假日顺延，代码均直接锚定交易所真实 `expire_date`）。记下标 `active`（Active Contract，当前主力/近月锁定合约）与 `next`（Next Contract，下一有效月份合约），设展期阈值 $L = 5$ 个交易日，定义强制展期日集合 $\mathcal{R} = \{t : T_{\text{active}} - t \le 5\}$（Rollover Set，离散交易日集合）：
   - **非展期日（$t \notin \mathcal{R}$）**：维持当前合约 $(K, T_{\text{active}})$ 不变，剩余期限 $\tau_t = (T_{\text{active}} - t)/252$ 逐日递减，有效继承仓位满足 $x_{t-1}^{\text{eff}} = x_{t-1}$；
   - **展期日（$t \in \mathcal{R}$）**：旧合约在 $t$ 日收盘强制全额平仓结算，线性平仓成本 $\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}|$ 显式展开为期货与期权两项之和：
     $$\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}| = c_{t,\text{fut}} |x_{t-1,\text{fut}}| + c_{t,\text{put}} |x_{t-1,\text{put}}|$$
     （若计入平方根市场冲击，则两项分别附带 $\eta \sigma_t^{\text{daily}} \sqrt{\max(\text{part}_{t,j}, 0)}$ 项，详见第 4 章）。随后继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$，并锚定下一有效月份新合约 $(K_{\text{new}} = S_t, T_{\text{next}})$ 从零建仓。

---

## 第 2 章 条件波动率预测与无泄漏情景生成

### 2.1 为什么 GJR-GARCH 必须拟合在日频收益率上？
设历史日频交易日索引为 $\tau \in \mathbb{Z}_+$（Historical Day Index，离散整数，单位：交易日），日频对数收益率为 $r_\tau^{(1)} = \ln(N_\tau / N_{\tau-1})$（无量纲小数），5 日重叠对数收益率为 $r_\tau^{(5)} = \sum_{k=0}^4 r_{\tau-k}^{(1)}$（其中 $k \in \{0, 1, 2, 3, 4\}$ 为日滞后索引，无量纲整数）。将 $\tau$ 日与 $\tau-1$ 日的 5 日重叠对数收益率显式展开并列对比：
$$r_\tau^{(5)} = r_\tau^{(1)} + \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}}$$
$$r_{\tau-1}^{(5)} = \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}} + r_{\tau-5}^{(1)}$$
即便 $r_\tau^{(1)}$ 为独立同分布的白噪声（方差 $\mathrm{Var}(r_\tau^{(1)}) = \sigma_0^2$，不同交易日之间 $\mathrm{Cov}(r_i^{(1)}, r_j^{(1)}) = 0\ (i \ne j)$），利用协方差的双线性展开：
$$\mathrm{Cov}\big(r_\tau^{(5)}, r_{\tau-1}^{(5)}\big) = \mathrm{Cov}\!\left(r_\tau^{(1)} + \sum_{k=1}^4 r_{\tau-k}^{(1)},\; \sum_{k=1}^4 r_{\tau-k}^{(1)} + r_{\tau-5}^{(1)}\right) = \sum_{k=1}^4 \mathrm{Var}\big(r_{\tau-k}^{(1)}\big) = 4\sigma_0^2$$
而 $\mathrm{Var}(r_\tau^{(5)}) = 5\sigma_0^2$，因此其一阶理论自相关系数 $\rho_1$（First-Order Autocorrelation，无量纲系数 $\in [-1, 1]$）恒为：
$$\rho_1(r_\tau^{(5)}) = \frac{\mathrm{Cov}(r_\tau^{(5)}, r_{\tau-1}^{(5)})}{\mathrm{Var}(r_\tau^{(5)})} = \frac{4\sigma_0^2}{5\sigma_0^2} = \frac{4}{5} = 0.80$$
即重叠 5 日序列必然呈现强 **MA(4)**（Moving Average of order 4，4 阶移动平均过程）伪自相关，直接喂给 GARCH 模型会导致极大似然估计参数严重偏误及不收敛。因此，**GJR-GARCH**（Glosten–Jagannathan–Runkle Generalized Autoregressive Conditional Heteroskedasticity，GJR 广义自回归条件异方差模型，具体为 GJR-GARCH(1,1)-$t$）必须拟合在日频序列 $r_\tau^{(1)}$ 上：
$$\sigma_{1,\tau}^2 = \omega + \left(\alpha + \gamma \mathbf{1}_{\{r_{\tau-1}^{(1)} < 0\}}\right) (r_{\tau-1}^{(1)})^2 + \beta \sigma_{1,\tau-1}^2$$
其中 $\sigma_{1,\tau}^2$ 为第 $\tau$ 日的 1 日条件方差（无量纲），$\omega > 0$ 为条件方差常数项（无量纲），$\alpha \ge 0$ 为滞后平方收益率冲击系数（无量纲），$\gamma > 0$ 为负向收益率冲击的非对称放大系数（杠杆效应，无量纲），$\beta \ge 0$ 为条件方差一阶自回归滞后系数（无量纲）。

**平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 与 5 步方差递推的初等推导**：设 $r_{\tau-1}^{(1)} = \sigma_{1,\tau-1} z_{\tau-1}$，其中标准化扰动 $z_{\tau-1}$ 与 $\sigma_{1,\tau-1}$ 独立且关于零对称分布（$\mathbb{E}[z_{\tau-1}^2] = 1$）。由于对称性，负冲击占一半概率且不改变 $z_{\tau-1}^2$ 的大小，故 $\mathbb{E}[\mathbf{1}_{\{z_{\tau-1} < 0\}} z_{\tau-1}^2] = \frac{1}{2}\mathbb{E}[z_{\tau-1}^2] = \frac{1}{2}$。对 GJR-GARCH 方程取条件期望得单步方差递推公式：
$$\mathbb{E}_t[\sigma_{1, t+h}^2] = \omega + \left(\alpha + \frac{1}{2}\gamma + \beta\right)\mathbb{E}_t[\sigma_{1, t+h-1}^2], \quad h = 1, 2, 3, 4, 5$$
仅当收缩因子 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 时，该一阶线性递推方程才不会发散至无穷大（即过程平稳）。在调仓日 $t$，对未来 5 个交易日递归计算 $\mathbb{E}_t[\sigma_{1, t+h}^2]$ 并累加，得到 5 日条件波动率预测 $\hat{\sigma}_{t+5|t}$（无量纲小数），其求和号显式展开为：
$$\hat{\sigma}_{t+5|t} = \sqrt{\sum_{h=1}^5 \mathbb{E}_t[\sigma_{1, t+h}^2]} = \sqrt{\mathbb{E}_t[\sigma_{1,t+1}^2] + \mathbb{E}_t[\sigma_{1,t+2}^2] + \mathbb{E}_t[\sigma_{1,t+3}^2] + \mathbb{E}_t[\sigma_{1,t+4}^2] + \mathbb{E}_t[\sigma_{1,t+5}^2]}$$
当单次极大似然不收敛或平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta \ge 0.999$ 被违背时，自动回退至严格因果 **EWMA**（Exponentially Weighted Moving Average，指数加权移动平均，衰减系数 $\lambda_{\text{ewma}} = 0.94$，无量纲）：$\hat{\sigma}_{t+5|t}^{\text{ewma}} = \sqrt{5\,\sigma_{1,t}^2}$。

### 2.2 Chronos-Bolt 与 9 分位网格退化问题
1. **9 分位点网格无法支撑 95% CVaR 的数学原因**：  
   **CVaR**（Conditional Value at Risk，条件在险价值，无量纲损失率）在置信水平 $\beta = 0.95$ 下度量最坏 $1 - \beta = 5\%$ 尾部的条件期望损失。若直接取 `Chronos-Bolt` 原生 9 个等概率分位点（$S = 9$，单点概率 $p_s = 1/9 \approx 11.11\%$），由于单个分位点所占概率质量 $11.11\% > 1 - \beta = 5\%$，Rockafellar–Uryasev 目标中的“最差 5% 尾部平均”被迫完全落在唯一的最差样本点上，退化为单一边界分位点（约 10% 分位数），无法刻画 5% 极端左尾；而扩展至 $S = 300$ 后，最差 $5\%$ 尾部包含 $(1 - 0.95) \times 300 = 15$ 个独立样本点，能够稳定解析期权非线性凸性区间。

2. **Chronos-Bolt 条件波动尺度 + 成对历史标准化残差自助法（Paired FHS，$S=300$）**：  
   其中 **FHS**（Filtered Historical Simulation，滤波历史模拟法）与 **SAA**（Sample Average Approximation，样本均值近似/历史经验抽样法）共同构成多模型情景池。在每个调仓日 $t$，对 `510880` 与 `510050` 分别输入过去 252 个交易日的对数 5 日实现波动率序列 $\ln \text{RV}_{5,\tau}$（5-Day Realized Volatility，无量纲），由 `Chronos-Bolt` 输出第 5 步条件中位数并取指数还原得到 $\hat{\sigma}_{\text{spot}, t+5|t}$ 与 $\hat{\sigma}_{50, t+5|t}$（5 日条件波动率预测，无量纲小数）。

   随后计算历史向后 5 日收益率的事前标准化残差（上标 `ex-ante`：Before the Event，严格基于 $\tau - 5$ 日信息的事前条件预测口径）。**为什么要除以事前条件波动率？**因为金融收益率存在显著的“波动率聚集”效应（异方差性）：危机时期 5 日波动率可能是平静时期的 3–5 倍，直接抽样原始历史收益率会把不同尺度的时期混为一谈；除以事前预测尺度 $\hat{\sigma}_{\tau|\tau-5}^{\text{ex-ante}}$ 后，所得标准化残差近似同方差平稳，方可跨时期公平抽样再乘以当前预测波动率。同时，**以真实平值看跌期权隐含波动率 `iv_atm_put` 的 5 日对数变化为主锚**（下标 `atm`：At-The-Money，平值合约；仅在 `2015-02-10` 之前无期权上市历史及 5 日衔接过渡期回退至 `dlog_vol_50`，消除跨序列阶跃跳变）：
   $$z_\tau^{\text{spot}} = \frac{r_\tau^{(5),\text{spot}}}{\hat{\sigma}_{\text{spot}, \tau|\tau-5}^{\text{ex-ante}}}, \quad z_\tau^{50} = \frac{r_\tau^{(5),50}}{\hat{\sigma}_{50, \tau|\tau-5}^{\text{ex-ante}}}, \quad \Delta \ln \sigma_{50,\tau} = \ln\!\left(\frac{\text{IV}_{\text{atm}, \tau}}{\text{IV}_{\text{atm}, \tau-5}}\right)$$
   其中 $z_\tau^{\text{spot}}, z_\tau^{50}$ 为无量纲标准化残差，$\Delta \ln \sigma_{50,\tau}$ 为平值隐含波动率 5 日对数变化（无量纲）。从过去 $W = 500$ 个交易日残差池（$\tau \in [t - W + 1, t]$，严格无前视泄漏）中**按同一历史日期成对有放回抽取** $S = 300$ 组三元组 $(z_\tau^{\text{spot}}, z_\tau^{50}, \Delta \ln \sigma_{50,\tau})$——**成对抽样**确保了历史危机日中“红利 ETF 暴跌、50ETF 暴跌、隐含波动率飙升”三者的联合尾部相关性被完整保留。还原平值波动率情景后，再通过 `compute_contract_scenario_iv` 按当日锁定合约自身隐含波动率 $\sigma_{\text{opt}, t}$（即 `opt_iv[t]`，无量纲年化小数）做乘性比例外推（避免用平值 IV 直接覆盖深度实值合约而产生虚构的波动率骤降 IV Crush）：
   $$r_{\text{spot}, t+5}^{(s)} = z_\tau^{\text{spot}} \hat{\sigma}_{\text{spot}, t+5|t}, \quad r_{50, t+5}^{(s)} = z_\tau^{50} \hat{\sigma}_{50, t+5|t}, \quad \sigma_{\text{contract}, t+5}^{(s)} = \text{clip}\!\left(\sigma_{\text{opt}, t} \cdot \frac{\text{IV}_{\text{atm}, t}\exp(\Delta \ln \sigma_{50,\tau})}{\text{IV}_{\text{atm}, t}},\; \sigma_{\text{floor}},\; \sigma_{\max}\right)$$
   其中 $\sigma_{\text{contract}, t+5}^{(s)}$ 为情景 $s$ 下当日锁定合约在 $t+5$ 日的模拟隐含波动率（无量纲年化小数），$\text{clip}(v, a, b) = \min(\max(v, a), b)$ 为截断函数（将数值 $v$ 限制在上下界 $[a, b]$ 内），$\sigma_{\text{floor}}, \sigma_{\max}$ 为波动率上下界截断阈值（无量纲年化小数）。该方法使 SAA、GJR-GARCH 与 Chronos-Bolt 在完全相同的样本外残差池上公平对比。在 `M6d`（`IF` / `IH+IF`）拓展中，`IF` 期货情景采用与 `IH` 完全一致的 `Chronos-Bolt-Tiny + Paired FHS` 方法论（对 `IF` 5 日对数已实现波动率 $\ln \text{RV}_{5,\tau}^{\text{IF}}$ 因果预测并与 `scenarios_chronos_bolt.npz` 同种子成对抽样）。如图 3 所示，日频拟合避开了 5 日重叠 $\rho_1=0.80$ 自相关陷阱，而 $S=300$ 成对残差抽样可稳定解析最差 $5\%$（15 个情景）联合左尾。

   ![图3：5 日重叠收益率自相关陷阱与 S=9 分位退化 vs S=300 Paired FHS 对比](figures/sg_fig3_overlap_and_fhs.png)

---

## 第 3 章 凸优化建模、等价证明与拓展模型

### 3.1 $L_1$ 换手成本的线性化与互补性条件
引入非负买入增量向量 $u_t^+ = [u_{t,\text{fut}}^+, u_{t,\text{put}}^+]^\top \ge \mathbf{0}$ 与非负卖出增量向量 $u_t^- = [u_{t,\text{fut}}^-, u_{t,\text{put}}^-]^\top \ge \mathbf{0}$（Turnover Increment Vectors，无量纲比例，$u_t^+, u_t^- \in \mathbb{R}_+^2$），令持仓状态转移满足：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \in \mathbb{R}_+^2$$
设换手成本惩罚权重为 $\alpha \ge 0$（Turnover Penalty Weight，无量纲，用于扫描有效前沿；注意此处 $\alpha$ 与第 2.1 节 GARCH 参数语义独立）。将 $L_1$ 换手惩罚项 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 按 $j=1$（`fut`）与 $j=2$（`put`）显式展开为：
$$\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-) = \alpha c_t^\top (u_t^+ + u_t^-) = \alpha c_{t,\text{fut}} (u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}} (u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$

**命题 2（互补性条件）**：当目标函数包含 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 且 $\alpha c_{t,j} > 0$ 时，任何全局最优解必满足 $u_{t,j}^+ \cdot u_{t,j}^- = 0$，从而 $u_{t,j}^+ + u_{t,j}^- = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$。  
*证明*：若存在分量满足 $\delta = \min(u_{t,j}^+, u_{t,j}^-) > 0$（无量纲扰动量），则构造新解 $\tilde{u}_{t,j}^+ = u_{t,j}^+ - \delta \ge 0,\; \tilde{u}_{t,j}^- = u_{t,j}^- - \delta \ge 0$。新解保持 $x_t$ 与所有组合收益及约束完全不变，而目标函数严格下降 $2 \alpha c_{t,j} \delta > 0$，与最优性矛盾。$\blacksquare$

### 3.2 主线三大凸优化模型（COPT 求解）
主线模型均由 **COPT**（Cardinal Optimizer，杉数优化求解器）求解。按目标与约束的几何结构，凸优化问题分为三类：**LP**（Linear Programming，线性规划：线性目标函数 + 多面体线性不等式约束）、**QP**（Quadratic Programming，二次规划：凸二次目标函数 + 线性约束）与 **SOCP**（Second-Order Cone Programming，二阶锥规划：线性目标函数 + 欧氏范数锥约束 $\|Ax+b\|_2 \le c^\top x + d$）。

在固定名义本金口径下，情景 $s \in \{1, 2, \dots, S\}$（本项目 $S = 300$）的组合收益率为 $W^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t = h_t^{(s)} + \Sigma_{t,s,\text{fut}} x_t^{\text{fut}} + \Sigma_{t,s,\text{put}} x_t^{\text{put}}$，其 300 个情景样本均值 $\bar{W}(x_t)$（无量纲小数）显式展开为：
$$\bar{W}(x_t) = \frac{1}{S}\sum_{s=1}^S W^{(s)}(x_t) = \frac{1}{300}\Big(W^{(1)}(x_t) + W^{(2)}(x_t) + \dots + W^{(300)}(x_t)\Big)$$
所有主线模型共用纯防守仓位约束与线性保证金约束：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \ge \mathbf{0}, \quad x_t^{\text{fut}} \in [-1, 0], \quad x_t^{\text{put}} \in [0, 1]$$
$$0.12 |x_t^{\text{fut}}| + \frac{P_t^{\text{opt}}}{S_t} x_t^{\text{put}} \le 0.30$$
其中 $P_t^{\text{opt}}$（Option Market Price，当日锁定看跌期权市场价格，单位：元/份）与 $S_t$ 之比 $P_t^{\text{opt}} / S_t$ 为单位名义本金期权权利金占现货名义本金比例（无量纲），0.12 为期货保证金比例下限，0.30 为组合衍生品总保证金与权利金占用上限。（实现中将 $x_t^{\text{fut}} = x_t^{\text{fut}+} - x_t^{\text{fut}-}$ 线性拆分为非负变量以统一兼容后续多单放宽实验。）

1. **最小方差 QP / 标准差 SOCP**（对称二次风险度量）：  
   在 $S = 300$ 情景下显式展开目标函数中的方差求和与 $L_1$ 换手项：
   $$\min_{x_t, u_t^+, u_t^-} \;\; \frac{1}{300}\Big[\big(W^{(1)}(x_t) - \bar{W}(x_t)\big)^2 + \big(W^{(2)}(x_t) - \bar{W}(x_t)\big)^2 + \dots + \big(W^{(300)}(x_t) - \bar{W}(x_t)\big)^2\Big] + \alpha c_{t,\text{fut}}(u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}}(u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$
   对应一阶标准差 SOCP 形式将首项替换为 $\frac{1}{\sqrt{S}}\|W(x_t) - \bar{W}(x_t)\mathbf{1}\|_2$（其中 $\mathbf{1} \in \mathbb{R}^{300}$ 为全 1 列向量）：由于方差是收益率的二阶量（数量级约 $10^{-4}$）而 $L_1$ 换手成本是收益率的一阶量，开平方后的标准差 SOCP 与换手成本同为一阶齐次无量纲口径，使惩罚权重 $\alpha$ 的物理尺度更直观稳定。

2. **目标下行半方差 QP / 下行标准差 SOCP**（目标收益率阈值 $\tau = 0$，非对称二阶惩罚）：  
   引入情景 $s$ 的下行亏损辅助变量 $d_s \ge 0$（Downside Shortfall，无量纲收益率，$s = 1, \dots, 300$），显式展开如下：
   $$\min_{x_t, u_t^+, u_t^-, d} \;\; \frac{1}{300}\left(d_1^2 + d_2^2 + \dots + d_{300}^2\right) + \alpha c_{t,\text{fut}}(u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}}(u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$
   $$\text{s.t.} \;\; d_s \ge -W^{(s)}(x_t), \quad d_s \ge 0, \quad s = 1, 2, \dots, 300$$
   由于目标函数关于 $d_s \ge 0$ 严格递增，最优解必达到紧致界 $d_s^* = (-W^{(s)}(x_t))^+ = \max(0, -W^{(s)}(x_t))$。

3. **Rockafellar–Uryasev 95% CVaR LP**（置信水平 $\beta = 0.95$，一致性左尾风险度量）：  
   引入 **VaR**（Value at Risk，在险价值，无量纲损失率）辅助标量变量 $\eta \in \mathbb{R}$（注意此处 $\eta$ 为 VaR 阈值变量，与第 1.4 节市场冲击系数语义独立）及超额尾损辅助变量 $z_s \ge 0$（Tail Exceedance，无量纲损失率，$s = 1, 2, \dots, 300$）。在本项目 $S = 300, \beta = 0.95$ 下，尾部情景等效样本数分母为 $(1 - \beta) S = (1 - 0.95) \times 300 = 15$。将该 LP 目标函数显式展开为：
   $$\min_{x_t, u_t^+, u_t^-, \eta, z} \;\; \eta + \frac{1}{15}\left(z_1 + z_2 + \dots + z_{300}\right) + \alpha c_{t,\text{fut}}(u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}}(u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$
   $$\text{s.t.} \;\; z_s \ge -W^{(s)}(x_t) - \eta, \quad z_s \ge 0, \quad s = 1, 2, \dots, 300$$
   **初等微积分证明（为什么最优化 $\eta$ 恰好得到 95% VaR 与最差 15 个情景的均值？）**：  
   记情景 $s$ 的组合损失为 $L^{(s)} = -W^{(s)}(x_t)$。由于目标函数对 $z_s$ 严格递增，内层最优必取 $z_s^*(\eta) = \max(L^{(s)} - \eta, 0)$。固定持仓 $x_t$ 后，首项关于 $\eta$ 构成一维凸分段线性函数：
   $$F(\eta) = \eta + \frac{1}{(1-\beta)S}\sum_{s=1}^S \max(L^{(s)} - \eta, 0)$$
   对 $\eta$ 分别求右导数与左导数（仅统计满足不等式的样本个数 $\#\{\cdot\}$）：
   $$F'_+(\eta) = 1 - \frac{\#\{s : L^{(s)} > \eta\}}{(1-\beta)S}, \qquad F'_-(\eta) = 1 - \frac{\#\{s : L^{(s)} \ge \eta\}}{(1-\beta)S}$$
   凸函数在 $\eta^*$ 处取得全局极小值的充要条件为左导数非正且右导数非负（$F'_-(\eta^*) \le 0 \le F'_+(\eta^*)$），移项整理即得：
   $$\frac{\#\{s : L^{(s)} > \eta^*\}}{S} \le 1 - \beta \le \frac{\#\{s : L^{(s)} \ge \eta^*\}}{S}$$
   这正是**损失分布的 $\beta$-分位数（即 $\text{VaR}_\beta$）的精确定义**！当 $S = 300, \beta = 0.95$ 时，在无重复样本值（no ties）的连续分布下，恰有 $(1-\beta)S = 15$ 个最差尾部情景满足 $L^{(s)} \ge \eta^*$，将其代回 $F(\eta^*)$ 得：
   $$F(\eta^*) = \eta^* + \frac{1}{15}\sum_{\text{最差 } 15 \text{ 个情景}} (L^{(s)} - \eta^*) = \eta^* + \frac{1}{15}\sum_{\text{最差 } 15 \text{ 个情景}} L^{(s)} - \frac{15}{15}\eta^* = \frac{1}{15}\sum_{\text{最差 } 15 \text{ 个情景}} L^{(s)}$$
   即该线性规划的首项最小值精确等于 300 个情景中最差 15 个情景损失的算术平均（$\text{CVaR}_{0.95}$）。$\blacksquare$

   ![图4：MV、下行半方差与 95% CVaR 惩罚区域对比及 Rockafellar–Uryasev 凸函数](figures/sg_fig4_risk_measures_cvar.png)

### 3.3 拓展模型数学形式（M6a–M6c）
1. **Wasserstein-1 分布鲁棒优化（M6a，DRO）**：  
   其中 **DRO**（Distributionally Robust Optimization，分布鲁棒优化）。假设未来真实情景分布相比经验样本存在未知的扰动偏差 $\delta \in \mathbb{R}^2$（与持仓同维，其欧氏范数受限于分布球半径 $\rho \ge 0$ [Wasserstein Ball Radius，无量纲]，即 $\|\delta\|_2 \le \rho$），最坏情况下的期望损失惩罚为 $\max_{\|\delta\|_2 \le \rho} \delta^\top x_t$。由线性代数中的 **Cauchy–Schwarz 不等式**：
   $$\delta^\top x_t \le \|\delta\|_2 \|x_t\|_2 \le \rho \|x_t\|_2$$
   当扰动方向取与持仓同向的 $\delta^* = \rho \frac{x_t}{\|x_t\|_2}$（$x_t \ne \mathbf{0}$）时等号精确成立，因此最坏情况分布偏移等价于在 CVaR 目标中引入持仓 $\ell_2$ 范数正则惩罚项 $\rho \|x_t\|_2 = \rho \sqrt{(x_t^{\text{fut}})^2 + (x_t^{\text{put}})^2}$（实现中由参数 `dro_rho` 直接控制正则强度）。由于 $\|x_t\|_2$ 在原点 $x_t = \mathbf{0}$ 处存在一个不可微的“尖角”（沿任意单位方向 $v$ 的单侧方向导数恒为 $+\rho > 0$），当对冲带来的尾部风险降幅小于 $\rho$ 时，最优解会精确锁死在 $x_t = \mathbf{0}$（零仓位死区阈值效应），天然抑制无意义的微弱噪声建仓。

2. **多步前瞻滚动优化 MPC（M6b，$H = 3$）**：  
   其中 **MPC**（Model Predictive Control，模型预测控制），前瞻步数 $H = 3$（Horizon Steps，离散交易日步数）。以 1 交易日为步长同时决策路径 $(x_{t|t}, x_{t+1|t}, x_{t+2|t})$ 并仅执行当日步 $x_{t|t}$，记 $\mathcal{R}(\cdot)$ 为 95% CVaR 风险泛函（与第 1.4 节展期集合 $\mathcal{R}$ 按语境区分），$v_{t+k}^+, v_{t+k}^- \in \mathbb{R}_+^2$ 为第 $t+k$ 步因强制展期产生的平仓买入/卖出非负变量（无量纲比例）。将目标函数 $\sum_{k=0}^{H-1}$ 按 $k = 0$（今日 $t$）、$k = 1$（明日 $t+1$）与 $k = 2$（后日 $t+2$）显式展开为：
   $$\begin{aligned}
   \min_{\{x_{t+k|t}, u_{t+k}^\pm, v_{t+k}^\pm\}_{k=0}^{2}} \;\; &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t|t})\big) + \alpha c_t^\top (u_t^+ + u_t^- + v_t^+ + v_t^-)\right] && (k=0\text{：今日 } t) \\
   + &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t+1|t})\big) + \alpha c_t^\top (u_{t+1}^+ + u_{t+1}^- + v_{t+1}^+ + v_{t+1}^-)\right] && (k=1\text{：明日 } t+1) \\
   + &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t+2|t})\big) + \alpha c_t^\top (u_{t+2}^+ + u_{t+2}^- + v_{t+2}^+ + v_{t+2}^-)\right] && (k=2\text{：后日 } t+2)
   \end{aligned}$$
   其中 $k \ge 1$ 的未来展期日仅由当日确定性交易所合约剩余交易日数 **tte**（Time to Expiry，具体变量为 `ih_tte_days[t]` / `opt_tte_days[t]`，单位：交易日）因果推算（零未来表行泄漏）。

   **为什么非展期窗口退化为单步，而展期窗口能提前平滑减仓？（三行三角不等式与凸性证明）**：  
   若未来 3 日均非展期日（$t, t+1, t+2 \notin \mathcal{R}$），则 3 步共享完全相同的可行域与情景矩阵。设任意轨迹 $(x_0, x_1, x_2)$ 的平均仓位为 $\bar{x} = \frac{1}{3}(x_0 + x_1 + x_2)$，对比恒定平均轨迹 $(\bar{x}, \bar{x}, \bar{x})$（即当日一步调至 $\bar{x}$ 后后两日零换手），由风险泛函的凸性 $\frac{1}{3}\sum_{k=0}^2 \mathcal{R}(W(x_k)) \ge \mathcal{R}(W(\bar{x}))$ 与加权 $L_1$ 范数三角不等式：
   $$\|\bar{x} - x_{-1}\|_1 = \left\|\frac{1}{3}\sum_{k=0}^2 (x_k - x_{-1})\right\|_1 \le \frac{1}{3}\Big(\|x_0 - x_{-1}\|_1 + \|x_1 - x_{-1}\|_1 + \|x_2 - x_{-1}\|_1\Big) \le \|x_0 - x_{-1}\|_1 + \|x_1 - x_0\|_1 + \|x_2 - x_1\|_1$$
   可知恒定平均轨迹的风险更低且换手更少，故非展期 MPC 严格退化为单步模型。相反，若后日 $t+2 \in \mathcal{R}$ 为已知展期日：
   - 在 $k=0$（今日）与 $k=1$（明日）：状态连续继承，$v_t^\pm = v_{t+1}^\pm = \mathbf{0}$，满足 $x_{t|t} = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-$ 与 $x_{t+1|t} = x_{t|t} + u_{t+1}^+ - u_{t+1}^-$；
   - 在 $k=2$（展期日）：**断开状态继承**，强制引入平仓变量 $v_{t+2}^+ - v_{t+2}^- = x_{t+1|t}$（全额平掉旧仓）与从零开新仓 $x_{t+2|t} = u_{t+2}^+ - u_{t+2}^-$，两笔换手均计入 $\alpha c_t^\top (\cdot)$ 成本。  
   此时目标函数在 $t+2$ 日强制对 $|x_{t+1|t}|$ 额外征收一次全额平仓费，因此优化器会在 $t$ 与 $t+1$ 日提前平滑收缩待展期仓位 $x_{t+1|t}$，从而降低 $t+2$ 日的双边强平重开成本（如图 5 所示）。

   ![图5：Wasserstein-1 DRO 零仓位死区效应与 MPC (H=3) 展期提前平滑减仓](figures/sg_fig5_dro_and_mpc.png)

3. **允许牛市多单对照（M6c）**：  
   放宽约束至 $x_t^{\text{fut}} \in [-1, +0.3]$，并在目标函数引入期望收益项 $-\lambda \bar{W}(x_t)$（其中 $\lambda \ge 0$ 为期望收益偏好权重，无量纲），实证检验均值估计误差对样本外净值与换手的影响。

---

## 第 4 章 逐日盯市回测会计恒等式与评价指标

在真实回测中，每日严格按以下三步时间顺序执行：**（1）盘中/收盘盯市**：按昨日锁定合约 $(K_{t-1}, T_{t-1})$ 与持仓 $x_{t-1}$ 结算当日 1 日真实市场盈亏 $R_t^{\text{gross}}$；（2）**盘后展期判定**：若 $t \in \mathcal{R}$，全额平掉旧合约并扣除展期成本 $C_t^{\text{roll}}$，重置 $x_{t-1}^{\text{eff}} = \mathbf{0}$ 并锁定新合约；（3）**盘后调仓**：求解当日优化问题得到新持仓 $x_t$，扣除调仓成本 $C_t^{\text{rebal}}$，结算净收益率 $R_t^{\text{net}}$ 并更新复利净值 $V_t$（完整流程见图 6）。

![图6：逐日盯市回测（Daily MTM）严格时序执行与资金守恒流程](figures/sg_fig6_daily_mtm_and_roll.png)

1. **逐日毛收益率（真实期货与期权盯市口径）**：  
   记上标 `gross`（Gross Return，扣费前毛收益率，无量纲），则第 $t$ 日组合毛收益率 $R_t^{\text{gross}}$ 为：
   $$R_t^{\text{gross}} = R_t^{\text{spot}} + x_{t-1}^{\text{fut}} \, r_t^{\text{fut, real}} + x_{t-1}^{\text{put}} \, \frac{P_{\text{mkt}, t}^{\text{held}} - P_{\text{mkt}, t-1}^{\text{opt}}}{S_{t-1}}$$
   其中 $R_t^{\text{spot}} = N_t^{\text{spot}} / N_{t-1}^{\text{spot}} - 1$ 为红利再投资总回报净值简单收益率（无量纲小数）；$r_t^{\text{fut, real}}$ 为中金所真实连续合约同合约收盘收益率（`ih_ret_1d` / `if_ret_1d`，展期日按同一旧合约当日收盘价结算，无量纲小数）；$P_{\text{mkt}, t}^{\text{held}}$ 为昨日锁定旧期权合约 $(K_{t-1}, T_{t-1})$ 在今日的真实市场收盘价（单位：元/份）——在 `atm_put_schedule` 合约选择本身 BS 回退率为 **`0.00%`（0/2,701 日）**，仅在少数展期日平仓旧实值合约且供应商缺失当日报价时触发结算价/BS 回退（全样本 **`0.42%`（11/2,649 日，即 11/140 次展期平仓）**）。

2. **交易成本、合约乘数 `opt_unit` 与净收益率**：  
   - 合约乘数 `opt_unit`（`M`/`A` 分红除权调整合约为供应商回填的除权后乘数，单位：份/张）用于将每张期权固定手续费 `fee_cny`（单位：元/张）与半价差滑点 `slip_px`（单位：元/份）折算为相对现货的线性成本率 $c_{\text{put}, t} = (\text{fee}_{\text{cny}} / \text{opt\_unit}_t + \text{slip\_px}) / S_t$（无量纲比例），以及计算期权 ADV 参与度 $\text{part}_{\text{put}, t} = (\text{traded\_put}_t \cdot \text{notional}) / (S_t \cdot \text{opt\_unit}_t \cdot \text{ADV}_{\text{put}, t})$（其中 `notional` 为组合名义本金规模，单位：元）。
   - 若 $t \in \mathcal{R}$ 触发展期，先扣除平旧仓线性成本与平方根市场冲击 $C_t^{\text{roll}}$（无量纲成本率），将 $\sum_j$ 显式展开为期货与期权两项：
     $$C_t^{\text{roll}} = \left(c_{t,\text{fut}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,\text{fut}}, 0)}\right) |x_{t-1,\text{fut}}| + \left(c_{t,\text{put}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,\text{put}}, 0)}\right) |x_{t-1,\text{put}}|$$
     且令继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$；否则 $C_t^{\text{roll}} = 0$ 且 $x_{t-1}^{\text{eff}} = x_{t-1}$。
   - 求解今日最优仓位 $x_t$ 后扣除调仓线性成本与平方根市场冲击 $C_t^{\text{rebal}}$（无量纲成本率），显式展开为：
     $$C_t^{\text{rebal}} = \left(c_{t,\text{fut}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,\text{fut}}, 0)}\right) |x_{t,\text{fut}} - x_{t-1,\text{fut}}^{\text{eff}}| + \left(c_{t,\text{put}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\text{part}_{t,\text{put}}, 0)}\right) |x_{t,\text{put}} - x_{t-1,\text{put}}^{\text{eff}}|$$
   - 记总成本率为 $C_t^{\text{total}} = C_t^{\text{roll}} + C_t^{\text{rebal}}$（无量纲小数），上标 `net`（Net Return，扣费后净收益率，无量纲），则净收益率 $R_t^{\text{net}}$ 满足资金守恒恒等式：
     $$R_t^{\text{net}} = R_t^{\text{gross}} - C_t^{\text{total}}$$
     复利累计净值 $V_t$（Backtest NAV，无量纲，初始 $V_0 = 1$）递推为 $V_t = V_{t-1}(1 + R_t^{\text{net}})$。

3. **评价指标**：  
   由 `src/hedging/backtest/metrics.py` 统一计算（设回测总交易日数为 $T_{\text{bt}}$）：
   - **CAGR**（Compound Annual Growth Rate，复合年化增长率，年化无量纲比例）：$\text{CAGR} = (V_{T_{\text{bt}}} / V_0)^{252 / T_{\text{bt}}} - 1$；
   - **$\sigma_{\text{ann}}$**（Annualized Volatility，年化波动率，年化无量纲比例）：$\sigma_{\text{ann}} = \sqrt{252}\,\mathrm{Std}(R_t^{\text{net}})$；
   - **MaxDD**（Maximum Drawdown，最大回撤，无量纲比例 $\le 0$）：$\text{MaxDD} = \min_{t} \big(V_t / \max_{\tau \le t} V_\tau - 1\big)$；
   - **Sharpe**（Sharpe Ratio，夏普比率，无量纲）：零基准年化算术收益率与年化波动率之比 $\frac{\mathbb{E}[R_t^{\text{net}}] \times 252}{\sigma_{\text{ann}}}$（与 `metrics.py` 一致，不扣除无风险利率 $r_f\Delta t$）；
   - **Sortino**（Sortino Ratio，索提诺比率，无量纲）：零基准年化算术收益率与全样本下行半标准差（Downside Deviation，$\sqrt{252\,\mathbb{E}[\min(R_t^{\text{net}}, 0)^2]}$，对全体交易日而非仅负收益日取平均）之比；
   - **Calmar**（Calmar Ratio，卡玛比率，无量纲）：$\text{Calmar} = \text{CAGR} / |\text{MaxDD}|$；
   - 日 95% CVaR、年化换手率与累计成本，并通过扫描 $\alpha$ 绘制“年化净收益/成本 – 年化波动率”有效前沿。

---

## 第 5 章 模块化架构、数据边界说明与 Git 协作规范

### 5.1 数据源与实盘覆盖边界
本项目全部主线与拓展回测均基于四源真实对齐日频数据（零前视泄漏，零缺失日）：
- **现货与基准**：华泰柏瑞上证红利 ETF（`510880`）与华夏上证 50ETF（`510050`）红利再投资总回报净值（TR NAV），预热期起自 `2012-01-04`，全量面板共 **3,453 个交易日**。
- **真实衍生品数据**：中金所上证 50 股指期货（`IH`）与沪深 300 股指期货（`IF`）全部合约日线（同合约收盘价计算连续收益率、展期零跳变、20 日滚动成交量 ADV）、上交所 50ETF 期权日线（含 `M`/`A` 分红除权调整合约 `option_close_price * contract_unit`）与真实收盘/结算隐含波动率（IV），以及 1 年期 SHIBOR / 2 年期中债国债无风险利率。
- **规范回测窗口**：四源 100% 重叠全样本区间为 `2015-05-04` 至 `2026-03-26`（**2,649 个交易日**），其中 `2024-01-02` 至 `2026-03-26`（**538 个交易日**）为单次使用严格样本外留出集（**Strict OOS**，Out-of-Sample，严格样本外）。

### 5.2 模块契约与 M1–M6 里程碑
下表中涉及的工程验收与统计检验缩写含义分别为：**QuantLib**（Quantitative Finance Library，开源量化金融库）、**DM**（Diebold–Mariano，等预测精度统计检验）、**Kupiec POF**（Kupiec Proportion of Failures Test，Kupiec 失败率检验，检验实际尾损突破 VaR 的频率是否显著偏离理论水平 $1 - \beta$）、**CRPS**（Continuous Ranked Probability Score，连续分级概率评分，无量纲）、**DPP**（Disciplined Parametrized Programming，规范参数化规划）、**CLARABEL**（开源圆锥优化求解器）、**skfolio**（Scikit-learn Portfolio Optimization，开源组合优化库）、**DSR**（Deflated Sharpe Ratio，紧缩夏普比率，对多重试错次数与收益非正态性进行统计惩罚后的夏普比率，无量纲）、**CSCV**（Combinatorially Symmetric Cross-Validation，组合对称交叉验证）、**PBO**（Probability of Backtest Overfitting，回测过拟合概率，样本内最优策略在样本外排名跌入后半区的概率，无量纲概率 $\in [0, 1]$）、**BH-FDR**（Benjamini–Hochberg False Discovery Rate，Benjamini–Hochberg 错误发现率控制，多重假设检验下的 $p$ 值校正阈值控制）。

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
