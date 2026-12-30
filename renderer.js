// Motor de renderização 16-bit HD para R-Type III: The Third Lightning
window.RTypeRenderer = (() => {
  const W = 960;
  const H = 540;

  function drawBackground(ctx, st, scrollX, stars, time, prefersReducedMotion, envState = null) {
    // Quando o SpaceBG HD já desenhou o mundo inteiro, pulamos os overdraws full-screen e Mode 7 pesados!
    if (envState?.skipSpaceBG) {
      const elem = envState.element || 'none';
      if (elem === 'fire') {
        ctx.fillStyle = '#fb923c';
        for (let k = 0; k < 12; k++) {
          const ex = ((W - ((time * (95 + k * 7) + k * 83) % (W + 40))) + W + 40) % (W + 40) - 20;
          const ey = H - ((time * (45 + k * 4) + k * 59) % H);
          ctx.fillRect(ex | 0, ey | 0, 3, 3);
        }
      } else if (elem === 'ice') {
        ctx.fillStyle = '#bae6fd';
        for (let k = 0; k < 12; k++) {
          const ix = ((W - ((time * (80 + k * 6) + k * 71) % (W + 40))) + W + 40) % (W + 40) - 20;
          const iy = (time * (36 + k * 3) + k * 47) % H;
          ctx.fillRect(ix | 0, iy | 0, 3, 3);
        }
      }
      if (st.hasCeiling) {
        drawMechanicalWalls(ctx, st, scrollX, time);
      }
      return;
    }

    // 1. Espaço Profundo Realista Pré-Assado (fallback quando SpaceBG não está ativo)
    if (window.RTypeSpaceBG) {
      window.RTypeSpaceBG.draw(ctx, st);
    } else {
      ctx.fillStyle = st.bgTop || '#040712';
      ctx.fillRect(0, 0, W, H);
    }

    // 1B. Ciclo Cinematográfico AMBIENTE CLARO (Solar) / AMBIENTE ESCURO (Noturno) + FOGO / GELO + Parallax Vertical!
    if (envState) {
      const day = envState.dayFactor || 0;
      const sy = envState.scrollY || 0;
      if (day > 0.35) {
        const bright = (day - 0.35) / 0.65;
        ctx.save();
        ctx.fillStyle = `rgba(125, 200, 255, ${(bright * 0.22).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        // Raios solares volumétricos diagonais no Ambiente Claro
        ctx.fillStyle = `rgba(255, 248, 210, ${(bright * 0.085).toFixed(3)})`;
        for (let r = 0; r < 4; r++) {
          const rx = W * 0.18 + r * 210 + Math.sin(time * 0.4 + r) * 28;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 95, 0);
          ctx.lineTo(rx - 140, H);
          ctx.lineTo(rx - 220, H);
          ctx.closePath();
          ctx.fill();
        }
        // Sol luminoso visível durante o Ambiente Claro
        const sunY = ((72 + (1 - bright) * 120 - sy * 0.05) % H + H) % H;
        ctx.fillStyle = `rgba(255, 245, 200, ${(bright * 0.42).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(W * 0.82, sunY, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 255, 245, ${(bright * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(W * 0.82, sunY, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Ambiente Escuro Profundo (Abismo Espacial)
        const dark = (0.35 - day) / 0.35;
        ctx.fillStyle = `rgba(1, 3, 12, ${(0.28 + dark * 0.34).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      // Linhas sutis de deslocamento vertical quando a fase está SUBINDO ou DESCENDO!
      if (envState.verticalMode && envState.verticalMode !== 'level') {
        const dirV = envState.verticalMode === 'up' ? 1 : -1;
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 14; k++) {
          const vx = (k * 73 + 25) % W;
          const vy = (((k * 97 + sy * 1.4) % (H + 60)) + (H + 60)) % (H + 60) - 30;
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(vx, vy + dirV * 24);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Clima Elementar: FOGO (brasas incandescentes) ou GELO (cristais criogênicos)
      const elem = envState.element || 'none';
      if (elem === 'fire') {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.10)';
        ctx.fillRect(0, 0, W, H);
        for (let k = 0; k < 18; k++) {
          const ex = ((W - ((time * (95 + k * 7) + k * 83) % (W + 40))) + W + 40) % (W + 40) - 20;
          const ey = H - ((time * (45 + k * 4) + k * 59) % H);
          ctx.fillStyle = k % 2 === 0 ? '#fb923c' : '#fde047';
          ctx.fillRect(ex, ey, 3, 3);
        }
      } else if (elem === 'ice') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
        ctx.fillRect(0, 0, W, H);
        for (let k = 0; k < 20; k++) {
          const ix = ((W - ((time * (80 + k * 6) + k * 71) % (W + 40))) + W + 40) % (W + 40) - 20;
          const iy = (time * (36 + k * 3) + k * 47) % H;
          ctx.fillStyle = k % 2 === 0 ? '#e0f2fe' : '#7dd3fc';
          ctx.fillRect(ix, iy, 3, 3);
        }
      }
    }

    // 4. Camada Mode 7 / HDMA por tema da fase
    ctx.save();
    if (st.mode7 === 'tunnel' || st.mode7 === 'vortex_spin') {
      const cx = W * 0.64;
      const cy = H * 0.5;
      const spin = prefersReducedMotion ? 0 : time * (st.mode7 === 'vortex_spin' ? 0.9 : 0.32);
      const rings = 11;
      for (let i = 0; i < rings; i++) {
        const raw = ((i / rings) + (scrollX * 0.0014)) % 1;
        const depth = Math.pow(raw, 1.85);
        const rx = 28 + depth * 640;
        const ry = 18 + depth * 360;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(spin + i * (st.mode7 === 'vortex_spin' ? 0.24 : 0.09));
        ctx.strokeStyle = st.wallAccent;
        ctx.globalAlpha = 0.08 + depth * 0.42;
        ctx.lineWidth = 1 + depth * 2.2;

        // Octógono em perspectiva (túnel espacial)
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          const px = Math.cos(a) * rx;
          const py = Math.sin(a) * ry;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    } else if (st.mode7 === 'grid_floor' || st.mode7 === 'bydo_core') {
      const horizonY = H * 0.5;
      // Horizonte brilhante
      const hGrad = ctx.createLinearGradient(0, horizonY - 30, 0, horizonY + 30);
      hGrad.addColorStop(0, 'rgba(0,0,0,0)');
      hGrad.addColorStop(0.5, st.gridColor);
      hGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, horizonY - 30, W, 60);

      ctx.strokeStyle = st.gridColor;
      ctx.lineWidth = 1.3;
      // Plano inferior e superior espelhados (perspectiva Mode 7)
      for (const dir of [-1, 1]) {
        for (let i = 1; i <= 10; i++) {
          const t = ((i * 0.1 + scrollX * 0.0018) % 1);
          const y = horizonY + dir * Math.pow(t, 2.1) * (H * 0.48);
          ctx.globalAlpha = 0.12 + t * 0.48;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.25;
        for (let x = -W; x <= W * 2; x += 85) {
          const sx = x - (scrollX % 85);
          ctx.beginPath();
          ctx.moveTo(W * 0.5 + (sx - W * 0.5) * 0.12, horizonY);
          ctx.lineTo(sx, dir > 0 ? H : 0);
          ctx.stroke();
        }
      }
    } else if (st.mode7 === 'heat_wave' || st.mode7 === 'organic_pulse') {
      // Distorção térmica / orgânica estilo HDMA scanlines + pilares de fundo
      const pillarStep = 180;
      const pOff = (scrollX * 0.35) % pillarStep;
      ctx.fillStyle = st.mode7 === 'heat_wave' ? 'rgba(92, 29, 15, 0.42)' : 'rgba(59, 28, 74, 0.42)';
      for (let x = -pOff; x < W + pillarStep; x += pillarStep) {
        const w = 44 + Math.sin(x * 0.02) * 10;
        ctx.fillRect(x, 0, w, H);
        ctx.fillStyle = st.gridColor;
        ctx.fillRect(x + w * 0.4, 0, 4, H);
        ctx.fillStyle = st.mode7 === 'heat_wave' ? 'rgba(92, 29, 15, 0.42)' : 'rgba(59, 28, 74, 0.42)';
      }

      ctx.strokeStyle = st.gridColor;
      ctx.lineWidth = 1.6;
      for (let y = 52; y < H - 52; y += 30) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 32) {
          const amp = prefersReducedMotion ? 2 : 9;
          const wy = y + Math.sin(x * 0.018 + scrollX * 0.035 + y * 0.05) * amp;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5. Megaestruturas metálicas / vigas em paralaxe média
    if (st.hasCeiling) {
      drawMechanicalWalls(ctx, st, scrollX, time);
    }
  }

  function drawMechanicalWalls(ctx, st, scrollX, time) {
    const ceilH = 36;
    const floorY = H - 36;

    // Silhuetas de fundo (paralaxe 0.5x)
    const backStep = 140;
    const backOff = (scrollX * 0.5) % backStep;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (let x = -backOff; x < W + backStep; x += backStep) {
      ctx.fillRect(x + 20, ceilH, 38, 22);
      ctx.fillRect(x + 80, floorY - 22, 42, 22);
    }

    // Placas blindadas principais (teto e chão — cor sólida leve sem createLinearGradient por frame!)
    ctx.fillStyle = st.wallColor || '#172033';
    ctx.fillRect(0, 0, W, ceilH);
    ctx.fillRect(0, floorY, W, H - floorY);

    // Painéis detalhados com rebites e dutos luminosos
    const tile = 80;
    const off = scrollX % tile;
    for (let x = -off; x < W + tile; x += tile) {
      // Painel superior
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x + 4, 4, tile - 10, ceilH - 12);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4, 4, tile - 10, ceilH - 12);

      // Luz de energia pulsante no painel
      const pulse = 0.4 + Math.sin(time * 4 + x * 0.05) * 0.35;
      ctx.fillStyle = st.wallAccent;
      ctx.globalAlpha = pulse;
      ctx.fillRect(x + 12, ceilH - 11, 20, 3);
      ctx.fillRect(x + 42, floorY + 8, 20, 3);
      ctx.globalAlpha = 1;

      // Painel inferior
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x + 4, floorY + 8, tile - 10, ceilH - 12);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.strokeRect(x + 4, floorY + 8, tile - 10, ceilH - 12);
    }

    // Borda energética chanfrada (sem shadowBlur para máxima performance em iGPU)
    ctx.strokeStyle = st.wallAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ceilH);
    ctx.lineTo(W, ceilH);
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();
  }

  function drawPlayerR90(ctx, player, time, visualOpts = null) {
    // Sprite HD Transparente das 6 Naves Jogáveis com Evolução Real (Forma 1 -> Forma 2 -> Forma 3 Hyper Mode!)
    const Spr = window.RTypeSprites;
    if (Spr) {
      const cls = (visualOpts && visualOpts.shipClass) || 'r90';
      const baseKey = cls === 'nova' ? 'ship_hyperion' : `ship_${cls}`;
      const form = (visualOpts && visualOpts.shipForm) || 1;
      const isHyperForm = player.hyperTimer > 0 || (visualOpts && visualOpts.overdriveActive) || form >= 3;
      const key = isHyperForm ? `${baseKey}_f3` : form >= 2 ? `${baseKey}_f2` : baseKey;
      const formScale = 1 + Math.min(3, form - 1) * 0.055;
      const tilt = Math.max(-0.22, Math.min(0.22, (player.vy || 0) * 0.00075));
      if (Spr.draw(ctx, key, player.x, player.y, 76 * formScale, 0, tilt, 1) || Spr.draw(ctx, baseKey, player.x, player.y, 76 * formScale, 0, tilt, 1)) {
        if (player.charge > 0.12 || player.hyperTimer > 0) {
          const isHyper = player.hyperTimer > 0 || player.beamMode === 'hyper';
          const r = player.hyperTimer > 0 ? 14 + Math.sin(time * 24) * 3 : 5 + player.charge * 12;
          ctx.save();
          ctx.fillStyle = isHyper ? 'rgba(249, 115, 22, 0.55)' : 'rgba(56, 189, 248, 0.55)';
          ctx.beginPath(); ctx.arc(player.x + 30, player.y, r * 1.25, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(player.x + 30, player.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        return;
      }
    }
    if (visualOpts && visualOpts.render3D && window.RTypeShip3D) {
      window.RTypeShip3D.drawShip3D(ctx, {
        x: player.x,
        y: player.y,
        vy: player.vy || 0,
        shipForm: visualOpts.shipForm || 1,
        armorTier: visualOpts.armorTier || 0,
        aimAngle: visualOpts.aimAngle || 0,
        hasAimTarget: Boolean(visualOpts.hasAimTarget),
        skinId: visualOpts.skinId || 'cyan',
        customColors: visualOpts.customColors || null,
        hyperActive: player.hyperTimer > 0,
        overdriveActive: Boolean(visualOpts.overdriveActive),
        shipClass: visualOpts.shipClass || 'r90',
        charge: player.charge || 0,
        beamMode: player.beamMode || 'mega',
        isWingman: false,
        time
      });
      return;
    }
    ctx.save();
    ctx.translate(player.x, player.y);

    // Aura de carregamento Wave Cannon / Hyper
    if (player.charge > 0.12 || player.hyperTimer > 0) {
      const isHyper = player.hyperTimer > 0 || player.beamMode === 'hyper';
      const col = isHyper ? '#f97316' : '#38bdf8';
      const r = player.hyperTimer > 0 ? 15 + Math.sin(time * 24) * 3 : 5 + player.charge * 13;
      const cGrad = ctx.createRadialGradient(26, 0, 2, 26, 0, r * 1.6);
      cGrad.addColorStop(0, '#ffffff');
      cGrad.addColorStop(0.45, col);
      cGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(26, 0, r * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Propulsor duplo com chama de plasma
    const flameLen = 14 + (player.speedLevel * 4) + Math.random() * 9;
    const flameCol = player.hyperTimer > 0 ? '#f97316' : '#38bdf8';
    const fGrad = ctx.createLinearGradient(-18, 0, -18 - flameLen, 0);
    fGrad.addColorStop(0, '#ffffff');
    fGrad.addColorStop(0.4, flameCol);
    fGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(-18 - flameLen, 0);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();

    // Asas traseiras escuras (camada inferior)
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.lineTo(-16, -18);
    ctx.lineTo(-22, -13);
    ctx.lineTo(-14, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.lineTo(-16, 18);
    ctx.lineTo(-22, 13);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();

    // Detalhes vermelhos clássicos da R-90 nas pontas das asas
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-19, -17, 7, 3);
    ctx.fillRect(-19, 14, 7, 3);

    // Fuselagem principal metálica com gradiente 16-bit HD
    const hullGrad = ctx.createLinearGradient(0, -12, 0, 12);
    hullGrad.addColorStop(0, '#f8fafc');
    hullGrad.addColorStop(0.5, '#cbd5e1');
    hullGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(14, -6);
    ctx.lineTo(-6, -10);
    ctx.lineTo(-20, -7);
    ctx.lineTo(-20, 7);
    ctx.lineTo(-6, 10);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bico canhão Wave Cannon
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, -2, 8, 4);

    // Cabine de vidro ciano com reflexo especular
    const canopyGrad = ctx.createLinearGradient(0, -5, 10, 4);
    canopyGrad.addColorStop(0, '#7dd3fc');
    canopyGrad.addColorStop(0.55, '#0284c7');
    canopyGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.ellipse(5, 0, 9, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Reflexo branco na cabine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(7, -1.4, 3.5, 1.3, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Contorno Hyper ativo (zero shadowBlur!)
    if (player.hyperTimer > 0) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawForcePod(ctx, force, fInfo, time) {
    const Spr = window.RTypeSprites;
    if (Spr) {
      const podKey = force.type === 'shadow' ? 'pod_shadow' : force.type === 'cyclone' ? 'pod_cyclone' : 'pod_round';
      const sz = force.isClone ? 32 : 40;
      const rot = force.type === 'cyclone' ? time * 4.5 : time * 1.6;
      if (Spr.draw(ctx, podKey, force.x, force.y, sz, sz, rot, force.isClone ? 0.65 : 1)) {
        return;
      }
    }
    ctx.save();
    ctx.translate(force.x, force.y);
    if (force.isClone) ctx.globalAlpha = 0.68;

    // Halo energético externo leve (sem createRadialGradient por frame!)
    ctx.fillStyle = fInfo.color;
    ctx.globalAlpha = force.isClone ? 0.14 : 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = force.isClone ? 0.72 : 1;

    // Shadow Force: 2 Shadow Bits orbitando acima e abaixo!
    if (force.type === 'shadow') {
      const bitOffset = 23 + Math.sin(time * 5) * 3;
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(-4, dir * bitOffset);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(1, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.rotate(force.spin);

    const podIdx = force.podIndex || 0;
    const podLv = force.podLevel || 1;

    // Anel giroscópico holográfico ao evoluir (NV 4+)
    if (podLv >= 4) {
      ctx.strokeStyle = fInfo.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 9, time * 2 + podIdx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (podIdx === 1) {
      // FORMA 2 — Satélite Hexagonal Prismático com pinças laser
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = fInfo.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const rx = Math.cos(a) * 16;
        const ry = Math.sin(a) * 16;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Núcleo cristalino interno
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(8, 0); ctx.lineTo(0, -7); ctx.lineTo(-8, 0); ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
    } else if (podIdx === 2) {
      // FORMA 3 — Estrela Shuriken Tri-Lâmina Orbital
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const rr = i % 2 === 0 ? 19 : 7.5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fInfo.color;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (force.type === 'cyclone') {
      // FORMA 1A — Lâminas de vórtice giratórias (Cyclone, sem shadowBlur!)
      ctx.fillStyle = '#1e1038';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
        ctx.lineTo(Math.cos(a + 0.3) * 10, Math.sin(a + 0.3) * 10);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // FORMA 1B — Casco blindado esférico (Round / Shadow)
      const orbGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
      orbGrad.addColorStop(0, '#ffffff');
      orbGrad.addColorStop(0.35, fInfo.color);
      orbGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = orbGrad;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Anel mecânico equatorial
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Núcleo brilhante central
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawEnemy(ctx, e, player, time, render3D = false) {
    // Aura de Fúria Progressiva quando inimigo está perto da morte (< 55% HP)!
    if (e.maxHp && e.hp < e.maxHp * 0.55) {
      const rage = 1 - Math.max(0, e.hp / e.maxHp);
      ctx.save();
      ctx.strokeStyle = rage > 0.72 ? '#ff3b6b' : '#f97316';
      ctx.globalAlpha = 0.38 + Math.sin(time * (10 + rage * 14)) * 0.25;
      ctx.lineWidth = 2 + rage * 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, (e.r || e.radius || 18) + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Mini barra de vida para inimigos Grandes / Fortes / Spawners
    if ((e.type === 'titan_heavy' || e.type === 'spawner_carrier' || e.type === 'hive_queen' || e.type === 'subboss') && e.maxHp) {
      const bw = 54;
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || e.radius || 28) - 12, bw, 5);
      ctx.fillStyle = pct < 0.35 ? '#ff3b6b' : '#fb923c';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || e.radius || 28) - 12, bw * pct, 5);
    }

    // Sprites HD Transparentes para Criaturas, Naves Bydo, Cobras Mecânicas e Olhos Mecânicos!
    const Spr = window.RTypeSprites;
    if (Spr && e.type !== 'carrier' && e.type !== 'invader') {
      const vIdx = Math.abs(Math.floor((e.baseY || e.score || 17) * 0.37));
      let spKey = null;
      let spSize = (e.r || e.radius || 20) * 2.55;
      let spRot = 0;

      if (e.type === 'xeno_mantis' || e.type === 'bio_leech') spKey = 'creature_wasp';
      else if (e.type === 'plasma_jelly') spKey = 'cr_jellyfish';
      else if (e.type === 'dread_squid') spKey = 'cr_squid';
      else if (e.type === 'crimson_leviathan') spKey = 'cr_scorpion';
      else if (e.type === 'void_seraph') spKey = 'cr_phoenix';
      else if (e.type === 'spore_hive') spKey = 'cr_parasite';
      else if (e.type === 'hive_queen') { spKey = 'cr_anemone'; spSize = (e.r || 30) * 2.8; }
      else if (e.type === 'nebula_ray') spKey = 'cr_moth';
      else if (e.type === 'bone_dragon' || e.type === 'void_hydra_spawn') { spKey = 'cr_boneworm'; spSize = (e.r || 26) * 2.9; }
      else if (e.type === 'heavy' || e.type === 'shielded') spKey = 'cr_beetle';
      else if (e.type === 'titan_heavy' || e.type === 'spawner_carrier') { spKey = 'creature_spider'; spSize = (e.r || 28) * 2.75; }
      else if (e.type === 'abyss_eye') spKey = `lime_eye_${(vIdx % 10) + 1}`;
      else if (e.type === 'snake') {
        const tiers = [
          ['snake_sm', 112, 4.5],
          ['snake_md', 146, 5.5],
          ['snake_lg', 182, 6.5],
          ['snake_xl', 222, 7.5]
        ];
        const [snKey, snW, snAmp] = tiers[vIdx % 4];
        if (Spr.drawWave && Spr.drawWave(ctx, snKey, e.x, e.y, snW, time, e.phase || 0, 7, snAmp)) {
          if (e.hitFlash > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath(); ctx.arc(e.x, e.y, (e.r || 20) * 0.9, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          return;
        }
        spKey = `snake_${(vIdx % 10) + 1}`;
        spSize = (e.r || 24) * 3.1;
      }
      else if (e.type === 'orbital_spinner' || e.type === 'cryo_urchin' || e.type === 'omega_prism' || e.type === 'ring_shooter' || e.type === 'turret') {
        spKey = (vIdx % 2 === 0 ? `lime_eye_${(vIdx % 10) + 1}` : `eye_${(vIdx % 10) + 1}`);
        if (e.type === 'orbital_spinner' || e.type === 'cryo_urchin') spRot = time * 2.4;
      } else if (e.type === 'scout' || e.type === 'charger' || e.type === 'stealth_manta' || e.type === 'kamikaze' || e.type === 'splitter' || e.type === 'subboss') {
        spKey = `enemy_ship_${(vIdx % 6) + 1}`;
        if (e.type === 'subboss') spSize = 112;
      } else if (e.type === 'micro_drone') {
        spKey = `eye_${(vIdx % 5) + 1}`;
        spSize = 26;
      }

      if (spKey && Spr.draw(ctx, spKey, e.x, e.y, spSize, 0, spRot, 1)) {
        if (e.hitFlash > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
          ctx.beginPath();
          ctx.arc(e.x, e.y, (e.r || e.radius || 18) * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        return;
      }
    }

    // Serpente Mecânica Espacial Articulada (blindagem orbital, juntas de plasma, propulsor na cauda e visor laser!)
    if (e.type === 'snake') {
      ctx.save();
      const segs = e.segments || [];
      const rage = e.maxHp ? Math.max(0, Math.min(1, 1 - e.hp / e.maxHp)) : 0;
      const coreCol = rage > 0.45 ? '#ff3b6b' : '#38bdf8';
      const glowCol = rage > 0.45 ? '#fca5a5' : '#bae6fd';
      const baseR = e.r || 18;

      // 1. Conduítes de energia conectando os segmentos mecânicos
      if (segs.length > 0) {
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        for (let i = 0; i < segs.length; i++) ctx.lineTo(segs[i].x, segs[i].y);
        ctx.stroke();
      }

      // 2. Segmentos blindados hexagonais/chanfrados + propulsor iônico na cauda
      for (let i = segs.length - 1; i >= 0; i--) {
        const s = segs[i];
        const prev = i === 0 ? e : segs[i - 1];
        const ang = Math.atan2(prev.y - s.y, prev.x - s.x);
        const sr = Math.max(6.5, baseR * (0.9 - i * 0.055));

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(ang);

        // Chama de propulsor iônico na última vértebra da cauda
        if (i === segs.length - 1) {
          const flame = 10 + Math.sin(time * 28) * 5;
          ctx.fillStyle = coreCol;
          ctx.beginPath();
          ctx.moveTo(-sr * 0.7, -sr * 0.45);
          ctx.lineTo(-sr - flame, 0);
          ctx.lineTo(-sr * 0.7, sr * 0.45);
          ctx.closePath();
          ctx.fill();
        }

        // Aletas metálicas laterais
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(sr * 0.2, -sr * 0.7);
        ctx.lineTo(-sr * 0.7, -sr * 1.25);
        ctx.lineTo(-sr * 0.5, -sr * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sr * 0.2, sr * 0.7);
        ctx.lineTo(-sr * 0.7, sr * 1.25);
        ctx.lineTo(-sr * 0.5, sr * 0.5);
        ctx.closePath();
        ctx.fill();

        // Carcaça blindada metálica chanfrada
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : (i % 2 === 0 ? '#334155' : '#1e293b');
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sr * 1.05, 0);
        ctx.lineTo(sr * 0.45, -sr * 0.85);
        ctx.lineTo(-sr * 0.75, -sr * 0.72);
        ctx.lineTo(-sr * 1.0, 0);
        ctx.lineTo(-sr * 0.75, sr * 0.72);
        ctx.lineTo(sr * 0.45, sr * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Núcleo de reator pulsante central
        const pulse = 0.78 + Math.sin(time * 12 + i * 0.9) * 0.22;
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.arc(0, 0, sr * 0.34 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(0, 0, sr * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Cabeça Robótica Espacial (blindagem angular + pinças railgun + visor laser)
      const headAng = segs.length > 0 ? Math.atan2(e.y - segs[0].y, e.x - segs[0].x) : Math.PI;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(headAng);

      // Pinças/mandíbulas mecânicas dianteiras (abrem quando em fúria)
      const jawSpread = 0.25 + rage * 0.25 + Math.sin(time * 10) * 0.08;
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(baseR * 0.6, side * baseR * 0.35);
        ctx.lineTo(baseR * 1.55, side * baseR * (0.45 + jawSpread));
        ctx.lineTo(baseR * 1.25, side * baseR * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Chassi blindado da cabeça
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#1e293b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(baseR * 1.15, 0);
      ctx.lineTo(baseR * 0.3, -baseR * 0.95);
      ctx.lineTo(-baseR * 0.85, -baseR * 0.8);
      ctx.lineTo(-baseR * 0.65, 0);
      ctx.lineTo(-baseR * 0.85, baseR * 0.8);
      ctx.lineTo(baseR * 0.3, baseR * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Visor laser espacial brilhante
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.moveTo(baseR * 0.78, 0);
      ctx.lineTo(baseR * 0.15, -baseR * 0.48);
      ctx.lineTo(-baseR * 0.1, -baseR * 0.22);
      ctx.lineTo(-baseR * 0.1, baseR * 0.22);
      ctx.lineTo(baseR * 0.15, baseR * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(baseR * 0.12, -2, baseR * 0.45, 4);
      ctx.restore();

      // Mini barra de vida quando a Serpente Mecânica está danificada
      if (e.maxHp && e.hp < e.maxHp) {
        const bw = 42;
        const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(e.x - bw / 2, e.y - baseR - 12, bw, 4.5);
        ctx.fillStyle = coreCol;
        ctx.fillRect(e.x - bw / 2, e.y - baseR - 12, bw * pct, 4.5);
      }
      ctx.restore();
      return;
    }

    // 1. Dragão Ósseo Espacial (wyvern esquelético com costelas pulsantes)
    if (e.type === 'bone_dragon') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 27;
      const flap = Math.sin(time * 8.5) * 8;
      // Cauda vertebral
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.4, 0);
      ctx.quadraticCurveTo(r * 1.15, Math.sin(time * 7) * 10, r * 1.85, Math.cos(time * 7) * 7);
      ctx.stroke();
      // Asas ósseas
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -4); ctx.lineTo(r * 0.2, -r * 1.25 - flap); ctx.lineTo(r * 0.9, -r * 0.4);
      ctx.lineTo(r * 0.9, r * 0.4); ctx.lineTo(r * 0.2, r * 1.25 + flap); ctx.lineTo(-r * 0.3, 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Crânio + mandíbula de plasma
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(-r * 1.35, -4); ctx.lineTo(-r * 0.35, -r * 0.45); ctx.lineTo(r * 0.35, 0); ctx.lineTo(-r * 0.35, r * 0.45);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(-r * 0.65, -3, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 2. Rainha Colmeia Alienígena (matriarca orgânica pulsante)
    if (e.type === 'hive_queen') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const pulse = 1 + Math.sin(time * 6) * 0.08;
      const r = (e.r || 30) * pulse;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#4a044e';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Coroa quitinosa + casulos bioluminescentes
      ctx.fillStyle = '#a3e635';
      for (const [cx, cy] of [[-10, -10], [4, -12], [12, 0], [4, 12], [-10, 10]]) {
        ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(-14, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 3. Ouriço Criogênico (esfera de gelo espinhosa giratória)
    if (e.type === 'cryo_urchin') {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(time * 2.2);
      const r = e.r || 22;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#0284c7';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const rr = k % 2 === 0 ? r * 1.32 : r * 0.62;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 4. Raia da Nebulosa (manta translúcida bioluminescente)
    if (e.type === 'nebula_ray') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 25;
      const wave = Math.sin(time * 7.5) * 9;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.6, 0);
      ctx.quadraticCurveTo(r * 1.3, wave, r * 2.0, -wave * 0.6);
      ctx.stroke();
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : 'rgba(14, 116, 144, 0.88)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, 0);
      ctx.quadraticCurveTo(-r * 0.1, -r * 1.35 - wave * 0.5, r * 0.85, -r * 0.25);
      ctx.lineTo(r * 0.65, 0);
      ctx.lineTo(r * 0.85, r * 0.25);
      ctx.quadraticCurveTo(-r * 0.1, r * 1.35 + wave * 0.5, -r * 1.25, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(-r * 0.4, -4, 2.8, 0, Math.PI * 2); ctx.arc(-r * 0.4, 4, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // 5. Cria de Hidra do Vazio (predador bicéfalo ágil)
    if (e.type === 'void_hydra_spawn') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 23;
      const bite = Math.sin(time * 10) * 6;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 4;
      // Dois pescoços serpentinos
      ctx.beginPath();
      ctx.moveTo(4, -3); ctx.quadraticCurveTo(-r * 0.6, -r * 0.7 - bite, -r * 1.2, -r * 0.55);
      ctx.moveTo(4, 3); ctx.quadraticCurveTo(-r * 0.6, r * 0.7 + bite, -r * 1.2, r * 0.55);
      ctx.stroke();
      // Corpo central
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#3b0764';
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r * 0.3, 0, r * 0.75, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Duas cabeças com olhos incandescentes
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(-r * 1.2, -r * 0.55, 4.5, 0, Math.PI * 2); ctx.arc(-r * 1.2, r * 0.55, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Lula Cósmica Bydo (tentáculos ondulantes + manto bioluminescente)
    if (e.type === 'dread_squid') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 24;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.6;
      for (const ty of [-12, -4, 4, 12]) {
        ctx.beginPath();
        ctx.moveTo(6, ty);
        ctx.quadraticCurveTo(r * 1.1, ty + Math.sin(time * 9 + ty) * 9, r * 1.9, ty);
        ctx.stroke();
      }
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#831843';
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, 0); ctx.lineTo(r * 0.4, -r * 0.85); ctx.lineTo(r * 0.7, 0); ctx.lineTo(r * 0.4, r * 0.85);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(-4, -5, 3.2, 0, Math.PI * 2); ctx.arc(-4, 5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Serafim do Vazio (Era 2+ — asas cristalinas ciano gigantes)
    if (e.type === 'void_seraph') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 26;
      const flap = Math.sin(time * 7) * 6;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#0c4a6e';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.3, 0);
      ctx.lineTo(0, -r * 1.45 - flap);
      ctx.lineTo(r * 0.9, -r * 0.4);
      ctx.lineTo(r * 0.5, 0);
      ctx.lineTo(r * 0.9, r * 0.4);
      ctx.lineTo(0, r * 1.45 + flap);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(-3, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Fera Carmesim (Era 2+ — predador encouraçado com chifres frontais)
    if (e.type === 'crimson_leviathan') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 26;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#7f1d1d';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.35, -r * 0.45);
      ctx.lineTo(-r * 0.5, -r * 0.15);
      ctx.lineTo(-r * 1.35, r * 0.45);
      ctx.lineTo(r * 0.3, r * 0.95);
      ctx.lineTo(r * 1.15, 0);
      ctx.lineTo(r * 0.3, -r * 0.95);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(-2, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Prisma Ômega Multidimensional (Era 3+ — hipercristal giratório)
    if (e.type === 'omega_prism') {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(time * 2.5);
      const r = e.r || 28;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#3b0764';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const rr = k % 2 === 0 ? r * 1.18 : r * 0.65;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Sanguessuga Espacial Bydo (verme orgânico pulsante com brânquias bioluminescentes!)
    if (e.type === 'bio_leech') {
      ctx.save();
      const r = e.r || 19;
      for (let s = 4; s >= 0; s--) {
        const sx = e.x + s * 11;
        const sy = e.y + Math.sin(time * 9 + s * 0.8) * 6;
        const sr = r * (0.9 - s * 0.12);
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : (s % 2 === 0 ? '#881337' : '#be123c');
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr * 1.1, sr * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, sr * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Colmeia Viva de Esporos (saco alienígena respirando com veias brilhantes!)
    if (e.type === 'spore_hive') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const breath = 1 + Math.sin(time * 5.2) * 0.1;
      const r = (e.r || 26) * breath;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#365314';
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.05, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Poros pulsantes liberando esporos
      for (const [px, py] of [[-9, -6], [6, -9], [-5, 8], [9, 5]]) {
        ctx.fillStyle = '#a3e635';
        ctx.beginPath();
        ctx.arc(px, py, 3.6 + Math.sin(time * 8 + px) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Louva-a-Deus Xeno (predador quitinoso com foices articuladas!)
    if (e.type === 'xeno_mantis') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 22;
      const slash = Math.sin(time * 9) * 5;
      // Foices frontais articuladas
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-4, side * 6);
        ctx.lineTo(-r * 1.25, side * (r * 0.85 + slash));
        ctx.lineTo(-r * 1.45, side * (r * 0.25));
        ctx.stroke();
      }
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#065f46';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, 0); ctx.lineTo(r * 0.2, -r * 0.72); ctx.lineTo(r * 1.15, 0); ctx.lineTo(r * 0.2, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-8, -4, 3, 0, Math.PI * 2);
      ctx.arc(-8, 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Olho Abissal Bydo (olho vivo flutuante com nervos que RASTREIA a sua nave!)
    if (e.type === 'abyss_eye') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 24;
      // Tentáculos nervosos traseiros ondulando
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.4;
      for (const ty of [-12, -4, 4, 12]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.5, ty);
        ctx.quadraticCurveTo(r * 1.2, ty + Math.sin(time * 7 + ty) * 9, r * 1.85, ty);
        ctx.stroke();
      }
      // Globo ocular orgânico
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#f8fafc';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Íris e pupila rastreando o jogador!
      const eyeAng = player ? Math.atan2(player.y - e.y, player.x - e.x) : Math.PI;
      const ix = Math.cos(eyeAng) * 7;
      const iy = Math.sin(eyeAng) * 7;
      ctx.fillStyle = '#9333ea';
      ctx.beginPath(); ctx.arc(ix, iy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#090214';
      ctx.beginPath(); ctx.arc(ix + Math.cos(eyeAng) * 2, iy + Math.sin(eyeAng) * 2, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ix - 2, iy - 2, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Arraia Furtiva (Stealth Manta — asas varridas ciano)
    if (e.type === 'stealth_manta') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 22;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#0f172a';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, 0);
      ctx.lineTo(r * 0.35, -r * 1.25);
      ctx.lineTo(r * 0.95, -r * 0.25);
      ctx.lineTo(r * 0.5, 0);
      ctx.lineTo(r * 0.95, r * 0.25);
      ctx.lineTo(r * 0.35, r * 1.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-3, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Disco Giratório Blade (Orbital Spinner — lâminas giratórias douradas)
    if (e.type === 'orbital_spinner') {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(time * 7);
      const r = e.r || 21;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#334155';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const rr = k % 2 === 0 ? r * 1.15 : r * 0.5;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Medusa Bio-Espacial (Plasma Jelly — cúpula pulsante + tentáculos!)
    if (e.type === 'plasma_jelly') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 22;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.2;
      for (const ty of [-10, -3, 4, 11]) {
        ctx.beginPath();
        ctx.moveTo(4, ty);
        ctx.quadraticCurveTo(r * 0.85, ty + Math.sin(time * 8 + ty) * 7, r * 1.4, ty);
        ctx.stroke();
      }
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : 'rgba(190, 24, 93, 0.78)';
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, Math.PI * 0.5, Math.PI * 1.5);
      ctx.lineTo(6, -r * 0.7);
      ctx.lineTo(6, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-5, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Meteoro Espacial Flamejante (evento Chuva de Meteoros)
    if (e.type === 'meteor') {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(time * 3.5);
      const r = e.r || 16;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(r * 0.5, -r * 0.7);
      ctx.lineTo(r * 2.1, 0);
      ctx.lineTo(r * 0.5, r * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#57534e';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = r * (k % 2 === 0 ? 1.0 : 0.76);
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Invasor Espacial Secreto (Caçador X-09 Dourado com barra de fuga!)
    if (e.type === 'invader') {
      ctx.save();
      ctx.translate(e.x, e.y);
      const r = e.r || 26;
      // Aura dourada pulsante
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6 + Math.sin(time * 12) * 3, 0, Math.PI * 2);
      ctx.stroke();
      // Nave stealth dourada/violeta
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#1e1b4b';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, 0);
      ctx.lineTo(r * 0.25, -r * 0.95);
      ctx.lineTo(r * 0.95, -r * 0.45);
      ctx.lineTo(r * 0.55, 0);
      ctx.lineTo(r * 0.95, r * 0.45);
      ctx.lineTo(r * 0.25, r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Núcleo brilhante
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-4, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Barra de Vida + Tempo restante antes da fuga
      const bw = 58;
      const hpPct = Math.max(0, Math.min(1, e.hp / (e.maxHp || 1)));
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || 26) - 16, bw, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || 26) - 16, bw * hpPct, 5);
      if (e.escapeTimer > 0) {
        const escPct = Math.max(0, Math.min(1, e.escapeTimer / (e.maxEscape || 18)));
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(e.x - bw / 2, e.y - (e.r || 26) - 9, bw * escPct, 3);
      }
      return;
    }

    // Subchefe (Mid-Boss) com casco reforçado e barra de vida flutuante
    if (e.type === 'subboss') {
      // 9 Mega Chefões HD Transparentes (4 clássicos + 5 Chefões de Era: Dragão, Cérebro, Estação-Morte, Imperador, Kraken!)
    const Spr = window.RTypeSprites;
    if (Spr) {
      const BOSS_POOL = [
        'boss_dreadnought', 'boss_titan', 'boss_queen', 'boss_sentinel',
        'boss_dragon', 'boss_brain', 'boss_deathstar', 'boss_emperor', 'boss_kraken'
      ];
      const stNum = boss.stageNum || 1;
      let bossKey;
      if (stNum % 40 === 0) bossKey = 'boss_emperor';
      else if (stNum % 30 === 0) bossKey = 'boss_deathstar';
      else if (stNum % 20 === 0) bossKey = 'boss_brain';
      else if (stNum % 10 === 0) bossKey = 'boss_dragon';
      else if (stNum % 5 === 0) bossKey = 'boss_kraken';
      else bossKey = BOSS_POOL[(stNum - 1) % BOSS_POOL.length];
      const breath = 1 + Math.sin(time * 3.4) * 0.035;
      const bSize = Math.max(176, (boss.r || boss.radius || 64) * 3.0) * breath;
      drawBossOrganicLayer(ctx, boss, time, player, false);
      if (Spr.draw(ctx, bossKey, boss.x, boss.y, bSize, 0, 0, 1)) {
        if (boss.hitFlash > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, (boss.r || boss.radius || 60) * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawBossParts(ctx, boss, time);
        return;
      }
    }
    if (render3D && window.RTypeEnemies3D) {
        window.RTypeEnemies3D.drawBoss3D(ctx, {
          x: e.x, y: e.y, r: e.r || 36, hp: e.hp, maxHp: e.maxHp || e.hp,
          color: e.color || '#f97316', accent: '#fde047', hitFlash: e.hitFlash
        }, time);
      } else {
        ctx.save();
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ea580c';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r || 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Mini barra de vida sobre o Subchefe
      const bw = 68;
      const pct = Math.max(0, Math.min(1, e.hp / (e.maxHp || 1)));
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || 36) - 14, bw, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(e.x - bw / 2, e.y - (e.r || 36) - 14, bw * pct, 6);
      return;
    }

    // Escudo frontal blindado no inimigo 'shielded'
    if (e.type === 'shielded') {
      ctx.save();
      ctx.strokeStyle = '#38f2ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x - 4, e.y, (e.r || 20) + 5, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }

    if (render3D && window.RTypeEnemies3D) {
      window.RTypeEnemies3D.drawEnemy3D(ctx, e, time);
      return;
    }
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === 'scout') {
      // Caça Bydo biomecânico com asas e olho luminoso
      const g = ctx.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, '#7dd3fc');
      g.addColorStop(0.5, '#0369a1');
      g.addColorStop(1, '#082f49');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-4, -14);
      ctx.lineTo(14, -9);
      ctx.lineTo(18, 0);
      ctx.lineTo(14, 9);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Olho/núcleo vermelho
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(-6, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'heavy') {
      // Cruzador blindado Bydo com canhões duplos
      const g = ctx.createLinearGradient(0, -20, 0, 20);
      g.addColorStop(0, '#fdba74');
      g.addColorStop(0.5, '#c2410c');
      g.addColorStop(1, '#431407');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(-14, -20);
      ctx.lineTo(18, -17);
      ctx.lineTo(26, -6);
      ctx.lineTo(26, 6);
      ctx.lineTo(18, 17);
      ctx.lineTo(-14, 20);
      ctx.lineTo(-26, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Canhões frontais
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-30, -10, 8, 5);
      ctx.fillRect(-30, 5, 8, 5);

      // Núcleo pulsante
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-2, 0, 6 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'turret') {
      // Torre giratória que mira no jogador
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const aim = Math.atan2(player.y - e.y, player.x - e.x);
      ctx.rotate(aim);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(4, -3.5, 16, 7);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'carrier') {
      // POW Armor clássico (porta-cristal de power-up)
      ctx.fillStyle = '#713f12';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-18, -13, 36, 26, 6);
      ctx.fill();
      ctx.stroke();

      // Cristal piscante central
      ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? '#fef08a' : '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cápsula Bio-Bydo rápida com tentáculos
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2;
      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(8, t * 6);
        ctx.quadraticCurveTo(18, t * 10 + Math.sin(time * 12 + t) * 5, 26, t * 8);
        ctx.stroke();
      }

      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
      g.addColorStop(0, '#fecdd3');
      g.addColorStop(0.5, '#e11d48');
      g.addColorStop(1, '#4c0519');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBossParts(ctx, boss, time) {
    if (!boss.parts || boss.parts.length === 0) return;
    for (const part of boss.parts) {
      if (!part.alive) continue;
      const px = boss.x + part.ox;
      const py = boss.y + part.oy;
      ctx.save();
      // Haste metálica ligando o módulo ao núcleo do chefe
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Torre lateral destrutível
      ctx.fillStyle = part.hitFlash > 0 ? '#ffffff' : '#1e293b';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, part.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cano canhão apontando para esquerda
      ctx.fillStyle = '#f97316';
      ctx.fillRect(px - part.r - 8, py - 4, 12, 8);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(px, py, 5 + Math.sin(time * 10) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Mini barra de vida da parte destrutível
      const bw = 36;
      const pct = Math.max(0, Math.min(1, part.hp / Math.max(1, part.maxHp)));
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(px - bw / 2, py - part.r - 9, bw, 4);
      ctx.fillStyle = pct < 0.35 ? '#ff3b6b' : '#fde047';
      ctx.fillRect(px - bw / 2, py - part.r - 9, bw * pct, 4);
      ctx.restore();
    }
  }

  function drawBossOrganicLayer(ctx, boss, time, player, eyeOnly = false) {
    const r = boss.r || boss.radius || 58;
    const heartbeat = 1 + Math.pow(Math.sin(time * 4.2), 4) * 0.14;
    ctx.save();
    ctx.translate(boss.x, boss.y);

    if (!eyeOnly) {
      // 6 Tentáculos orgânicos articulados com ventosas bioluminescentes ondulando vivos!
      for (let t = 0; t < 6; t++) {
        const side = t < 3 ? -1 : 1;
        const idx = t % 3;
        const baseAngle = side * (0.45 + idx * 0.42);
        const wave = Math.sin(time * 3.8 + t * 1.1) * 18;
        const x1 = Math.cos(baseAngle) * r * 0.72;
        const y1 = Math.sin(baseAngle) * r * 0.72;
        const cx = x1 - 32 + wave * 0.5;
        const cy = y1 + side * (26 + idx * 14) + wave;
        const x2 = x1 - 68;
        const y2 = y1 + side * (44 + idx * 16) + Math.cos(time * 4.5 + t) * 14;

        ctx.strokeStyle = '#701a75';
        ctx.lineWidth = 7 - idx;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();

        ctx.strokeStyle = boss.color || '#f43f5e';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Nodo bioluminescente na ponta do tentáculo
        ctx.fillStyle = boss.accent || '#fde047';
        ctx.beginPath();
        ctx.arc(x2, y2, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Membrana orgânica pulsante ao redor do núcleo + veias arteriais sobre o chassi 3D
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-6, 0, r * 0.42 * heartbeat, r * 0.52 * heartbeat, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Olho alienígena vivo central que acompanha a nave do jogador em tempo real!
    const eyeAng = player ? Math.atan2(player.y - boss.y, player.x - boss.x) : Math.PI;
    const ex = -12;
    const ey = 0;
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 16 * heartbeat, 12 * heartbeat, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const px = ex + Math.cos(eyeAng) * 5.5;
    const py = ey + Math.sin(eyeAng) * 4.2;
    ctx.fillStyle = boss.color || '#e11d48';
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090214';
    ctx.beginPath();
    ctx.arc(px + Math.cos(eyeAng) * 1.6, py + Math.sin(eyeAng) * 1.2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 2, py - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBoss(ctx, boss, time, render3D = false, player = null) {
    // Aura incandescente de Fúria Progressiva do Chefão conforme se aproxima da morte!
    if (boss.maxHp && boss.hp < boss.maxHp * 0.6) {
      const rage = 1 - Math.max(0, boss.hp / boss.maxHp);
      ctx.save();
      ctx.strokeStyle = rage > 0.75 ? '#ff3b6b' : '#f97316';
      ctx.globalAlpha = 0.32 + Math.sin(time * (8 + rage * 16)) * 0.25;
      ctx.lineWidth = 3 + rage * 4;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, (boss.r || boss.radius || 56) + 12 + rage * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 9 Mega Chefões HD Transparentes (4 clássicos + 5 Chefões de Era: Dragão, Cérebro, Estação-Morte, Imperador, Kraken!)
    const Spr = window.RTypeSprites;
    if (Spr) {
      const BOSS_POOL = [
        'boss_dreadnought', 'boss_titan', 'boss_queen', 'boss_sentinel',
        'boss_dragon', 'boss_brain', 'boss_deathstar', 'boss_emperor', 'boss_kraken'
      ];
      const stNum = boss.stageNum || 1;
      let bossKey;
      if (stNum % 40 === 0) bossKey = 'boss_emperor';
      else if (stNum % 30 === 0) bossKey = 'boss_deathstar';
      else if (stNum % 20 === 0) bossKey = 'boss_brain';
      else if (stNum % 10 === 0) bossKey = 'boss_dragon';
      else if (stNum % 5 === 0) bossKey = 'boss_kraken';
      else bossKey = BOSS_POOL[(stNum - 1) % BOSS_POOL.length];
      const breath = 1 + Math.sin(time * 3.4) * 0.035;
      const bSize = Math.max(176, (boss.r || boss.radius || 64) * 3.0) * breath;
      drawBossOrganicLayer(ctx, boss, time, player, false);
      if (Spr.draw(ctx, bossKey, boss.x, boss.y, bSize, 0, 0, 1)) {
        if (boss.hitFlash > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.beginPath();
          ctx.arc(boss.x, boss.y, (boss.r || boss.radius || 60) * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        drawBossParts(ctx, boss, time);
        return;
      }
    }
    if (render3D && window.RTypeEnemies3D) {
      drawBossOrganicLayer(ctx, boss, time, player, false);
      window.RTypeEnemies3D.drawBoss3D(ctx, boss, time);
      drawBossOrganicLayer(ctx, boss, time, player, true);
      drawBossParts(ctx, boss, time);
      return;
    }
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Tentáculos / asas mecânicas articuladas
    ctx.strokeStyle = boss.color;
    ctx.lineWidth = 6;
    for (const dir of [-1, 1]) {
      const sway = Math.sin(time * 3.2) * 14 * dir;
      ctx.beginPath();
      ctx.moveTo(10, dir * 34);
      ctx.quadraticCurveTo(-24, dir * 68 + sway, -58, dir * 48 + sway);
      ctx.stroke();

      // Garra luminosa na ponta
      ctx.fillStyle = boss.accent;
      ctx.beginPath();
      ctx.arc(-58, dir * 48 + sway, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Casco principal colossal com gradiente metálico/orgânico
    const hullGrad = ctx.createLinearGradient(-56, -54, 56, 54);
    hullGrad.addColorStop(0, boss.hitFlash > 0 ? '#ffffff' : '#334155');
    hullGrad.addColorStop(0.45, boss.hitFlash > 0 ? '#fef08a' : '#1e1033');
    hullGrad.addColorStop(1, '#090612');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = boss.color;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-62, 0);
    ctx.lineTo(-38, -48);
    ctx.lineTo(36, -58);
    ctx.lineTo(64, -22);
    ctx.lineTo(64, 22);
    ctx.lineTo(36, 58);
    ctx.lineTo(-38, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Placas de armadura interna
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.lineTo(34, -34);
    ctx.moveTo(-26, 34);
    ctx.lineTo(34, 34);
    ctx.stroke();

    // Anel rotativo em volta do núcleo vulnerável
    ctx.save();
    ctx.translate(-18, 0);
    ctx.rotate(time * 2.5);
    ctx.strokeStyle = boss.accent;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Núcleo pulsante vulnerável
    const coreR = 16 + Math.sin(time * 7) * 2.8;
    const coreGrad = ctx.createRadialGradient(-20, -3, 2, -18, 0, coreR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.45, boss.accent);
    coreGrad.addColorStop(1, boss.color);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(-18, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBullet(ctx, b, time) {
    // ZERO shadowBlur e ZERO gradientes por bala -> +400% FPS em celular e PC sem GPU dedicada!
    if (b.pierce && b.w >= 40) {
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(b.x - b.w / 2 - 2, b.y - b.h / 2 - 3, b.w + 4, b.h + 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      ctx.fillStyle = b.core || '#ffffff';
      ctx.fillRect(b.x - b.w / 2 + 4, b.y - b.h / 4, Math.max(4, b.w - 8), Math.max(2, b.h / 2));
      ctx.restore();
    } else {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      ctx.fillStyle = b.core || '#ffffff';
      ctx.fillRect(b.x - b.w / 2 + 2, b.y - b.h / 4, Math.max(3, b.w - 4), Math.max(2, b.h / 2));
    }
  }

  function drawPowerup(ctx, p) {
    const Spr = window.RTypeSprites;
    if (Spr) {
      const puMap = {
        red: 'pu_red', blue: 'pu_blue', yellow: 'pu_yellow',
        missile: 'pu_yellow', speed: 'pu_speed', armor: 'pu_shield',
        bit: 'pu_bit', evo: 'pu_atom', life: 'pu_life'
      };
      const py = p.y + Math.sin(p.phase) * 4.5;
      if (Spr.draw(ctx, puMap[p.type] || 'pu_yellow', p.x, py, 36, 36, 0, 1)) {
        return;
      }
    }
    const cols = {
      red: '#f43f5e', blue: '#38bdf8', yellow: '#facc15',
      missile: '#fb923c', speed: '#34d399', armor: '#fde047',
      bit: '#38f2ff', evo: '#a3e635'
    };
    const labels = {
      red: 'R', blue: 'B', yellow: 'Y',
      missile: 'M', speed: 'S', armor: 'A',
      bit: '◎', evo: '✦'
    };
    const col = cols[p.type] || '#ffffff';
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.phase) * 4.5);

    ctx.fillStyle = col;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Cápsula hexagonal 16-bit
    ctx.fillStyle = '#091124';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * 14;
      const py = Math.sin(a) * 14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[p.type], 0, 1);
    ctx.restore();
  }

  function drawObstacles(ctx, obstacles, st, time) {
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      // Frustum Culling: pula obstáculos fora da tela visível para manter 60 FPS constantes
      if (ob.x + (ob.w || 60) < -70 || ob.x > W + 70) continue;
      ctx.save();

      // Túnel Metálico Orbital Pressurizado & Ilha de Labirinto (10 Muros HD por Bioma!)
      if (ob.kind === 'tech_tunnel' || ob.kind === 'labyrinth_wall') {
        const isIsland = ob.kind === 'labyrinth_wall';
        const wIdx = (((st && st.num) || 1) - 1) % 10 + 1;
        const wallImg = window.RTypeSprites ? (window.RTypeSprites.get(`wall_${wIdx}`) || window.RTypeSprites.get('tile_metal_wall')) : null;
        if (wallImg) {
          ctx.drawImage(wallImg, ob.x, ob.y, ob.w, ob.h);
        } else {
          ctx.fillStyle = isIsland ? '#1e293b' : '#172033';
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
        }
        ctx.strokeStyle = isIsland ? '#facc15' : (st.wallAccent || '#38bdf8');
        ctx.lineWidth = 2;
        ctx.strokeRect(ob.x + 1, ob.y + 1, ob.w - 2, ob.h - 2);
        const glowEdge = ob.fromTop ? ob.y + ob.h - 5 : ob.y + 2;
        ctx.fillStyle = isIsland ? '#f97316' : (st.wallAccent || '#38bdf8');
        ctx.fillRect(ob.x + 4, glowEdge, ob.w - 8, 3);
        ctx.restore();
        continue;
      }

      // Asteroide / Rocha Espacial Sólida (10 Pedras HD Transparentes por Bioma!)
      if (ob.kind === 'asteroid') {
        const cx = ob.x + ob.w * 0.5;
        const cy = ob.y + ob.h * 0.5;
        const Spr = window.RTypeSprites;
        const rIdx = ((((st && st.num) || 1) + i) % 10) + 1;
        if (Spr && (Spr.draw(ctx, `rock_${rIdx}`, cx, cy, ob.w * 1.18, ob.h * 1.18, time * 0.55 + i, 1) || Spr.draw(ctx, 'ob_asteroid', cx, cy, ob.w * 1.15, ob.h * 1.15, time * 0.6 + i, 1))) {
          ctx.restore();
          continue;
        }
        const r = ob.w * 0.48;
        ctx.translate(cx, cy);
        ctx.rotate(time * 0.6 + i);
        ctx.fillStyle = ob.hitFlash > 0 ? '#ffffff' : '#57534e';
        ctx.strokeStyle = '#a8a29e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          const rr = r * (k % 2 === 0 ? 1.02 : 0.8);
          if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crateras
        ctx.fillStyle = '#292524';
        ctx.beginPath(); ctx.arc(-r * 0.28, -r * 0.18, r * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(r * 0.24, r * 0.22, r * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        continue;
      }

      // Cavernas Rochosas Compridas Realistas (zero createLinearGradient por módulo!)
      if (ob.kind === 'cave') {
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        if (ob.fromTop) {
          ctx.moveTo(ob.x, ob.y);
          ctx.lineTo(ob.x + ob.w, ob.y);
          ctx.lineTo(ob.x + ob.w, ob.y + ob.h - 6);
          ctx.lineTo(ob.x + ob.w * 0.72, ob.y + ob.h + 5);
          ctx.lineTo(ob.x + ob.w * 0.48, ob.y + ob.h - 4);
          ctx.lineTo(ob.x + ob.w * 0.22, ob.y + ob.h + 6);
          ctx.lineTo(ob.x, ob.y + ob.h - 5);
        } else {
          ctx.moveTo(ob.x, ob.y + ob.h);
          ctx.lineTo(ob.x + ob.w, ob.y + ob.h);
          ctx.lineTo(ob.x + ob.w, ob.y + 6);
          ctx.lineTo(ob.x + ob.w * 0.74, ob.y - 6);
          ctx.lineTo(ob.x + ob.w * 0.46, ob.y + 4);
          ctx.lineTo(ob.x + ob.w * 0.2, ob.y - 5);
          ctx.lineTo(ob.x, ob.y + 5);
        }
        ctx.closePath();
        ctx.fill();

        // Borda mineral iluminada + veios cristalinos
        ctx.strokeStyle = st.wallAccent || '#38bdf8';
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.globalAlpha = 0.28;
        ctx.fillStyle = '#0c0a09';
        ctx.fillRect(ob.x + 8, ob.y + ob.h * 0.35, ob.w - 16, 4);
        ctx.fillRect(ob.x + 12, ob.y + ob.h * 0.65, ob.w - 24, 3);

        ctx.globalAlpha = 0.55;
        ctx.fillStyle = st.wallAccent || '#fb923c';
        ctx.fillRect(ob.x + ob.w * 0.45, ob.y + ob.h * 0.2, 3, Math.max(8, ob.h * 0.45));
        ctx.restore();
        continue;
      }

      // Serra Circular Orbital (Sprite HD Transparente giratório!)
      if (ob.kind === 'saw_blade') {
        const cx = ob.x + ob.w * 0.5;
        const cy = ob.y + ob.h * 0.5;
        const Spr = window.RTypeSprites;
        if (Spr && Spr.draw(ctx, 'ob_saw', cx, cy, ob.w * 1.18, ob.h * 1.18, time * 9.5, 1)) {
          ctx.restore();
          continue;
        }
        const r = ob.w * 0.5;
        ctx.translate(cx, cy);
        ctx.rotate(time * 10);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let t = 0; t < 16; t++) {
          const a = (t / 16) * Math.PI * 2;
          const rr = t % 2 === 0 ? r * 1.08 : r * 0.74;
          if (t === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      // Mina Espinhosa Orbital Flutuante (Sprite HD Transparente!)
      if (ob.kind === 'spike_mine') {
        const cx = ob.x + ob.w * 0.5;
        const cy = ob.y + ob.h * 0.5;
        const Spr = window.RTypeSprites;
        if (Spr && Spr.draw(ctx, 'ob_mine', cx, cy, ob.w * 1.25, ob.h * 1.25, time * 1.6, 1)) {
          ctx.restore();
          continue;
        }
        const r = ob.w * 0.44;
        ctx.translate(cx, cy);
        ctx.rotate(time * 1.8);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.4;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
          ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
          ctx.stroke();
        }
        ctx.fillStyle = ob.hitFlash > 0 ? '#ffffff' : '#1e293b';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = Math.sin(time * 10) > 0 ? '#ff3b6b' : '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      // Canhão de Laser Fixo (carrega linha de mira amarela -> dispara feixe letal contínuo!)
      if (ob.kind === 'laser_cannon') {
        const cy = ob.fromTop ? ob.y + ob.h : ob.y;
        const cx = ob.x + ob.w * 0.5;
        // Base blindada do canhão
        ctx.fillStyle = ob.hitFlash > 0 ? '#ffffff' : '#334155';
        ctx.strokeStyle = ob.firing ? '#ff3b6b' : '#facc15';
        ctx.lineWidth = 2;
        ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
        ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);

        // Boca do canhão
        ctx.fillStyle = ob.firing ? '#ff3b6b' : ob.charging ? '#fde047' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();

        const beamLen = ob.beamLen || 420;
        const dirY = ob.fromTop ? 1 : -1;
        if (ob.firing) {
          ctx.fillStyle = 'rgba(255, 59, 107, 0.45)';
          ctx.fillRect(cx - 11, ob.fromTop ? cy : cy - beamLen, 22, beamLen);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 3.5, ob.fromTop ? cy : cy - beamLen, 7, beamLen);
        } else if (ob.charging) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + dirY * beamLen);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      // Portas Blindadas que Abrem e Fecham (10 Portas HD por Bioma com semáforo de abertura!)
      if (ob.kind === 'blast_door') {
        const doorCol = ob.openRatio > 0.55 ? '#34d399' : ob.openRatio > 0.2 ? '#facc15' : '#ff3b6b';
        const dIdx = (((st && st.num) || 1) - 1) % 10 + 1;
        const doorImg = window.RTypeSprites ? window.RTypeSprites.get(`door_${dIdx}`) : null;
        if (doorImg) {
          ctx.drawImage(doorImg, ob.x, ob.y, ob.w, ob.h);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
        }
        ctx.strokeStyle = doorCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(ob.x + 1, ob.y + 1, ob.w - 2, ob.h - 2);
        ctx.fillStyle = doorCol;
        const edgeY = ob.fromTop ? ob.y + ob.h - 7 : ob.y + 2;
        ctx.fillRect(ob.x + 4, edgeY, ob.w - 8, 5);
        ctx.restore();
        continue;
      }

      // Barreira Laser Pulsante (avisa -> dispara -> desliga em ciclos!)
      if (ob.kind === 'laser_gate') {
        const active = ob.laserOn;
        const warn = ob.laserWarn;
        // Emissores no teto e chão
        ctx.fillStyle = '#475569';
        ctx.fillRect(ob.x, ob.y, ob.w, 14);
        ctx.fillRect(ob.x, ob.y + ob.h - 14, ob.w, 14);
        ctx.fillStyle = active ? '#ff3b6b' : warn ? '#facc15' : '#38bdf8';
        ctx.fillRect(ob.x + 6, ob.y + 10, ob.w - 12, 4);
        ctx.fillRect(ob.x + 6, ob.y + ob.h - 14, ob.w - 12, 4);

        if (active) {
          ctx.fillStyle = 'rgba(255, 59, 107, 0.42)';
          ctx.fillRect(ob.x + 4, ob.y + 14, ob.w - 8, ob.h - 28);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ob.x + ob.w * 0.5 - 2, ob.y + 14, 4, ob.h - 28);
        } else if (warn) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(ob.x + ob.w * 0.5, ob.y + 14);
          ctx.lineTo(ob.x + ob.w * 0.5, ob.y + ob.h - 14);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      // Colunas e Pistões HD (10 Colunas temáticas por Bioma!)
      const cIdx = (((st && st.num) || 1) - 1) % 10 + 1;
      const colImg = window.RTypeSprites ? window.RTypeSprites.get(`col_${cIdx}`) : null;
      if (colImg && !ob.hitFlash) {
        ctx.drawImage(colImg, ob.x, ob.y, ob.w, ob.h);
        ctx.strokeStyle = ob.destructible ? '#facc15' : ob.kind === 'piston' ? '#fb923c' : (st.wallAccent || '#38bdf8');
        ctx.lineWidth = 1.6;
        ctx.strokeRect(ob.x + 1, ob.y + 1, ob.w - 2, ob.h - 2);
        ctx.restore();
        continue;
      }

      ctx.fillStyle = ob.destructible ? (ob.hitFlash > 0 ? '#ffffff' : '#92400e') : ob.kind === 'piston' ? '#334155' : (st.wallColor || '#1e293b');
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);

      // Borda metálica iluminada
      ctx.strokeStyle = ob.destructible ? '#facc15' : ob.kind === 'piston' ? '#fb923c' : (st.wallAccent || '#38bdf8');
      ctx.lineWidth = 2;
      ctx.strokeRect(ob.x + 1, ob.y + 1, ob.w - 2, ob.h - 2);

      // Reflexo especular superior
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(ob.x + 2, ob.y + 2, ob.w - 4, 4);

      // Faixas de alerta estilo arcade R-Type nas extremidades
      ctx.fillStyle = ob.destructible ? '#fde047' : ob.kind === 'piston' ? '#ef4444' : '#f59e0b';
      const stripeY = ob.fromTop ? ob.y + ob.h - 9 : ob.y + 3;
      for (let sx = ob.x + 6; sx < ob.x + ob.w - 8; sx += 14) {
        ctx.fillRect(sx, stripeY, 7, 5);
      }

      // Luz de energia pulsante no centro do pilar
      const pulse = 0.45 + Math.sin(time * 5 + i) * 0.35;
      ctx.fillStyle = ob.destructible ? `rgba(250, 204, 21, ${pulse.toFixed(2)})` : `${st.wallAccent}88`;
      ctx.fillRect(ob.x + ob.w * 0.5 - 3, ob.y + 14, 6, Math.max(8, ob.h - 28));
      ctx.restore();
    }
  }

  // Camada de Atmosfera Escura com Farol Volumétrico da Nave (super leve em iGPU!)
  function drawDarknessOverlay(ctx, player, dayFactor) {
    if (dayFactor >= 0.42) return;
    const darkAlpha = Math.min(0.46, ((0.42 - dayFactor) / 0.42) * 0.46);
    ctx.save();
    ctx.fillStyle = `rgba(2, 5, 16, ${darkAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);

    // Feixe de farol leve da nave iluminando a frente da caverna escura (zero createLinearGradient por frame!)
    ctx.fillStyle = `rgba(186, 230, 253, ${(darkAlpha * 0.28).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(player.x + 20, player.y - 8);
    ctx.lineTo(player.x + 390, player.y - 110);
    ctx.lineTo(player.x + 390, player.y + 110);
    ctx.lineTo(player.x + 20, player.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Camada de Caverna em Primeiro Plano Otimizada (desenha APENAS faixas superior e inferior -> -65% overdraw!)
  function drawForegroundCave(ctx, st, scrollX) {
    if (!window.RTypeSprites || !window.RTypeSprites.getFg) return;
    const stNum = (st && st.num) || 1;
    if (!(st && st.hasCeiling) && stNum % 2 !== 0) return;
    const fgImg = window.RTypeSprites.getFg(stNum - 1);
    if (!fgImg) return;
    const off = Math.floor((scrollX * 1.18) % W);
    const iw = fgImg.naturalWidth;
    const ih = fgImg.naturalHeight;
    const topSrcH = Math.floor(ih * 0.28);
    const botSrcY = Math.floor(ih * 0.72);
    const botSrcH = ih - botSrcY;
    const topDstH = Math.floor(H * 0.28);
    const botDstY = Math.floor(H * 0.72);
    const botDstH = H - botDstY;
    // Fast-path opaco (globalAlpha = 1) e pulando os 44% centrais transparentes!
    ctx.drawImage(fgImg, 0, 0, iw, topSrcH, -off, 0, W, topDstH);
    ctx.drawImage(fgImg, 0, 0, iw, topSrcH, W - off, 0, W, topDstH);
    ctx.drawImage(fgImg, 0, botSrcY, iw, botSrcH, -off, botDstY, W, botDstH);
    ctx.drawImage(fgImg, 0, botSrcY, iw, botSrcH, W - off, botDstY, W, botDstH);
  }

  return {
    drawBackground,
    drawDarknessOverlay,
    drawForegroundCave,
    drawObstacles,
    drawPlayerR90,
    drawForcePod,
    drawEnemy,
    drawBoss,
    drawBullet,
    drawPowerup
  };
})();
