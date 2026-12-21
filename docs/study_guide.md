# Project V 技术讲义：基于时序情景预测的衍生品动态对冲与组合优化

> **阅读对象与编写原则**  
> 本讲义面向具备微积分、线性代数与初等概率论基础、无金融学先修背景的数学专业读者。全文从第一性原理出发，采用**形式化定义 → 初等数学推导与等价证明 → 离散化数学建模与会计恒等式**的结构展开。所有数学符号、上下标、希腊字母及英文缩写均在首次出现处给出英文全称、中文含义与量纲，所有求和符号与矩阵向量乘积均在本项目具体设定下显式展开，不引入任何未经证明的高阶黑箱定理。

---

## 第 1 章 金融标的、衍生品定价与交易摩擦的数学定义

### 1.1 现货资产、总回报净值与无量纲收益率口径
设离散交易日历为 $t \in \{0, 1, \dots, T_{\max}\}$（其中 $t$ 为交易日索引，离散整数，单位：交易日；$T_{\max}$ 为样本末日索引，离散整数），每日时间步长为 $\Delta t = \frac{1}{252}$（年化交易日数基准，单位：年/交易日）。

1. **红利再投资总回报净值（Dividend-Reinvested Total Return NAV）**  
   其中 **TR**（Total Return，总回报）与 **NAV**（Net Asset Value，资产净值，无量纲指数）分别指包含现金分红再投资的资产净值口径。设标的现货在 $t$ 日的除息收盘价为 $P_t^{\text{spot}}$（Spot Ex-Dividend Close Price，现货除息收盘价，单位：元/份；上标 $\text{spot}$ [Spot Asset，现货资产，无量纲标签] 用于与后文期权价格 $P_t^{\text{opt}}$ 严格区分），当日每股现金分红为 $D_t \ge 0$（Dividend，现金分红，单位：元/份）。若直接使用裸价 $P_t^{\text{spot}}$ 计算收益率，会在除息日引入大小为 $-D_t / P_{t-1}^{\text{spot}}$ 的确定性负向跳变，破坏随机过程平稳性并低估高股息资产真实回报。定义红利再投资总回报净值过程 $N_t$（无量纲指数，初始值 $N_0 = 1$）：
   $$N_t = N_{t-1} \cdot \frac{P_t^{\text{spot}} + D_t}{P_{t-1}^{\text{spot}}}, \quad N_0 = 1$$
   **数值示例**：设昨日收盘价 $P_{t-1}^{\text{spot}} = 3.00$ 元/份，今日每股分红 $D_t = 0.15$ 元/份，除息后今日收盘价自然下调至 $P_t^{\text{spot}} = 2.85$ 元/份。此时裸价收益率为 $\frac{2.85 - 3.00}{3.00} = -5.00\%$（虚假亏损），而总回报净值收益率为 $\frac{2.85 + 0.15}{3.00} - 1 = 0.00\%$（真实反映分红前后持有人总财富不变）。

   设持有视界为 $h \in \mathbb{Z}_+$（Horizon，持有期长度，单位：交易日；本项目情景预测主视界取 $h = 5$ 日），对应的 $h$ 日对数收益率 $r_t^{(h)}$（Log Return，无量纲小数）与简单收益率 $R_t^{(h)}$（Simple Return，无量纲小数）定义为：
   $$r_t^{(h)} = \ln\!\left(\frac{N_t}{N_{t-h}}\right), \quad R_t^{(h)} = \exp\!\left(r_t^{(h)}\right) - 1 = \frac{N_t}{N_{t-h}} - 1$$
   本项目现货底仓为华泰柏瑞上证红利 **ETF**（Exchange-Traded Fund，交易型开放式指数基金，基金代码 510880），对冲参照标的为华夏上证 50ETF（基金代码 510050），两者均采用红利再投资总回报净值计算收益率。

