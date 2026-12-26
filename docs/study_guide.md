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

   设 $x_t = [x_t^{\text{fut}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^2$ 表示第 $t$ 日收盘调仓后以当日名义本金计量的衍生品持仓比例列向量（无量纲比例，负值表示空头、正值表示多头），其中 $x_t^{\text{fut}}$ 为股指期货名义本金比例，$x_t^{\text{put}}$ 为看跌期权对应标的名义本金比例。设 $s \in \{1, 2, \dots, S\}$（Scenario Index，情景索引，无量纲整数；$S$ 为情景总数，本文模型取 $S = 300$），则在情景 $s$ 下，未来 $h$ 日组合总收益率 $W_t^{(s)}(x_t)$（Portfolio Wealth Return，无量纲小数）为：
   $$W_t^{(s)}(x_t) = h_t^{(s)} + \Sigma_{t,s} x_t$$
   其中 $h_t^{(s)} = \exp\!\big(r_{\text{spot}, t \to t+h}^{(s)}\big) - 1$ 为情景 $s$ 下现货底仓在 $[t, t+h]$ 区间的简单收益率（无量纲小数），$\Sigma_{t,s} = [\Sigma_{t,s,\text{fut}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 2}$ 为情景 $s$ 下两项衍生品单位名义本金的无量纲损益行向量。将矩阵向量乘积 $\Sigma_{t,s} x_t$ 在本文 2 资产设定下显式展开为：
   $$\Sigma_{t,s} x_t = \Sigma_{t,s,\text{fut}}\, x_t^{\text{fut}} + \Sigma_{t,s,\text{put}}\, x_t^{\text{put}}$$
   而在跨品种期货对冲拓展的 3 资产设定下，引入上证 50 股指期货 **IH**（SSE 50 Index Futures，上证 50 股指期货，无量纲标签）与沪深 300 股指期货 **IF**（CSI 300 Index Futures，沪深 300 股指期货，无量纲标签）联合看跌期权对冲，此时持仓向量为 $x_t = [x_t^{\text{IH}},\, x_t^{\text{IF}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^3$，单位名义本金损益行向量为 $\Sigma_{t,s} = [\Sigma_{t,s,\text{IH}},\, \Sigma_{t,s,\text{IF}},\, \Sigma_{t,s,\text{put}}] \in \mathbb{R}^{1 \times 3}$，乘积 $\Sigma_{t,s} x_t$ 显式展开为：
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
   其中 $\mathbf{1}_{\{\cdot\}}$ 为示性函数（Indicator Function，条件成立取 $1$、否则取 $0$，无量纲）。本项目取近月平值合约（$K = S_t$ 在月度建仓日锁定）。

2. **无套利定价分布、四条第一性原理与 Itô 修正项的初等推导**  
   设当前时刻 $t$ 距到期日剩余年化时间为 $\tau = (T - t)/252 > 0$（单位：年），标的价格波动率为 $\sigma > 0$（Volatility，年化波动率，无量纲小数）。在连续复利无风险利率 $r_f$ 的无套利定价分布 $\mathbb{Q}$（Pricing Distribution，无量纲概率测度）下，标的对数收益率与到期价格满足：
   $$\ln\!\left(\frac{S_T}{S_t}\right) \sim \mathcal{N}\!\left(\Big(r_f - \frac{1}{2}\sigma^2\Big)\tau,\; \sigma^2 \tau\right), \qquad S_T = S_t \exp\!\left(\Big(r_f - \frac{1}{2}\sigma^2\Big)\tau + \sigma\sqrt{\tau}\,Z\right), \quad Z \sim \mathcal{N}(0, 1)$$
   上述核心表达式背后的**四条数学与金融第一性原理**逐一推导如下：
   - **① 几何复利与对数正态性**：将区间 $[t, T]$ 划分为 $n$ 个极短交易步 $\Delta t = \tau / n$，由复利累乘 $S_T = S_t \prod_{i=1}^n e^{r_i}$ 取对数得 $\ln(S_T/S_t) = \sum_{i=1}^n r_i$。由独立同分布小步长求和的**中心极限定理（CLT，Central Limit Theorem）**，$\ln(S_T/S_t)$ 趋近正态分布，再取指数还原得 $S_T = S_t \exp(\cdot) > 0$，从结构上保证资产价格严格非负。
   - **② 方差的时间可加性与 $\sigma\sqrt{\tau}$ 尺度**：设 1 个交易年（252 日）对数收益率总方差为 $\sigma^2$，则每小步 $\Delta t$ 的独立方差为 $\sigma^2 \Delta t$。经过总时长 $\tau$ 年（共 $n = \tau / \Delta t$ 步），独立随机增量的方差直接相加：$\mathrm{Var}\!\left(\ln\frac{S_T}{S_t}\right) = n \cdot \sigma^2 \Delta t = \sigma^2 \tau$，因此对数收益率的标准差必然为 $\sigma\sqrt{\tau}$。
   - **③ 配方法求期望、Itô 修正项与三大几何直觉**：先用初等积分配方法计算标准正态变量指数矩（对任意实数 $a \in \mathbb{R}$）：
     $$\mathbb{E}[e^{aZ}] = \int_{-\infty}^{+\infty} e^{az}\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}z^2}\,\mathrm{d}z = e^{\frac{1}{2}a^2} \int_{-\infty}^{+\infty}\frac{1}{\sqrt{2\pi}}e^{-\frac{1}{2}(z-a)^2}\,\mathrm{d}z = e^{\frac{1}{2}a^2}$$
     令 $\ln(S_T/S_t) = \mu_\tau + \sigma\sqrt{\tau}\,Z$，代入 $a = \sigma\sqrt{\tau}$ 得 $\mathbb{E}^{\mathbb{Q}}[S_T] = S_t e^{\mu_\tau + \frac{1}{2}\sigma^2\tau}$。为使无套利定价分布下标的期望回报率等于无风险利率 $r_f$（即 $\mathbb{E}^{\mathbb{Q}}[S_T] = S_t e^{r_f \tau}$），必须令 $\mu_\tau + \frac{1}{2}\sigma^2\tau = r_f\tau$，解得漂移项 $\mu_\tau = (r_f - \frac{1}{2}\sigma^2)\tau$。  
     **Itô 修正项 $-\frac{1}{2}\sigma^2\tau$ 的二阶 Taylor 推导**：对 $f(S) = \ln S$ 在 $S$ 处做二阶 Taylor 展开：$\Delta \ln S \approx \frac{\Delta S}{S} - \frac{1}{2}\left(\frac{\Delta S}{S}\right)^2$。当价格相对变动 $\frac{\Delta S}{S} = r_f\Delta t + \sigma\sqrt{\Delta t}\,Z_i$ 时，平方项期望为 $\mathbb{E}\!\left[\left(\frac{\Delta S}{S}\right)^2\right] = \sigma^2 \Delta t + o(\Delta t)$，与 $\Delta t$ 同阶；在 $\Delta t \to 0$ 累加 $n = \tau/\Delta t$ 步时该二阶项不会消失，而是精确收敛为 $-\frac{1}{2}\sigma^2\tau$。其背后有**三大纯数学/几何直觉**：
     1. *波动率损耗（Volatility Drag）*：若资产先涨 $+\delta$ 再跌 $-\delta$（算术平均收益率为 $0$），两期复利净值为 $(1+\delta)(1-\delta) = 1 - \delta^2 < 1$，净亏损 $\delta^2$ 正比于波动率平方；
     2. *凹凸性与弦中点（Jensen 不等式）*：$\ln S$ 严格上凹（$f''(S) = -1/S^2 < 0$），对称两点连线（弦）的中点必低于曲线；对偶地，$e^X$ 严格下凸，弦中点比曲线中点高出 $+\frac{1}{2}\sigma^2\tau$（如图 1(a)(b) 所示）；
     3. *高频锯齿穿过弯曲函数与期权 $\Gamma_P$ 同源*：随机锯齿穿过二阶导数非零的弯曲函数时会产生系统性偏置 $\frac{1}{2}f''\sigma^2\tau$——这与后文欧式看跌期权二阶凸性 $\Gamma_P = \frac{\partial^2 P_{\text{BS}}}{\partial S_t^2} > 0$（波动率越大、期权买方因正凸性获得的期望超额保护越高）在数学上完全同源。
   - **④ 动态局部对冲复制消去真实漂移率 $\mu_{\text{real}}$**：构造“1 份看跌期权多头与 $-\Delta_P$ 份标的现货”的瞬时无风险对冲组合 $\Pi_t = P_{\text{BS}}(S_t, t) - \Delta_P S_t$，标的的随机涨跌项在瞬时精确相互抵消，组合确定性收益必等于无风险利率 $r_f$。因此标的资产的真实期望漂移率 $\mu_{\text{real}}$ 被对冲复制完全消去，BS 定价公式中仅出现 $r_f$ 与 $\sigma$。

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
   其中 $\Delta_P$（Delta，价格一阶敏感度，无量纲）表示标的价格涨跌 $1$ 元时看跌期权价格的切线斜率；$\Gamma_P$（Gamma，价格二阶凸性敏感度，单位：$[\text{元/份}]^{-1}$）恒正，说明看跌期权价格曲线严格下凸（标的暴跌时切线斜率 $|\Delta_P|$ 迅速趋近于 $1$ 提供全额下行保护，暴涨时 $|\Delta_P|$ 趋近于 $0$ 自动减少损失）；$\mathcal{V}_P$（Vega，波动率一阶敏感度，单位：元/份）恒正，说明 $P_{\text{BS}}$ 是关于 $\sigma \in (0, +\infty)$ 的**严格单调递增连续函数**。由反函数存在定理，给定市场交易价格 $P^{\text{mkt}} \in (\max(K e^{-r_f\tau} - S_t, 0),\, K e^{-r_f\tau})$，方程 $P_{\text{BS}}(S_t, K, \tau, r_f, \sigma) = P^{\text{mkt}}$ 存在**唯一**正实数解 $\sigma_{\text{IV}}$，称为**隐含波动率**（**IV**，Implied Volatility，年化无量纲小数）。对应地，**RV**（Realized Volatility，已实现波动率，年化无量纲小数）度量历史实际波动水平，两者之差定义为波动率风险溢价 **VRP**（Volatility Risk Premium，无量纲年化小数）：$\text{VRP} = \text{IV} - \text{RV}$。

   **具体数值算例**：取平值看跌期权 $S_t = 3.00$ 元/份、$K = 3.00$ 元/份、$\tau = 30/252 \approx 0.1190$ 年、$r_f = 0.02$、$\sigma = 0.20$：
   - 计算得 $\sigma\sqrt{\tau} = 0.0690$，$d_2 = 0.0000$（行权概率 $\Phi(-d_2) = 50.00\%$），$d_1 = 0.0690$（$\Phi(-d_1) = 47.25\%$）；
   - 公允权利金 $P_{\text{BS}} = 3.00 e^{-0.02\times 30/252}\times 0.5000 - 3.00 \times 0.4725 = 0.0790$ 元/份（约占现货现价 $2.63\%$）；
   - 敏感度：$\Delta_P = -0.4725$（现货跌 $0.10$ 元时一阶近似涨 $+0.0473$ 元），$\Gamma_P = 1.9225\ \text{元}^{-1}$，$\mathcal{V}_P = 0.4120$ 元/份（年化波动率上升 $+1\%$ 时权利金涨 $+0.00412$ 元）；
   - **非对称凸性保护验证**：若标的瞬间下跌 $-5\%$（$S = 2.85$），精确重定价得 $P_{\text{BS}}(2.85) = 0.1712$ 元，期权盈利 $+0.0923$ 元（占名义本金 $+3.08\%$）；若标的瞬间上涨 $+5\%$（$S = 3.15$），得 $P_{\text{BS}}(3.15) = 0.0282$ 元，期权仅亏损 $-0.0508$ 元（占名义本金 $-1.69\%$）。相比线性一阶近似的对称盈亏 $\pm 2.36\%$，凸性 $\Gamma_P > 0$ 带来了“下跌多赚 $+0.71\%$、上涨少亏 $+0.67\%$”的天然尾部保护（见图 2）。

   ![图2：Black–Scholes 看跌期权凸性、Greeks 敏感度与隐含波动率唯一性](figures/sg_fig2_bs_payoff_greeks.png)

   情景 $s$ 下单位名义本金看跌期权在 $t \to t+h$ 区间的无量纲损益 $\Sigma_{t,\text{put}}^{(s)}$（等价于 $\Sigma_{t,s,\text{put}}$，无量纲小数）为：
   $$\Sigma_{t,\text{put}}^{(s)} = \frac{P_{\text{BS}}\!\left(S_{t+h}^{(s)}, K, \tau_{t+h}, r_f, \sigma_{\text{contract}, t+h}^{(s)} + \delta_{\text{VRP}}\right) - P_{\text{BS}}\!\left(S_t, K, \tau_t, r_f, \sigma_{\text{opt}, t} + \delta_{\text{VRP}}\right)}{S_t}$$
   其中 $\sigma_{\text{opt}, t}$ 与 $\sigma_{\text{contract}, t+h}^{(s)}$ 分别为当期锁定合约隐含波动率与情景 $s$ 下未来 $h$ 日合约隐含波动率（无量纲年化小数，构造方法见第 2.2 节步骤 5），$\delta_{\text{VRP}} \ge 0$ 为外生波动率风险溢价偏移量（无量纲年化小数；基准回测设 $\delta_{\text{VRP}} = 0$，敏感性测试取 $\{0\%, 2\%, 4\%\}$）。

### 1.4 线性交易摩擦折算与月度合约展期算子
1. **无量纲线性交易成本向量 $c_t = [c_{t,\text{fut}},\, c_{t,\text{put}}]^\top \in \mathbb{R}_+^2$**：  
   先定义上标 $\text{eff}$（Effective，有效继承仓位状态，无量纲标签；具体展期重置规则见本节第 2 点），记 $x_{t-1,j}^{\text{eff}}$ 为第 $t$ 日调仓前有效继承的资产 $j \in \{\text{fut}, \text{put}\}$ 持仓比例。两类衍生品的单边线性费率均由**交易所手续费 + 半价差滑点**构成，并统一折算为名义本金比例：
   - 期货：$c_{t,\text{fut}} = (f_{\text{fut}}^{\text{bps}} + s_{\text{fut}}^{\text{bps}}) \times 10^{-4}$（无量纲比例），其中 **bps**（Basis Points，基点，$1\text{ bps} = 10^{-4}$）为万分之一单位，$f_{\text{fut}}^{\text{bps}}$ 为期货手续费基点数，$s_{\text{fut}}^{\text{bps}}$ 为期货半价差滑点基点数（基准取 $(0.4 + 0.75) \times 10^{-4} = 1.15 \times 10^{-4}$）；
   - 期权：$c_{t,\text{put}} = \frac{f_{\text{opt}} / M_t + s_{\text{opt}}}{S_t}$（无量纲比例），其中 $M_t$（Contract Multiplier，合约乘数，单位：份/张，标准合约为 $10{,}000$ 份/张），$\delta_{\text{tick}} = 0.0001$（Minimum Price Tick，最小变动价位，单位：元/份），$f_{\text{opt}} = 2.0$ 元/张（Option Fixed Fee，期权固定手续费，单位：元/张），$s_{\text{opt}} = 1.5\,\delta_{\text{tick}}$（Option Half-Spread Slippage，期权半价差滑点，单位：元/份）。**数值示例**：当 $S_t = 3.00$ 元/份、$M_t = 10{,}000$ 份/张时，$c_{t,\text{put}} = \frac{2.0/10{,}000 + 1.5 \times 0.0001}{3.00} = \frac{0.00035}{3.00} = 1.1667 \times 10^{-4}$（约 $1.17\text{ bps}$）。（注：大额机构订单在实盘回测结算中还会结合市场成交深度计入额外的流动性冲击成本。）

2. **月度合约锁定与强制展期算子**：  
   按照交易所到期规则，上交所 50ETF 期权到期日为该自然月第 4 个星期三，中金所 IH/IF 股指期货到期日为第 3 个星期五（遇节假日顺延，均严格对应交易所公布的真实到期日）。记下标 $\text{active}$（Active Contract，当前主力/近月锁定合约）与 $\text{next}$（Next Contract，下一有效月份合约），设展期阈值 $L = 5$ 个交易日，定义强制展期日集合 $\mathcal{R} = \{t : T_{\text{active}} - t \le 5\}$（Rollover Set，离散交易日集合）：
   - **非展期日（$t \notin \mathcal{R}$）**：维持当前合约 $(K, T_{\text{active}})$ 不变，剩余期限 $\tau_t = (T_{\text{active}} - t)/252$ 逐日递减，有效继承仓位满足 $x_{t-1}^{\text{eff}} = x_{t-1}$；
   - **展期日（$t \in \mathcal{R}$）**：旧合约在 $t$ 日收盘强制全额平仓结算，线性平仓成本 $\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}|$ 显式展开为期货与期权两项之和：
     $$\sum_{j \in \{\text{fut}, \text{put}\}} c_{t,j} |x_{t-1,j}| = c_{t,\text{fut}} |x_{t-1,\text{fut}}| + c_{t,\text{put}} |x_{t-1,\text{put}}|$$
     随后继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$，并锚定下一有效月份新合约 $(K_{\text{new}} = S_t, T_{\text{next}})$ 从零建仓。

---

## 第 2 章 条件波动率预测与无泄漏情景生成

### 2.0 问题背景与四类预测模型概览
在第 3 章的凸优化模型中，我们需要在每个调仓日 $t$ 为未来 5 个交易日（$[t+1, t+5]$）的持仓做决策。由于金融市场未来走势不确定，优化器不能只看单一的“点预测”，而必须输入 $S = 300$ 组关于未来 5 日资产收益率与隐含波动率的联合情景（Scenario），才能评估组合在各种市场环境（尤其是极端暴跌尾部）下的风险。

然而，直接把历史数据原封不动地拿来当未来情景会遇到一个核心统计规律——**波动率聚集**（Volatility Clustering，即条件异方差性）：资产日收益率的条件方差 $\sigma_{1,t}^2$ 并非常数，而是随时间剧烈变化且具有强持续性——昨日剧烈震荡（$(r_{t-1}^{(1)})^2$ 很大），未来数日继续剧烈震荡的概率也显著更高（$\mathrm{Cov}((r_t^{(1)})^2, (r_{t-1}^{(1)})^2) > 0$）；反之平静期之后往往仍是平静期。因此，在构造情景前，必须先预测“未来 5 天的波动率尺度究竟有多大”。

本项目严格在相同的无前视泄漏因果框架下对比四类预测引擎：
- **SAA**（Sample Average Approximation，样本均值近似/历史经验抽样法）：**不建任何波动率模型**，直接从过去 500 个交易日的历史样本中，等概率有放回地抽取原始 5 日收益率作为未来情景。
- **GJR-GARCH(1,1)-$t$**：经典参数化计量经济模型，用一条显式递推方差方程描述波动率聚集与杠杆效应（利空比同等利好更能放大波动率），并假设标准化扰动服从厚尾的 Student-$t$ 分布。
- **Chronos-Bolt-Tiny**：单变量预训练 Transformer 时序基础模型（参数量约 900 万），**零样本推理（Zero-Shot Inference，不在本地重新训练权重）**——将过去 252 个交易日的对数已实现波动率序列输入神经网络，直接输出未来第 5 步的条件波动率分位数预测。
- **Chronos-2 LoRA**：多变量时序基础模型结合**滚动窗口低秩微调**（**LoRA**，Low-Rank Adaptation，仅更新低秩旁路权重矩阵以抑制小样本过拟合），引入 11 维期权隐含波动率曲面偏度、期限结构、成交/持仓认沽认购比及期货基差、宏观利率等严格因果协变量；各滚动训练折交界处设置严格的清洗与隔离缓冲带，杜绝未来信息向参数更新过程泄漏。

### 2.1 GJR-GARCH(1,1)-$t$、EWMA 递推与 5 日重叠收益率陷阱
1. **GJR-GARCH(1,1)-$t$ 模型、平稳性条件与 EWMA 回退机制**  
   **GJR-GARCH**（Glosten–Jagannathan–Runkle Generalized Autoregressive Conditional Heteroskedasticity，GJR 广义自回归条件异方差模型）中，$(1,1)$ 表示仅依赖 $1$ 阶滞后收益率冲击与 $1$ 阶滞后条件方差，$-t$ 表示标准化随机扰动服从厚尾 Student-$t$ 分布。设历史日频索引为 $\tau \in \mathbb{Z}_+$（Historical Day Index，离散整数，单位：交易日），日频对数收益率为 $r_\tau^{(1)} = \ln(N_\tau / N_{\tau-1})$（无量纲小数），则第 $\tau$ 日的 1 日条件方差 $\sigma_{1,\tau}^2$（无量纲）满足：
   $$\sigma_{1,\tau}^2 = \omega + \left(\alpha + \gamma \mathbf{1}_{\{r_{\tau-1}^{(1)} < 0\}}\right) (r_{\tau-1}^{(1)})^2 + \beta \sigma_{1,\tau-1}^2$$
   其中 $\omega > 0$ 为条件方差常数项（无量纲），$\alpha \ge 0$ 为滞后平方收益率冲击系数（无量纲），$\gamma > 0$ 为负向收益率冲击的非对称杠杆放大系数（无量纲），$\beta \ge 0$ 为条件方差一阶自回归滞后系数（无量纲）。

   **平稳性条件 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 与 5 步方差递推的初等推导**：设 $r_{\tau-1}^{(1)} = \sigma_{1,\tau-1} z_{\tau-1}$，其中标准化扰动 $z_{\tau-1}$ 与 $\sigma_{1,\tau-1}$ 独立且关于零对称分布（$\mathbb{E}[z_{\tau-1}^2] = 1$）。由对称性知 $\mathbb{E}[\mathbf{1}_{\{z_{\tau-1} < 0\}} z_{\tau-1}^2] = \frac{1}{2}\mathbb{E}[z_{\tau-1}^2] = \frac{1}{2}$。对 GJR-GARCH 方程取条件期望得单步方差递推公式：
   $$\mathbb{E}_t[\sigma_{1, t+h}^2] = \omega + \left(\alpha + \frac{1}{2}\gamma + \beta\right)\mathbb{E}_t[\sigma_{1, t+h-1}^2], \quad h = 1, 2, 3, 4, 5$$
   仅当收缩因子 $\alpha + \frac{1}{2}\gamma + \beta < 1$ 时过程平稳不发散。在调仓日 $t$，对未来 5 日递归计算 $\mathbb{E}_t[\sigma_{1, t+h}^2]$ 并累加，得到 5 日条件波动率预测 $\hat{\sigma}_{t+5|t}$（无量纲小数），显式展开为：
   $$\hat{\sigma}_{t+5|t} = \sqrt{\sum_{h=1}^5 \mathbb{E}_t[\sigma_{1, t+h}^2]} = \sqrt{\mathbb{E}_t[\sigma_{1,t+1}^2] + \mathbb{E}_t[\sigma_{1,t+2}^2] + \mathbb{E}_t[\sigma_{1,t+3}^2] + \mathbb{E}_t[\sigma_{1,t+4}^2] + \mathbb{E}_t[\sigma_{1,t+5}^2]}$$

   当极大似然估计不收敛或 $\alpha + \frac{1}{2}\gamma + \beta \ge 0.999$ 时，系统自动回退至严格因果 **EWMA**（Exponentially Weighted Moving Average，指数加权移动平均，衰减系数 $\lambda_{\text{ewma}} = 0.94$，无量纲）：
   $$\sigma_{1,\tau}^2 = 0.94\,\sigma_{1,\tau-1}^2 + 0.06\,(r_{\tau-1}^{(1)})^2, \qquad \hat{\sigma}_{t+5|t}^{\text{ewma}} = \sqrt{5\,\sigma_{1,t}^2}$$
   逐层展开可见第 $\tau - 1 - k$ 日平方收益率权重为 $0.06 \times 0.94^k$，近期冲击权重大、陈旧冲击指数衰减，无需参数拟合且永不发散。

2. **为什么 GJR-GARCH 必须拟合在日频收益率上？（5 日重叠与 MA(4) 伪自相关陷阱）**  
   将 $\tau$ 日与 $\tau-1$ 日的 5 日重叠对数收益率 $r_\tau^{(5)} = \sum_{k=0}^4 r_{\tau-k}^{(1)}$ 显式展开并列对比：
   $$r_\tau^{(5)} = r_\tau^{(1)} + \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}}$$
   $$r_{\tau-1}^{(5)} = \underbrace{r_{\tau-1}^{(1)} + r_{\tau-2}^{(1)} + r_{\tau-3}^{(1)} + r_{\tau-4}^{(1)}}_{\text{4 个完全相同的日频重叠项}} + r_{\tau-5}^{(1)}$$
   即便日收益率 $r_\tau^{(1)}$ 为独立同分布白噪声（方差 $\sigma_0^2$），由协方差双线性展开得：
   $$\mathrm{Cov}\big(r_\tau^{(5)}, r_{\tau-1}^{(5)}\big) = \sum_{k=1}^4 \mathrm{Var}\big(r_{\tau-k}^{(1)}\big) = 4\sigma_0^2, \qquad \mathrm{Var}\big(r_\tau^{(5)}\big) = 5\sigma_0^2$$
   因此一阶理论自相关系数 $\rho_1$（First-Order Autocorrelation，无量纲系数 $\in [-1, 1]$）恒为：
   $$\rho_1(r_\tau^{(5)}) = \frac{4\sigma_0^2}{5\sigma_0^2} = \frac{4}{5} = 0.80$$
   这种由当期及前 4 期独立白噪声线性叠加而成的过程称为 **MA(4)**（Moving Average of order 4，4 阶移动平均过程）。将自带 $\rho_1 = 0.80$ 伪自相关的 5 日重叠序列直接喂给 GARCH 会导致参数严重偏误；因此必须在无重叠日频序列 $r_\tau^{(1)}$ 上拟合，再按 5 步方差累加还原。

