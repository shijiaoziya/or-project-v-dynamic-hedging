/**
 * Interactive HTML5 Canvas Widgets for Chapters 3–5
 * Mounts into: #w-cvar-laser, #w-kkt-hysteresis, #w-backtest-replay
 * Powered by window.ATLAS_DATA (real_data_bundle.json)
 */
(function () {
  "use strict";

  var COLORS = {
    bg: "#131722",
    panel: "#1e222d",
    panelAlt: "#181c27",
    border: "#2a2e39",
    text: "#d1d4dc",
    muted: "#787b86",
    grid: "rgba(42, 46, 57, 0.75)",
    red: "#ef5350",
    redSoft: "rgba(239, 83, 80, 0.22)",
    green: "#26a69a",
    greenSoft: "rgba(38, 166, 154, 0.22)",
    gold: "#f7b731",
    goldSoft: "rgba(247, 183, 49, 0.20)",
    blue: "#2962ff",
    blueSoft: "rgba(41, 98, 255, 0.20)",
    slate: "#434651"
  };

  function injectStyles() {
    if (document.getElementById("atlas-ch3-ch5-styles")) return;
    var style = document.createElement("style");
    style.id = "atlas-ch3-ch5-styles";
    style.textContent = [
      ".aw-card{background:#131722;color:#d1d4dc;border:1px solid #2a2e39;border-radius:12px;padding:16px;margin:18px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;box-shadow:0 8px 28px rgba(0,0,0,0.32);box-sizing:border-box;}",
      ".aw-card *,.aw-card *::before,.aw-card *::after{box-sizing:border-box;}",
      ".aw-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #2a2e39;}",
      ".aw-title{font-size:15px;font-weight:700;color:#f0f3fa;letter-spacing:0.2px;display:flex;align-items:center;gap:8px;}",
      ".aw-badge{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:rgba(41,98,255,0.18);color:#7ea6ff;border:1px solid rgba(41,98,255,0.35);}",
      ".aw-badge.gold{background:rgba(247,183,49,0.16);color:#f7b731;border-color:rgba(247,183,49,0.4);}",
      ".aw-badge.red{background:rgba(239,83,80,0.18);color:#ef5350;border-color:rgba(239,83,80,0.4);}",
      ".aw-badge.green{background:rgba(38,166,154,0.18);color:#26a69a;border-color:rgba(38,166,154,0.4);}",
      ".aw-controls{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:12px;background:#1e222d;padding:10px 12px;border-radius:8px;border:1px solid #2a2e39;}",
      ".aw-btn{background:#2a2e39;color:#d1d4dc;border:1px solid #363a45;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.15s ease;display:inline-flex;align-items:center;gap:5px;}",
      ".aw-btn:hover{background:#363a45;color:#fff;}",
      ".aw-btn.primary{background:#2962ff;border-color:#2962ff;color:#fff;}",
      ".aw-btn.primary:hover{background:#1e53e5;}",
      ".aw-btn.gold{background:rgba(247,183,49,0.18);border-color:#f7b731;color:#f7b731;}",
      ".aw-btn.gold:hover{background:rgba(247,183,49,0.30);}",
      ".aw-btn.active{background:#ef5350;border-color:#ef5350;color:#fff;}",
      ".aw-slider-wrap{display:flex;align-items:center;gap:8px;flex:1;min-width:200px;font-size:12px;color:#b2b5be;}",
      ".aw-slider{flex:1;accent-color:#f7b731;cursor:pointer;height:5px;}",
      ".aw-hud{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:12px;}",
      ".aw-stat{background:#181c27;border:1px solid #2a2e39;border-radius:8px;padding:8px 10px;}",
      ".aw-stat-k{font-size:11px;color:#787b86;margin-bottom:3px;}",
      ".aw-stat-v{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;color:#f0f3fa;}",
      ".aw-canvas-box{position:relative;width:100%;background:#0f131d;border:1px solid #2a2e39;border-radius:8px;overflow:hidden;}",
      ".aw-canvas{display:block;width:100%;height:100%;touch-action:none;}",
      ".aw-note{margin-top:9px;font-size:12px;color:#8c919d;line-height:1.5;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function setupHiDPICanvas(canvas, cssHeight) {
    var parent = canvas.parentElement;
    var w = Math.max(320, parent ? parent.clientWidth : 720);
    var h = cssHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function fmtPct(v, digits) {
    var d = digits === undefined ? 2 : digits;
    return (v >= 0 ? "+" : "") + v.toFixed(d) + "%";
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  /* =========================================================================
   * 1. #w-cvar-laser (cvar_300_real)
   * ========================================================================= */
  function initCvarLaser(el, data) {
    if (!el || !data || !data.cvar_300_real) return;
    var cvar = data.cvar_300_real;
    var losses = cvar.sorted_losses_pct.slice();
    var N = losses.length;
    var alpha = cvar.alpha || 0.95;
    var invTail = 1 / (1 - alpha);
    var var95 = cvar.var_95_pct;
    var cvar95 = cvar.cvar_95_pct;

    function evalF(eta) {
      var excessSum = 0;
      var k = 0;
      for (var i = 0; i < N; i++) {
        if (losses[i] > eta) {
          excessSum += losses[i] - eta;
          k++;
        }
      }
      var fVal = eta + (invTail * excessSum) / N;
      return { fVal: fVal, excessCount: k };
    }

    el.innerHTML = [
      '<div class="aw-card">',
      '  <div class="aw-head">',
      '    <div class="aw-title">CVaR 激光切割与 Rockafellar–Uryasev 凸碗寻优 <span class="aw-badge gold">' + cvar.date + ' · ' + N + ' 情景</span></div>',
      '    <div class="aw-badge" id="cvar-opt-badge">拖动激光线 η 或点击寻优</div>',
      '  </div>',
      '  <div class="aw-controls">',
      '    <div class="aw-slider-wrap">',
      '      <span>激光阈值 η:</span>',
      '      <input type="range" class="aw-slider" id="cvar-eta-slider" min="-15" max="36" step="0.1" value="8.0">',
      '      <strong id="cvar-eta-readout" style="color:#f7b731;min-width:62px;">+8.00%</strong>',
      '    </div>',
      '    <button class="aw-btn gold" id="cvar-opt-btn">⚡ 一键寻优 (滚落谷底 VaR₉₅)</button>',
      '    <button class="aw-btn" id="cvar-reset-btn">↺ 重置 η=8%</button>',
      '  </div>',
      '  <div class="aw-hud">',
      '    <div class="aw-stat"><div class="aw-stat-k">当前阈值 η</div><div class="aw-stat-v" id="cvar-hud-eta" style="color:#f7b731">+8.00%</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">超额尾部情景数 (zₛ &gt; 0)</div><div class="aw-stat-v" id="cvar-hud-k" style="color:#ef5350">-- / 300</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">目标函数 F(η)</div><div class="aw-stat-v" id="cvar-hud-f">--</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">95% 最优底点 (VaR / CVaR)</div><div class="aw-stat-v" style="color:#26a69a">' + var95.toFixed(2) + '% / ' + cvar95.toFixed(2) + '%</div></div>',
      '  </div>',
      '  <div class="aw-canvas-box" style="height:370px;">',
      '    <canvas class="aw-canvas" id="cvar-canvas"></canvas>',
      '  </div>',
      '  <div class="aw-note">',
      '    <span>左图：300 条真实排序情景损益柱，穿透激光线 η 上方的红色能量柱即为超额损失 zₛ = max(Lₛ - η, 0)；右图：F(η) 分段线性凸碗，平坦谷底对应 95% VaR 区间 [17.27%, 17.82%]。</span>',
      '    <span style="color:#f7b731">提示：可在左图上下拖拽激光线，或点击右图凸碗跳转 η</span>',
      '  </div>',
      '</div>'
    ].join("");

    var canvas = el.querySelector("#cvar-canvas");
    var slider = el.querySelector("#cvar-eta-slider");
    var etaReadout = el.querySelector("#cvar-eta-readout");
    var hudEta = el.querySelector("#cvar-hud-eta");
    var hudK = el.querySelector("#cvar-hud-k");
    var hudF = el.querySelector("#cvar-hud-f");
    var optBadge = el.querySelector("#cvar-opt-badge");
    var optBtn = el.querySelector("#cvar-opt-btn");
    var resetBtn = el.querySelector("#cvar-reset-btn");

    var state = {
      eta: 8.0,
      animating: false,
      animStart: 0,
      animFrom: 8.0,
      animTo: var95,
      draggingLeft: false,
      pulse: 0
    };

    // Precompute F(eta) curve samples over [-15, 36]
    var etaGrid = [];
    var fGrid = [];
    for (var e = -15; e <= 36.05; e += 0.5) {
      etaGrid.push(e);
      fGrid.push(evalF(e).fVal);
    }
    var minLoss = -60;
    var maxLoss = 40;
    var minF = 20;
    var maxF = 110;

    function getLayout(w, h) {
      var splitX = Math.round(w * 0.54);
      return {
        left: { x: 64, y: 28, w: splitX - 84, h: h - 64 },
        right: { x: splitX + 54, y: 28, w: w - splitX - 74, h: h - 64 },
        splitX: splitX
      };
    }

    function updateHUD() {
      var res = evalF(state.eta);
      var isOpt = Math.abs(state.eta - var95) <= 0.35;
      slider.value = state.eta.toFixed(1);
      etaReadout.textContent = fmtPct(state.eta, 2);
      hudEta.textContent = fmtPct(state.eta, 2);
      hudK.textContent = res.excessCount + " / " + N + " (" + ((res.excessCount / N) * 100).toFixed(1) + "%)";
      hudF.textContent = res.fVal.toFixed(2) + "%";
      hudF.style.color = isOpt ? COLORS.gold : "#f0f3fa";
      if (isOpt) {
        optBadge.className = "aw-badge gold";
        optBadge.textContent = "✓ 已锁定 95% 最优平底 CVaR = " + cvar95.toFixed(2) + "%";
      } else if (state.eta < var95) {
        optBadge.className = "aw-badge red";
        optBadge.textContent = "η 偏低：尾部超额惩罚过重 (斜率 < 0)";
      } else {
        optBadge.className = "aw-badge";
        optBadge.textContent = "η 偏高：基准线抬升导致 F(η) 上浮 (斜率 > 0)";
      }
    }

    function draw(ts) {
      var dims = setupHiDPICanvas(canvas, 370);
      var ctx = dims.ctx;
      var w = dims.w;
      var h = dims.h;
      state.pulse = (ts || 0) * 0.004;

      ctx.fillStyle = "#0f131d";
      ctx.fillRect(0, 0, w, h);

      var lay = getLayout(w, h);
      var L = lay.left;
      var R = lay.right;

      // Divider
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lay.splitX, 14);
      ctx.lineTo(lay.splitX, h - 14);
      ctx.stroke();

      // --- LEFT PANEL: 300 sorted bars ---
      function yLeft(val) {
        return L.y + L.h * (1 - (val - minLoss) / (maxLoss - minLoss));
      }
      var yZero = yLeft(0);
      var yEta = yLeft(state.eta);
      var yVar = yLeft(var95);

      // Grid lines left
      ctx.font = "11px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      [-40, -20, 0, 17.3, 30].forEach(function (gv) {
        var gy = yLeft(gv);
        ctx.strokeStyle = gv === 0 ? "rgba(255,255,255,0.22)" : COLORS.grid;
        ctx.lineWidth = gv === 0 ? 1.2 : 0.8;
        ctx.setLineDash(gv === 17.3 ? [4, 4] : []);
        ctx.beginPath();
        ctx.moveTo(L.x, gy);
        ctx.lineTo(L.x + L.w, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = gv === 17.3 ? COLORS.gold : COLORS.muted;
        ctx.fillText(gv === 17.3 ? "VaR 17.3%" : gv + "%", L.x - 6, gy);
      });

      // Bars
      var barW = L.w / N;
      for (var i = 0; i < N; i++) {
        var val = losses[i];
        var bx = L.x + i * barW;
        var bw = Math.max(1, barW - 0.15);
        if (val <= 0) {
          // Profit scenario (negative loss)
          var by = yZero;
          var bh = yLeft(val) - yZero;
          ctx.fillStyle = val > state.eta ? COLORS.red : "rgba(38, 166, 154, 0.55)";
          ctx.fillRect(bx, by, bw, bh);
        } else {
          // Positive loss
          if (val <= state.eta) {
            ctx.fillStyle = "rgba(100, 116, 139, 0.55)";
            ctx.fillRect(bx, yLeft(val), bw, yZero - yLeft(val));
          } else {
            // Below eta
            if (state.eta > 0) {
              ctx.fillStyle = "rgba(100, 116, 139, 0.45)";
              ctx.fillRect(bx, yEta, bw, yZero - yEta);
            }
            // Excess z_s > 0 above laser
            var topY = yLeft(val);
            var botY = Math.min(yZero, yEta);
            ctx.fillStyle = Math.abs(state.eta - var95) <= 0.35 ? COLORS.gold : COLORS.red;
            ctx.fillRect(bx, topY, bw, botY - topY);
          }
        }
      }

      // VaR95 reference dashed line
      ctx.strokeStyle = "rgba(247, 183, 49, 0.45)";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(L.x, yVar);
      ctx.lineTo(L.x + L.w, yVar);
      ctx.stroke();
      ctx.setLineDash([]);

      // Laser line eta
      ctx.save();
      ctx.shadowColor = COLORS.gold;
      ctx.shadowBlur = 10 + Math.sin(state.pulse) * 3;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(L.x, yEta);
      ctx.lineTo(L.x + L.w, yEta);
      ctx.stroke();
      ctx.restore();

      // Laser handle pill
      roundRect(ctx, L.x + 6, yEta - 12, 108, 22, 6);
      ctx.fillStyle = "#1e222d";
      ctx.fill();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("↕ η = " + fmtPct(state.eta, 2), L.x + 13, yEta - 1);

      // Left axis titles
      ctx.fillStyle = COLORS.text;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("300 个真实情景损失分布 (排序 L₁ .. L₃₀₀)", L.x, 14);
      ctx.fillStyle = COLORS.muted;
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("情景序号 (左: 盈利 | 右: 极端亏损尾部)", L.x + L.w / 2, h - 14);

      // --- RIGHT PANEL: Convex Bowl F(eta) ---
      function xRight(etaVal) {
        return R.x + R.w * ((etaVal - (-15)) / (36 - (-15)));
      }
      function yRight(fVal) {
        var clamped = clamp(fVal, minF, maxF);
        return R.y + R.h * (1 - (clamped - minF) / (maxF - minF));
      }

      // Grid right
      ctx.font = "11px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      [25, 40, 60, 80, 100].forEach(function (fv) {
        var gy = yRight(fv);
        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(R.x, gy);
        ctx.lineTo(R.x + R.w, gy);
        ctx.stroke();
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(fv + "%", R.x - 6, gy);
      });

      [-10, 0, 10, 17.3, 30].forEach(function (ev) {
        var gx = xRight(ev);
        ctx.strokeStyle = ev === 17.3 ? "rgba(38,166,154,0.45)" : COLORS.grid;
        ctx.setLineDash(ev === 17.3 ? [4, 4] : []);
        ctx.beginPath();
        ctx.moveTo(gx, R.y);
        ctx.lineTo(gx, R.y + R.h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ev === 17.3 ? COLORS.green : COLORS.muted;
        ctx.textAlign = "center";
        ctx.fillText(ev === 17.3 ? "VaR₉₅" : ev + "%", gx, R.y + R.h + 14);
      });

      // Optimal flat bottom highlight band [17.27, 17.82]
      var xOptL = xRight(17.27);
      var xOptR = xRight(17.82);
      ctx.fillStyle = "rgba(38, 166, 154, 0.16)";
      ctx.fillRect(xOptL - 4, R.y, (xOptR - xOptL) + 8, R.h);

      // Draw F(eta) curve
      ctx.strokeStyle = COLORS.blue;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var j = 0; j < etaGrid.length; j++) {
        var px = xRight(etaGrid[j]);
        var py = yRight(fGrid[j]);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Draw optimal minimum marker
      var optX = xRight(var95);
      var optY = yRight(cvar95);
      ctx.fillStyle = COLORS.green;
      ctx.beginPath();
      ctx.arc(optX, optY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.green;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("最低点 CVaR₉₅=" + cvar95.toFixed(2) + "%", optX + 8, optY + 12);

      // Glowing marble at current eta
      var curRes = evalF(state.eta);
      var mX = xRight(state.eta);
      var mY = yRight(curRes.fVal);

      // Vertical drop dashed line
      ctx.strokeStyle = "rgba(247, 183, 49, 0.55)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mX, mY);
      ctx.lineTo(mX, R.y + R.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.shadowColor = COLORS.gold;
      ctx.shadowBlur = 14;
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.arc(mX, mY, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Marble tooltip
      var tipW = 104;
      var tipX = clamp(mX - tipW / 2, R.x + 4, R.x + R.w - tipW - 4);
      var tipY = Math.max(R.y + 4, mY - 34);
      roundRect(ctx, tipX, tipY, tipW, 24, 6);
      ctx.fillStyle = "rgba(19, 23, 34, 0.92)";
      ctx.fill();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("F = " + curRes.fVal.toFixed(2) + "%", tipX + tipW / 2, tipY + 12);

      // Right axis title
      ctx.fillStyle = COLORS.text;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Rockafellar–Uryasev 凸碗 F(η)", R.x, 14);
      ctx.fillStyle = COLORS.muted;
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("阈值 η (%)", R.x + R.w / 2, h - 10);
    }

    function stepAnim(ts) {
      if (state.animating) {
        var elapsed = (ts - state.animStart) / 900;
        if (elapsed >= 1) {
          state.eta = state.animTo;
          state.animating = false;
        } else {
          // Ease out cubic
          var t = 1 - Math.pow(1 - elapsed, 3);
          state.eta = state.animFrom + (state.animTo - state.animFrom) * t;
        }
        updateHUD();
      }
      draw(ts);
      if (state.animating) {
        requestAnimationFrame(stepAnim);
      }
    }

    // Interactions
    slider.addEventListener("input", function () {
      state.animating = false;
      state.eta = parseFloat(slider.value);
      updateHUD();
      draw(performance.now());
    });

    optBtn.addEventListener("click", function () {
      state.animFrom = state.eta;
      state.animTo = var95;
      state.animStart = performance.now();
      state.animating = true;
      requestAnimationFrame(stepAnim);
    });

    resetBtn.addEventListener("click", function () {
      state.animating = false;
      state.eta = 8.0;
      updateHUD();
      draw(performance.now());
    });

    function pointerToEta(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = clientX - rect.left;
      var y = clientY - rect.top;
      var lay = getLayout(rect.width, rect.height);
      if (x <= lay.splitX) {
        var fracY = clamp((y - lay.left.y) / lay.left.h, 0, 1);
        var val = maxLoss - fracY * (maxLoss - minLoss);
        return clamp(val, -15, 36);
      } else {
        var fracX = clamp((x - lay.right.x) / lay.right.w, 0, 1);
        return clamp(-15 + fracX * (36 - (-15)), -15, 36);
      }
    }

    canvas.addEventListener("pointerdown", function (e) {
      state.animating = false;
      state.draggingLeft = true;
      canvas.setPointerCapture(e.pointerId);
      state.eta = pointerToEta(e.clientX, e.clientY);
      updateHUD();
      draw(performance.now());
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!state.draggingLeft) return;
      state.eta = pointerToEta(e.clientX, e.clientY);
      updateHUD();
      draw(performance.now());
    });
    canvas.addEventListener("pointerup", function () {
      state.draggingLeft = false;
    });

    window.addEventListener("resize", function () {
      draw(performance.now());
    });

    updateHUD();
    draw(performance.now());
  }

  /* =========================================================================
   * 2. #w-kkt-hysteresis (2D KKT Static-Friction Disk + 6-Day Asymmetric Caliper)
   * ========================================================================= */
  function initKktHysteresis(el) {
    if (!el) return;

    var rawTargets = [10, 22, 28, 20, 6, 2];
    var actualTrades = [0, 22, 28, 28, 6, 0];
    var dayNotes = [
      "10% < 15% 开仓门槛 → 静摩擦锁死 0%",
      "22% ≥ 15% 开仓门槛 → 冲破圆盘建仓 22%",
      "28% - 22% = +6% > +3% 加仓线 → 调仓至 28%",
      "20% - 28% = -8% (未触及 -20% 减仓线) → 持仓 28% 不动",
      "6% - 28% = -22% 突破 -20% 减仓线 → 减仓至 6%",
      "2% < 3% 清仓门槛 → 彻底归零休眠 0%"
    ];

    el.innerHTML = [
      '<div class="aw-card">',
      '  <div class="aw-head">',
      '    <div class="aw-title">KKT 静摩擦圆盘 (r = 0.05) 与非对称滞后卡尺 <span class="aw-badge gold">15% / +3% / -20% / 3%</span></div>',
      '    <div class="aw-badge green" id="kkt-status-badge">||g|| = 0.032 &lt; 0.05 · 静摩擦锁死 x=0</div>',
      '  </div>',
      '  <div class="aw-controls">',
      '    <button class="aw-btn" id="kkt-preset-in">● 盘内静摩擦 (||g||=0.03)</button>',
      '    <button class="aw-btn active" id="kkt-preset-out">↗ 冲破开仓 (||g||=0.09)</button>',
      '    <span style="width:1px;height:20px;background:#363a45;margin:0 4px;"></span>',
      '    <button class="aw-btn primary" id="kkt-play-btn">▶ 播放 6 日卡尺滤波</button>',
      '    <button class="aw-btn" id="kkt-step-btn">⏭ 单步 (Day 1..6)</button>',
      '  </div>',
      '  <div class="aw-hud">',
      '    <div class="aw-stat"><div class="aw-stat-k">梯度范数 ||g||</div><div class="aw-stat-v" id="kkt-hud-norm" style="color:#26a69a">0.0320</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">KKT 最优仓位决策</div><div class="aw-stat-v" id="kkt-hud-dec" style="color:#f7b731">x = 0 (零换手休眠)</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">当前演练日 / 原始目标</div><div class="aw-stat-v" id="kkt-hud-raw">Day 1 · 10%</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">卡尺滤波后实际仓位</div><div class="aw-stat-v" id="kkt-hud-act" style="color:#26a69a">0% (拦截微调)</div></div>',
      '  </div>',
      '  <div class="aw-canvas-box" style="height:370px;">',
      '    <canvas class="aw-canvas" id="kkt-canvas"></canvas>',
      '  </div>',
      '  <div class="aw-note">',
      '    <span id="kkt-day-explain">' + dayNotes[0] + '</span>',
      '    <span style="color:#f7b731">交互：在左盘拖动或点击梯度向量 g；在右图点击任意 Day 1..6</span>',
      '  </div>',
      '</div>'
    ].join("");

    var canvas = el.querySelector("#kkt-canvas");
    var badge = el.querySelector("#kkt-status-badge");
    var hudNorm = el.querySelector("#kkt-hud-norm");
    var hudDec = el.querySelector("#kkt-hud-dec");
    var hudRaw = el.querySelector("#kkt-hud-raw");
    var hudAct = el.querySelector("#kkt-hud-act");
    var dayExplain = el.querySelector("#kkt-day-explain");
    var playBtn = el.querySelector("#kkt-play-btn");
    var stepBtn = el.querySelector("#kkt-step-btn");

    var state = {
      gx: 0.024,
      gy: 0.021,
      draggingDisk: false,
      dayIdx: 0,
      playing: false,
      timer: null
    };

    function getLayout(w, h) {
      var splitX = Math.round(w * 0.44);
      var cx = Math.round(splitX * 0.5);
      var cy = Math.round(h * 0.53);
      var maxR = Math.min(splitX * 0.38, h * 0.36);
      return {
        splitX: splitX,
        disk: { cx: cx, cy: cy, maxR: maxR, maxVal: 0.12 },
        caliper: { x: splitX + 52, y: 54, w: w - splitX - 74, h: h - 100 }
      };
    }

    function updateReadouts() {
      var norm = Math.sqrt(state.gx * state.gx + state.gy * state.gy);
      var inside = norm <= 0.05;
      hudNorm.textContent = norm.toFixed(4);
      hudNorm.style.color = inside ? COLORS.green : COLORS.red;
      if (inside) {
        hudDec.textContent = "x = 0 (静摩擦锁死)";
        hudDec.style.color = COLORS.gold;
        badge.className = "aw-badge green";
        badge.textContent = "||g|| = " + norm.toFixed(3) + " < 0.05 · 静摩擦锁死 x=0";
      } else {
        hudDec.textContent = "x ≠ 0 (冲破圆盘开仓!)";
        hudDec.style.color = COLORS.red;
        badge.className = "aw-badge red";
        badge.textContent = "||g|| = " + norm.toFixed(3) + " > 0.05 · 冲破静摩擦开仓";
      }

      var d = state.dayIdx;
      var raw = rawTargets[d];
      var act = actualTrades[d];
      hudRaw.textContent = "Day " + (d + 1) + " · 原始 " + raw + "%";
      hudAct.textContent = act + "%" + (raw !== act ? " (已滤波!)" : " (执行)");
      hudAct.style.color = raw !== act ? COLORS.gold : COLORS.red;
      dayExplain.textContent = "Day " + (d + 1) + "：" + dayNotes[d];
    }

    function draw() {
      var dims = setupHiDPICanvas(canvas, 370);
      var ctx = dims.ctx;
      var w = dims.w;
      var h = dims.h;

      ctx.fillStyle = "#0f131d";
      ctx.fillRect(0, 0, w, h);

      var lay = getLayout(w, h);
      var D = lay.disk;
      var C = lay.caliper;

      // Divider
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lay.splitX, 14);
      ctx.lineTo(lay.splitX, h - 14);
      ctx.stroke();

      // --- LEFT: 2D KKT Static-Friction Disk ---
      ctx.fillStyle = COLORS.text;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("2D KKT 静摩擦圆盘 (λ_tc = 0.05)", 18, 22);

      var r05 = D.maxR * (0.05 / D.maxVal);
      var r10 = D.maxR * (0.10 / D.maxVal);

      // Outer reference ring 0.10
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(D.cx, D.cy, r10, 0, Math.PI * 2);
      ctx.stroke();

      // Axes
      ctx.beginPath();
      ctx.moveTo(D.cx - D.maxR - 10, D.cy);
      ctx.lineTo(D.cx + D.maxR + 10, D.cy);
      ctx.moveTo(D.cx, D.cy - D.maxR - 10);
      ctx.lineTo(D.cx, D.cy + D.maxR + 10);
      ctx.stroke();

      var norm = Math.sqrt(state.gx * state.gx + state.gy * state.gy);
      var inside = norm <= 0.05;

      // Static friction disk fill
      ctx.save();
      ctx.fillStyle = inside ? "rgba(38, 166, 154, 0.22)" : "rgba(247, 183, 49, 0.12)";
      ctx.strokeStyle = inside ? COLORS.green : COLORS.gold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(D.cx, D.cy, r05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = COLORS.muted;
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("静摩擦死区 r=0.05", D.cx, D.cy + r05 + 15);

      // Gradient vector arrow
      var px = D.cx + (state.gx / D.maxVal) * D.maxR;
      var py = D.cy - (state.gy / D.maxVal) * D.maxR;
      var vecColor = inside ? COLORS.green : COLORS.red;

      ctx.strokeStyle = vecColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(D.cx, D.cy);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Arrowhead
      var ang = Math.atan2(py - D.cy, px - D.cx);
      ctx.fillStyle = vecColor;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 11 * Math.cos(ang - 0.35), py - 11 * Math.sin(ang - 0.35));
      ctx.lineTo(px - 11 * Math.cos(ang + 0.35), py - 11 * Math.sin(ang + 0.35));
      ctx.closePath();
      ctx.fill();

      // Handle dot
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.strokeStyle = vecColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label next to vector tip
      ctx.fillStyle = vecColor;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("||g||=" + norm.toFixed(3), clamp(px + 8, 12, lay.splitX - 75), clamp(py - 8, 36, h - 20));

      // --- RIGHT: 6-Day Asymmetric Hysteresis Caliper ---
      ctx.fillStyle = COLORS.text;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("6 日非对称滞后卡尺滤波 (15% / +3% / -20% / 3%)", C.x, 22);

      function yCal(pct) {
        return C.y + C.h * (1 - pct / 35);
      }

      // Horizontal reference lines
      [0, 3, 15, 28, 35].forEach(function (pv) {
        var gy = yCal(pv);
        ctx.strokeStyle = pv === 15 ? "rgba(247, 183, 49, 0.45)" : pv === 3 ? "rgba(38, 166, 154, 0.45)" : COLORS.grid;
        ctx.setLineDash(pv === 15 || pv === 3 ? [4, 4] : []);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(C.x, gy);
        ctx.lineTo(C.x + C.w, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = pv === 15 ? COLORS.gold : pv === 3 ? COLORS.green : COLORS.muted;
        ctx.font = "11px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(pv === 15 ? "开仓 15%" : pv === 3 ? "清仓 3%" : pv + "%", C.x - 6, gy + 3);
      });

      var stepW = C.w / 6;

      // Active day highlight column
      var activeX = C.x + state.dayIdx * stepW;
      ctx.fillStyle = "rgba(41, 98, 255, 0.11)";
      ctx.fillRect(activeX + 4, C.y, stepW - 8, C.h);

      // Draw bars for Day 1..6 (Raw vs Actual)
      for (var i = 0; i < 6; i++) {
        var bx = C.x + i * stepW + stepW * 0.16;
        var bw = stepW * 0.30;
        var raw = rawTargets[i];
        var act = actualTrades[i];
        var isRevealed = i <= state.dayIdx;

        // Raw target bar (hollow / dashed)
        var ry = yCal(raw);
        var r0 = yCal(0);
        ctx.fillStyle = isRevealed ? "rgba(120, 123, 134, 0.30)" : "rgba(120, 123, 134, 0.12)";
        ctx.fillRect(bx, ry, bw, r0 - ry);
        ctx.strokeStyle = isRevealed ? "#9aa0aa" : "#434651";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, ry, bw, r0 - ry);

        // Actual filtered bar
        var ax = bx + bw + 4;
        var ay = yCal(act);
        if (isRevealed && act > 0) {
          ctx.fillStyle = i === state.dayIdx ? COLORS.red : "rgba(239, 83, 80, 0.72)";
          ctx.fillRect(ax, ay, bw, r0 - ay);
        } else if (isRevealed && act === 0) {
          ctx.fillStyle = COLORS.green;
          ctx.fillRect(ax, r0 - 4, bw, 4);
        }

        // Value labels
        if (isRevealed) {
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#b2b5be";
          ctx.fillText(raw + "%", bx + bw / 2, ry - 7);
          ctx.fillStyle = raw !== act ? COLORS.gold : COLORS.red;
          ctx.fillText(act + "%", ax + bw / 2, Math.min(ay - 7, r0 - 10));
        }

        // Day x-label
        ctx.fillStyle = i === state.dayIdx ? COLORS.gold : COLORS.muted;
        ctx.font = i === state.dayIdx ? "bold 11px sans-serif" : "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Day " + (i + 1), C.x + i * stepW + stepW / 2, C.y + C.h + 18);
      }

      // Legend placed cleanly on its own row below the title
      ctx.font = "11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(120,123,134,0.45)";
      ctx.fillRect(C.x, 32, 10, 10);
      ctx.fillStyle = COLORS.muted;
      ctx.fillText("原始目标", C.x + 15, 41);

      ctx.fillStyle = COLORS.red;
      ctx.fillRect(C.x + 82, 32, 10, 10);
      ctx.fillStyle = COLORS.text;
      ctx.fillText("卡尺实际仓位", C.x + 97, 41);
    }

    function updateDiskFromPointer(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = clientX - rect.left;
      var y = clientY - rect.top;
      var lay = getLayout(rect.width, rect.height);
      if (x <= lay.splitX) {
        var D = lay.disk;
        var gx = ((x - D.cx) / D.maxR) * D.maxVal;
        var gy = (-(y - D.cy) / D.maxR) * D.maxVal;
        var mag = Math.sqrt(gx * gx + gy * gy);
        if (mag > D.maxVal) {
          gx = (gx / mag) * D.maxVal;
          gy = (gy / mag) * D.maxVal;
        }
        state.gx = gx;
        state.gy = gy;
        updateReadouts();
        draw();
        return true;
      } else {
        var C = lay.caliper;
        if (x >= C.x && x <= C.x + C.w) {
          var idx = clamp(Math.floor((x - C.x) / (C.w / 6)), 0, 5);
          state.dayIdx = idx;
          updateReadouts();
          draw();
        }
        return false;
      }
    }

    canvas.addEventListener("pointerdown", function (e) {
      if (updateDiskFromPointer(e.clientX, e.clientY)) {
        state.draggingDisk = true;
        canvas.setPointerCapture(e.pointerId);
      }
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!state.draggingDisk) return;
      updateDiskFromPointer(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerup", function () {
      state.draggingDisk = false;
    });

    el.querySelector("#kkt-preset-in").addEventListener("click", function () {
      state.gx = 0.022;
      state.gy = 0.020;
      updateReadouts();
      draw();
    });
    el.querySelector("#kkt-preset-out").addEventListener("click", function () {
      state.gx = 0.068;
      state.gy = 0.059;
      updateReadouts();
      draw();
    });

    function stopPlay() {
      state.playing = false;
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      playBtn.textContent = "▶ 播放 6 日卡尺滤波";
    }

    playBtn.addEventListener("click", function () {
      if (state.playing) {
        stopPlay();
        return;
      }
      state.playing = true;
      playBtn.textContent = "⏸ 暂停播放";
      state.dayIdx = 0;
      updateReadouts();
      draw();
      state.timer = setInterval(function () {
        if (state.dayIdx < 5) {
          state.dayIdx++;
          updateReadouts();
          draw();
        } else {
          stopPlay();
        }
      }, 1100);
    });

    stepBtn.addEventListener("click", function () {
      stopPlay();
      state.dayIdx = (state.dayIdx + 1) % 6;
      updateReadouts();
      draw();
    });

    window.addEventListener("resize", draw);

    updateReadouts();
    draw();
  }

  /* =========================================================================
   * 3. #w-backtest-replay (backtest_replay_real, 2018-2026)
   * ========================================================================= */
  function initBacktestReplay(el, data) {
    if (!el || !data || !data.backtest_replay_real) return;
    var bt = data.backtest_replay_real;
    var totalPts = bt.dates.length;
    var oosIdx = bt.oos_start_sampled_idx || 387;

    el.innerHTML = [
      '<div class="aw-card">',
      '  <div class="aw-head">',
      '    <div class="aw-title">2018–2026 全周期实盘级回测动态回放 <span class="aw-badge">' + bt.total_trading_days + ' 交易日 (' + totalPts + ' 关键节点)</span></div>',
      '    <div class="aw-badge green" id="bt-hedge-badge">零对冲休眠 (83.4% 全样本 / 98.0% 样本外)</div>',
      '  </div>',
      '  <div class="aw-controls">',
      '    <button class="aw-btn primary" id="bt-play-btn">▶ 播放回放</button>',
      '    <button class="aw-btn" id="bt-speed-btn">⚡ 速度: 1×</button>',
      '    <button class="aw-btn" id="bt-oos-btn">★ 跳转样本外 (2024-01-02)</button>',
      '    <button class="aw-btn" id="bt-reset-btn">↺ 重置起点</button>',
      '    <div class="aw-slider-wrap">',
      '      <span id="bt-date-readout" style="color:#f7b731;font-weight:700;min-width:86px;">' + bt.dates[0] + '</span>',
      '      <input type="range" class="aw-slider" id="bt-scrubber" min="0" max="' + (totalPts - 1) + '" value="' + (totalPts - 1) + '">',
      '    </div>',
      '  </div>',
      '  <div class="aw-hud">',
      '    <div class="aw-stat"><div class="aw-stat-k">本策略净值 (全期年化 +8.73% · SR 0.614)</div><div class="aw-stat-v" id="bt-hud-model" style="color:#ef5350">--</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">裸持 510880 (年化 +5.74% · SR 0.412)</div><div class="aw-stat-v" id="bt-hud-spot" style="color:#2962ff">--</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">实时回撤 (本策略 MaxDD -20.31% vs -23.63%)</div><div class="aw-stat-v" id="bt-hud-dd">--</div></div>',
      '    <div class="aw-stat"><div class="aw-stat-k">实时保证金占用 (峰值 11.46% &lt;&lt; 30% 红线)</div><div class="aw-stat-v" id="bt-hud-margin" style="color:#f7b731">--</div></div>',
      '  </div>',
      '  <div class="aw-canvas-box" style="height:410px;">',
      '    <canvas class="aw-canvas" id="bt-canvas"></canvas>',
      '  </div>',
      '  <div class="aw-note">',
      '    <span>样本外 (2024-01-02 起金色高亮区)：本策略年化 +13.61%，Sharpe 0.887，98.0% 交易日保持零对冲休眠，仅在极端危机精准开启期货/看跌期权保护。</span>',
      '    <span style="color:#f7b731">交互：拖动时间轴或点击图表任意位置查看当日仓位与保证金</span>',
      '  </div>',
      '</div>'
    ].join("");

    var canvas = el.querySelector("#bt-canvas");
    var playBtn = el.querySelector("#bt-play-btn");
    var speedBtn = el.querySelector("#bt-speed-btn");
    var oosBtn = el.querySelector("#bt-oos-btn");
    var resetBtn = el.querySelector("#bt-reset-btn");
    var scrubber = el.querySelector("#bt-scrubber");
    var dateReadout = el.querySelector("#bt-date-readout");
    var hedgeBadge = el.querySelector("#bt-hedge-badge");
    var hudModel = el.querySelector("#bt-hud-model");
    var hudSpot = el.querySelector("#bt-hud-spot");
    var hudDD = el.querySelector("#bt-hud-dd");
    var hudMargin = el.querySelector("#bt-hud-margin");

    var state = {
      idx: totalPts - 1,
      playing: false,
      speed: 1,
      rafId: null,
      lastTs: 0,
      accum: 0
    };

    var maxNav = 2.1;
    var minNav = 0.72;

    function updateHUD() {
      var i = state.idx;
      var nm = bt.nav_model[i];
      var ns = bt.nav_spot[i];
      var dm = bt.dd_model_pct[i];
      var ds = bt.dd_spot_pct[i];
      var mg = bt.margin_pct[i];
      var xf = bt.x_fut[i];
      var xp = bt.x_put[i];
      var active = Math.abs(xf) > 1e-4 || Math.abs(xp) > 1e-4;

      scrubber.value = i;
      dateReadout.textContent = bt.dates[i];
      hudModel.textContent = nm.toFixed(4) + " (" + fmtPct((nm - 1) * 100, 1) + ")";
      hudSpot.textContent = ns.toFixed(4) + " (" + fmtPct((ns - 1) * 100, 1) + ")";
      hudDD.textContent = dm.toFixed(2) + "% vs " + ds.toFixed(2) + "%";
      hudDD.style.color = dm > ds ? COLORS.green : COLORS.red;
      hudMargin.textContent = mg.toFixed(2) + "% (Fut " + (xf * 100).toFixed(0) + "% / Put " + (xp * 100).toFixed(0) + "%)";

      if (active) {
        hedgeBadge.className = "aw-badge red";
        hedgeBadge.textContent = "⚡ 危机启动对冲 · Fut " + (xf * 100).toFixed(1) + "% / Put +" + (xp * 100).toFixed(1) + "%";
      } else {
        hedgeBadge.className = "aw-badge green";
        hedgeBadge.textContent = "零对冲休眠 (全样本 83.4% / 样本外 98.0%)";
      }
    }

    function draw() {
      var dims = setupHiDPICanvas(canvas, 410);
      var ctx = dims.ctx;
      var w = dims.w;
      var h = dims.h;

      ctx.fillStyle = "#0f131d";
      ctx.fillRect(0, 0, w, h);

      var padL = 52;
      var padR = 20;
      var topBox = { x: padL, y: 24, w: w - padL - padR, h: 240 };
      var botBox = { x: padL, y: 292, w: w - padL - padR, h: 88 };

      function xAt(idx) {
        return topBox.x + (idx / (totalPts - 1)) * topBox.w;
      }
      function yNav(v) {
        return topBox.y + topBox.h * (1 - (v - minNav) / (maxNav - minNav));
      }
      function yMargin(m) {
        return botBox.y + botBox.h * (1 - clamp(m, 0, 32) / 32);
      }

      // OOS shaded region (from oosIdx to end)
      var oosX = xAt(oosIdx);
      ctx.fillStyle = "rgba(247, 183, 49, 0.08)";
      ctx.fillRect(oosX, topBox.y, topBox.x + topBox.w - oosX, topBox.h);
      ctx.fillRect(oosX, botBox.y, botBox.x + botBox.w - oosX, botBox.h);

      ctx.strokeStyle = "rgba(247, 183, 49, 0.45)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(oosX, topBox.y);
      ctx.lineTo(oosX, topBox.y + topBox.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.gold;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("样本外 OOS (+13.61%, SR 0.887)", topBox.x + topBox.w - 8, topBox.y + 14);

      // Top Grid
      ctx.font = "11px sans-serif";
      ctx.textAlign = "right";
      [0.8, 1.0, 1.2, 1.5, 1.8, 2.0].forEach(function (nv) {
        var gy = yNav(nv);
        ctx.strokeStyle = nv === 1.0 ? "rgba(255,255,255,0.22)" : COLORS.grid;
        ctx.lineWidth = nv === 1.0 ? 1.1 : 0.8;
        ctx.beginPath();
        ctx.moveTo(topBox.x, gy);
        ctx.lineTo(topBox.x + topBox.w, gy);
        ctx.stroke();
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(nv.toFixed(1), topBox.x - 6, gy + 3);
      });

      // Full ghost curves (dimmed)
      ctx.strokeStyle = "rgba(41, 98, 255, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var i = 0; i < totalPts; i++) {
        var gx = xAt(i);
        var gy = yNav(bt.nav_spot[i]);
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(239, 83, 80, 0.18)";
      ctx.beginPath();
      for (var i2 = 0; i2 < totalPts; i2++) {
        var gx2 = xAt(i2);
        var gy2 = yNav(bt.nav_model[i2]);
        if (i2 === 0) ctx.moveTo(gx2, gy2);
        else ctx.lineTo(gx2, gy2);
      }
      ctx.stroke();

      // Active played curves up to state.idx
      ctx.strokeStyle = COLORS.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var s = 0; s <= state.idx; s++) {
        var sx = xAt(s);
        var sy = yNav(bt.nav_spot[s]);
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.strokeStyle = COLORS.red;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var m = 0; m <= state.idx; m++) {
        var mx = xAt(m);
        var my = yNav(bt.nav_model[m]);
        if (m === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();

      // Current heads
      var curX = xAt(state.idx);
      var curYm = yNav(bt.nav_model[state.idx]);
      var curYs = yNav(bt.nav_spot[state.idx]);

      ctx.fillStyle = COLORS.blue;
      ctx.beginPath();
      ctx.arc(curX, curYs, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.red;
      ctx.beginPath();
      ctx.arc(curX, curYm, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top legend
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.red;
      ctx.fillText("— 本策略净值 (+8.73%)", topBox.x + 8, topBox.y + 14);
      ctx.fillStyle = COLORS.blue;
      ctx.fillText("— 裸持 510880 (+5.74%)", topBox.x + 155, topBox.y + 14);

      // --- BOTTOM STRIP: Margin Usage % ---
      ctx.fillStyle = COLORS.text;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("保证金占用率 % (峰值 11.46% << 30% 红线)", botBox.x, botBox.y - 8);

      [0, 10, 20, 30].forEach(function (mv) {
        var my2 = yMargin(mv);
        ctx.strokeStyle = mv === 30 ? COLORS.red : COLORS.grid;
        ctx.setLineDash(mv === 30 ? [5, 4] : []);
        ctx.lineWidth = mv === 30 ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(botBox.x, my2);
        ctx.lineTo(botBox.x + botBox.w, my2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = mv === 30 ? COLORS.red : COLORS.muted;
        ctx.font = "10px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(mv + "%", botBox.x - 6, my2 + 3);
      });

      // Margin area up to state.idx
      var yBase = yMargin(0);
      ctx.fillStyle = "rgba(247, 183, 49, 0.35)";
      ctx.beginPath();
      ctx.moveTo(xAt(0), yBase);
      for (var k = 0; k <= state.idx; k++) {
        ctx.lineTo(xAt(k), yMargin(bt.margin_pct[k]));
      }
      ctx.lineTo(curX, yBase);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var k2 = 0; k2 <= state.idx; k2++) {
        var kx = xAt(k2);
        var ky = yMargin(bt.margin_pct[k2]);
        if (k2 === 0) ctx.moveTo(kx, ky);
        else ctx.lineTo(kx, ky);
      }
      ctx.stroke();

      // Playhead vertical line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(curX, topBox.y);
      ctx.lineTo(curX, botBox.y + botBox.h);
      ctx.stroke();

      // Year ticks
      ctx.fillStyle = COLORS.muted;
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      var seenYear = {};
      for (var y = 0; y < totalPts; y++) {
        var yr = bt.dates[y].slice(0, 4);
        if (!seenYear[yr]) {
          seenYear[yr] = true;
          ctx.fillText(yr, xAt(y), botBox.y + botBox.h + 15);
        }
      }
    }

    function stopPlay() {
      state.playing = false;
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      playBtn.textContent = "▶ 播放回放";
    }

    function tick(ts) {
      if (!state.playing) return;
      if (!state.lastTs) state.lastTs = ts;
      var dt = ts - state.lastTs;
      state.lastTs = ts;
      var ptsPerSec = state.speed === 1 ? 36 : 108;
      state.accum += (dt / 1000) * ptsPerSec;
      var step = Math.floor(state.accum);
      if (step >= 1) {
        state.accum -= step;
        state.idx = Math.min(totalPts - 1, state.idx + step);
        updateHUD();
        draw();
      }
      if (state.idx >= totalPts - 1) {
        stopPlay();
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", function () {
      if (state.playing) {
        stopPlay();
        return;
      }
      if (state.idx >= totalPts - 1) {
        state.idx = 0;
      }
      state.playing = true;
      state.lastTs = 0;
      state.accum = 0;
      playBtn.textContent = "⏸ 暂停回放";
      state.rafId = requestAnimationFrame(tick);
    });

    speedBtn.addEventListener("click", function () {
      state.speed = state.speed === 1 ? 3 : 1;
      speedBtn.textContent = "⚡ 速度: " + state.speed + "×";
    });

    oosBtn.addEventListener("click", function () {
      stopPlay();
      state.idx = oosIdx;
      updateHUD();
      draw();
    });

    resetBtn.addEventListener("click", function () {
      stopPlay();
      state.idx = 0;
      updateHUD();
      draw();
    });

    scrubber.addEventListener("input", function () {
      stopPlay();
      state.idx = parseInt(scrubber.value, 10);
      updateHUD();
      draw();
    });

    canvas.addEventListener("pointerdown", function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var padL = 52;
      var padR = 20;
      var plotW = rect.width - padL - padR;
      var frac = clamp((x - padL) / plotW, 0, 1);
      stopPlay();
      state.idx = Math.round(frac * (totalPts - 1));
      updateHUD();
      draw();
    });

    window.addEventListener("resize", draw);

    updateHUD();
    draw();
  }

  /* =========================================================================
   * Public initializer
   * ========================================================================= */
  window.initWidgetsCh3Ch5 = function (data) {
    var src = data || window.ATLAS_DATA;
    if (!src) return;
    injectStyles();
    initCvarLaser(document.getElementById("w-cvar-laser"), src);
    initKktHysteresis(document.getElementById("w-kkt-hysteresis"));
    initBacktestReplay(document.getElementById("w-backtest-replay"), src);
  };
})();