2. **交叉对冲（Cross-Hedging）与名义本金归一化**  
   由于中国内地交易所尚未挂牌针对上证红利指数的期权或期货，本项目采用关联度较高的上证 50 衍生品进行交叉对冲。记下标/上标 $\text{fut}$（Futures，股指期货，无量纲标签）、$\text{put}$（Put Option，看跌期权，无量纲标签）。由于 510880 净值量级 $N_t^{\text{spot}}$（现货总回报净值，无量纲）与 510050 市场价格 $S_t$（Spot Reference Price，对冲参照标的收盘价，单位：元/份）量级不同，所有头寸与损益统一归一化为**每 1 元名义本金的无量纲收益率**。

   设 $x_t = [x_t^{\text{fut}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^2$ 表示第 $t$ 日收盘调仓后以当日名义本金计量的衍生品持仓比例列向量（无量纲比例，负值表示空头、正值表示多头），其中 $x_t^{\text{fut}}$ 为股指期货名义本金比例，$x_t^{\text{put}}$ 为看跌期权对应标的名义本金比例。设 $s \in \{1, 2, \dots, S\}$（Scenario Index，情景索引，无量纲整数；$S$ 为情景总数，本项目主线取 $S = 300$），则在情景 $s$ 下，未来 $h$ 日组合总收益率 $W_t^{(s)}(x_t)$（Portfolio Wealth Return，无量纲小数）为：
   $$W_t^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t$$
   其中 $h_t^{(s)} = \exp\!\big(r_{\text{spot}, t \to t+h}^{(s)}\big) - 1$ 为情景 $s$ 下现货底仓在 $[t, t+h]$ 区间的简单收益率（无量纲小数），$\Sigma_{t,s} = [\Sigma_{t,s,\text{fut}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 2}$ 为情景 $s$ 下两项衍生品单位名义本金的无量纲损益行向量。将矩阵向量乘积 $\Sigma_{t,s} x_t$ 在本项目主线 2 资产设定下显式展开为：
   $$\Sigma_{t,s} x_t = \Sigma_{t,s,\text{fut}}\, x_t^{\text{fut}} + \Sigma_{t,s,\text{put}}\, x_t^{\text{put}}$$
   而在 M6d（跨品种期货对冲拓展）的 3 资产设定下，引入上证 50 股指期货 **IH**（SSE 50 Index Futures，上证 50 股指期货，无量纲标签）与沪深 300 股指期货 **IF**（CSI 300 Index Futures，沪深 300 股指期货，无量纲标签）联合看跌期权对冲，此时持仓向量为 $x_t = [x_t^{\text{IH}},\, x_t^{\text{IF}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^3$，单位名义本金损益行向量为 $\Sigma_{t,s} = [\Sigma_{t,s,\text{IH}},\, \Sigma_{t,s,\text{IF}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 3}$，乘积 $\Sigma_{t,s} x_t$ 显式展开为：
   $$\Sigma_{t,s} x_t = \Sigma_{t,s,\text{IH}}\, x_t^{\text{IH}} + \Sigma_{t,s,\text{IF}}\, x_t^{\text{IF}} + \Sigma_{t,s,\text{put}}\, x_t^{\text{put}}$$

### 1.2 股指期货与无套利持有成本定理
欧式远期/理论期货合约是在未来到期日 $T$（Expiry Day，合约到期交易日索引，离散整数）以约定价格交付标的一单位的协议。期货采用**逐日盯市**（**MTM**，Mark-to-Market，每日收盘按结算价结算当日盈亏并划转保证金的会计制度）：做空 1 单位名义本金的期货（$x^{\text{fut}} = -1$），若期货价格从 $F_{t-1}^{\text{mkt}}$ 跌至 $F_t^{\text{mkt}}$，空头当日获得正向现金流 $-(F_t^{\text{mkt}} - F_{t-1}^{\text{mkt}})/F_{t-1}^{\text{mkt}}$；反之则产生负向现金流。

设无风险连续复利年化利率为 $r_f > 0$（Risk-Free Rate，单位：$\text{年}^{-1}$，以 1 年期 **SHIBOR** [Shanghai Interbank Offered Rate，上海银行间同业拆放利率，年化无量纲小数] 为主源、2 年期中债国债收益率为备源），第 $t$ 日距到期日剩余年化期限为 $\tau_t = (T - t)/252 \ge 0$（Time to Expiry，剩余期限，单位：年）。

**命题 1（无分红资产持有成本定价）**：在无套利假设下，理论期货价格 $F_t$（Theoretical Futures Price，单位：元/份，与 $S_t$ 同量纲）满足：
$$F_t = S_t e^{r_f \tau_t}$$
*证明*：若 $F_t > S_t e^{r_f \tau_t}$，可在 $t$ 时刻以利率 $r_f$ 借入现金 $S_t$ 买入 1 单位现货，同时做空 1 单位期货；至到期日 $T$ 交割现货收款 $F_t$ 并偿还本息 $S_t e^{r_f \tau_t}$，锁定无风险正利润 $F_t - S_t e^{r_f \tau_t} > 0$。若 $F_t < S_t e^{r_f \tau_t}$，则反向借入现货卖出并将所得现金 $S_t$ 以利率 $r_f$ 放贷，同时做多期货，到期收款 $S_t e^{r_f \tau_t} - F_t > 0$。因此无套利均衡必有 $F_t = S_t e^{r_f \tau_t}$。$\blacksquare$

定义市场实际基差为 $B_t = S_t - F_t^{\text{mkt}}$（Basis，市场基差，单位：元/份或指数点），其中下标 $\text{mkt}$（Market，市场实际口径，无量纲标签）表示交易所真实行情价格。当 $B_t > 0$ 时称为贴水（Backwardation / Discount，期货低于现货），反之为升水（Contango / Premium）。由于到期日 $T$ 必须满足期现收敛 $F_T^{\text{mkt}} = S_T$，当市场长期处于贴水状态（如 $S_t = 3.00,\, F_t^{\text{mkt}} = 2.97,\, B_t = +0.03$ 即贴水 $1\%$）时，即使现货价格 $S_T = 3.00$ 横盘不动，期货价格也必从 $2.97$ 上涨收敛至 $3.00$，导致**期货空头承受固定的贴水收敛亏损** $(2.97 - 3.00)/3.00 = -1.00\%$。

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

   **具体数值算例（精确数值算例）**：取平值看跌期权 $S_t = 3.00$ 元、$K = 3.00$ 元、$\tau = 30/252 \approx 0.1190$ 年、$r_f = 0.02$、$\sigma = 0.20$：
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
   先定义上标 $\text{eff}$（Effective，有效继承仓位状态，无量纲标签；具体展期重置规则见本节第 2 点），记 $x_{t-1,j}^{\text{eff}}$ 为第 $t$ 日调仓前有效继承的资产 $j \in \{\text{fut}, \text{put}\}$ 持仓比例。
   - 期货：$c_{t,\text{fut}} = (f_{\text{fut}}^{\text{bps}} + s_{\text{fut}}^{\text{bps}}) \times 10^{-4}$（无量纲比例），其中 **bps**（Basis Points，基点，$1\text{ bps} = 10^{-4}$）为万分之一单位，$f_{\text{fut}}^{\text{bps}}$ 为期货手续费基点数，$s_{\text{fut}}^{\text{bps}}$ 为期货半价差滑点基点数（基准取 $(0.4 + 0.75) \times 10^{-4} = 1.15 \times 10^{-4}$）；
   - 期权：$c_{t,\text{put}} = \frac{f_{\text{opt}} / M_t + s_{\text{opt}}}{S_t}$（无量纲比例），其中 $M_t$（Contract Multiplier，合约乘数，单位：份/张，常规为 $10{,}000$ 份/张，分红除权调整合约取交易所调整值），$\delta_{\text{tick}} = 0.0001$（Minimum Price Tick，最小变动价位，单位：元/份），$f_{\text{opt}} = 2.0$ 元/张（Option Fixed Fee，期权固定手续费，单位：元/张），$s_{\text{opt}} = 1.5\,\delta_{\text{tick}}$（Option Half-Spread Slippage，期权半价差滑点，单位：元/份），即按 $2.0$ 元/张固定手续费与 $1.5\,\delta_{\text{tick}}$ 半价差滑点折算为名义本金比例。**数值示例**：当 $S_t = 3.00$ 元/份、$M_t = 10{,}000$ 份/张时，$c_{t,\text{put}} = \frac{2.0/10{,}000 + 1.5 \times 0.0001}{3.00} = \frac{0.00035}{3.00} = 1.1667 \times 10^{-4}$（约 $1.17\text{ bps}$）；
   - 平方根市场冲击：回测结算在基础线性成本上额外计入平方根 **ADV**（Average Daily Volume，20 日滚动日均成交量，记为 $\text{ADV}_{20}$，单位：张/日）市场冲击项 $\eta \cdot \sigma_{t}^{\text{daily}} \sqrt{\max(\psi_{t,j}, 0)} \cdot \Delta x_{t,j}$（无量纲成本率），其中 $\eta = 0.10$（Market Impact Coefficient，市场冲击系数，无量纲），$\sigma_{t}^{\text{daily}}$ 为当日日频波动率估计（无量纲小数），$\psi_{t,j}$（Participation Rate，成交量参与度，当日换手张数占 $\text{ADV}_{20}$ 的比例，无量纲），$\Delta x_{t,j} = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$（Daily Notional Turnover，当日名义本金换手比例，无量纲）。**数值示例**：若日波动率 $\sigma_t^{\text{daily}} = 0.015$、成交量参与度 $\psi_{t,j} = 4\%$，则额外冲击费率为 $0.10 \times 0.015 \times \sqrt{0.04} = 3.00 \times 10^{-4}$（$3.00\text{ bps}$）。

2. **月度合约锁定与强制展期算子**：  
   按照交易所到期规则，上交所 50ETF 期权到期日为该自然月第 4 个星期三，中金所 IH/IF 股指期货到期日为第 3 个星期五（遇节假日顺延，合约到期日均严格对应交易所公布的真实到期日）。记下标 $\text{active}$（Active Contract，当前主力/近月锁定合约）与 $\text{next}$（Next Contract，下一有效月份合约），设展期阈值 $L = 5$ 个交易日，定义强制展期日集合 $\mathcal{R} = \{t : T_{\text{active}} - t \le 5\}$（Rollover Set，离散交易日集合）：
   - **非展期日（$t \notin \mathcal{R}$）**：维持当前合约 $(K, T_{\text{active}})$ 不变，剩余期限 $\tau_t = (T_{\text{active}} - t)/252$ 逐日递减，有效继承仓位满足 $x_{t-1}^{\text{eff}} = x_{t-1}$；
   - **展期日（$t \in \mathcal{R}$）**：旧合约在 $t$ 日收盘强制全额平仓结算，线性平仓成本 $\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}|$ 显式展开为期货与期权两项之和：
     $$\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}| = c_{t,\text{fut}} |x_{t-1,\text{fut}}| + c_{t,\text{put}} |x_{t-1,\text{put}}|$$
     （若计入平方根市场冲击，则两项分别附带 $\eta \sigma_t^{\text{daily}} \sqrt{\max(\psi_{t,j}, 0)}$ 项，详见第 4 章）。随后继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$，并锚定下一有效月份新合约 $(K_{\text{new}} = S_t, T_{\text{next}})$ 从零建仓。

---

## 第 2 章 条件波动率预测与无泄漏情景生成

### 2.0 问题背景与三大预测模型概览
在第 3 章的凸优化模型中，我们需要在每个调仓日 $t$ 为未来 5 个交易日（$[t+1, t+5]$）的持仓做决策。由于金融市场未来走势不确定，优化器不能只看单一的“点预测”，而必须输入 $S = 300$ 组关于未来 5 日资产收益率与隐含波动率的联合情景（Scenario），才能评估组合在各种市场环境（尤其是极端暴跌尾部）下的风险。

然而，直接把历史数据原封不动地拿来当未来情景会遇到一个核心统计规律——**波动率聚集**（Volatility Clustering，即异方差性）：在数学上，资产日收益率的条件方差 $\sigma_{1,t}^2$ 并非常数，而是随时间剧烈变化且具有强持续性——昨天市场发生剧烈震荡（$(r_{t-1}^{(1)})^2$ 很大），今天和未来几天继续剧烈震荡的概率也显著更高（即 $\mathrm{Cov}((r_t^{(1)})^2, (r_{t-1}^{(1)})^2) > 0$）；反之平静期之后往往仍是平静期。因此，在构造情景前，必须先预测“未来 5 天的波动率尺度究竟有多大”。

本项目严格在相同的无前视泄漏因果框架下对比以下预测与情景生成模型（在给出任何公式前，先概括各自的建模本质）：
- **SAA**（Sample Average Approximation，样本均值近似/历史经验抽样法）：**不建任何波动率模型**，直接从过去 500 个交易日的历史样本中，等概率有放回地抽取原始 5 日收益率作为未来情景（默认“过去 500 天里任何一天的涨跌幅幅度在今天都等可能重现”）。
- **GJR-GARCH(1,1)-$t$**：经典参数化计量经济模型，用一条显式递推方差方程描述波动率聚集——今日条件方差由常数基准、昨日收益率冲击平方（若昨日为负收益则额外触发杠杆放大系数）与昨日条件方差加权构成，并假设标准化扰动服从厚尾的 Student-$t$ 分布。
- **Chronos-Bolt-Tiny**：预训练 Transformer 时序基础模型（参数量约 900 万），**零样本推理（Zero-Shot Inference，不在本地重新训练权重）**——直接将过去 252 个交易日的对数已实现波动率序列输入神经网络，一步输出未来第 5 步的条件波动率分位数预测。
- **Chronos-2（多变量协变量与滚动低秩微调拓展）**：在零样本单变量基准之上，进一步将 11 维期权隐含波动率曲面特征与期货、宏观协变量纳入多变量时序基础模型，并采用**滚动窗口低秩微调**（仅更新低秩旁路权重矩阵以抑制小样本过拟合）。各滚动训练折之间设置**严格因果隔离与防泄漏间隔**（在训练集与验证集交界处剔除与 5 日预测窗口存在时间重叠的样本，并额外保留 1 个交易日的缓冲隔离带），从数学与时序结构上杜绝未来信息向参数更新过程泄漏。

### 2.1 GJR-GARCH(1,1)-$t$、EWMA 递推与 5 日重叠收益率陷阱
1. **GJR-GARCH(1,1)-$t$ 模型、平稳性条件与 EWMA 回退机制**  
   **GJR-GARCH**（Glosten–Jagannathan–Runkle Generalized Autoregressive Conditional Heteroskedasticity，GJR 广义自回归条件异方差模型，具体型号为 GJR-GARCH(1,1)-$t$）中，括号内的 $(1,1)$ 表示模型只依赖 **1 阶滞后收益率冲击**与 **1 阶滞后条件方差**，后缀 $-t$ 表示标准化随机扰动服从比正态分布更厚尾的 **Student-$t$ 分布**（以刻画股市暴涨暴跌的极端尾部）。设历史日频交易日索引为 $\tau \in \mathbb{Z}_+$（Historical Day Index，离散整数，单位：交易日），日频对数收益率为 $r_\tau^{(1)} = \ln(N_\tau / N_{\tau-1})$（无量纲小数），则第 $\tau$ 日的 1 日条件方差 $\sigma_{1,\tau}^2$（无量纲）满足：
   $$\sigma_{1,\tau}^2 = \omega + \left(\alpha + \gamma \mathbf{1}_{\{r_{\tau-1}^{(1)} < 0\}}\right) (r_{\tau-1}^{(1)})^2 + \beta \sigma_{1,\tau-1}^2$$
   其中 $\omega > 0$ 为条件方差常数项（无量纲），$\alpha \ge 0$ 为滞后平方收益率冲击系数（无量纲），$\gamma > 0$ 为负向收益率冲击的非对称放大系数（杠杆效应，即利空消息比同等幅度的利好消息更能推高波动率，无量纲），$\mathbf{1}_{\{\cdot\}}$ 为示性函数，$\beta \ge 0$ 为条件方差一阶自回归滞后系数（刻画波动率自身的记忆惯性，无量纲）。

   **平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 与 5 步方差递推的初等推导**：设 $r_{\tau-1}^{(1)} = \sigma_{1,\tau-1} z_{\tau-1}$，其中标准化扰动 $z_{\tau-1}$ 与 $\sigma_{1,\tau-1}$ 独立且关于零对称分布（$\mathbb{E}[z_{\tau-1}^2] = 1$）。由于对称性，负冲击占一半概率且不改变 $z_{\tau-1}^2$ 的大小，故 $\mathbb{E}[\mathbf{1}_{\{z_{\tau-1} < 0\}} z_{\tau-1}^2] = \frac{1}{2}\mathbb{E}[z_{\tau-1}^2] = \frac{1}{2}$。对 GJR-GARCH 方程取条件期望得单步方差递推公式：
   $$\mathbb{E}_t[\sigma_{1, t+h}^2] = \omega + \left(\alpha + \frac{1}{2}\gamma + \beta\right)\mathbb{E}_t[\sigma_{1, t+h-1}^2], \quad h = 1, 2, 3, 4, 5$$
   仅当收缩因子 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 时，该一阶线性递推方程才不会发散至无穷大（即过程平稳）。在调仓日 $t$，对未来 5 个交易日递归计算 $\mathbb{E}_t[\sigma_{1, t+h}^2]$ 并累加，得到 5 日条件波动率预测 $\hat{\sigma}_{t+5|t}$（无量纲小数），其求和号显式展开为：
   $$\hat{\sigma}_{t+5|t} = \sqrt{\sum_{h=1}^5 \mathbb{E}_t[\sigma_{1, t+h}^2]} = \sqrt{\mathbb{E}_t[\sigma_{1,t+1}^2] + \mathbb{E}_t[\sigma_{1,t+2}^2] + \mathbb{E}_t[\sigma_{1,t+3}^2] + \mathbb{E}_t[\sigma_{1,t+4}^2] + \mathbb{E}_t[\sigma_{1,t+5}^2]}$$

   当极大似然估计不收敛或平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta \ge 0.999$ 被违背时，系统自动回退至严格因果 **EWMA**（Exponentially Weighted Moving Average，指数加权移动平均，衰减系数 $\lambda_{\text{ewma}} = 0.94$，无量纲）。其显式递推式为：
   $$\sigma_{1,\tau}^2 = 0.94\,\sigma_{1,\tau-1}^2 + 0.06\,(r_{\tau-1}^{(1)})^2$$
   将该递推式逐层展开，第 $\tau - 1 - k$ 日平方收益率所获权重为 $0.06 \times 0.94^k$——**指数衰减机制赋予近期市场冲击更高的权重、同时让陈旧冲击随时间指数淡出**，且无需参数拟合、永不发散。对应的 5 日波动率回退预测为 $\hat{\sigma}_{t+5|t}^{\text{ewma}} = \sqrt{5\,\sigma_{1,t}^2}$。

2. **为什么 GJR-GARCH 必须拟合在日频收益率上？（5 日重叠与 MA(4) 伪自相关陷阱）**  
   直观上，既然优化目标是未来 5 日收益，为什么不直接把历史 5 日重叠对数收益率 $r_\tau^{(5)} = \sum_{k=0}^4 r_{\tau-k}^{(1)}$（其中 $k \in \{0, 1, 2, 3, 4\}$ 为日滞后索引，无量纲整数）喂给 GARCH？将 $\tau$ 日与 $\tau-1$ 日的 5 日重叠对数收益率显式展开并列对比：
   $$r_\tau^{(5)} = r_\tau^{(1)} + \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}}$$
   $$r_{\tau-1}^{(5)} = \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}} + r_{\tau-5}^{(1)}$$
   即便 $r_\tau^{(1)}$ 为独立同分布的白噪声（方差 $\mathrm{Var}(r_\tau^{(1)}) = \sigma_0^2$，不同交易日之间 $\mathrm{Cov}(r_i^{(1)}, r_j^{(1)}) = 0\ (i \ne j)$），利用协方差的双线性展开：
   $$\mathrm{Cov}\big(r_\tau^{(5)}, r_{\tau-1}^{(5)}\big) = \mathrm{Cov}\!\left(r_\tau^{(1)} + \sum_{k=1}^4 r_{\tau-k}^{(1)},\; \sum_{k=1}^4 r_{\tau-k}^{(1)} + r_{\tau-5}^{(1)}\right) = \sum_{k=1}^4 \mathrm{Var}\big(r_{\tau-k}^{(1)}\big) = 4\sigma_0^2$$
   而 $\mathrm{Var}(r_\tau^{(5)}) = 5\sigma_0^2$，因此其一阶理论自相关系数 $\rho_1$（First-Order Autocorrelation，无量纲系数 $\in [-1, 1]$）恒为：
   $$\rho_1(r_\tau^{(5)}) = \frac{\mathrm{Cov}(r_\tau^{(5)}, r_{\tau-1}^{(5)})}{\mathrm{Var}(r_\tau^{(5)})} = \frac{4\sigma_0^2}{5\sigma_0^2} = \frac{4}{5} = 0.80$$
   在时间序列中，当前值由当期及前 4 期独立白噪声线性叠加而成的过程称为 **MA(4)**（Moving Average of order 4，4 阶移动平均过程）。可见 5 日重叠序列天然携带 $\rho_1 = 0.80$ 的强 MA(4) 伪自相关，直接喂给 GARCH 会把“窗口重叠”误认为“均值可预测性”，导致极大似然估计参数严重偏误及不收敛。因此，GJR-GARCH 必须拟合在无重叠的日频序列 $r_\tau^{(1)}$ 上，再按上文 5 步方差累加还原至 5 日尺度。