### 2.2 从波动率预测到 $S = 300$ 联合情景生成（六步全流程精解）
本节从第一性原理出发，将条件波动率预测与**成对条件标准化历史模拟法**（**Paired FHS**，Paired Filtered Historical Simulation）拆解为六个环环相扣的步骤：

- **步骤 1：对数已实现波动率、第 5 步对齐、条件中位数不变性与区间截断算子**  
  首先基于日频对数收益率 $r_\tau^{(1)}$ 构造第 $\tau$ 日向后 5 日的**已实现波动率** $\text{RV}_{5,\tau}$（5-Day Realized Volatility，无量纲小数），显式展开为：
  $$\text{RV}_{5,\tau} = \sqrt{\sum_{k=0}^4 \left(r_{\tau-k}^{(1)}\right)^2} = \sqrt{\left(r_\tau^{(1)}\right)^2 + \left(r_{\tau-1}^{(1)}\right)^2 + \left(r_{\tau-2}^{(1)}\right)^2 + \left(r_{\tau-3}^{(1)}\right)^2 + \left(r_{\tau-4}^{(1)}\right)^2}$$
  送入模型前对其取自然对数 $\ln \text{RV}_{5,\tau}$，将严格正半轴 $(0, +\infty)$ 映射到整个实数轴 $(-\infty, +\infty)$，预测后再取指数还原，从而在结构上彻底杜绝负波动率。  
  **① 第 100 日 → 第 105 日窗口对齐演练**：站在第 $t = 100$ 个交易日收盘时刻（已知信息集 $\mathcal{F}_{100}$ 包含截至第 $100$ 日的全部历史收益率），我们的目标是预测未来 5 个交易日 $[101, 105]$ 的总波动率。多步预测的第 $1$ 步（$\tau = 101$）至第 $4$ 步（$\tau = 104$）均与已发生的历史区间 $\le 100$ 重叠；唯有**第 5 步**（$\tau = 105$）满足：
  $$\text{RV}_{5, 105} = \sqrt{\left(r_{105}^{(1)}\right)^2 + \left(r_{104}^{(1)}\right)^2 + \left(r_{103}^{(1)}\right)^2 + \left(r_{102}^{(1)}\right)^2 + \left(r_{101}^{(1)}\right)^2}$$
  恰好完整、无重叠地覆盖未来 5 个交易日 $[101, 105]$。  
  **② 条件中位数在 $\exp$ 下的单调不变性（对比 Jensen 不等式）**：令未来第 5 步对数已实现波动率记为随机变量 $Y = \ln \text{RV}_{5, t+5}$，取其给定信息集 $\mathcal{F}_t$ 下的**条件中位数** $q_{0.5}$。由于指数函数 $u \mapsto e^u$ 严格单调递增，不等式两边同时取指数完全保持概率不变：
  $$\mathbb{P}(Y \le q_{0.5} \mid \mathcal{F}_t) = 0.5 \iff \mathbb{P}\!\left(e^Y \le e^{q_{0.5}} \mid \mathcal{F}_t\right) = \mathbb{P}\!\left(\text{RV}_{5, t+5} \le e^{q_{0.5}} \mid \mathcal{F}_t\right) = 0.5$$
  这意味着 $e^{q_{0.5}}$ **精确等于**原始波动率 $\text{RV}_{5, t+5}$ 的条件中位数，不存在任何变换偏差。作为对比，若对条件期望直接取指数，由指数函数严格下凸的 **Jensen 不等式**恒有：
  $$e^{\mathbb{E}[Y \mid \mathcal{F}_t]} < \mathbb{E}[e^Y \mid \mathcal{F}_t] = \mathbb{E}[\text{RV}_{5, t+5} \mid \mathcal{F}_t]$$
  即直接对对数均值取指数会系统性低估真实波动率，且危机期右偏厚尾还易拉偏均值；选用条件中位数则同时兼顾了稳健性与单调变换不变性。  
  **③ 区间截断算子的分段定义与数值示例**：为防止极端异常数值破坏下游定价稳定性，定义**区间截断算子** $\mathcal{T}_{[a, b]}(u)$（Truncation Operator，将实数 $u$ 投影至闭区间 $[a, b]$，与输入同量纲）：
  $$\mathcal{T}_{[a, b]}(u) = \begin{cases} a, & u < a, \\ u, & a \le u \le b, \\ b, & u > b. \end{cases}$$
  **数值示例**：若模型预测的对数中位数为 $q_{0.5} = -3.912$，取指数得 $e^{-3.912} \approx 0.020$（即 5 日波动率 $2.0\%$）。若安全波动率区间设为 $[a, b] = [0.005, 0.250]$，则 $\mathcal{T}_{[0.005, 0.250]}(0.020) = 0.020$ 保持不变；若偶发极端低值 $u = 0.001 < 0.005$ 则截断抬升至 $0.005$，若极端高值 $u = 0.400 > 0.250$ 则截断压回 $0.250$。由此得到 510880 与 510050 的 5 日条件波动率预测：
  $$\hat{\sigma}_{t+5|t} = \mathcal{T}_{[\sigma_{\min}, \sigma_{\max}]}\!\left(e^{q_{0.5}}\right)$$
  分别记为 $\hat{\sigma}_{\text{spot}, t+5|t}$ 与 $\hat{\sigma}_{50, t+5|t}$（无量纲小数）。

- **步骤 2：为什么不能直接拿原生 9 分位点当情景？（两条独立数学原因）**  
  分位数预测模型虽然自带 $S = 9$ 个等概率分位点（$0.1, 0.2, \dots, 0.9$），但直接将其作为优化情景存在两条不可逾越的数学硬伤：  
  1. **95% CVaR 尾部退化**：**CVaR**（Conditional Value at Risk，条件在险价值，无量纲损失率）在置信水平 $\beta = 0.95$ 下度量“最差 $5\%$ 情景的平均亏损”（完整证明见第 3.2 节）。若仅取 $S = 9$ 个等概率分位点，单点概率质量为 $1/9 \approx 11.11\% > 1 - \beta = 5\%$，导致“最差 $5\%$ 尾部平均”完全塌缩在唯一最差样本点上，无法精细解析左尾与期权凸性；扩展至 $S = 300$ 后，最差 $5\%$ 尾部包含 $(1 - 0.95) \times 300 = 15$ 个独立样本点，能够稳定刻画极端尾部结构。  
  2. **跨资产联合尾部相关性丢失**：单变量边际预测对 510880 与 510050 彼此独立输出分位点，无法刻画“510880 暴跌、510050 同步暴跌且期权隐含波动率飙升”的跨资产联合尾部联动。