### 2.2 从波动率预测到 $S = 300$ 联合情景生成（六步全流程拆解）
本节从因果条件预测与非参数残差抽样出发，将条件波动率预测与**成对滤波历史模拟法**（Paired FHS，Paired Filtered Historical Simulation）拆解为六个清晰步骤：

- **步骤 1：对数已实现波动率构造、第 5 步前向对齐与条件中位数输出**  
  首先基于日频对数收益率 $r_\tau^{(1)}$ 构造第 $\tau$ 日向后 5 日的**已实现波动率** $\text{RV}_{5,\tau}$（5-Day Realized Volatility，无量纲小数），其求和号显式展开为：
  $$\text{RV}_{5,\tau} = \sqrt{\sum_{k=0}^4 \left(r_{\tau-k}^{(1)}\right)^2} = \sqrt{\left(r_\tau^{(1)}\right)^2 + \left(r_{\tau-1}^{(1)}\right)^2 + \left(r_{\tau-2}^{(1)}\right)^2 + \left(r_{\tau-3}^{(1)}\right)^2 + \left(r_{\tau-4}^{(1)}\right)^2}$$
  在送入预测模型前，先对其取自然对数 $\ln \text{RV}_{5,\tau}$。**为什么要做对数变换？**因为波动率严格为正（$\text{RV}_{5,\tau} \in (0, +\infty)$），而连续模型输出为无界实数 $(-\infty, +\infty)$；取对数将正半轴映射至整个实数轴，预测结束后再取指数 $\exp(\cdot)$ 还原，从而在结构上彻底杜绝预测出负波动率。  
  **具体时间索引演练（为什么必须取第 5 步而非第 1 步？）**：假设我们站在第 $t = 100$ 个交易日收盘时刻，已知信息集 $\mathcal{F}_{100}$ 包含截至第 $100$ 日的全部历史收益率，我们的目标是预测未来 5 个交易日 $[101, 105]$ 的总波动率。若取多步预测的第 1 步（对应 $\tau = 101$），其定义式 $\text{RV}_{5,101} = \sqrt{(r_{101}^{(1)})^2 + (r_{100}^{(1)})^2 + (r_{99}^{(1)})^2 + (r_{98}^{(1)})^2 + (r_{97}^{(1)})^2}$ 中有 4 项属于已发生的历史 $[97, 100]$；同理第 2 至第 4 步均与历史区间 $\le 100$ 重叠；唯有**第 5 步**（$\tau = 105$）满足：
  $$\text{RV}_{5, 105} = \sqrt{\left(r_{105}^{(1)}\right)^2 + \left(r_{104}^{(1)}\right)^2 + \left(r_{103}^{(1)}\right)^2 + \left(r_{102}^{(1)}\right)^2 + \left(r_{101}^{(1)}\right)^2}$$
  恰好完整、无重叠地覆盖未来 5 个交易日 $[101, 105]$。  
  在每个调仓日 $t$，分别将 510880 与 510050 过去 252 个交易日的对数已实现波动率序列输入 Chronos-Bolt-Tiny，令未知的未来第 5 步对数已实现波动率记为随机变量 $Y = \ln \text{RV}_{5, t+5}$，其给定截至 $t$ 日信息集 $\mathcal{F}_t$ 的条件累积分布函数记为 $F_{Y \mid \mathcal{F}_t}(y) = \mathbb{P}(Y \le y \mid \mathcal{F}_t)$（Conditional CDF，无量纲概率）。我们取**条件中位数（50% 条件分位数）** $q_{0.5}$，即满足
  $$\mathbb{P}(Y \le q_{0.5} \mid \mathcal{F}_t) = 0.5$$
  的分位点，而非条件期望 $\mathbb{E}[Y \mid \mathcal{F}_t]$——因为对数波动率在市场危机期呈显著右偏厚尾分布，条件期望易受极端高值拉偏，而中位数对极端异常值更具稳健性。为保证数值稳定性，定义**区间截断算子**（Truncation Operator，将实数 $u$ 投影至闭区间 $[a, b]$，与输入 $u$ 同量纲）：
  $$\mathcal{T}_{[a, b]}(u) := \min(\max(u, a),\, b)$$
  随后对条件中位数取指数并截断至合理波动率区间 $[\sigma_{\min}, \sigma_{\max}]$，得到 5 日条件波动率预测：
  $$\hat{\sigma}_{t+5|t} = \mathcal{T}_{[\sigma_{\min}, \sigma_{\max}]}\!\left(e^{q_{0.5}}\right)$$
  分别记为 $\hat{\sigma}_{\text{spot}, t+5|t}$ 与 $\hat{\sigma}_{50, t+5|t}$（无量纲小数）。

- **步骤 2：为什么不能直接拿原生 9 分位点当情景？（两条独立数学原因）**  
  既然分位数预测模型本身能直接输出 9 个等概率分位点（$0.1, 0.2, \dots, 0.9$），为何还要构造 $S = 300$ 组情景？原因有两条完全独立的数学硬伤：  
  1. **95% CVaR 尾部退化**：**CVaR**（Conditional Value at Risk，条件在险价值，无量纲损失率）在置信水平 $\beta = 0.95$ 下度量“将所有可能亏损从最惨到最好排序，取最惨 $5\%$ 情景的平均亏损”（其完整线性规划推导见第 3.2 节）。若直接取 $S = 9$ 个等概率分位点，单点概率质量为 $p_s = 1/9 \approx 11.11\% > 1 - \beta = 5\%$，导致“最惨 $5\%$ 尾部平均”被迫完全塌缩在唯一的最差样本点上（退化为约 $10\%$ 分位数），无法刻画 $5\%$ 极端左尾；而扩展至 $S = 300$ 后，最差 $5\%$ 尾部包含 $(1 - 0.95) \times 300 = 15$ 个独立样本点，能够稳定解析期权非线性凸性区间。  
  2. **单变量边际预测丢失跨资产联合尾部相关性**：单变量预测模型对 510880 与 510050 是分别独立预测的，即便各取 9 个分位点，也无法刻画“当 510880 暴跌时，510050 是否同时暴跌且期权隐含波动率同时飙升”的跨资产联合尾部结构。