- **步骤 3：严格事前标准化（无量纲 Z 分数、“几个标准差”分解与第 95 日 vs 第 100 日防洗白时间轴）**  
  我们将任意 5 日收益率拆解为**尺度 × 方向与厚尾形态**的乘积结构：$r = \sigma \cdot z$。这里 $z_\tau$ 是无量纲的 **Z 分数**（Standardized Residual，标准化残差），直观物理含义就是**“该 5 日涨跌幅相当于事前预期波动率的几个标准差”**。与教科书强行假设 $z \sim \mathcal{N}(0, 1)$ 不同，我们保留真实历史经验 $z_\tau$，从而原汁原味地保留股市真实的尖峰厚尾与左偏特征。  
  记上标 $\text{ex-ante}$（Before the Event，事前条件预测口径），对历史每一天 $\tau$ 的向后 5 日收益率执行**严格事前去尺度化**：
  $$z_\tau^{\text{spot}} = \mathcal{T}_{[-8,\, 8]}\!\left(\frac{r_\tau^{(5),\text{spot}}}{\max\big(\hat{\sigma}_{\text{spot}, \tau|\tau-5}^{\text{ex-ante}},\, 10^{-4}\big)}\right), \qquad z_\tau^{50} = \mathcal{T}_{[-8,\, 8]}\!\left(\frac{r_\tau^{(5),50}}{\max\big(\hat{\sigma}_{50, \tau|\tau-5}^{\text{ex-ante}},\, 10^{-4}\big)}\right)$$
  **为什么分母必须使用第 $\tau - 5$ 日的 EWMA 事前波动率（第 95 日 vs 第 100 日防洗白时间轴）？**  
  设想第 $96$ 至 $100$ 日突发黑天鹅暴跌，5 日累计收益率 $r_{100}^{(5)} = -10.0\%$：
  - **正确做法（用第 95 日事前分母）**：在第 $95$ 日收盘（暴跌尚未发生前），市场处于平静期，EWMA 事前预测的 5 日波动率为 $\hat{\sigma}_{100|95}^{\text{ex-ante}} = 2.0\%$。由此算得 $z_{100} = \frac{-10.0\%}{2.0\%} = -5.0$，如实记录下这是一次“$-5$ 倍标准差”的极端黑天鹅冲击，且严格零前视泄漏；
  - **错误做法（用第 100 日事后分母）**：若误用暴跌发生后已经被严重推高的第 $100$ 日波动率 $\hat{\sigma}_{100}^{\text{ex-post}} = 8.0\%$ 作为分母，则该次暴跌会被压缩成 $\frac{-10.0\%}{8.0\%} = -1.25$——**一场 $-5\sigma$ 黑天鹅被事后分母错误“洗白”成了普通小跌**，导致整个残差池系统性低估极端尾部风险！分母下界 $10^{-4}$ 防止除零，截断算子 $\mathcal{T}_{[-8, 8]}(\cdot)$ 则防止数据毛刺污染抽样池。

- **步骤 4：500 日池同日成对抽样 + 3 天微型 Paired FHS 数值演练表**  
  在调仓日 $t$，从严格截止至今日的过去 $W = 500$ 个交易日残差池（$\tau \in [\max(25, t - 499), t]$）中，等概率有放回地**按同一历史日期 $\tau_s$ 成对抽取** $S = 300$ 组三元组 $(z_{\tau_s}^{\text{spot}}, z_{\tau_s}^{50}, \Delta\ln\sigma_{50,\tau_s})$，其中 $\Delta\ln\sigma_{50,\tau} = \ln(\text{IV}_{\text{atm}, \tau} / \text{IV}_{\text{atm}, \tau-5})$ 为平值看跌期权隐含波动率 5 日对数变化。随后用今日模型预测的 5 日波动率尺度还原：
  $$r_{\text{spot}, t+5}^{(s)} = z_{\tau_s}^{\text{spot}} \, \hat{\sigma}_{\text{spot}, t+5|t}, \qquad r_{50, t+5}^{(s)} = z_{\tau_s}^{50} \, \hat{\sigma}_{50, t+5|t}$$
  **分工本质**：**Chronos 模型只输出“未来 5 日有多动荡”的条件波动率尺度 $\hat{\sigma}_{t+5|t}$，而 Paired FHS 成对历史残差抽样负责提供涨跌方向、真实肥尾厚度以及跨资产同步联动结构！**

  **3 天微型 Paired FHS 数值演练表**：假设历史池仅含 3 个代表性历史日，而**今日 $t$ 市场进入高波动紧张期**，Chronos 预测未来 5 日波动率分别为 $\hat{\sigma}_{\text{spot}, t+5|t} = 4.0\%$、$\hat{\sigma}_{50, t+5|t} = 4.5\%$。逐步演算如下：

  | 历史日 $\tau$ | 原始 5 日收益 $(r_\tau^{(5),\text{spot}},\, r_\tau^{(5),50})$ | 事前 5 日波动率 $(\hat{\sigma}_{\text{spot}}^{\text{ex-ante}},\, \hat{\sigma}_{50}^{\text{ex-ante}})$ | 去尺度化 Z 分数 $(z_\tau^{\text{spot}},\, z_\tau^{50})$ | 同期平值 IV 对数变动 $\Delta\ln\sigma_{50,\tau}$ | 抽中该日还原至今日尺度 $(r_{\text{spot},t+5}^{(s)},\, r_{50,t+5}^{(s)})$ |
  | :---: | :---: | :---: | :---: | :---: | :---: |
  | 历史日 A（温和上涨） | $(+1.5\%,\, +2.0\%)$ | $(2.0\%,\, 2.5\%)$ | $(+0.75,\, +0.80)$ | $-0.06$（恐慌回落） | $(+3.00\%,\, +3.60\%)$ |
  | 历史日 B（风格分化） | $(+0.8\%,\, -1.5\%)$ | $(2.0\%,\, 2.5\%)$ | $(+0.40,\, -0.60)$ | $+0.05$（小幅走高） | $(+1.60\%,\, -2.70\%)$ |
  | 历史日 C（平静期小跌） | $(-3.0\%,\, -4.0\%)$ | $(2.0\%,\, 2.5\%)$ | $(-1.50,\, -1.60)$ | $+0.25$（IV 飙升） | $(-6.00\%,\, -7.20\%)$ |

  对比可见：若抽中历史日 C，**SAA** 直接拿原始 $(-3.0\%, -4.0\%)$ 当今日情景，严重低估当前高波动风险；而 **Paired FHS** 将 $(-1.50, -1.60)$ 倍标准差乘以今日尺度 $(4.0\%, 4.5\%)$，精准放大为 $(-6.00\%, -7.20\%)$ 的危机同步暴跌情景，同时完整保留了“暴跌伴随 $\Delta\ln\sigma = +0.25$ 隐含波动率飙升”的联合尾部特征。

- **步骤 5：锁定合约隐含波动率乘性比例外推（平值/实值/虚值与杜绝虚假波动率骤降）**  
  先明确期权**在值程度**与平值隐含波动率基准 **$\text{IV}_{\text{atm}}$**（At-The-Money Implied Volatility，平值期权隐含波动率，无量纲年化小数；其中 **ATM** = At-The-Money，平值期权）：以标的现价 $S_t = 3.00$ 元/份的看跌期权为例，
  - **平值（ATM，At-The-Money）**：行权价 $K = 3.00 = S_t$，立即行权内在价值为 $0$，时间价值最大；
  - **实值（ITM，In-The-Money）**：行权价 $K = 3.30 > S_t$，立即行权已具正内在价值 $K - S_t = 0.30$ 元/份；
  - **虚值（OTM，Out-of-The-Money）**：行权价 $K = 2.70 < S_t$，立即行权内在价值为 $0$。

  **为什么要做“乘性比例外推”？**站在今日 $t$ 收盘，我们手里当前锁定的看跌期权合约隐含波动率 $\sigma_{\text{opt}, t}$ 是**完全已知的**（由该合约今日市场成交价经 BS 公式唯一反推），而 5 天后该合约的隐含波动率 $\sigma_{\text{contract}, t+5}^{(s)}$ 是**未知的**。但由于单只月度期权合约存续期仅有数月，根本不存在长达 500 天的单合约连续历史序列；因此我们借用市场连续平值基准 $\text{IV}_{\text{atm}}$ 的历史 5 日相对变化倍数 $e^{\Delta\ln\sigma_{50,\tau_s}} = \text{IV}_{\text{atm}, \tau_s} / \text{IV}_{\text{atm}, \tau_s - 5}$，对今日锁定合约自身的 $\sigma_{\text{opt}, t}$ 做**乘性比例外推**：
  $$\sigma_{\text{contract}, t+5}^{(s)} = \mathcal{T}_{[0.05,\, 2.0]}\!\left(\sigma_{\text{opt}, t} \cdot \frac{\text{IV}_{\text{atm}, t}\exp(\Delta \ln \sigma_{50,\tau_s})}{\text{IV}_{\text{atm}, t}}\right) = \mathcal{T}_{[0.05,\, 2.0]}\!\Big(\sigma_{\text{opt}, t} \exp(\Delta \ln \sigma_{50,\tau_s})\Big)$$
  **深度实值合约数值例证**：设标的暴跌后现价 $S_t = 2.60$ 元/份，手中此前按高位锁定的看跌期权行权价为 $K = 3.10$ 元/份（已变为深度实值 ITM 期权），因市场恐慌偏度，该合约自身隐含波动率为 $\sigma_{\text{opt}, t} = 141\%$，而当日市场平值隐含波动率为 $\text{IV}_{\text{atm}, t} = 88\%$。若错误地直接拿平值情景 $88\% \cdot \exp(\Delta\ln\sigma)$ 覆盖该深度实值合约，即使未来 5 天市场恐慌度毫无变化（$\Delta\ln\sigma = 0$），模型也会幻想合约波动率凭空从 $141\%$ 暴跌至 $88\%$，制造虚假的**波动率骤降（Phantom IV Crush）**并严重低估期权持仓价值；而上述乘性比例外推将 $\text{IV}_{\text{atm}, t}$ 精确抵消，既忠实锚定合约自身的 $141\%$ 起点，又准确传递相对波动率冲击 $\exp(\Delta\ln\sigma_{50,\tau_s})$。

- **步骤 6：跨品种期货（IH vs IF）三资产同日成对对齐**  
  在跨品种期货对冲对比中，三资产情景生成完全复用上述框架：对沪深 300 股指期货 IF 的 5 日对数已实现波动率 $\ln\text{RV}_{5,\tau}^{\text{IF}}$ 运行因果波动率预测，计算其 EWMA 事前标准化残差 $z_\tau^{\text{IF}}$，并以**完全相同的历史抽样日期序列 $\{\tau_1, \dots, \tau_{300}\}$** 进行同日成对抽取。由此四维情景向量 $(r_{\text{spot}, t+5}^{(s)}, r_{50, t+5}^{(s)}, r_{\text{IF}, t+5}^{(s)}, \sigma_{\text{contract}, t+5}^{(s)})$ 在每个情景 $s$ 上实现严格同日对齐，无缝保留跨品种联合尾部相关性。如图 3 所示，日频拟合避开了 5 日重叠 $\rho_1 = 0.80$ 伪自相关陷阱，而 $S = 300$ 成对残差抽样能够稳定解析最差 $5\%$（15 个情景）联合左尾。

![图3：5 日重叠收益率自相关陷阱与 S=9 分位退化 vs S=300 Paired FHS 对比](figures/sg_fig3_overlap_and_fhs.png)

---

## 第 3 章 两期前瞻分布鲁棒凸优化与非对称滞回执行框架

### 3.1 $L_1$ 换手成本的线性化、展期耦合与 30% 保证金可行域
在两期前瞻滚动决策中，设当前第 1 期（未来 $5$ 个交易日，$[t, t+5]$）与第 2 期（随后 $5$ 个交易日，$[t+5, t+10]$）的衍生品目标权重向量分别为 $x_t = [x_t^{\text{fut}},\, x_t^{\text{put}}]^\top \in \mathbb{R}^2$ 与 $x_{t+1} = [x_{t+1}^{\text{fut}},\, x_{t+1}^{\text{put}}]^\top \in \mathbb{R}^2$。为精确刻画双边交易摩擦，为每一期引入非负买入增量与卖出增量向量 $u_k^+, u_k^- \in \mathbb{R}_+^2$（$k \in \{t, t+1\}$），令第 1 期持仓状态转移满足：
$$x_t = x_{t-1}^{\text{eff}} + u_t^+ - u_t^-, \quad u_t^+, u_t^- \in \mathbb{R}_+^2$$
设换手成本惩罚权重为 $\alpha \ge 0$（本文模型固定取 $\alpha = 10.0$）。将第 1 期 $L_1$ 换手惩罚项按期货与期权显式展开为：
$$\alpha c_t^\top (u_t^+ + u_t^-) = \alpha c_{t,\text{fut}} (u_{t,\text{fut}}^+ + u_{t,\text{fut}}^-) + \alpha c_{t,\text{put}} (u_{t,\text{put}}^+ + u_{t,\text{put}}^-)$$

**命题 2（互补性条件）**：当目标函数包含 $\alpha \sum_{j=1}^2 c_{t,j} (u_{t,j}^+ + u_{t,j}^-)$ 且 $\alpha c_{t,j} > 0$ 时，任何全局最优解必满足 $u_{t,j}^+ \cdot u_{t,j}^- = 0$，从而 $u_{t,j}^+ + u_{t,j}^- = |x_{t,j} - x_{t-1,j}^{\text{eff}}|$。  
*证明*：若存在分量满足 $\delta = \min(u_{t,j}^+, u_{t,j}^-) > 0$（无量纲扰动量），则构造新解 $\tilde{u}_{t,j}^+ = u_{t,j}^+ - \delta \ge 0,\; \tilde{u}_{t,j}^- = u_{t,j}^- - \delta \ge 0$。新解保持 $x_t$ 与所有组合收益及约束完全不变，而目标函数严格下降 $2 \alpha c_{t,j} \delta > 0$，与最优性矛盾。$\blacksquare$

两期决策向量 $x_k$（$k \in \{t, t+1\}$）共同服从纯防守仓位边界与 30% 线性保证金/权利金上限约束：
$$x_k^{\text{fut}} \in [-1, 0], \quad x_k^{\text{put}} \in [0, 1], \quad 0.12 |x_k^{\text{fut}}| + \frac{P_t^{\text{opt}}}{S_t} x_k^{\text{put}} \le 0.30$$
其中 $P_t^{\text{opt}}$ 为当日锁定看跌期权市场价格（单位：元/份），$P_t^{\text{opt}} / S_t$ 为单位名义本金权利金比率（无量纲），$0.12$ 为期货初始保证金率，$0.30$ 为衍生品总保证金与权利金占用上限（在 $x_k^{\text{fut}} \le 0$ 下，$|x_k^{\text{fut}}| = -x_k^{\text{fut}}$ 天然为线性项）。