- **步骤 3：严格事前标准化（去尺度化，消除异方差性与零前视泄漏）**  
  为解决跨时期波动尺度不可比的问题，我们对历史每一天 $\tau$ 的向后 5 日收益率计算**事前标准化残差**（上标 $\text{ex-ante}$：Before the Event，严格基于 $\tau - 5$ 日信息的事前条件预测口径）：
  $$z_\tau^{\text{spot}} = \mathcal{T}_{[-8,\, 8]}\!\left(\frac{r_\tau^{(5),\text{spot}}}{\max\big(\hat{\sigma}_{\text{spot}, \tau|\tau-5}^{\text{ex-ante}},\, 10^{-4}\big)}\right), \qquad z_\tau^{50} = \mathcal{T}_{[-8,\, 8]}\!\left(\frac{r_\tau^{(5),50}}{\max\big(\hat{\sigma}_{50, \tau|\tau-5}^{\text{ex-ante}},\, 10^{-4}\big)}\right)$$
  **为什么分母必须是第 $\tau - 5$ 日的 EWMA 事前波动率 $\hat{\sigma}_{\tau|\tau-5}^{\text{ex-ante}}$？**因为 $r_\tau^{(5)}$ 覆盖区间 $[\tau - 4, \tau]$，所以 $\tau - 5$ 日收盘是该 5 日窗口开启前的最后一个已知时点——用 $\tau - 5$ 日的事前波动率去归一化 $[\tau - 4, \tau]$ 的事后收益，既消除了波动率聚集带来的异方差性，又保证严格零前视泄漏；分母下界 $10^{-4}$ 防止除零，截断算子 $\mathcal{T}_{[-8, 8]}(\cdot)$ 则防止极端数据毛刺污染抽样池。

- **步骤 4：500 日池同日成对有放回抽样 + 按今日预测波动率还原（附完整数字演练）**  
  在调仓日 $t$，从过去 $W = 500$ 个交易日残差池（$\tau \in [\max(25, t - 499), t]$，严格截止至今日 $t$）中，在固定可复现的等概率有放回抽样下，**按同一历史日期 $\tau_s$ 成对抽取** $S = 300$ 组三元组 $(z_{\tau_s}^{\text{spot}}, z_{\tau_s}^{50}, \Delta\ln\sigma_{50,\tau_s})$，其中 $\Delta\ln\sigma_{50,\tau} = \ln(\text{IV}_{\text{atm}, \tau} / \text{IV}_{\text{atm}, \tau-5})$ 为平值看跌期权隐含波动率 5 日对数变化。**成对抽样**把历史同一天里“红利 ETF 暴跌、50ETF 暴跌、隐含波动率飙升”三者的联合尾部相关性完整锁在了一起。随后，用今日预测波动率 $\hat{\sigma}_{t+5|t}$ 将标准残差重新放缩回今日市场尺度：
  $$r_{\text{spot}, t+5}^{(s)} = z_{\tau_s}^{\text{spot}} \, \hat{\sigma}_{\text{spot}, t+5|t}, \qquad r_{50, t+5}^{(s)} = z_{\tau_s}^{50} \, \hat{\sigma}_{50, t+5|t}$$
  **直观数字演练（FHS vs SAA）**：假设历史某平静日 $\tau_s$ 的 5 日事前波动率为 $2.0\%$，当日 5 日跌了 $-2.0\%$，则其去尺度化标准残差为 $z_{\tau_s} = -2.0\% / 2.0\% = -1.0$（即 1 个标准差下跌）。若今日（如 2015 年股灾期）模型预测未来 5 日波动率高达 $5.0\%$：
  - **Paired FHS** 将 $-1.0$ 还原至今日尺度，生成 $-1.0 \times 5.0\% = -5.0\%$ 的危机跌幅情景；
  - **SAA** 无条件地把历史原始 $-2.0\%$ 直接当成今日情景，严重低估当前高波动环境下的尾部风险。

- **步骤 5：锁定合约 IV 乘性比例外推与 5 日接缝回退**  
  抽样得到平值波动率变化 $\Delta\ln\sigma_{50,\tau_s}$ 后，先生成市场平值参考波动率情景 $\sigma_{50, t+5}^{(s)} = \mathcal{T}_{[0.05,\, 1.5]}\!\big(\text{IV}_{\text{atm}, t} \exp(\Delta\ln\sigma_{50,\tau_s})\big)$；但在对当日实际锁定的期权合约定价时，必须按该锁定合约自身的隐含波动率 $\sigma_{\text{opt}, t}$（无量纲年化小数）做**乘性比例外推**：
  $$\sigma_{\text{contract}, t+5}^{(s)} = \mathcal{T}_{[\sigma_{\text{floor}},\, \sigma_{\max}]}\!\left(\sigma_{\text{opt}, t} \cdot \frac{\text{IV}_{\text{atm}, t}\exp(\Delta \ln \sigma_{50,\tau_s})}{\text{IV}_{\text{atm}, t}}\right) = \mathcal{T}_{[0.05,\, 2.0]}\!\Big(\sigma_{\text{opt}, t} \exp(\Delta \ln \sigma_{50,\tau_s})\Big)$$
  **真实市场数据例证（2015 年 7 月 8 日）**：2015 年 7 月 8 日 510050 收盘价为 $2.604$ 元/份，当日某锁定深度实值看跌期权合约（行权价 $K = 3.10$ 元/份）自身隐含波动率为 $\sigma_{\text{opt}, t} = 141.38\%$，而当日平值看跌隐含波动率 $\text{IV}_{\text{atm}, t} = 88.20\%$。若直接拿平值情景 $88.20\% \cdot \exp(\Delta\ln\sigma)$ 覆盖该深度实值合约，即使市场波动率毫无变化（$\Delta\ln\sigma = 0$），合约隐含波动率也会凭空从 $141.38\%$ 暴跌至 $88.20\%$，制造虚假的**波动率骤降（Phantom IV Crush）**并导致优化器严重低估期权价值；而上述比值消元公式把基准 $\text{IV}_{\text{atm}, t}$ 精确抵消，既保留合约自身的 $141.38\%$ 起始水平，又忠实传递相对冲击 $\exp(\Delta\ln\sigma_{50,\tau_s})$。  
  **5 日接缝回退规则**：在 2015 年 2 月 10 日上证 50ETF 期权上市前，市场无平值隐含波动率 $\text{IV}_{\text{atm}}$ 数据；且上市后前 5 个交易日（2015 年 2 月 10 日至 2 月 16 日），5 日滞后项 $\text{IV}_{\text{atm}, \tau-5}$ 仍为缺失状态。为避免跨口径跳变，在任一端缺失的接缝期，系统自动回退至同口径的 20 日已实现波动率 5 日对数变化 $\ln(\text{RV}_{20,\tau} / \text{RV}_{20,\tau-5})$。