**$T-5$ 展期跨期耦合算子**：若资产 $j \in \{\text{fut}, \text{put}\}$ 在未来 5 日内即将触发到期前 5 个交易日强制展期（记示性标量 $r_j \in \{0, 1\}$），则第 1 期期末该资产必须清仓平旧，第 2 期继承仓位满足 $x_{t,j}^{\text{after\_roll}} = (1 - r_j) x_{t,j}$。由此第 2 期调仓平衡方程为：
$$x_{t+1} = x_t^{\text{after\_roll}} + u_{t+1}^+ - u_{t+1}^-, \quad u_{t+1}^+, u_{t+1}^- \in \mathbb{R}_+^2$$
同时在目标函数中显式计入即将发生的展期平仓成本 $\beta_{\text{roll}} \sum_{j=1}^2 r_j \, \alpha c_{t,j} |x_{t,j}|$（展期耦合系数 $\beta_{\text{roll}} = 1.00$），使优化器在临近换月前主动权衡建仓收益与展期摩擦。

### 3.2 单步基石与两期前瞻 Wasserstein-1 DRO-CVaR 二阶锥规划
在置信水平 $\beta = 0.95$ 与 $S = 300$ 个联合情景下，95% 条件在险价值 $\text{CVaR}_{0.95}$ 度量组合最差 $5\%$（即 $(1 - 0.95) \times 300 = 15$ 个）情景损失的算术平均。依据 Rockafellar–Uryasev 变分表示，对任意情景损失向量 $L = [L^{(1)}, \dots, L^{(300)}]^\top \in \mathbb{R}^{300}$，引入标量阈值变量 $\eta \in \mathbb{R}$ 与非负超额尾损向量 $z \in \mathbb{R}_+^{300}$：
$$\text{CVaR}_{0.95}(L) = \min_{\eta \in \mathbb{R},\, z \ge \mathbf{0}} \left\{ \eta + \frac{1}{15}\sum_{s=1}^{300} z_s \;\middle|\; z_s \ge L^{(s)} - \eta,\; s = 1, \dots, 300 \right\}$$
*初等极值验证*：固定 $L$ 时内层最优必取 $z_s^*(\eta) = \max(L^{(s)} - \eta, 0)$，外层关于 $\eta$ 的左右导数符号变化条件恰好将 $\eta^*$ 锚定在损失分布的 $95\%$ 分位数（$\text{VaR}_{0.95}$）处，代回目标函数即得最差 15 个情景损失的精确算术平均。

作为迈向两期前瞻模型的基础参照，单步模型 Chronos-2 LoRA + DRO-CVaR（$\rho = 0.05$）通过在名义 95% CVaR 上叠加 Wasserstein-1 分布鲁棒惩罚 $\rho \|x_t\|_2$，在全样本上将年化夏普比率由无对冲基准的 $0.4124$ 提升至 $0.4609$、最大回撤由 $-23.63\%$ 压缩至 $-19.41\%$。在此基础上，本文提出**两期前瞻 Wasserstein-1 DRO-CVaR 二阶锥规划（SOCP）**，同时联合优化 $(x_t, x_{t+1})$：

1. **两期与十日累计收益向量**：记第 1 期（$[t, t+5]$）组合收益为 $W_1^{(s)}(x_t) = h_{1,t}^{(s)} + \Sigma_{1,t,s} x_t$，第 2 期（$[t+5, t+10]$）组合收益为 $W_2^{(s)}(x_{t+1}) = h_{2,t}^{(s)} + \Sigma_{2,t,s} x_{t+1}$，十日累计组合收益为 $W_{10}^{(s)}(x_t, x_{t+1}) = W_1^{(s)}(x_t) + W_2^{(s)}(x_{t+1})$。
2. **多视界风险与前瞻成本耦合目标**：
   $$\min_{x_t, x_{t+1}, u_t^\pm, u_{t+1}^\pm, \eta_1, z_1, \eta_{10}, z_{10}} \;\; (1 - w_{10\text{d}})\,\text{CVaR}_{0.95}\!\big(-W_1(x_t)\big) + w_{10\text{d}}\,\text{CVaR}_{0.95}\!\big(-W_{10}(x_t, x_{t+1})\big) + \alpha c_t^\top (u_t^+ + u_t^-) + \beta_{\text{cost2}}\,\alpha c_t^\top (u_{t+1}^+ + u_{t+1}^-) + \beta_{\text{roll}}\sum_{j=1}^2 r_j\,\alpha c_{t,j} |x_{t,j}| + \rho\Big(\|x_t\|_2 + \beta_{\text{cost2}}\|x_{t+1}\|_2\Big)$$
   其中十日风险权重 $w_{10\text{d}} = 0.75$（即 $0.25 \times \text{5日 CVaR} + 0.75 \times \text{10日 CVaR}$），第 2 期成本与鲁棒折扣系数 $\beta_{\text{cost2}} = 0.80$，展期平仓耦合系数 $\beta_{\text{roll}} = 1.00$，Wasserstein 分布球半径 $\rho = 0.05$。每次滚动求解后，仅取出当期建议权重 $x_t^{\text{raw}} = x_t^*$ 送入非对称调仓滞回区间，次日重新观测最新信息并滚动更新。

![图4：95% CVaR 尾部风险度量与 Rockafellar–Uryasev 凸函数](figures/sg_fig4_risk_measures_cvar.png)

### 3.3 Wasserstein $L_2$ 不调仓区间定理与非对称滞回执行带
1. **Wasserstein-1 $L_2$ 不调仓区间定理（KKT 组稀疏门控）**  
   在以经验情景分布为中心、Wasserstein-1 最优传输距离不超过 $\rho \ge 0$ 的分布球内，最坏情况分布偏移 $\delta \in \mathbb{R}^2$（$\|\delta\|_2 \le \rho$）导致的额外期望损失上界由 Cauchy–Schwarz 不等式精确给出：$\max_{\|\delta\|_2 \le \rho} \delta^\top x_t = \rho \|x_t\|_2$。由于欧氏范数 $\rho \|x_t\|_2$ 在原点 $x_t = \mathbf{0}$ 处的次微分为闭欧氏单位球放大 $\rho$ 倍，即 $\partial(\rho\|0\|_2) = \{v \in \mathbb{R}^2 : \|v\|_2 \le \rho\}$，由凸优化一阶 KKT 最优性条件可知：原点 $x_t^* = \mathbf{0}$ 成为全局最优解的**精确充要条件**是存在风险项次梯度 $g \in \partial \mathcal{R}(0)$ 与换手成本次梯度 $u \in \partial\big(\alpha c_t^\top |x - x_{t-1}^{\text{eff}}|\big)\big|_{x=0}$，使得：
   $$\|g + u\|_2 \le \rho$$
   **金融门控机制**：在低波动平静与慢牛期，组合左尾边际风险梯度 $\|g\|_2$ 远低于门槛 $\rho = 0.05$，优化器被原点尖角精确锁死在不进行对冲的零仓位区间（$x_t^* = \mathbf{0}$），彻底免除股指期货贴水收敛与期权时间价值衰减（Theta）的双重拖累；一旦市场进入高波动危机期、左尾边际降险斜率突破 $\rho$，最优解迅速离开零仓位区间并激活期货与期权联合防御（见图 5）。

![图5：Wasserstein-1 DRO 尖角正则不调仓区间与波动率自动门控机制](figures/sg_fig5_dro_deadzone.png)

2. **非对称调仓滞回区间（Asymmetric Hysteresis Execution Band）**  
   在实盘滚动决策中，若优化器原始输出 $x_t^{\text{raw}}$ 在阈值边缘轻微抖动，直接全额跟随会产生无谓的频繁往返换手。为此，本文模型在优化器输出端叠加一层**非对称调仓滞回规则**，将原始建议权重 $x_{t,j}^{\text{raw}}$ 与有效继承仓位 $x_{t-1,j}^{\text{eff}}$ 映射为最终执行权重 $x_{t,j}^{\text{exec}}$（参数固定为入场门槛 $\theta_{\text{enter}} = 0.15$、加仓步长 $\delta_{\text{inc}} = 0.03$、减仓步长 $\delta_{\text{dec}} = 0.20$、清仓门槛 $\theta_{\text{exit}} = 0.03$）：
   $$x_{t,j}^{\text{exec}} = \begin{cases} x_{t,j}^{\text{raw}}, & |x_{t-1,j}^{\text{eff}}| < 10^{-6} \text{ 且 } |x_{t,j}^{\text{raw}}| \ge \theta_{\text{enter}}, \\ 0, & |x_{t-1,j}^{\text{eff}}| < 10^{-6} \text{ 且 } |x_{t,j}^{\text{raw}}| < \theta_{\text{enter}}, \\ x_{t,j}^{\text{raw}}, & |x_{t-1,j}^{\text{eff}}| \ge 10^{-6},\; |x_{t,j}^{\text{raw}}| \ge |x_{t-1,j}^{\text{eff}}| \text{ 且 } |x_{t,j}^{\text{raw}}| - |x_{t-1,j}^{\text{eff}}| \ge \delta_{\text{inc}}, \\ 0, & |x_{t-1,j}^{\text{eff}}| \ge 10^{-6},\; |x_{t,j}^{\text{raw}}| < |x_{t-1,j}^{\text{eff}}| \text{ 且 } |x_{t,j}^{\text{raw}}| \le \theta_{\text{exit}}, \\ x_{t,j}^{\text{raw}}, & |x_{t-1,j}^{\text{eff}}| \ge 10^{-6},\; \theta_{\text{exit}} < |x_{t,j}^{\text{raw}}| < |x_{t-1,j}^{\text{eff}}| \text{ 且 } |x_{t-1,j}^{\text{eff}}| - |x_{t,j}^{\text{raw}}| \ge \delta_{\text{dec}}, \\ x_{t-1,j}^{\text{eff}}, & \text{其余情形（维持原仓位不动）.} \end{cases}$$
   **非对称设计直觉**：“严进（$0.15$）、快加（$0.03$）、慢减（$0.20$）、净退（$0.03$）”。平时空仓时，只有当危机信号足够强（$|x^{\text{raw}}| \ge 15\%$）才果断进场，过滤微弱噪声；一旦进入危机防守状态，加仓响应极快（$3\%$ 即可补仓），而减仓则极其稳健（需回调幅度达 $20\%$ 才部分减仓，或待危机彻底解除 $|x^{\text{raw}}| \le 3\%$ 时一次性干净归零），避免在震荡底部过早撤防而承受二次下杀。

### 3.4 两期 Birge–Louveaux 随机规划价值（$\text{WS} \le \text{RP} \le \text{EEV}$）与 1 亿元账户保证金核算
1. **两期 Birge–Louveaux 随机规划价值定理**  
   在任意交易日 $t$，记两期联合纯防守与 30% 保证金可行域为 $\mathcal{X}_t^{(2)} \subset \mathbb{R}^4$，两期联合目标泛函记为 $\mathcal{J}_t(x_1, x_2; \xi_t)$（即第 3.2 节中加权 5 日/10 日 CVaR 与成本、DRO 惩罚之和）。据此构造两期随机规划的四个基准量：
   - **EV（确定性均值问题）**：将 300 组联合情景压缩为条件均值 $(\bar{h}_1, \bar{\Sigma}_1, \bar{h}_2, \bar{\Sigma}_2)$ 后求得确定性最优解 $(x_{1,\text{EV}}^*, x_{2,\text{EV}}^*)$；
   - **EEV（确定性解的随机评估）**：将 $(x_{1,\text{EV}}^*, x_{2,\text{EV}}^*)$ 代入真实 300 情景两期随机目标函数中评估，$\text{EEV}_t = \mathcal{J}_t(x_{1,\text{EV}}^*, x_{2,\text{EV}}^*)$；
   - **RP（两期随机规划最优解）**：直接在 300 情景分布上最小化两期随机目标，$\text{RP}_t = \min_{(x_1, x_2) \in \mathcal{X}_t^{(2)}} \mathcal{J}_t(x_1, x_2)$；
   - **WS（Wait-and-See 完美信息下界）**：对第 1 期和第 2 期条件损失逐情景先知优化后取 $\text{CVaR}_{0.95}$ 并叠加确定性正则项，得 $\text{WS}_t$。

   **四行初等证明（$\text{WS}_t \le \text{RP}_t \le \text{EEV}_t$）**：  
   1. 因 $(x_{1,\text{EV}}^*, x_{2,\text{EV}}^*) \in \mathcal{X}_t^{(2)}$ 亦为 RP 的可行解，由 RP 的全局最优性立得 $\text{RP}_t \le \text{EEV}_t$，定义两期随机解价值 $\text{VSS}_t := \text{EEV}_t - \text{RP}_t \ge 0$；  
   2. 对每一情景 $s \in \{1, \dots, 300\}$，RP 最优解 $(x_{1,\text{RP}}^*, x_{2,\text{RP}}^*)$ 所实现的逐情景损失不低于该情景下无前视先知逐情景最小损失；  
   3. 由 $\text{CVaR}_{0.95}$ 的单调性与平移等变性（非负确定性成本与 DRO 范数项可直接提出风险算子外），对逐情景下界取加权 $\text{CVaR}_{0.95}$ 立得 $\text{WS}_t \le \text{RP}_t$；  
   4. 移项即得完美信息期望价值 $\text{EVPI}_t := \text{RP}_t - \text{WS}_t \ge 0$，故恒有 $\text{WS}_t \le \text{RP}_t \le \text{EEV}_t$。$\blacksquare$

   **全样本实证检验（无一次违约）**：在 2018–2026 年全部 $1{,}995$ 个交易日上，$\text{WS}_t \le \text{RP}_t \le \text{EEV}_t$ 严格 **0 次违约**（$0 / 1{,}995$）。两期随机解相对确定性均值解带来显著的尾部目标改善（全样本 $\text{VSS} = 0.16\%$，2020 年疫情危机期达 $0.63\%$ / 占 $\text{EEV}$ 的 $7.86\%$）；在实盘逐日盯市回测中，点期望解 EV 因抹除左尾分布信息而被 DRO 不调仓区间锁死为零仓位（退化为无对冲基准，全样本夏普 $0.4124$、年化 $+5.74\%$），而两期随机规划与非对称滞回带协同将全样本夏普跃升至 **$0.6137$**（年化 **$+8.73\%$**、最大回撤 **$-20.31\%$**），严格样本外（2024–2026）夏普由 $0.7927$ 跃升至 **$0.8867$**（年化 **$+13.61\%$**）。

2. **1 亿元账户叠加（Overlay）保证金与流动性核验**  
   将本文模型部署于 $N_0 = 1\text{ 亿元}$（$10^8$ 元）高股息红利底仓叠加账户，期货按 $12\%$ 初始保证金计提、期权按全额权利金计提，全样本 $1{,}995$ 个交易日实现**零保证金违约、零流动性容量违约**：
   - **保证金占用率（制度上限 $30.00\%$）**：全样本均值仅 **$0.76\%$**，$95\%$ 分位数 **$5.36\%$**，$99\%$ 分位数 **$7.98\%$**，历史峰值仅 **$11.46\%$**（$0 / 1{,}995$ 违约），留有超过 $18\%$ 的现金安全垫；
   - **市场流动性参与率（制度上限 $10.00\%$ 日均成交量 ADV）**：全样本最高 ADV 参与率仅 **$2.86\%$**（其中股指期货最高 $0.76\%$，平值认沽期权最高 $2.86\%$，$0 / 1{,}995$ 违约）；
   - **休眠–激活纪律**：全样本中期货仅在 $16.34\%$ 的交易日持有非零仓位、认沽期权仅在 $13.13\%$ 的交易日激活，其余逾八成交易日安静休眠于零仓位区间，年化换手摩擦成本拖累低至 **$0.28\%$**。

---

## 第 4 章 逐日盯市回测会计恒等式与评价指标

在真实回测中，每日严格按以下三步时间顺序执行：**（1）盘中/收盘盯市**：按昨日锁定合约 $(K_{t-1}, T_{t-1})$ 与持仓 $x_{t-1}^{\text{exec}}$ 结算当日 1 日真实市场盈亏 $R_t^{\text{gross}}$；（2）**盘后展期判定**：若 $t \in \mathcal{R}$，全额平掉旧合约并扣除展期成本 $C_t^{\text{roll}}$，重置 $x_{t-1}^{\text{eff}} = \mathbf{0}$ 并锁定新合约；（3）**盘后调仓**：求解当日两期前瞻 DRO-CVaR 问题并经非对称调仓滞回区间确定最终执行仓位 $x_t^{\text{exec}}$，扣除调仓成本 $C_t^{\text{rebal}}$，结算净收益率 $R_t^{\text{net}}$ 并更新复利净值 $V_t$（完整流程见图 6）。

![图6：逐日盯市回测（Daily MTM）严格时序执行与资金守恒流程](figures/sg_fig6_daily_mtm_and_roll.png)

1. **逐日毛收益率（真实期货与期权盯市口径）**：  
   记上标 $\text{gross}$（Gross Return，扣费前毛收益率，无量纲），则第 $t$ 日组合毛收益率 $R_t^{\text{gross}}$ 为：
   $$R_t^{\text{gross}} = R_t^{\text{spot}} + x_{t-1}^{\text{exec, fut}} \, r_t^{\text{fut, real}} + x_{t-1}^{\text{exec, put}} \, \frac{P_{\text{mkt}, t}^{\text{held}} - P_{\text{mkt}, t-1}^{\text{opt}}}{S_{t-1}}$$
   其中 $R_t^{\text{spot}} = N_t^{\text{spot}} / N_{t-1}^{\text{spot}} - 1$ 为红利再投资总回报净值简单收益率（无量纲小数）；$r_t^{\text{fut, real}}$ 为中金所真实股指期货同合约收盘收益率（展期日按同一旧合约当日收盘价结算，杜绝换月价差伪跳空，无量纲小数）；$P_{\text{mkt}, t}^{\text{held}}$ 为昨日锁定旧期权合约 $(K_{t-1}, T_{t-1})$ 在今日的交易所收盘价（单位：元/份；主合约日度行情 $100\%$ 采用交易所真实收盘价；仅极少数换仓日旧合约缺少行情时按 Black–Scholes 理论价无套利补齐，占全样本 $0.55\%$，不足 $1\%$）。