- **步骤 6：M6d 三资产跨品种对冲的无缝扩展原理**  
  在 M6d（IF / IH+IF 跨品种对冲）拓展中，三资产情景生成完全复用上述框架：对沪深 300 股指期货 IF 的 5 日对数已实现波动率 $\ln\text{RV}_{5,\tau}^{\text{IF}}$ 运行因果波动率预测，计算 IF 的 EWMA 事前标准化残差 $z_\tau^{\text{IF}}$，并以**完全相同的历史日期抽样序列 $\{\tau_1, \dots, \tau_{300}\}$ 与相同的 500 日残差索引池 $[\max(25, t - 499), t]$** 进行抽样。由于第 $s$ 个情景的采样日期 $\tau_s$ 在四维向量 $(r_{\text{spot}, t+5}^{(s)}, r_{50, t+5}^{(s)}, r_{\text{IF}, t+5}^{(s)}, \sigma_{\text{contract}, t+5}^{(s)})$ 上实现**逐元素严格同日对齐**，从而无缝保留三资产联合尾部相关性。如图 3 所示，日频拟合避开了 5 日重叠 $\rho_1=0.80$ 自相关陷阱，而 $S=300$ 成对残差抽样可稳定解析最差 $5\%$（15 个情景）联合左尾。

![图3：5 日重叠收益率自相关陷阱与 S=9 分位退化 vs S=300 Paired FHS 对比](figures/sg_fig3_overlap_and_fhs.png)

---

## 第 3 章 凸优化建模、等价证明与拓展模型

### 3.1 $L_1$ 换手成本的线性化与互补性条件
引入非负买入增量向量 $u_t^+ = [u_{t,\text{fut}}^+, u_{t,\text{put}}^+]^\top \ge \mathbf{0}$ 与非负卖出增量向量 $u_t^- = [u_{t,\text{fut}}^-, u_{t,\text{put}}^-]^\top \ge \mathbf{0}$（Turnover Increment Vectors，无量纲比例，$u_t^+, u_t^- \in \mathbb{R}_+^2$），令持仓状态转移满足：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \in \mathbb{R}_+^2$$
设换手成本惩罚权重为 $\alpha \ge 0$（Turnover Penalty Weight，无量纲，用于扫描有效前沿；注意此处 $\alpha$ 与第 2.1 节 GARCH 参数语义独立）。将 $L_1$ 换手惩罚项 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 按 $j=1$（$\text{fut}$）与 $j=2$（$\text{put}$）显式展开为：
$$\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-) = \alpha c_t^\top (u_t^+ + u_t^-) = \alpha c_{t,\text{fut}} (u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}} (u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$

**命题 2（互补性条件）**：当目标函数包含 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 且 $\alpha c_{t,j} > 0$ 时，任何全局最优解必满足 $u_{t,j}^+ \cdot u_{t,j}^- = 0$，从而 $u_{t,j}^+ + u_{t,j}^- = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$。  
*证明*：若存在分量满足 $\delta = \min(u_{t,j}^+, u_{t,j}^-) > 0$（无量纲扰动量），则构造新解 $\tilde{u}_{t,j}^+ = u_{t,j}^+ - \delta \ge 0,\; \tilde{u}_{t,j}^- = u_{t,j}^- - \delta \ge 0$。新解保持 $x_t$ 与所有组合收益及约束完全不变，而目标函数严格下降 $2 \alpha c_{t,j} \delta > 0$，与最优性矛盾。$\blacksquare$

### 3.2 主线三大凸优化模型
按目标与约束的几何结构，凸优化问题分为三类：**LP**（Linear Programming，线性规划：线性目标函数 + 多面体线性不等式约束）、**QP**（Quadratic Programming，二次规划：凸二次目标函数 + 线性约束）与 **SOCP**（Second-Order Cone Programming，二阶锥规划：线性目标函数 + 欧氏范数锥约束 $\|Ax+b\|_2 \le c^\top x + d$）。

在固定名义本金口径下，情景 $s \in \{1, 2, \dots, S\}$（本项目 $S = 300$）的组合收益率为 $W^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t = h_t^{(s)} + \Sigma_{t,s,\text{fut}} x_t^{\text{fut}} + \Sigma_{t,s,\text{put}} x_t^{\text{put}}$，其 300 个情景样本均值 $\bar{W}(x_t)$（无量纲小数）显式展开为：
$$\bar{W}(x_t) = \frac{1}{S}\sum_{s=1}^S W^{(s)}(x_t) = \frac{1}{300}\Big(W^{(1)}(x_t) + W^{(2)}(x_t) + \dots + W^{(300)}(x_t)\Big)$$
所有主线模型共用纯防守仓位约束与线性保证金约束：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \ge \mathbf{0}, \quad x_t^{\text{fut}} \in [-1, 0], \quad x_t^{\text{put}} \in [0, 1]$$
$$0.12 |x_t^{\text{fut}}| + \frac{P_t^{\text{opt}}}{S_t} x_t^{\text{put}} \le 0.30$$
其中 $P_t^{\text{opt}}$（Option Market Price，当日锁定看跌期权市场价格，单位：元/份）与 $S_t$ 之比 $P_t^{\text{opt}} / S_t$ 为单位名义本金期权权利金占现货名义本金比例（无量纲），$0.12$ 为期货保证金比例下限，$0.30$ 为组合衍生品总保证金与权利金占用上限。（在标准凸规划形式下，可将期货仓位线性拆分为非负分量 $x_t^{\text{fut}} = x_t^{\text{fut}+} - x_t^{\text{fut}-}$，其中 $x_t^{\text{fut}+}, x_t^{\text{fut}-} \ge 0$，从而将绝对值约束 $|x_t^{\text{fut}}|$ 统一线性化并兼容后续多单放宽实验。）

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
   由于预测情景分布本身可能存在估计误差，**DRO**（Distributionally Robust Optimization，分布鲁棒优化）不再只针对单一经验分布做优化，而是在以经验分布为中心、Wasserstein-1 最小搬运距离不超过 $\rho$ 的分布球内，针对最坏情况的分布偏移进行最小化防御。假设未来真实情景分布相比经验样本存在未知的扰动偏差 $\delta \in \mathbb{R}^2$（与持仓同维，其欧氏范数受限于分布球半径 $\rho \ge 0$ [Wasserstein Ball Radius，无量纲]，即 $\|\delta\|_2 \le \rho$），最坏情况下的期望损失惩罚为 $\max_{\|\delta\|_2 \le \rho} \delta^\top x_t$。由线性代数中的 **Cauchy–Schwarz 不等式**：
   $$\delta^\top x_t \le \|\delta\|_2 \|x_t\|_2 \le \rho \|x_t\|_2$$
   当扰动方向取与持仓同向的 $\delta^* = \rho \frac{x_t}{\|x_t\|_2}$（$x_t \ne \mathbf{0}$）时等号精确成立，因此最坏情况分布偏移等价于在 CVaR 目标中引入持仓 $\ell_2$ 范数正则惩罚项 $\rho \|x_t\|_2 = \rho \sqrt{(x_t^{\text{fut}})^2 + (x_t^{\text{put}})^2}$（模型中由正则强度参数 $\rho \ge 0$ 直接控制其保守程度）。由于 $\|x_t\|_2$ 在原点 $x_t = \mathbf{0}$ 处存在一个不可微的“尖角”（沿任意单位方向 $v$ 的单侧方向导数恒为 $+\rho > 0$），当对冲带来的尾部风险降幅小于 $\rho$ 时，最优解会精确锁死在 $x_t = \mathbf{0}$（零仓位死区阈值效应），天然抑制无意义的微弱噪声建仓。

2. **多步前瞻滚动优化 MPC（M6b，$H = 3$）**：  
   单步优化只看当下，容易在临近合约强制展期前才被动大额平仓并承受高额双边换手成本。**MPC**（Model Predictive Control，模型预测控制）在每个调仓日 $t$ 向前规划未来 $H = 3$ 步（Horizon Steps，离散交易日步数）的完整持仓路径，但今日只执行第 0 步 $x_{t|t}$，明日获得新市场信息后再向后滚动重解。以 1 交易日为步长同时决策路径 $(x_{t|t}, x_{t+1|t}, x_{t+2|t})$ 并仅执行当日步 $x_{t|t}$，记 $\mathcal{R}(\cdot)$ 为 95% CVaR 风险泛函（与第 1.4 节展期集合 $\mathcal{R}$ 按语境区分），$v_{t+k}^+, v_{t+k}^- \in \mathbb{R}_+^2$ 为第 $t+k$ 步因强制展期产生的平仓买入/卖出非负变量（无量纲比例）。将目标函数 $\sum_{k=0}^{H-1}$ 按 $k = 0$（今日 $t$）、$k = 1$（明日 $t+1$）与 $k = 2$（后日 $t+2$）显式展开为：
   $$\begin{aligned}
   \min_{\{x_{t+k|t}, u_{t+k}^\pm, v_{t+k}^\pm\}_{k=0}^{2}} \;\; &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t|t})\big) + \alpha c_t^\top (u_t^+ + u_t^- + v_t^+ + v_t^-)\right] && (k=0\text{：今日 } t) \\
   + &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t+1|t})\big) + \alpha c_t^\top (u_{t+1}^+ + u_{t+1}^- + v_{t+1}^+ + v_{t+1}^-)\right] && (k=1\text{：明日 } t+1) \\
   + &\left[\frac{1}{3}\mathcal{R}\big(W(x_{t+2|t})\big) + \alpha c_t^\top (u_{t+2}^+ + u_{t+2}^- + v_{t+2}^+ + v_{t+2}^-)\right] && (k=2\text{：后日 } t+2)
   \end{aligned}$$
   其中 $k \ge 1$ 的未来展期日仅由当日确定性交易所合约剩余交易日数 $\tau_t^{\text{days}} = T_{\text{active}} - t$（Time to Expiry in Trading Days，合约剩余交易日数，单位：交易日）因果推算，无需读取任何未来交易日数据。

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
   记上标 $\text{gross}$（Gross Return，扣费前毛收益率，无量纲），则第 $t$ 日组合毛收益率 $R_t^{\text{gross}}$ 为：
   $$R_t^{\text{gross}} = R_t^{\text{spot}} + x_{t-1}^{\text{fut}} \, r_t^{\text{fut, real}} + x_{t-1}^{\text{put}} \, \frac{P_{\text{mkt}, t}^{\text{held}} - P_{\text{mkt}, t-1}^{\text{opt}}}{S_{t-1}}$$
   其中 $R_t^{\text{spot}} = N_t^{\text{spot}} / N_{t-1}^{\text{spot}} - 1$ 为红利再投资总回报净值简单收益率（无量纲小数）；$r_t^{\text{fut, real}}$ 为中金所真实股指期货同合约收盘收益率（展期日按同一旧合约当日收盘价结算，无量纲小数）；$P_{\text{mkt}, t}^{\text{held}}$ 为昨日锁定旧期权合约 $(K_{t-1}, T_{t-1})$ 在今日的真实市场收盘价（单位：元/份）——在平值看跌合约常规存续期内 BS 回退率为 **$0.00\%$**（$0/2{,}701$ 日），仅在少数展期日平仓旧实值合约且供应商缺失当日报价时触发结算价/BS 回退（全样本 **$0.42\%$**，$11/2{,}649$ 日，即 $11/140$ 次展期平仓）。

2. **交易成本、合约乘数 $M_t$ 与净收益率**：  
   - 合约乘数 $M_t$（对于分红除权调整合约，取交易所公布的除权后调整乘数，单位：份/张）用于将每张期权固定手续费 $f_{\text{opt}}$（单位：元/张）与半价差滑点 $s_{\text{opt}}$（单位：元/份）折算为相对现货的线性成本率，以及计算期权 $\text{ADV}_{20}$ 成交量参与度 $\psi_{t,\text{put}}$（其中 $N_{\text{cap}}$ 为组合名义本金规模，单位：元；$\Delta x_{t,j} = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$ 为当日名义本金换手比例，无量纲）：
     $$c_{t,\text{put}} = \frac{f_{\text{opt}} / M_t + s_{\text{opt}}}{S_t}, \qquad \psi_{t,\text{put}} = \frac{\Delta x_{t,\text{put}} \cdot N_{\text{cap}}}{S_t \cdot M_t \cdot \text{ADV}_{20,\text{put},t}}$$
   - 若 $t \in \mathcal{R}$ 触发展期，先扣除平旧仓线性成本与平方根市场冲击 $C_t^{\text{roll}}$（无量纲成本率），将 $\sum_j$ 显式展开为期货与期权两项：
     $$C_t^{\text{roll}} = \left(c_{t,\text{fut}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\psi_{t,\text{fut}}, 0)}\right) |x_{t-1,\text{fut}}| + \left(c_{t,\text{put}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\psi_{t,\text{put}}, 0)}\right) |x_{t-1,\text{put}}|$$
     且令继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$；否则 $C_t^{\text{roll}} = 0$ 且 $x_{t-1}^{\text{eff}} = x_{t-1}$。
   - 求解今日最优仓位 $x_t$ 后扣除调仓线性成本与平方根市场冲击 $C_t^{\text{rebal}}$（无量纲成本率），显式展开为：
     $$C_t^{\text{rebal}} = \left(c_{t,\text{fut}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\psi_{t,\text{fut}}, 0)}\right) |x_{t,\text{fut}} - x_{t-1,\text{fut}}^{\text{eff}}| + \left(c_{t,\text{put}} + \eta \sigma_{t}^{\text{daily}} \sqrt{\max(\psi_{t,\text{put}}, 0)}\right) |x_{t,\text{put}} - x_{t-1,\text{put}}^{\text{eff}}|$$
   - 记总成本率为 $C_t^{\text{total}} = C_t^{\text{roll}} + C_t^{\text{rebal}}$（无量纲小数），上标 $\text{net}$（Net Return，扣费后净收益率，无量纲），则净收益率 $R_t^{\text{net}}$ 满足资金守恒恒等式：
     $$R_t^{\text{net}} = R_t^{\text{gross}} - C_t^{\text{total}}$$
     复利累计净值 $V_t$（Backtest NAV，无量纲，初始 $V_0 = 1$）递推为 $V_t = V_{t-1}(1 + R_t^{\text{net}})$。