2. **线性展期/调仓成本与资金守恒恒等式**：  
   - 若 $t \in \mathcal{R}$ 触发展期，先扣除平旧仓线性成本 $C_t^{\text{roll}}$（无量纲成本率），显式展开为期货与期权两项之和：
     $$C_t^{\text{roll}} = c_{t,\text{fut}} |x_{t-1,\text{fut}}^{\text{exec}}| + c_{t,\text{put}} |x_{t-1,\text{put}}^{\text{exec}}|$$
     且令继承仓位重置为 $x_{t-1}^{\text{eff}} = \mathbf{0}$；否则 $C_t^{\text{roll}} = 0$ 且 $x_{t-1}^{\text{eff}} = x_{t-1}^{\text{exec}}$。
   - 经优化与非对称调仓滞回区间确定今日执行仓位 $x_t^{\text{exec}}$ 后，扣除当日线性调仓成本 $C_t^{\text{rebal}}$（无量纲成本率），显式展开为：
     $$C_t^{\text{rebal}} = c_{t,\text{fut}} |x_{t,\text{fut}}^{\text{exec}} - x_{t-1,\text{fut}}^{\text{eff}}| + c_{t,\text{put}} |x_{t,\text{put}}^{\text{exec}} - x_{t-1,\text{put}}^{\text{eff}}|$$
     （注：1 亿元机构实盘回测结算还会在此线性成本基础上附加与成交量参与率平方根相关的市场冲击成本。）
   - 记当日总成本率为 $C_t^{\text{total}} = C_t^{\text{roll}} + C_t^{\text{rebal}}$（无量纲小数），上标 $\text{net}$（Net Return，扣费后净收益率，无量纲），则净收益率 $R_t^{\text{net}}$ 严格满足资金守恒恒等式：
     $$R_t^{\text{net}} = R_t^{\text{gross}} - C_t^{\text{total}}$$
     复利累计净值 $V_t$（Backtest NAV，无量纲，初始 $V_0 = 1$）递推为 $V_t = V_{t-1}(1 + R_t^{\text{net}})$。

3. **五大核心评价指标**：  
   设回测总交易日数为 $T_{\text{bt}}$（单位：交易日），组合收益、波动与左尾保护能力由以下五项核心指标统一量化：
   - **CAGR**（Compound Annual Growth Rate，复合年化增长率，年化无量纲比例）：
     $$\text{CAGR} = \left(\frac{V_{T_{\text{bt}}}}{V_0}\right)^{252 / T_{\text{bt}}} - 1$$
   - **$\sigma_{\text{ann}}$**（Annualized Volatility，年化波动率，年化无量纲比例）：
     $$\sigma_{\text{ann}} = \sqrt{252\,\sigma^2(R_t^{\text{net}})}, \quad \text{其中 } \sigma^2(R_t^{\text{net}}) = \frac{1}{T_{\text{bt}} - 1}\sum_{t=1}^{T_{\text{bt}}}\big(R_t^{\text{net}} - \bar{R}^{\text{net}}\big)^2$$
   - **MaxDD**（Maximum Drawdown，最大回撤，无量纲比例 $\le 0$）：
     $$\text{MaxDD} = \min_{1 \le t \le T_{\text{bt}}} \left(\frac{V_t}{\max_{0 \le \tau \le t} V_\tau} - 1\right)$$
   - **Sharpe**（Sharpe Ratio，零基准夏普比率，无量纲）：
     $$\text{Sharpe} = \frac{252\,\mathbb{E}[R_t^{\text{net}}]}{\sigma_{\text{ann}}}$$
     （按零无风险基准口径计算，统一衡量单位总波动所换取的年化算术收益。）
   - **日 $95\%$ CVaR**（Daily Historical 95% CVaR，历史日度 95% 条件在险价值，无量纲正损失率）：将回测期内全部 $T_{\text{bt}}$ 个交易日的净亏损 $L_t = -R_t^{\text{net}}$ 从大到小排序，取最惨 $5\%$ 交易日净亏损的算术平均，直接检验实盘极端单日左尾暴露。

---

## 第 5 章 实验数据范围与核心验证框架

### 5.1 纯有数据实盘区间与四大市场周期
为彻底杜绝任何数据回退或跨口径拼凑，本文全部预测、优化与模拟检验统一运行于**100% 真实期权平值隐含波动率池、零回退、零缺口**的纯有数据实盘窗口：
- **统一主回测窗口**：**2018 年 1 月 2 日至 2026 年 3 月 26 日**，共 **1,995 个交易日（约 8.2 年）**；历史预热数据起自 2012 年 1 月 4 日（其中期权隐含波动率真实池自 2015 年 2 月 10 日上市起完整累积逾 500 个交易日后，方可于 2018 年初进入纯真实零回退主回测）。
- **严格样本外留出集（Strict OOS，Out-of-Sample）**：**2024 年 1 月 2 日至 2026 年 3 月 26 日**，共 **538 个交易日**，全程作为单次最终检验窗口，严禁参与模型结构与超参数挑选。
- **完整覆盖四大市场周期**：
  1. **2018 年单边熊市**（243 个交易日）：系统性下行压力测试；
  2. **2020 年疫情冲击与风格分化**（243 个交易日）：红利滞涨与上证 50 成长股大涨的跨品种基差逆风测试；
  3. **2022–2023 年熊市红利独涨**（484 个交易日）：宽基承压而高股息资产走出独立超额收益的防守反击测试；
  4. **2024–2026 年样本外反弹牛市**（538 个交易日）：低波动慢牛与政策脉冲反弹下的踏空与拖累检验。

### 5.2 五阶段核心研究脉络表
| 研究阶段 | 核心建模任务 | 定量验收与数学检验标准 |
| :--- | :--- | :--- |
| **阶段一：多源对齐与无前视基准** | 构造 510880 / 510050 红利再投资总回报净值（TR NAV）、实盘 IH 零跳变连续期货与纯真实期权 IV 池 | 1,995 个主回测交易日零缺口、零回退；跨合约展期收益率误差 $< 10^{-12}$；严格因果截断不变 |
| **阶段二：期权定价与展期建模** | 推导 Black–Scholes 欧式看跌定价与 Greeks，折算线性交易摩擦，定义月度强制展期算子 | 定价与解析偏导一致，全部月度锁定合约严格满足剩余交易日数阈值（$T_{\text{active}} - t > 5$） |
| **阶段三：多变量波动率预测与情景生成** | 基于 9 折滚动 LoRA 微调的多变量 Chronos-2 与 Paired FHS 生成 $S = 300$ 联合情景 | 消除 5 日重叠 $\rho_1 = 0.80$ 伪自相关、解析 95% 左尾 15 个样本、通过 QLIKE 波动率损失检验 |
| **阶段四：两期前瞻 DRO-CVaR 与滞回区间** | 求解 5 日与 10 日加权（$w_{10\text{d}} = 0.75$）Wasserstein-1 DRO-CVaR（$\rho = 0.05$），叠加非对称调仓滞回区间（$0.15 / 0.03 / 0.20 / 0.03$） | 全部满足 $\text{WS} \le \text{RP} \le \text{EEV}$ 不等式（无一次违约，$0/1{,}995$），保证金峰值 $11.46\% < 30\%$，ADV 峰值 $2.86\% < 10\%$ |
| **阶段五：逐日盯市模拟与防过拟合验证** | 执行严格时序资金守恒模拟检验、$\pm 20\%$ 参数高原检验，并在 538 日 Strict OOS 与样本外过拟合检验（CSCV-PBO）中独立验真 | 资金守恒误差 $< 10^{-10}$，参数高原夏普稳居 $0.576$–$0.614$，合规池 $\text{PBO} = 0.3571 < 0.50$、$\text{DSR} = 0.6959$ |

### 5.3 极简双指标核心验证框架
为在有限历史样本上严格防范预测失真与策略过拟合，本项目重点守住**预测端**与**策略端**两条核心统计防线：
1. **预测端核心防线——QLIKE（Quasi-Likelihood Loss，拟似然波动率损失函数）**：设真实未来 5 日方差为 $\text{RV}^2$、模型预测方差为 $\hat{\sigma}^2$，定义：
   $$\text{QLIKE}(\hat{\sigma}^2, \text{RV}^2) = \frac{\text{RV}^2}{\hat{\sigma}^2} - \ln\!\left(\frac{\text{RV}^2}{\hat{\sigma}^2}\right) - 1 \ge 0$$
   当且仅当 $\hat{\sigma}^2 = \text{RV}^2$ 时取最小值 $0$。与对称均方误差不同，QLIKE 具有强烈的非对称性——当危机来临而模型严重低估波动率（$\hat{\sigma}^2 \ll \text{RV}^2$）时，比值 $\text{RV}^2/\hat{\sigma}^2$ 急剧爆炸并施加极重惩罚，这与尾部风险对冲“宁可微幅高估、绝不漏报崩盘”的底层需求高度契合。
2. **策略端核心防线——PBO（Probability of Backtest Overfitting，回测过拟合概率）**：当研究同时比较数十组模型与参数配置时，极易把历史噪声中的“幸运儿”误认为真实优势。我们将 1,995 个交易日等分为若干连续时间块，枚举所有对称的“样本内训练块 + 样本外检验块”切分方案（并在边界处设置隔离缓冲带以消除 5 日窗口重叠泄漏），统计样本内夏普排名第一的策略在样本外排名跌入后半区的频率，记为 $\text{PBO} \in [0, 1]$。只有当 $\text{PBO} < 0.50$ 时，才表明样本内外排序一致、策略优势并非参数挑拣的过拟合幻觉。

如需了解本项目的具体实验实证表格、消融分析与完整复现步骤，请参阅项目说明文档与完整技术报告。

---

## 参考文献

1. Alexander, S., Coleman, T. F., & Li, Y. (2006). *Minimizing CVaR and VaR for a portfolio of derivatives*. Journal of Banking & Finance, 30(2), 583–605.
2. Ansari, A. F., et al. (2024). *Chronos: Learning the Language of Time Series*. Transactions on Machine Learning Research (arXiv:2403.07815).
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