3. **评价指标**：  
   设回测总交易日数为 $T_{\text{bt}}$（单位：交易日），组合业绩与风险由以下标准化指标统一评估：
   - **CAGR**（Compound Annual Growth Rate，复合年化增长率，年化无量纲比例）：$\text{CAGR} = \left(\frac{V_{T_{\text{bt}}}}{V_0}\right)^{252 / T_{\text{bt}}} - 1$；
   - **$\sigma_{\text{ann}}$**（Annualized Volatility，年化波动率，年化无量纲比例）：$\sigma_{\text{ann}} = \sqrt{252\,\sigma^2(R_t^{\text{net}})}$，其中日度样本方差 $\sigma^2(R_t^{\text{net}}) = \frac{1}{T_{\text{bt}} - 1}\sum_{t=1}^{T_{\text{bt}}}\big(R_t^{\text{net}} - \bar{R}^{\text{net}}\big)^2$；
   - **MaxDD**（Maximum Drawdown，最大回撤，无量纲比例 $\le 0$）：$\text{MaxDD} = \min_{1 \le t \le T_{\text{bt}}} \left(\frac{V_t}{\max_{0 \le \tau \le t} V_\tau} - 1\right)$；
   - **Sharpe**（Sharpe Ratio，夏普比率，无量纲）：零基准年化算术收益率与年化波动率之比 $\text{Sharpe} = \frac{252\,\mathbb{E}[R_t^{\text{net}}]}{\sigma_{\text{ann}}}$（按零无风险基准口径计算，不扣除 $r_f\Delta t$）；
   - **Sortino**（Sortino Ratio，索提诺比率，无量纲）：零基准年化算术收益率与全样本下行半标准差之比 $\text{Sortino} = \frac{252\,\mathbb{E}[R_t^{\text{net}}]}{\sqrt{252\,\mathbb{E}\!\left[\min(R_t^{\text{net}}, 0)^2\right]}}$（对全体交易日而非仅负收益日取平均）；
   - **Calmar**（Calmar Ratio，卡玛比率，无量纲）：$\text{Calmar} = \frac{\text{CAGR}}{|\text{MaxDD}|}$；
   - 日 $95\%$ CVaR、年化换手率与累计成本，并通过扫描惩罚权重 $\alpha$ 绘制“年化净收益/成本 – 年化波动率”有效前沿。

---

## 第 5 章 实验数据范围、研究脉络与统计检验框架

### 5.1 数据源与实盘覆盖边界
本项目全部主线与拓展回测均基于四源真实对齐日频数据（零前视泄漏，零缺失日）：
- **现货与基准**：华泰柏瑞上证红利 ETF（510880）与华夏上证 50ETF（510050）红利再投资总回报净值（TR NAV），预热期起自 2012 年 1 月 4 日（2012-01-04），全量面板共 **3,453 个交易日**。
- **真实衍生品数据**：中金所上证 50 股指期货（IH）与沪深 300 股指期货（IF）全部合约日线（同合约收盘价计算连续收益率、展期零跳变、20 日滚动成交量 ADV）、上交所 50ETF 期权日线（含 M/A 分红除权调整合约价值 $P_t^{\text{opt}} \cdot M_t$）与真实收盘/结算隐含波动率（IV），以及 1 年期 SHIBOR / 2 年期中债国债无风险利率。
- **规范回测窗口**：四源 100% 重叠全样本区间为 2015-05-04 至 2026-03-26（**2,649 个交易日**），其中 2024-01-02 至 2026-03-26（**538 个交易日**）为单次使用严格样本外留出集（**Strict OOS**，Out-of-Sample，严格样本外）。

### 5.2 研究脉络与五阶段方法论演进
| 研究阶段 | 核心建模任务 | 定量验收与数学门禁 |
| :--- | :--- | :--- |
| **阶段一：多源对齐与无前视基准** | 构造红利再投资总回报净值（TR NAV）、实盘期货连续收益率与因果特征面板 | 全样本 3,453 个交易日零缺口对齐、跨合约展期收益率零跳变（误差 $<10^{-12}$）、严格因果截断验证 |
| **阶段二：期权定价与展期建模** | 推导 Black–Scholes 欧式看跌定价与 Greeks、折算线性及平方根市场冲击成本、定义月度强制展期算子 | 定价与解析偏导一致、严格满足展期剩余交易日数阈值（$\tau_t^{\text{days}} > 5$） |
| **阶段三：条件波动率预测与情景生成** | 对比 SAA、GJR-GARCH(1,1)-$t$、Chronos-Bolt-Tiny 与 Chronos-2 滚动低秩微调，经 Paired FHS 生成 $S=300$ 联合情景 | 消除 5 日重叠 $\rho_1 = 0.80$ 伪自相关、$95\%$ 左尾解析（15 个独立样本）、通过 DM/QLIKE/Kupiec POF/CRPS 预测检验 |
| **阶段四：凸优化求解与模型拓展** | 构建最小方差/标准差、下行半方差、Rockafellar–Uryasev 95% CVaR 凸规划，并拓展至 Wasserstein-1 DRO、MPC（$H=3$）、多单放宽与 IH+IF 跨品种对冲 | 满足强对偶性与互补松弛条件、DRO 零仓位死区单调性及 MPC 展期提前平滑减仓性质 |
| **阶段五：逐日盯市回测与防过拟合审计** | 执行严格时序资金守恒回测、扫描换手惩罚权重 $\alpha$ 绘制有效前沿，并完成样本外统计检验 | 资金守恒恒等式误差 $<10^{-10}$、Strict OOS 538 日留出集独立验证及 DSR/CSCV-PBO/BH-FDR 多重检验审计 |

### 5.3 统计检验与防过拟合框架
为避免在有限历史样本上产生“数据窥探”或过拟合幻觉，本项目在样本外评估中引入双重统计检验框架：
1. **波动率与分布预测检验**：采用 **DM**（Diebold–Mariano，等预测精度统计检验）检验不同模型预测损失差异的均值是否显著异于零；采用非对称 **QLIKE**（Quasi-Likelihood Loss，拟似然波动率损失函数，$\text{QLIKE}(\hat{\sigma}^2, \text{RV}^2) = \text{RV}^2/\hat{\sigma}^2 - \ln(\text{RV}^2/\hat{\sigma}^2) - 1$）惩罚低估极端波动率的模型；采用 **Kupiec POF**（Kupiec Proportion of Failures Test，Kupiec 失败率检验）检验实际尾损突破 $\text{VaR}_\beta$ 阈值的频率是否显著偏离理论水平 $1 - \beta$；采用 **CRPS**（Continuous Ranked Probability Score，连续分级概率评分，无量纲，$\int_{-\infty}^{+\infty}(F(u) - \mathbf{1}_{\{y \le u\}})^2\mathrm{d}u$）联合度量预测分布的校准度与锐度。
2. **组合回测多重假设检验与过拟合审计**：采用 **DSR**（Deflated Sharpe Ratio，紧缩夏普比率，对多重试错次数与收益非正态性进行统计惩罚后的夏普比率，无量纲）校准策略收益的统计显著性；采用 **CSCV-PBO**（Combinatorially Symmetric Cross-Validation & Probability of Backtest Overfitting，组合对称交叉验证与回测过拟合概率，无量纲概率 $\in [0, 1]$）度量样本内最优策略在样本外排名跌入后半区的概率；并结合 **BH-FDR**（Benjamini–Hochberg False Discovery Rate，错误发现率控制）在多策略同时对比下控制 $p$ 值校正阈值。

如需了解本项目的具体实现细节、运行方式与完整实验数据复现步骤，请参阅项目根目录下的说明文档（README）及完整技术报告。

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
