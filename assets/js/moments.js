/* Studio-Lit Real-Time 3D WebGL Ambient Desk Objects (Three.js r128)
   1. Bottom-Left ("The Rolls" — Minimalist 3D 35mm Film Canisters & Unrolling Strip):
      - Four custom-labeled 35mm film canisters + stationery props resting on the desk.
      - Ultra-clean typography (zero instructional small text).
      - Clicking a canister stands it upright and pulls a curved, sprocketed 35mm film
        strip out of its velvet slot (wheel / swipe / grab-drag unwinding, warm 3D
        backlight on hover, 35mm lightbox on frame click, smooth rewind).
   2. Bottom-Right (Minimalist Chalk-White 3D Turntable + Infinite Circular Vinyl Ring):
      - Record order randomized on every page load.
      - 3D circular looping carousel above the turntable: front-center record rendered
        at 100% solid full opacity, flanked on both sides by softly faded records curving
        around a continuous bi-directional loop. */
(function () {
  "use strict";

  var rollsDesk = document.querySelector("[data-desk-rolls]");
  var vinylDesk = document.querySelector("[data-desk-vinyl]");
  if (!rollsDesk && !vinylDesk) {
    return;
  }

  var userHasInteracted = false;
  window.addEventListener(
    "pointerdown",
    function () {
      userHasInteracted = true;
    },
    { once: true, passive: true }
  );

  /* ---- 1. Ensure Self-Hosted Three.js r128 is Loaded ---- */
  var ensureThree = function () {
    if (window.THREE) {
      return Promise.resolve(window.THREE);
    }
    return new Promise(function (resolve) {
      var tries = 0;
      var timer = window.setInterval(function () {
        tries += 1;
        if (window.THREE) {
          window.clearInterval(timer);
          resolve(window.THREE);
        } else if (tries === 12) {
          var s1 = document.createElement("script");
          s1.src = "./assets/js/three.min.js";
          s1.onload = function () {
            if (window.THREE) {
              window.clearInterval(timer);
              resolve(window.THREE);
            }
          };
          document.head.appendChild(s1);
        } else if (tries === 28) {
          var s2 = document.createElement("script");
          s2.src = "https://unpkg.com/three@0.128.0/build/three.min.js";
          s2.onload = function () {
            window.clearInterval(timer);
            resolve(window.THREE || null);
          };
          document.head.appendChild(s2);
        } else if (tries > 65) {
          window.clearInterval(timer);
          resolve(window.THREE || null);
        }
      }, 70);
    });
  };

  /* ---- 2. Hover Bridges & Dual-Corner Cursor-Proximity Deepening ---- */
  var mouseNormX = 0;
  var mouseNormY = 0;
  var lastX = -9999;
  var lastY = -9999;
  var rafProx = false;
  var clearRollsHover = null;
  var clearVinylHover = null;

  var attachHoverBridge = function (root, selectors, onLeaveCb) {
    if (!root) {
      return;
    }
    var closeTimer = null;
    var open = function () {
      window.clearTimeout(closeTimer);
      root.classList.add("is-hovered");
    };
    var close = function () {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        if (root.classList.contains("is-strip-dragging") || root.classList.contains("is-ring-dragging")) {
          return;
        }
        root.classList.remove("is-hovered");
        if (onLeaveCb) {
          onLeaveCb();
        }
      }, 280);
    };
    selectors.forEach(function (sel) {
      var el = root.querySelector(sel);
      if (el) {
        el.addEventListener("mouseenter", open);
        el.addEventListener("mouseleave", close);
      }
    });
  };

  attachHoverBridge(rollsDesk, ["[data-rolls-hit]", "[data-rolls-bar]"], function () {
    if (clearRollsHover) {
      clearRollsHover();
    }
  });

  attachHoverBridge(vinylDesk, ["[data-vinyl-wake]", "[data-vinyl-canvas]"], function () {
    if (clearVinylHover) {
      clearVinylHover();
    }
  });

  var updateProximity = function () {
    rafProx = false;
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 800;
    mouseNormX = (lastX / vw) * 2 - 1;
    mouseNormY = (lastY / vh) * 2 - 1;

    if (rollsDesk && !rollsDesk.classList.contains("is-hovered") && !rollsDesk.classList.contains("is-unrolled")) {
      var scL = Math.max(0.4, Math.min(1, vw / 1710));
      var dxL = Math.max(0, lastX - 205 * scL);
      var dyL = Math.max(0, vh - 140 * scL - lastY);
      var tL = Math.max(0, Math.min(1, 1 - Math.hypot(dxL, dyL) / (265 * scL)));
      rollsDesk.style.setProperty("--presence", (0.42 + tL * 0.52).toFixed(3));
    }

    if (vinylDesk && !vinylDesk.classList.contains("is-hovered")) {
      var baseMin = vinylDesk.classList.contains("is-spinning-idle") ? 0.68 : 0.40;
      var scR = Math.max(0.4, Math.min(1, vw / 1710));
      var dxR = Math.max(0, vw - 195 * scR - lastX);
      var dyR = Math.max(0, vh - 140 * scR - lastY);
      var tR = Math.max(0, Math.min(1, 1 - Math.hypot(dxR, dyR) / (265 * scR)));
      vinylDesk.style.setProperty("--presence", (baseMin + tR * (0.94 - baseMin)).toFixed(3));
    }
  };

  window.addEventListener(
    "mousemove",
    function (e) {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafProx) {
        rafProx = true;
        window.requestAnimationFrame(updateProximity);
      }
    },
    { passive: true }
  );

  /* ---- 3. Image & JSONP Loaders (CORS-Safe on Both file:// and https://) ---- */
  var jsonpId = 0;
  var jsonp = function (url) {
    return new Promise(function (resolve) {
      var cb = "__momentsJsonp_" + (++jsonpId) + "_" + Math.floor(Math.random() * 99999);
      var s = document.createElement("script");
      var done = false;
      var t = window.setTimeout(function () {
        if (!done) {
          done = true;
          cleanup();
          resolve(null);
        }
      }, 6500);
      var cleanup = function () {
        window.clearTimeout(t);
        try {
          delete window[cb];
        } catch (err) {
          window[cb] = undefined;
        }
        if (s.parentNode) {
          s.parentNode.removeChild(s);
        }
      };
      window[cb] = function (data) {
        if (!done) {
          done = true;
          cleanup();
          resolve(data);
        }
      };
      s.onerror = function () {
        if (!done) {
          done = true;
          cleanup();
          resolve(null);
        }
      };
      s.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "callback=" + cb;
      document.head.appendChild(s);
    });
  };

  var normalizeLocalSrc = function (src) {
    if (!src) {
      return "";
    }
    if (window.location && window.location.protocol === "file:" && src.charAt(0) === "/") {
      return "." + src;
    }
    return src;
  };

  var resolveStripThumbSrc = function (rawSrc) {
    var map = window.__LOCAL_ROLL_THUMBS__;
    if (map) {
      var key = String(rawSrc || "").replace(/^\./, "");
      if (map[key]) {
        return map[key];
      }
    }
    return normalizeLocalSrc(rawSrc);
  };

  var loadCleanImage = function (src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      var finalSrc = src;
      var isRemoteHttp = /^https?:\/\//i.test(finalSrc);
      if (isRemoteHttp && finalSrc.indexOf("mzstatic.com") !== -1 && finalSrc.indexOf("v=cors") === -1) {
        finalSrc += (finalSrc.indexOf("?") >= 0 ? "&" : "?") + "v=cors2";
      }
      var img = new Image();
      if (isRemoteHttp) {
        img.crossOrigin = "anonymous";
      }
      img.onload = function () {
        if (typeof img.decode === "function") {
          img.decode().then(function () { resolve(img); }, function () { resolve(img); });
        } else { resolve(img); }
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = finalSrc;
    });
  };

  var probeC = document.createElement("canvas"); probeC.width = probeC.height = 2;
  var probeX = probeC.getContext("2d", { willReadFrequently: true });
  var makeSafeStripImage = function (img) {
    var w = (img && (img.naturalWidth || img.width)) || 0;
    var h = (img && (img.naturalHeight || img.height)) || 0;
    if (!w || !h || !probeX) { return null; }
    try {
      probeX.clearRect(0, 0, 2, 2); probeX.drawImage(img, 0, 0, 2, 2);
      var p = probeX.getImageData(0, 0, 2, 2).data;
      return (p[3] || p[7] || p[11] || p[15]) ? img : null;
    } catch (e) { return null; }
  };

  var makeSafePotCoverCanvas = function (img) {
    if (!img || !img.width || !img.height) {
      return null;
    }
    try {
      var c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      var ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 512, 512);
      ctx.getImageData(0, 0, 1, 1);
      return c;
    } catch (e) {
      return null;
    }
  };

  /* ---- 4. Tactile Analog Micro-Foley Synthesis ---- */
  var lastSprocketTickMs = 0;
  var playMicroFoley = function (kind) {
    if (!userHasInteracted) {
      return;
    }
    if (kind === "sprocket") {
      var nowMs = Date.now();
      if (nowMs - lastSprocketTickMs < 55) {
        return;
      }
      lastSprocketTickMs = nowMs;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return;
    }
    try {
      var ctx = new Ctx();
      var sr = ctx.sampleRate;
      if (kind === "sprocket") {
        var lenSp = Math.floor(sr * 0.018);
        var bufSp = ctx.createBuffer(1, lenSp, sr);
        var dSp = bufSp.getChannelData(0);
        for (var s = 0; s < lenSp; s += 1) {
          dSp[s] = (Math.random() * 2 - 1) * Math.exp(-s / (sr * 0.0026)) * 0.07;
        }
        var srcSp = ctx.createBufferSource();
        srcSp.buffer = bufSp;
        var fltSp = ctx.createBiquadFilter();
        fltSp.type = "bandpass";
        fltSp.frequency.value = 3100;
        fltSp.Q.value = 2.6;
        srcSp.connect(fltSp);
        fltSp.connect(ctx.destination);
        srcSp.start();
      } else if (kind === "detent") {
        var lenD = Math.floor(sr * 0.028);
        var bufD = ctx.createBuffer(1, lenD, sr);
        var dD = bufD.getChannelData(0);
        for (var i = 0; i < lenD; i += 1) {
          dD[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.004)) * 0.13;
        }
        var srcD = ctx.createBufferSource();
        srcD.buffer = bufD;
        var fltD = ctx.createBiquadFilter();
        fltD.type = "bandpass";
        fltD.frequency.value = 2400;
        fltD.Q.value = 2.2;
        srcD.connect(fltD);
        fltD.connect(ctx.destination);
        srcD.start();
      } else if (kind === "paper") {
        var lenP = Math.floor(sr * 0.09);
        var bufP = ctx.createBuffer(1, lenP, sr);
        var dP = bufP.getChannelData(0);
        for (var j = 0; j < lenP; j += 1) {
          var u = j / lenP;
          dP[j] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * Math.exp(-u * 1.8) * 0.042;
        }
        var srcP = ctx.createBufferSource();
        srcP.buffer = bufP;
        var fltP = ctx.createBiquadFilter();
        fltP.type = "bandpass";
        fltP.frequency.value = 1850;
        fltP.Q.value = 0.9;
        srcP.connect(fltP);
        fltP.connect(ctx.destination);
        srcP.start();
      } else {
        var lenS = Math.floor(sr * 0.085);
        var bufS = ctx.createBuffer(1, lenS, sr);
        var dS = bufS.getChannelData(0);
        for (var k = 0; k < lenS; k += 1) {
          dS[k] = (Math.random() * 2 - 1) * Math.exp(-k / (sr * 0.014)) * 0.14;
        }
        var srcS = ctx.createBufferSource();
        srcS.buffer = bufS;
        var fltS = ctx.createBiquadFilter();
        fltS.type = "bandpass";
        fltS.frequency.value = 1450;
        srcS.connect(fltS);
        fltS.connect(ctx.destination);
        srcS.start();
      }
      window.setTimeout(function () {
        try {
          ctx.close();
        } catch (e) {}
      }, 190);
    } catch (e) {}
  };

  /* ---- 5. Shared Studio Softbox PMREM Environment ---- */
  var buildStudioEnvironment = function (THREE, renderer) {
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      var envScene = new THREE.Scene();

      var dome = new THREE.Mesh(
        new THREE.SphereGeometry(22, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0xf4f1eb, side: THREE.BackSide })
      );
      envScene.add(dome);

      var sb1 = new THREE.Mesh(
        new THREE.PlaneGeometry(15, 11),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      sb1.position.set(-4.5, 11.5, 6);
      sb1.lookAt(0, 0, 0);
      envScene.add(sb1);

      var sb2 = new THREE.Mesh(
        new THREE.PlaneGeometry(13, 9),
        new THREE.MeshBasicMaterial({ color: 0xeaf1fb, side: THREE.DoubleSide })
      );
      sb2.position.set(8.5, 6.5, 2.5);
      sb2.lookAt(0, 0, 0);
      envScene.add(sb2);

      var floor = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 26),
        new THREE.MeshBasicMaterial({ color: 0xe6dfd3, side: THREE.DoubleSide })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -4;
      envScene.add(floor);

      var rt = pmrem.fromScene(envScene, 0.032);
      pmrem.dispose();
      return rt.texture;
    } catch (e) {
      return null;
    }
  };

  var createSoftRadialGlowTexture = function (THREE, innerRgba, midRgba) {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, innerRgba || "rgba(0,0,0,0.42)");
    g.addColorStop(0.55, midRgba || "rgba(0,0,0,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  };

  var easeOutCubic = function (t) {
    return 1 - Math.pow(1 - t, 3);
  };
  var easeInOutCubic = function (t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  var smoothstep = function (edge0, edge1, x) {
    var t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  /* =========================================================================
     6. Initialize Bottom-Left 3D 35mm Film Canisters & Unrolling Strip
     ========================================================================= */
  var initRolls3D = function (THREE) {
    if (!rollsDesk) {
      return;
    }
    var rStage = rollsDesk.querySelector("[data-rolls-stage]");
    var rHit = rollsDesk.querySelector("[data-rolls-hit]");
    var rCanvas = rollsDesk.querySelector("[data-rolls-canvas]");
    var rCaption = rollsDesk.querySelector("[data-rolls-caption]");
    var rTitle = rollsDesk.querySelector("[data-rolls-title]");
    var rSub = rollsDesk.querySelector("[data-rolls-sub]");
    var rFrameTag = rollsDesk.querySelector("[data-rolls-frametag]");
    var rFrameTagLabel = rollsDesk.querySelector("[data-rolls-frametag-label]");
    var rBar = rollsDesk.querySelector("[data-rolls-bar]");
    var rBackBtn = rollsDesk.querySelector("[data-rolls-back]");
    var rollNodes = Array.prototype.slice.call(rollsDesk.querySelectorAll("[data-roll-item]"));

    var lbRoot = document.querySelector("[data-film-lightbox]");
    var lbImg = lbRoot ? lbRoot.querySelector("[data-film-lb-img]") : null;
    var lbTopMeta = lbRoot ? lbRoot.querySelector("[data-film-lb-topmeta]") : null;
    var lbTitle = lbRoot ? lbRoot.querySelector("[data-film-lb-title]") : null;
    var lbCounter = lbRoot ? lbRoot.querySelector("[data-film-lb-counter]") : null;
    var lbPrev = lbRoot ? lbRoot.querySelector("[data-film-lb-prev]") : null;
    var lbNext = lbRoot ? lbRoot.querySelector("[data-film-lb-next]") : null;
    var lbCloseBtns = lbRoot ? Array.prototype.slice.call(lbRoot.querySelectorAll("[data-film-lb-close]")) : [];

    if (!rStage || !rCanvas || !rHit || !rollNodes.length) {
      return;
    }

    var rw = rStage.clientWidth || 656;
    var rh = rStage.clientHeight || 296;

    var rRenderer = new THREE.WebGLRenderer({ canvas: rCanvas, alpha: true, antialias: true });
    rRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    rRenderer.setSize(rw, rh, false);
    rRenderer.outputEncoding = THREE.sRGBEncoding;
    rRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    rRenderer.toneMappingExposure = 1.06;
    rRenderer.shadowMap.enabled = true;
    rRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var maxGpuTex = (rRenderer.capabilities && rRenderer.capabilities.maxTextureSize) || 4096;
    var safeAtlasCap = Math.min(8192, Math.max(4096, maxGpuTex));

    var rScene = new THREE.Scene();
    rScene.environment = buildStudioEnvironment(THREE, rRenderer);

    var rCamera = new THREE.PerspectiveCamera(30, rw / rh, 0.1, 40);
    var tableCamPos = new THREE.Vector3(-0.35, 3.62, 5.48);
    var tableLookAt = new THREE.Vector3(-0.35, 0.28, 0.04);
    var unrollCamPos = new THREE.Vector3(-0.18, 1.18, 5.72);
    var unrollLookAt = new THREE.Vector3(-0.18, 0.76, 0.04);

    var curCamPos = tableCamPos.clone();
    var curLookAt = tableLookAt.clone();
    rCamera.position.copy(curCamPos);
    rCamera.lookAt(curLookAt);

    rScene.add(new THREE.HemisphereLight(0xffffff, 0xe8e0d4, 0.72));
    var rKeyLight = new THREE.DirectionalLight(0xfffaf2, 0.92);
    rKeyLight.position.set(-4.2, 8.2, 5.4);
    rKeyLight.castShadow = true;
    rKeyLight.shadow.mapSize.width = 1024;
    rKeyLight.shadow.mapSize.height = 1024;
    rKeyLight.shadow.camera.left = -4.6;
    rKeyLight.shadow.camera.right = 4.2;
    rKeyLight.shadow.camera.top = 3.6;
    rKeyLight.shadow.camera.bottom = -2.4;
    rKeyLight.shadow.bias = -0.0005;
    rScene.add(rKeyLight);

    var frameBackLight = new THREE.PointLight(0xffcf96, 0, 2.4, 2);
    frameBackLight.position.set(-1.0, 0.85, -0.15);
    rScene.add(frameBackLight);

    var rollsWorld = new THREE.Group();
    rScene.add(rollsWorld);

    var deskShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 5.0),
      new THREE.ShadowMaterial({ opacity: 0.26 })
    );
    deskShadowPlane.rotation.x = -Math.PI / 2;
    deskShadowPlane.position.set(-0.2, 0.0, 0.0);
    deskShadowPlane.receiveShadow = true;
    rollsWorld.add(deskShadowPlane);

    var canisterPalettes = {
      cream: {
        bg: "#efe9dc",
        titleColor: "#7c2320",
        stripe: "#8e2b27",
        meta: "#5a4b44",
        dxBg: "#17191e",
        dxSilver: "#cfd5df"
      },
      terracotta: {
        bg: "#c84f33",
        titleColor: "#1b1412",
        stripe: "#f2e7d8",
        meta: "#2e1f1a",
        dxBg: "#181617",
        dxSilver: "#d4dae3"
      },
      forest: {
        bg: "#1b2d26",
        titleColor: "#eae2d0",
        stripe: "#bfa87e",
        meta: "#9fb0a6",
        dxBg: "#111815",
        dxSilver: "#cfd6df"
      },
      cobalt: {
        bg: "#182132",
        titleColor: "#eef3fb",
        stripe: "#8cb3ff",
        meta: "#8ea3c2",
        dxBg: "#101521",
        dxSilver: "#d4dceb"
      }
    };

    /* Minimalist Canister Label: Clean Serif Title + Quiet Roll Number + DX Patch */
    var createCanisterLabelTexture = function (rollCfg) {
      var c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      var ctx = c.getContext("2d");
      var pal = canisterPalettes[rollCfg.palette] || canisterPalettes.cream;

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, 1024, 1024);

      ctx.fillStyle = pal.stripe;
      ctx.fillRect(0, 34, 1024, 13);
      ctx.fillRect(0, 977, 1024, 13);
      ctx.fillStyle = "rgba(255,255,255,0.26)";
      ctx.fillRect(0, 51, 1024, 3);
      ctx.fillRect(0, 970, 1024, 3);

      ctx.save();
      ctx.translate(508, 512);
      ctx.rotate(Math.PI / 2);

      ctx.strokeStyle = pal.stripe;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-340, -142);
      ctx.lineTo(340, -142);
      ctx.stroke();
      ctx.globalAlpha = 1;

      /* Clean Italic Serif Title Only */
      ctx.fillStyle = pal.titleColor;
      ctx.font = "italic 400 104px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rollCfg.title, 0, -48);

      /* Quiet Short Roll Index ("ROLL 01") */
      ctx.fillStyle = pal.meta;
      ctx.globalAlpha = 0.72;
      ctx.font = "500 28px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("ROLL " + rollCfg.code, 0, 44);
      ctx.globalAlpha = 1;

      /* Classic DX Conductive Patch Block */
      ctx.fillStyle = pal.dxBg;
      ctx.fillRect(-310, 136, 620, 98);
      ctx.fillStyle = pal.dxSilver;
      ctx.fillRect(-298, 146, 114, 38);
      ctx.fillRect(-108, 146, 88, 38);
      ctx.fillRect(62, 146, 126, 38);
      ctx.fillRect(-196, 190, 124, 34);
      ctx.fillRect(12, 190, 104, 34);
      ctx.restore();

      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    };

    /* Clean 35mm Sprocketed Film Strip Atlas (minimalist rebates — zero clutter) */
    var paintRollStripAtlas = function (roll) {
      var n = Math.max(1, roll.frames.length);
      var idealFramePx = 380;
      var leaderPx = 66;
      var scaleDown = Math.min(1, safeAtlasCap / (n * idealFramePx + leaderPx));
      var framePx = Math.max(200, Math.floor(idealFramePx * scaleDown));
      var leadW = Math.max(36, Math.floor(leaderPx * scaleDown));
      var stripH = Math.max(320, Math.floor(440 * scaleDown));
      var totalW = n * framePx + leadW;

      if (!roll.stripCanvas) {
        roll.stripCanvas = document.createElement("canvas");
      }
      var c = roll.stripCanvas;
      if (c.width !== totalW || c.height !== stripH) {
        c.width = totalW;
        c.height = stripH;
      }
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, totalW, stripH);

      var rCorner = Math.round(stripH * 0.08);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(totalW - rCorner, 0);
      ctx.quadraticCurveTo(totalW, 0, totalW, rCorner);
      ctx.lineTo(totalW, stripH - rCorner);
      ctx.quadraticCurveTo(totalW, stripH, totalW - rCorner, stripH);
      ctx.lineTo(0, stripH);
      ctx.closePath();
      ctx.clip();

      var baseGrad = ctx.createLinearGradient(0, 0, 0, stripH);
      baseGrad.addColorStop(0, "rgba(154, 72, 26, 0.93)");
      baseGrad.addColorStop(0.14, "rgba(176, 86, 33, 0.91)");
      baseGrad.addColorStop(0.86, "rgba(172, 82, 30, 0.91)");
      baseGrad.addColorStop(1, "rgba(138, 62, 22, 0.94)");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, totalW, stripH);

      /* Real Punched-Out Transparent Sprocket Holes */
      var holePitch = framePx / 8;
      var holeW = Math.max(8, holePitch * 0.50);
      var holeH = Math.round(stripH * 0.068);
      var topHoleY = Math.round(stripH * 0.036);
      var botHoleY = stripH - topHoleY - holeH;
      var totalHoles = Math.floor((totalW - 10) / holePitch);

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,1)";
      for (var h = 0; h < totalHoles; h += 1) {
        var hx = Math.round(8 + h * holePitch + (holePitch - holeW) * 0.5);
        var hr = Math.min(4, holeW * 0.24);
        ctx.beginPath();
        ctx.moveTo(hx + hr, topHoleY);
        ctx.lineTo(hx + holeW - hr, topHoleY);
        ctx.quadraticCurveTo(hx + holeW, topHoleY, hx + holeW, topHoleY + hr);
        ctx.lineTo(hx + holeW, topHoleY + holeH - hr);
        ctx.quadraticCurveTo(hx + holeW, topHoleY + holeH, hx + holeW - hr, topHoleY + holeH);
        ctx.lineTo(hx + hr, topHoleY + holeH);
        ctx.quadraticCurveTo(hx, topHoleY + holeH, hx, topHoleY + holeH - hr);
        ctx.lineTo(hx, topHoleY + hr);
        ctx.quadraticCurveTo(hx, topHoleY, hx + hr, topHoleY);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(hx + hr, botHoleY);
        ctx.lineTo(hx + holeW - hr, botHoleY);
        ctx.quadraticCurveTo(hx + holeW, botHoleY, hx + holeW, botHoleY + hr);
        ctx.lineTo(hx + holeW, botHoleY + holeH - hr);
        ctx.quadraticCurveTo(hx + holeW, botHoleY + holeH, hx + holeW - hr, botHoleY + holeH);
        ctx.lineTo(hx + hr, botHoleY + holeH);
        ctx.quadraticCurveTo(hx, botHoleY + holeH, hx, botHoleY + holeH - hr);
        ctx.lineTo(hx, botHoleY + hr);
        ctx.quadraticCurveTo(hx, botHoleY, hx + hr, botHoleY);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      ctx.strokeStyle = "rgba(255, 214, 158, 0.2)";
      ctx.lineWidth = 1;
      for (var h2 = 0; h2 < totalHoles; h2 += 1) {
        var hx2 = Math.round(8 + h2 * holePitch + (holePitch - holeW) * 0.5);
        ctx.strokeRect(hx2, topHoleY, holeW, holeH);
        ctx.strokeRect(hx2, botHoleY, holeW, holeH);
      }

      /* Exposure Windows (generous photo area, tiny minimal frame index on bottom edge only) */
      var padX = Math.round(framePx * 0.048);
      var winY = Math.round(stripH * 0.14);
      var winH = Math.round(stripH * 0.70);
      var winW = framePx - padX * 2;
      var rebateFontPx = Math.max(9, Math.round(stripH * 0.027));

      for (var slotK = 0; slotK < n; slotK += 1) {
        var frameIdx = n - 1 - slotK;
        var humanNum = frameIdx + 1;
        var numPad = humanNum < 10 ? "0" + humanNum : String(humanNum);
        var sx = slotK * framePx;
        var wx = sx + padX;

        ctx.fillStyle = "rgba(24, 12, 6, 0.88)";
        ctx.fillRect(wx - 3, winY - 3, winW + 6, winH + 6);

        var img = roll.images[frameIdx];
        var drewPhoto = false;
        if (img && img.width > 0 && img.height > 0) {
          try {
            var imgAspect = img.width / img.height;
            var winAspect = winW / winH;
            var cropW = img.width;
            var cropH = img.height;
            var cropX = 0;
            var cropY = 0;
            if (imgAspect > winAspect) {
              cropW = img.height * winAspect;
              cropX = (img.width - cropW) * 0.5;
            } else {
              cropH = img.width / winAspect;
              cropY = (img.height - cropH) * 0.5;
            }
            ctx.drawImage(img, cropX, cropY, cropW, cropH, wx, winY, winW, winH);

            var glaze = ctx.createLinearGradient(wx, winY, wx, winY + winH);
            glaze.addColorStop(0, "rgba(232, 146, 72, 0.14)");
            glaze.addColorStop(0.5, "rgba(214, 126, 58, 0.08)");
            glaze.addColorStop(1, "rgba(42, 18, 8, 0.18)");
            ctx.fillStyle = glaze;
            ctx.fillRect(wx, winY, winW, winH);
            drewPhoto = true;
          } catch (err) {
            drewPhoto = false;
          }
        }

        if (!drewPhoto) {
          var phGrad = ctx.createLinearGradient(wx, winY, wx + winW, winY + winH);
          phGrad.addColorStop(0, "#7c3f1c");
          phGrad.addColorStop(0.5, "#9c5227");
          phGrad.addColorStop(1, "#5b2b12");
          ctx.fillStyle = phGrad;
          ctx.fillRect(wx, winY, winW, winH);
        }

        /* Single whisper-subtle frame number on bottom edge only */
        var enName = (roll.enPlaces && roll.enPlaces[frameIdx]) || "";
        ctx.fillStyle = "rgba(255, 212, 156, 0.58)";
        ctx.font = "500 " + rebateFontPx + "px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(
          enName ? numPad + " · " + enName : numPad,
          wx + 2,
          Math.round(stripH * 0.872)
        );
      }
      ctx.restore();

      roll.framePx = framePx;
      roll.leadW = leadW;
      roll.totalAtlasW = totalW;

      if (!roll.stripTex) {
        roll.stripTex = new THREE.CanvasTexture(c);
        roll.stripTex.encoding = THREE.sRGBEncoding;
        roll.stripTex.anisotropy = 4;
        roll.stripTex.minFilter = THREE.LinearFilter;
        roll.stripTex.magFilter = THREE.LinearFilter;
      } else {
        roll.stripTex.needsUpdate = true;
      }
    };

    var capMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1d2026,
      roughness: 0.36,
      metalness: 0.72
    });
    var rimBeadMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2ae,
      roughness: 0.24,
      metalness: 0.86
    });
    var spoolBlackMat = new THREE.MeshStandardMaterial({
      color: 0x14161a,
      roughness: 0.48,
      metalness: 0.28
    });
    var spoolChromeMat = new THREE.MeshStandardMaterial({
      color: 0xdcdfe6,
      roughness: 0.18,
      metalness: 0.90
    });
    var velvetFeltMat = new THREE.MeshStandardMaterial({
      color: 0x0c0d10,
      roughness: 0.95,
      metalness: 0.02
    });
    var leaderAmberMat = new THREE.MeshPhysicalMaterial({
      color: 0xb65b26,
      roughness: 0.22,
      metalness: 0.02,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.8,
      side: THREE.DoubleSide
    });

    var restingTableLayout = [
      { pos: new THREE.Vector3(-3.06, 0.41, -0.34), rotY: 0.24, rollSpin: -0.38 },
      { pos: new THREE.Vector3(-2.06, 0.41, 0.56), rotY: -0.42, rollSpin: -0.44 },
      { pos: new THREE.Vector3(-1.42, 0.41, -0.52), rotY: 0.11, rollSpin: -0.34 },
      { pos: new THREE.Vector3(-0.74, 0.45, 0.24), rotY: -0.21, rollSpin: -0.40 }
    ];

    var barrelGeo = new THREE.CylinderGeometry(0.38, 0.38, 1.18, 56, 1, true);
    var coreGeo = new THREE.CylinderGeometry(0.374, 0.374, 1.19, 40);
    var endCapGeo = new THREE.CylinderGeometry(0.408, 0.408, 0.056, 56);
    var endBeadGeo = new THREE.TorusGeometry(0.398, 0.014, 12, 56);
    var spoolOuterGeo = new THREE.CylinderGeometry(0.132, 0.138, 0.20, 32);
    var spoolCrownGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.226, 24);
    var spoolKeyGeo = new THREE.BoxGeometry(0.15, 0.03, 0.024);
    var lipPlateGeo = new THREE.BoxGeometry(0.11, 1.16, 0.032);
    var lipFeltGeo = new THREE.BoxGeometry(0.125, 1.14, 0.018);

    var makeLeaderTongueGeo = function () {
      var g = new THREE.PlaneGeometry(0.30, 0.82, 10, 1);
      var posAttr = g.attributes.position;
      for (var i = 0; i < posAttr.count; i += 1) {
        var lx = posAttr.getX(i) + 0.15;
        posAttr.setX(i, lx);
        posAttr.setZ(i, -Math.pow(lx * 1.4, 2) * 0.28);
      }
      g.computeVertexNormals();
      return g;
    };
    var leaderTongueGeo = makeLeaderTongueGeo();

    var canisterHitMeshes = [];

    var rollsData = rollNodes.map(function (node, idx) {
      var frameSpans = Array.prototype.slice.call(node.querySelectorAll("[data-roll-frame]"));
      var frames = [];
      var places = [];
      var enPlaces = [];
      frameSpans.forEach(function (sp) {
        var s = sp.getAttribute("data-src") || "";
        if (s) {
          frames.push(s);
          places.push(sp.getAttribute("data-place") || "");
          enPlaces.push(sp.getAttribute("data-en") || "");
        }
      });

      var cfg = {
        idx: idx,
        id: node.getAttribute("data-id") || "roll-" + (idx + 1),
        code: node.getAttribute("data-code") || "0" + (idx + 1),
        title: node.getAttribute("data-title") || "Untitled",
        subtitle: node.getAttribute("data-subtitle") || "",
        palette: node.getAttribute("data-palette") || "cream",
        frames: frames,
        places: places,
        enPlaces: enPlaces,
        images: new Array(frames.length),
        loadingStarted: false,
        stripCanvas: null,
        stripTex: null,
        framePx: 380,
        leadW: 66,
        totalAtlasW: 1024
      };

      var labelTex = createCanisterLabelTexture(cfg);
      paintRollStripAtlas(cfg);

      var root = new THREE.Group();
      var lay = restingTableLayout[idx % restingTableLayout.length];
      root.position.copy(lay.pos);
      rollsWorld.add(root);

      var rig = new THREE.Group();
      rig.rotation.order = "YZX";
      rig.rotation.set(lay.rollSpin, lay.rotY, Math.PI * 0.5);
      root.add(rig);

      var innerCore = new THREE.Mesh(coreGeo, capMetalMat);
      innerCore.castShadow = true;
      innerCore.receiveShadow = true;
      innerCore.userData.rollIndex = idx;
      rig.add(innerCore);

      var labelMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.42,
        metalness: 0.08
      });
      var barrelMesh = new THREE.Mesh(barrelGeo, labelMat);
      barrelMesh.rotation.y = Math.PI;
      barrelMesh.castShadow = true;
      barrelMesh.receiveShadow = true;
      barrelMesh.userData.rollIndex = idx;
      rig.add(barrelMesh);

      [-0.60, 0.60].forEach(function (cy) {
        var cap = new THREE.Mesh(endCapGeo, capMetalMat);
        cap.position.y = cy;
        cap.castShadow = true;
        cap.userData.rollIndex = idx;
        rig.add(cap);

        var bead = new THREE.Mesh(endBeadGeo, rimBeadMat);
        bead.rotation.x = Math.PI * 0.5;
        bead.position.y = cy + (cy > 0 ? -0.022 : 0.022);
        rig.add(bead);
      });

      var spoolGroup = new THREE.Group();
      spoolGroup.position.y = 0.71;
      rig.add(spoolGroup);

      var spoolOuter = new THREE.Mesh(spoolOuterGeo, spoolBlackMat);
      spoolOuter.castShadow = true;
      spoolOuter.userData.rollIndex = idx;
      spoolGroup.add(spoolOuter);

      var spoolCrown = new THREE.Mesh(spoolCrownGeo, spoolChromeMat);
      spoolCrown.userData.rollIndex = idx;
      spoolGroup.add(spoolCrown);

      var spoolKey1 = new THREE.Mesh(spoolKeyGeo, velvetFeltMat);
      spoolKey1.position.y = 0.112;
      spoolGroup.add(spoolKey1);

      var spoolKey2 = new THREE.Mesh(spoolKeyGeo, velvetFeltMat);
      spoolKey2.rotation.y = Math.PI * 0.5;
      spoolKey2.position.y = 0.112;
      spoolGroup.add(spoolKey2);

      var lipGroup = new THREE.Group();
      lipGroup.position.set(0.382, 0, 0.045);
      rig.add(lipGroup);

      var lipBack = new THREE.Mesh(lipPlateGeo, capMetalMat);
      lipBack.position.set(0.025, 0, -0.022);
      lipBack.castShadow = true;
      lipGroup.add(lipBack);

      var lipFront = new THREE.Mesh(lipPlateGeo, capMetalMat);
      lipFront.position.set(0.025, 0, 0.022);
      lipFront.castShadow = true;
      lipGroup.add(lipFront);

      var lipFelt = new THREE.Mesh(lipFeltGeo, velvetFeltMat);
      lipFelt.position.set(0.032, 0, 0);
      lipGroup.add(lipFelt);

      var leaderTongue = new THREE.Mesh(leaderTongueGeo, leaderAmberMat);
      leaderTongue.position.set(0.065, -0.04, 0.004);
      leaderTongue.userData.rollIndex = idx;
      lipGroup.add(leaderTongue);

      canisterHitMeshes.push(innerCore, barrelMesh, spoolOuter, leaderTongue);

      cfg.root = root;
      cfg.rig = rig;
      cfg.spoolGroup = spoolGroup;
      cfg.leaderTongue = leaderTongue;
      cfg.restPos = lay.pos.clone();
      cfg.restRotY = lay.rotY;
      cfg.restSpin = lay.rollSpin;
      cfg.curHover = 0;
      cfg.curOpenProgress = 0;
      cfg.curHideProgress = 0;
      return cfg;
    });

    var propsGroup = new THREE.Group();
    rollsWorld.add(propsGroup);

    var pencilGroup = new THREE.Group();
    pencilGroup.position.set(-0.62, 0.055, 0.30);
    pencilGroup.rotation.y = 0.34;
    propsGroup.add(pencilGroup);

    var cedarMat = new THREE.MeshStandardMaterial({ color: 0xdfb880, roughness: 0.58 });
    var woodTipMat = new THREE.MeshStandardMaterial({ color: 0xf1dec2, roughness: 0.65 });
    var graphiteMat = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.35, metalness: 0.3 });

    var pencilShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.88, 6), cedarMat);
    pencilShaft.rotation.x = Math.PI * 0.5;
    pencilShaft.castShadow = true;
    pencilGroup.add(pencilShaft);

    var pencilCone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 12), woodTipMat);
    pencilCone.rotation.x = Math.PI * 0.5;
    pencilCone.position.z = 1.02;
    pencilGroup.add(pencilCone);

    var pencilLead = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.055, 10), graphiteMat);
    pencilLead.rotation.x = Math.PI * 0.5;
    pencilLead.position.z = 1.09;
    pencilGroup.add(pencilLead);

    var penGroup = new THREE.Group();
    penGroup.position.set(-1.02, 0.052, 0.72);
    penGroup.rotation.y = -0.52;
    propsGroup.add(penGroup);

    var penBodyMat = new THREE.MeshStandardMaterial({ color: 0x191c22, roughness: 0.42, metalness: 0.18 });
    var penRedCapMat = new THREE.MeshStandardMaterial({ color: 0xc8432b, roughness: 0.38, metalness: 0.08 });

    var penBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.043, 1.24, 18), penBodyMat);
    penBarrel.rotation.x = Math.PI * 0.5;
    penBarrel.castShadow = true;
    penGroup.add(penBarrel);

    var penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.40, 18), penRedCapMat);
    penCap.rotation.x = Math.PI * 0.5;
    penCap.position.z = 0.74;
    penCap.castShadow = true;
    penGroup.add(penCap);

    var ensureRollPhotosLoaded = function (rollIdx) {
      var roll = rollsData[rollIdx];
      if (!roll || roll.loadingStarted) {
        return;
      }
      roll.loadingStarted = true;
      roll.frames.forEach(function (rawSrc, fIdx) {
        var stripSrc = resolveStripThumbSrc(rawSrc);
        loadCleanImage(stripSrc).then(function (img) {
          var safeImg = makeSafeStripImage(img);
          if (!safeImg) { return; }
          roll.images[fIdx] = safeImg;
          paintRollStripAtlas(roll);
        });
      });
    };

    rollsData.forEach(function (_, rIdx) {
      window.setTimeout(function () { ensureRollPhotosLoaded(rIdx); }, 70 + rIdx * 85);
    });

    var STRIP_SEG_X = 132;
    var STRIP_SEG_Y = 6;
    var framePitchWorld = 1.26;
    var stripHeightWorld = 1.32;
    var uprightPos = new THREE.Vector3(-2.86, 0.79, 0.22);
    var uprightScale = 1.26;
    var slotExitX = -2.33;
    var slotExitY = 0.83;
    var slotExitZ = 0.26;
    var maxStageSpan = 5.42;

    var stripGeo = new THREE.PlaneGeometry(1, 1, STRIP_SEG_X, STRIP_SEG_Y);
    var stripMat = new THREE.MeshPhysicalMaterial({
      map: rollsData[0].stripTex,
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0.03,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      transparent: true,
      alphaTest: 0.04,
      opacity: 1,
      side: THREE.DoubleSide
    });
    var stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.visible = false;
    stripMesh.frustumCulled = false;
    rollsWorld.add(stripMesh);

    var makeStripShadowTexture = function () {
      var c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      var ctx = c.getContext("2d");
      var g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.22, "rgba(10,12,16,0.34)");
      g.addColorStop(0.5, "rgba(10,12,16,0.46)");
      g.addColorStop(0.78, "rgba(10,12,16,0.34)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    };

    var stripShadowGeo = new THREE.PlaneGeometry(1, 1, STRIP_SEG_X, 1);
    var stripShadowMat = new THREE.MeshBasicMaterial({
      map: makeStripShadowTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var stripShadowMesh = new THREE.Mesh(stripShadowGeo, stripShadowMat);
    stripShadowMesh.visible = false;
    stripShadowMesh.frustumCulled = false;
    rollsWorld.add(stripShadowMesh);

    var frameGlowMat = new THREE.MeshBasicMaterial({
      map: createSoftRadialGlowTexture(THREE, "rgba(255, 206, 138, 0.46)", "rgba(255, 178, 96, 0.14)"),
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    var frameGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), frameGlowMat);
    frameGlowMesh.position.set(-1.0, slotExitY, slotExitZ - 0.12);
    frameGlowMesh.visible = false;
    rollsWorld.add(frameGlowMesh);

    var rCtrl = {
      mode: "table",
      activeRoll: -1,
      hoveredRoll: -1,
      hoveredFrame: -1,
      unwindLen: 0,
      targetUnwind: 0,
      unwindVel: 0,
      lastTickFrameIdx: -1,
      draggingStrip: false,
      downX: 0,
      downY: 0,
      lastDragX: 0,
      dragStartUnwind: 0,
      dragMoved: false,
      lbOpen: false,
      lbRollIdx: 0,
      lbFrameIdx: 0,
      ftCurX: 220,
      ftCurY: 36,
      ftTargetX: 220,
      ftTargetY: 36,
      ftInit: false
    };

    var getRollTotalWorldLen = function (roll) {
      var n = Math.max(1, roll.frames.length);
      var leadRatio = roll.leadW / Math.max(1, roll.framePx);
      return (n + leadRatio) * framePitchWorld;
    };

    var clampUnwind = function (roll, val) {
      var maxL = getRollTotalWorldLen(roll);
      var minL = Math.min(maxL, 1.65 * framePitchWorld);
      return Math.max(minL, Math.min(maxL, val));
    };

    var updateCurvedStripGeometry = function (roll, curL) {
      var posAttr = stripGeo.attributes.position;
      var uvAttr = stripGeo.attributes.uv;
      var shPosAttr = stripShadowGeo.attributes.position;
      var shUvAttr = stripShadowGeo.attributes.uv;

      var totalLen = getRollTotalWorldLen(roll);
      var visSpan = Math.min(Math.max(0.001, curL), maxStageSpan);
      var cols = STRIP_SEG_X + 1;
      var rows = STRIP_SEG_Y + 1;

      for (var ix = 0; ix < cols; ix += 1) {
        var fracX = ix / STRIP_SEG_X;
        var d = fracX * visSpan;
        var sFromTip = Math.max(0, curL - d);
        var uTex = Math.max(0, Math.min(1, 1 - sFromTip / totalLen));

        var env = smoothstep(0, 0.65, d);
        var waveZ = 0.165 * Math.sin(d * 1.16 - curL * 0.36) * env;
        var archY = 0.024 * Math.sin(d * 0.92) * env;
        var curlTipZ = sFromTip < 0.45 ? Math.pow((0.45 - sFromTip) / 0.45, 2) * 0.085 : 0;
        var rightFade = curL > maxStageSpan ? 1 - smoothstep(maxStageSpan - 0.55, maxStageSpan, d) : 1;

        var wx = slotExitX + d;
        var wz = slotExitZ + waveZ + curlTipZ;

        for (var iy = 0; iy < rows; iy += 1) {
          var vTex = 1 - iy / STRIP_SEG_Y;
          var vCentered = vTex - 0.5;
          var camberZ = (1 - 4 * vCentered * vCentered) * 0.022 * env;
          var wy = slotExitY + vCentered * stripHeightWorld * (0.94 + 0.06 * rightFade) + archY;

          var vIdx = iy * cols + ix;
          posAttr.setXYZ(vIdx, wx, wy, wz + camberZ);
          uvAttr.setXY(vIdx, uTex, vTex);
        }

        var shSpread = 0.24 * (0.55 + 0.45 * rightFade);
        var shCenterX = wx + 0.11;
        var shCenterZ = wz + 0.14;
        shPosAttr.setXYZ(ix, shCenterX, 0.004, shCenterZ - shSpread);
        shPosAttr.setXYZ(cols + ix, shCenterX, 0.004, shCenterZ + shSpread);
        shUvAttr.setXY(ix, fracX, 0);
        shUvAttr.setXY(cols + ix, fracX, 1);
      }

      posAttr.needsUpdate = true;
      uvAttr.needsUpdate = true;
      stripGeo.computeVertexNormals();
      stripGeo.computeBoundingSphere();

      shPosAttr.needsUpdate = true;
      shUvAttr.needsUpdate = true;
      stripShadowGeo.computeBoundingSphere();
    };

    /* Show quiet 2-line Roll Title + Places ONLY when hovering a specific canister */
    var syncTableCaption = function () {
      if (!rCaption || !rTitle || !rSub) {
        return;
      }
      if (rCtrl.mode === "table" && rCtrl.hoveredRoll >= 0 && rollsData[rCtrl.hoveredRoll]) {
        var r = rollsData[rCtrl.hoveredRoll];
        rTitle.textContent = r.title;
        rSub.textContent = r.subtitle;
        rCaption.hidden = false;
      } else {
        rCaption.hidden = true;
      }
    };
    syncTableCaption();

    var openRoll = function (rollIdx) {
      if (rollIdx < 0 || rollIdx >= rollsData.length) {
        return;
      }
      userHasInteracted = true;
      ensureRollPhotosLoaded(rollIdx);
      playMicroFoley("paper");

      var roll = rollsData[rollIdx];
      rCtrl.activeRoll = rollIdx;
      rCtrl.hoveredRoll = -1;
      rCtrl.hoveredFrame = -1;
      rCtrl.mode = "opening";
      rCtrl.unwindLen = 0.05;
      rCtrl.targetUnwind = Math.min(getRollTotalWorldLen(roll), 3.22 * framePitchWorld);
      rCtrl.unwindVel = 0;
      rCtrl.lastTickFrameIdx = -1;

      stripMat.map = roll.stripTex;
      stripMat.needsUpdate = true;
      stripMesh.visible = true;
      stripShadowMesh.visible = true;

      rollsDesk.classList.add("is-unrolled");
      syncTableCaption();
      if (rBar) {
        rBar.hidden = false;
      }
    };

    var closeActiveRoll = function () {
      if (rCtrl.mode !== "unrolled" && rCtrl.mode !== "opening") {
        return;
      }
      userHasInteracted = true;
      playMicroFoley("paper");
      rCtrl.mode = "rewinding";
      rCtrl.targetUnwind = 0;
      rCtrl.unwindVel = 0;
      rCtrl.hoveredFrame = -1;
      if (rFrameTag) {
        rFrameTag.hidden = true;
      }
      if (rBar) {
        rBar.hidden = true;
      }
    };

    if (rBackBtn) {
      rBackBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        closeActiveRoll();
      });
    }

    var renderLightboxFrame = function () {
      if (!lbRoot || !lbImg) {
        return;
      }
      var roll = rollsData[rCtrl.lbRollIdx];
      if (!roll || !roll.frames.length) {
        return;
      }
      var fIdx = ((rCtrl.lbFrameIdx % roll.frames.length) + roll.frames.length) % roll.frames.length;
      rCtrl.lbFrameIdx = fIdx;
      var numStr = fIdx + 1 < 10 ? "0" + (fIdx + 1) : String(fIdx + 1);
      var totStr = roll.frames.length < 10 ? "0" + roll.frames.length : String(roll.frames.length);

      var fullSrc = normalizeLocalSrc(roll.frames[fIdx]);
      var fastThumb = resolveStripThumbSrc(roll.frames[fIdx]);
      lbImg.alt = (roll.places[fIdx] || roll.title) + " " + numStr;
      if (fastThumb && fastThumb !== fullSrc) {
        lbImg.src = fastThumb;
        var hi = new Image(), rr = rCtrl.lbRollIdx, rf = fIdx;
        hi.onload = function () { if (rCtrl.lbOpen && rCtrl.lbRollIdx === rr && rCtrl.lbFrameIdx === rf) lbImg.src = fullSrc; };
        hi.src = fullSrc;
      } else { lbImg.src = fullSrc; }
      if (lbTopMeta) {
        lbTopMeta.textContent = roll.title;
      }
      if (lbTitle) {
        lbTitle.textContent = roll.places[fIdx] || roll.subtitle || roll.title;
      }
      if (lbCounter) {
        lbCounter.textContent = numStr + " / " + totStr;
      }

      if (rCtrl.activeRoll === rCtrl.lbRollIdx && (rCtrl.mode === "unrolled" || rCtrl.mode === "opening")) {
        rCtrl.targetUnwind = clampUnwind(roll, (fIdx + 2.1) * framePitchWorld);
      }
    };

    var openFilmLightbox = function (rollIdx, frameIdx) {
      if (!lbRoot) {
        return;
      }
      playMicroFoley("detent");
      rCtrl.lbOpen = true;
      rCtrl.lbRollIdx = rollIdx;
      rCtrl.lbFrameIdx = frameIdx;
      renderLightboxFrame();
      lbRoot.hidden = false;
    };

    var closeFilmLightbox = function () {
      if (!lbRoot || !rCtrl.lbOpen) {
        return;
      }
      rCtrl.lbOpen = false;
      lbRoot.hidden = true;
    };

    lbCloseBtns.forEach(function (btn) {
      btn.addEventListener("click", closeFilmLightbox);
    });
    if (lbPrev) {
      lbPrev.addEventListener("click", function (e) {
        e.stopPropagation();
        rCtrl.lbFrameIdx -= 1;
        playMicroFoley("sprocket");
        renderLightboxFrame();
      });
    }
    if (lbNext) {
      lbNext.addEventListener("click", function (e) {
        e.stopPropagation();
        rCtrl.lbFrameIdx += 1;
        playMicroFoley("sprocket");
        renderLightboxFrame();
      });
    }

    window.addEventListener("keydown", function (e) {
      if (rCtrl.lbOpen) {
        if (e.key === "Escape") {
          closeFilmLightbox();
        } else if (e.key === "ArrowLeft") {
          rCtrl.lbFrameIdx -= 1;
          renderLightboxFrame();
        } else if (e.key === "ArrowRight") {
          rCtrl.lbFrameIdx += 1;
          renderLightboxFrame();
        }
      } else if (e.key === "Escape" && (rCtrl.mode === "unrolled" || rCtrl.mode === "opening")) {
        closeActiveRoll();
      }
    });

    var rRaycaster = new THREE.Raycaster();
    var rNDC = new THREE.Vector2();

    var updateRollsRay = function (e) {
      var rect = rCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return false;
      }
      rNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      rNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      rRaycaster.setFromCamera(rNDC, rCamera);
      return true;
    };

    var getFrameIndexFromStripHit = function (roll, uvX) {
      if (!roll || typeof uvX !== "number") {
        return -1;
      }
      var n = roll.frames.length;
      var px = uvX * roll.totalAtlasW;
      var slotK = Math.floor(px / roll.framePx);
      if (slotK < 0 || slotK >= n) {
        return -1;
      }
      return n - 1 - slotK;
    };

    clearRollsHover = function () {
      rCtrl.hoveredRoll = -1;
      rCtrl.hoveredFrame = -1;
      if (rFrameTag) {
        rFrameTag.hidden = true;
      }
      syncTableCaption();
    };

    rHit.addEventListener("pointerdown", function (e) {
      if (rCtrl.mode !== "unrolled" && rCtrl.mode !== "opening") {
        return;
      }
      rCtrl.draggingStrip = true;
      rCtrl.downX = e.clientX;
      rCtrl.downY = e.clientY;
      rCtrl.lastDragX = e.clientX;
      rCtrl.dragStartUnwind = rCtrl.targetUnwind;
      rCtrl.dragMoved = false;
      rCtrl.unwindVel = 0;
      rollsDesk.classList.add("is-strip-dragging");
    });

    window.addEventListener(
      "pointermove",
      function (e) {
        if (!rCtrl.draggingStrip) {
          return;
        }
        var dx = e.clientX - rCtrl.downX;
        var dy = e.clientY - rCtrl.downY;
        if (Math.hypot(dx, dy) > 5) {
          rCtrl.dragMoved = true;
        }
        if (!rCtrl.dragMoved) {
          return;
        }
        var roll = rollsData[rCtrl.activeRoll];
        if (!roll) {
          return;
        }
        var stepX = e.clientX - rCtrl.lastDragX;
        rCtrl.lastDragX = e.clientX;
        var worldPerPx = 0.0155;
        rCtrl.targetUnwind = clampUnwind(roll, rCtrl.dragStartUnwind + dx * worldPerPx);
        rCtrl.unwindVel = stepX * worldPerPx * 20;
        rHit.style.cursor = "grabbing";
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerup",
      function () {
        if (!rCtrl.draggingStrip) {
          return;
        }
        rCtrl.draggingStrip = false;
        rollsDesk.classList.remove("is-strip-dragging");
        rHit.style.cursor = "grab";
      },
      { passive: true }
    );

    var frameAnchorVec = new THREE.Vector3();
    rHit.addEventListener("mousemove", function (e) {
      if (rCtrl.draggingStrip || !updateRollsRay(e)) {
        return;
      }

      if (rCtrl.mode === "table") {
        var cHits = rRaycaster.intersectObjects(canisterHitMeshes, false);
        var foundRoll = -1;
        for (var i = 0; i < cHits.length; i += 1) {
          var ri = cHits[i].object.userData.rollIndex;
          if (typeof ri === "number" && rollsData[ri] && rollsData[ri].root.visible) {
            foundRoll = ri;
            break;
          }
        }
        if (foundRoll !== rCtrl.hoveredRoll) {
          rCtrl.hoveredRoll = foundRoll;
          if (foundRoll >= 0) {
            ensureRollPhotosLoaded(foundRoll);
            playMicroFoley("detent");
          }
          syncTableCaption();
        }
        rHit.style.cursor = foundRoll >= 0 ? "pointer" : "default";
      } else if (rCtrl.mode === "unrolled" || rCtrl.mode === "opening") {
        var roll = rollsData[rCtrl.activeRoll];
        var sHits = stripMesh.visible ? rRaycaster.intersectObject(stripMesh, false) : [];
        if (sHits.length > 0 && sHits[0].uv && roll) {
          var fIdx = getFrameIndexFromStripHit(roll, sHits[0].uv.x);
          rCtrl.hoveredFrame = fIdx;
          if (fIdx >= 0) {
            rHit.style.cursor = "pointer";
            if (rFrameTag && rFrameTagLabel) {
              rFrameTagLabel.textContent = roll.places[fIdx] || roll.title;
              rFrameTag.hidden = false;
            }
            var sw = rStage.clientWidth || 656;
            var sh = rStage.clientHeight || 296;
            frameAnchorVec.copy(sHits[0].point);
            frameAnchorVec.y = slotExitY + stripHeightWorld * 0.54;
            frameAnchorVec.project(rCamera);
            rCtrl.ftTargetX = Math.max(48, Math.min(sw - 48, (frameAnchorVec.x * 0.5 + 0.5) * sw));
            rCtrl.ftTargetY = Math.max(4, Math.min(sh - 48 * (sh / 212), (-frameAnchorVec.y * 0.5 + 0.5) * sh - 20 * (sh / 212)));
            if (!rCtrl.ftInit) {
              rCtrl.ftCurX = rCtrl.ftTargetX;
              rCtrl.ftCurY = rCtrl.ftTargetY;
              rCtrl.ftInit = true;
            }
            frameGlowMesh.position.set(sHits[0].point.x, slotExitY, sHits[0].point.z - 0.12);
            return;
          }
        }
        rCtrl.hoveredFrame = -1;
        if (rFrameTag) {
          rFrameTag.hidden = true;
        }
        var uHits = rRaycaster.intersectObjects(canisterHitMeshes, false);
        var onUpright = uHits.length > 0 && uHits[0].object.userData.rollIndex === rCtrl.activeRoll;
        rHit.style.cursor = onUpright ? "pointer" : "grab";
      }
    });

    rHit.addEventListener("click", function (e) {
      if (rCtrl.dragMoved) {
        rCtrl.dragMoved = false;
        return;
      }
      if (!updateRollsRay(e)) {
        return;
      }

      if (rCtrl.mode === "table") {
        var cHits = rRaycaster.intersectObjects(canisterHitMeshes, false);
        for (var i = 0; i < cHits.length; i += 1) {
          var ri = cHits[i].object.userData.rollIndex;
          if (typeof ri === "number") {
            openRoll(ri);
            return;
          }
        }
      } else if (rCtrl.mode === "unrolled" || rCtrl.mode === "opening") {
        var roll = rollsData[rCtrl.activeRoll];
        var sHits = stripMesh.visible ? rRaycaster.intersectObject(stripMesh, false) : [];
        if (sHits.length > 0 && sHits[0].uv && roll) {
          var fIdx = getFrameIndexFromStripHit(roll, sHits[0].uv.x);
          if (fIdx >= 0) {
            openFilmLightbox(rCtrl.activeRoll, fIdx);
            return;
          }
        }
        var uHits = rRaycaster.intersectObjects(canisterHitMeshes, false);
        if (uHits.length > 0 && uHits[0].object.userData.rollIndex === rCtrl.activeRoll) {
          closeActiveRoll();
        }
      }
    });

    rollsDesk.addEventListener(
      "wheel",
      function (e) {
        if (rCtrl.mode !== "unrolled" && rCtrl.mode !== "opening") {
          return;
        }
        var roll = rollsData[rCtrl.activeRoll];
        if (!roll) {
          return;
        }
        e.preventDefault();
        var raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        rCtrl.targetUnwind = clampUnwind(roll, rCtrl.targetUnwind + raw * 0.0058);
        rCtrl.unwindVel = 0;
      },
      { passive: false }
    );

    var rClock = new THREE.Clock();
    var tmpTargetPos = new THREE.Vector3();

    var tickRolls = function () {
      window.requestAnimationFrame(tickRolls);
      var dt = Math.min(rClock.getDelta(), 0.05);

      var hov = rollsDesk.classList.contains("is-hovered");
      var isUnrollView = rCtrl.mode === "opening" || rCtrl.mode === "unrolled";

      var goalCam = isUnrollView ? unrollCamPos : tableCamPos;
      var goalLook = isUnrollView ? unrollLookAt : tableLookAt;
      var pxOff = hov ? mouseNormX * (isUnrollView ? 0.12 : 0.18) : mouseNormX * 0.06;
      var pyOff = hov ? -mouseNormY * 0.10 : 0;

      curCamPos.x += (goalCam.x + pxOff - curCamPos.x) * Math.min(1, dt * 6.0);
      curCamPos.y += (goalCam.y + pyOff - curCamPos.y) * Math.min(1, dt * 6.0);
      curCamPos.z += (goalCam.z - curCamPos.z) * Math.min(1, dt * 6.0);
      curLookAt.lerp(goalLook, Math.min(1, dt * 6.5));
      rCamera.position.copy(curCamPos);
      rCamera.lookAt(curLookAt);

      var targetPropsZ = isUnrollView ? 1.85 : 0;
      propsGroup.position.z += (targetPropsZ - propsGroup.position.z) * Math.min(1, dt * 6.5);
      propsGroup.visible = propsGroup.position.z < 1.55;

      rollsData.forEach(function (roll, idx) {
        var isSelected = idx === rCtrl.activeRoll && rCtrl.mode !== "table";
        var isOtherHidden = rCtrl.mode !== "table" && idx !== rCtrl.activeRoll;
        var isHovTable = rCtrl.mode === "table" && rCtrl.hoveredRoll === idx;

        var targetHov = isHovTable ? 1 : 0;
        roll.curHover += (targetHov - roll.curHover) * Math.min(1, dt * 11);

        var targetOpen = isSelected && isUnrollView ? 1 : 0;
        roll.curOpenProgress += (targetOpen - roll.curOpenProgress) * Math.min(1, dt * 7.2);

        var targetHide = isOtherHidden && isUnrollView ? 1 : 0;
        roll.curHideProgress += (targetHide - roll.curHideProgress) * Math.min(1, dt * 7.5);

        if (roll.curHideProgress > 0.96) {
          roll.root.visible = false;
          return;
        }
        roll.root.visible = true;

        var uOpen = easeInOutCubic(roll.curOpenProgress);
        tmpTargetPos.copy(roll.restPos);
        tmpTargetPos.y += roll.curHover * 0.085;
        tmpTargetPos.z += roll.curHideProgress * 1.95;
        tmpTargetPos.lerp(uprightPos, uOpen);
        roll.root.position.lerp(tmpTargetPos, Math.min(1, dt * 10));

        var sc = (1 + roll.curHover * 0.045) * (1 - uOpen) + uprightScale * uOpen;
        roll.root.scale.setScalar(sc * (1 - roll.curHideProgress * 0.25));

        var targetRx = (roll.restSpin + roll.curHover * 0.16) * (1 - uOpen);
        var targetRy = roll.restRotY * (1 - uOpen) + 0.08 * uOpen;
        var targetRz = Math.PI * 0.5 * (1 - uOpen);
        roll.rig.rotation.set(targetRx, targetRy, targetRz);

        roll.leaderTongue.visible = uOpen < 0.35;
        roll.leaderTongue.position.x = 0.065 + roll.curHover * 0.075;

        if (!isSelected) {
          roll.spoolGroup.rotation.y += roll.curHover * dt * 1.4;
        }
      });

      if (rCtrl.activeRoll >= 0 && rollsData[rCtrl.activeRoll]) {
        var actRoll = rollsData[rCtrl.activeRoll];

        if (!rCtrl.draggingStrip && Math.abs(rCtrl.unwindVel) > 0.002 && isUnrollView) {
          rCtrl.targetUnwind = clampUnwind(actRoll, rCtrl.targetUnwind + rCtrl.unwindVel * dt);
          rCtrl.unwindVel *= Math.pow(0.06, dt);
        }

        var speedFactor = rCtrl.mode === "rewinding" ? 9.5 : 8.5;
        rCtrl.unwindLen += (rCtrl.targetUnwind - rCtrl.unwindLen) * Math.min(1, dt * speedFactor);

        actRoll.spoolGroup.rotation.y = -rCtrl.unwindLen * 2.85;

        var curEmergentFrame = Math.floor(rCtrl.unwindLen / framePitchWorld);
        if (curEmergentFrame !== rCtrl.lastTickFrameIdx) {
          if (rCtrl.lastTickFrameIdx >= 0) {
            playMicroFoley("sprocket");
          }
          rCtrl.lastTickFrameIdx = curEmergentFrame;
        }

        if (rCtrl.mode === "opening" && actRoll.curOpenProgress > 0.85 && Math.abs(rCtrl.targetUnwind - rCtrl.unwindLen) < 0.08) {
          rCtrl.mode = "unrolled";
        }

        if (rCtrl.mode === "rewinding" && rCtrl.unwindLen < 0.09 && actRoll.curOpenProgress < 0.06) {
          stripMesh.visible = false;
          stripShadowMesh.visible = false;
          frameGlowMesh.visible = false;
          rCtrl.mode = "table";
          rCtrl.activeRoll = -1;
          rollsDesk.classList.remove("is-unrolled");
          syncTableCaption();
        } else if (rCtrl.unwindLen > 0.04 && actRoll.curOpenProgress > 0.22) {
          stripMesh.visible = true;
          stripShadowMesh.visible = true;
          var visFade = smoothstep(0.22, 0.55, actRoll.curOpenProgress);
          stripMat.opacity = visFade;
          stripShadowMat.opacity = 0.85 * visFade;
          updateCurvedStripGeometry(actRoll, rCtrl.unwindLen);
        } else {
          stripMesh.visible = false;
          stripShadowMesh.visible = false;
        }
      }

      var wantGlow = rCtrl.hoveredFrame >= 0 && stripMesh.visible;
      var targetGlowInt = wantGlow ? 1.15 : 0;
      frameBackLight.intensity += (targetGlowInt - frameBackLight.intensity) * Math.min(1, dt * 12);
      frameBackLight.position.x = frameGlowMesh.position.x;
      frameGlowMat.opacity += ((wantGlow ? 0.92 : 0) - frameGlowMat.opacity) * Math.min(1, dt * 12);
      frameGlowMesh.visible = frameGlowMat.opacity > 0.02;

      if (rFrameTag && !rFrameTag.hidden) {
        rCtrl.ftCurX += (rCtrl.ftTargetX - rCtrl.ftCurX) * Math.min(1, dt * 15);
        rCtrl.ftCurY += (rCtrl.ftTargetY - rCtrl.ftCurY) * Math.min(1, dt * 15);
        rFrameTag.style.setProperty("--ft-x", rCtrl.ftCurX.toFixed(1) + "px");
        rFrameTag.style.setProperty("--ft-y", rCtrl.ftCurY.toFixed(1) + "px");
      }

      rRenderer.render(rScene, rCamera);
    };

    tickRolls();

    var syncRollsSize = function () {
      var nw = rStage.clientWidth || 472;
      var nh = rStage.clientHeight || 212;
      rCamera.aspect = nw / nh;
      rCamera.updateProjectionMatrix();
      rRenderer.setSize(nw, nh, false);
    };
    window.addEventListener("resize", syncRollsSize);
    if (window.ResizeObserver) { new window.ResizeObserver(syncRollsSize).observe(rStage); }
  };

  /* =========================================================================
     7. Initialize Bottom-Right 3D Turntable + Circular Looping Vinyl Carousel
     ========================================================================= */
  var initVinyl3D = function (THREE) {
    if (!vinylDesk) {
      return;
    }

    var createEditorialJacketTexture = function (title, artist, idx) {
      var c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      var ctx = c.getContext("2d");
      var themes = [
        { bg: "#f3f1ec", fg: "#232529", sub: "#8c3b32" },
        { bg: "#141619", fg: "#ebe8e2", sub: "#9ca3af" },
        { bg: "#e8e0d5", fg: "#282420", sub: "#9a5b42" },
        { bg: "#9e9689", fg: "#24221f", sub: "#3f3b35" },
        { bg: "#202b27", fg: "#eef2ef", sub: "#8eb3a2" },
        { bg: "#eef2f6", fg: "#1e293b", sub: "#64748b" },
        { bg: "#2b1e1c", fg: "#f5ebe0", sub: "#c97a53" },
        { bg: "#182032", fg: "#e2e8f0", sub: "#60a5fa" }
      ];
      var th = themes[idx % themes.length];
      ctx.fillStyle = th.bg;
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = "rgba(128,128,128,0.18)";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, 472, 472);

      ctx.fillStyle = th.sub;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(256, 236, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = th.fg;
      ctx.font = "600 34px Georgia, 'PingFang SC', 'Noto Serif SC', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, 256, 232, 420);

      ctx.fillStyle = th.sub;
      ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
      ctx.fillText(artist, 256, 286, 420);

      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    };

    var createPowerMarkTexture = function () {
      var c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      var ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 64, 64);
      ctx.strokeStyle = "rgba(60, 63, 68, 0.72)";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(32, 35, 14, -Math.PI * 0.3, Math.PI * 1.3, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(32, 14);
      ctx.lineTo(32, 31);
      ctx.stroke();
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    var createVinylSurfaceTextures = function (coverImage, accentColor) {
      var c = document.createElement("canvas");
      var b = document.createElement("canvas");
      c.width = b.width = 512;
      c.height = b.height = 512;
      var ctx = c.getContext("2d");
      var bctx = b.getContext("2d");

      ctx.fillStyle = "#0f1115";
      ctx.fillRect(0, 0, 512, 512);
      bctx.fillStyle = "#808080";
      bctx.fillRect(0, 0, 512, 512);

      for (var r = 84; r < 248; r += 1.2) {
        var norm = (r - 84) / 164;
        var gap = Math.abs(norm - 0.34) < 0.014 || Math.abs(norm - 0.67) < 0.014 || norm < 0.045;
        var v = gap ? 9 : 18 + Math.sin(r * 4.3) * 4.5;
        ctx.strokeStyle = "rgb(" + (v | 0) + "," + ((v + 1) | 0) + "," + ((v + 3) | 0) + ")";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(256, 256, r, 0, Math.PI * 2);
        ctx.stroke();

        var bv = gap ? 128 : 128 + Math.sin(r * 5.1) * 44;
        bctx.strokeStyle = "rgb(" + (bv | 0) + "," + (bv | 0) + "," + (bv | 0) + ")";
        bctx.lineWidth = 0.9;
        ctx.beginPath();
        bctx.arc(256, 256, r, 0, Math.PI * 2);
        bctx.stroke();
      }

      ctx.save();
      ctx.translate(256, 256);
      for (var cone = 0; cone < 2; cone += 1) {
        ctx.save();
        ctx.rotate(cone * Math.PI + 0.42);
        var grad = ctx.createLinearGradient(-72, -240, 72, -240);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(0.5, "rgba(255,255,255,0.09)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 248, -Math.PI / 2 - 0.28, -Math.PI / 2 + 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(256, 256, 82, 0, Math.PI * 2);
      ctx.clip();
      if (coverImage) {
        try {
          ctx.drawImage(coverImage, 174, 174, 164, 164);
        } catch (e) {
          ctx.fillStyle = accentColor || "#991b1b";
          ctx.fillRect(174, 174, 164, 164);
        }
      } else {
        ctx.fillStyle = accentColor || "#991b1b";
        ctx.fillRect(174, 174, 164, 164);
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(256, 256, 82, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#1c1f26";
      ctx.beginPath();
      ctx.arc(256, 256, 7.5, 0, Math.PI * 2);
      ctx.fill();

      var map = new THREE.CanvasTexture(c);
      var bump = new THREE.CanvasTexture(b);
      map.encoding = THREE.sRGBEncoding;
      map.anisotropy = 4;
      return { map: map, bump: bump };
    };

    var makeRoundedShape = function (w, h, r) {
      var s = new THREE.Shape();
      var x = -w / 2;
      var y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y);
      s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r);
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h);
      s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r);
      s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };

    var vStage = vinylDesk.querySelector("[data-vinyl-stage]");
    var vWake = vinylDesk.querySelector("[data-vinyl-wake]");
    var vCanvas = vinylDesk.querySelector("[data-vinyl-canvas]");
    var vTag = vinylDesk.querySelector("[data-vinyl-tag]");
    var vTagTitle = vinylDesk.querySelector("[data-vinyl-tag-title]");
    var vTagArtist = vinylDesk.querySelector("[data-vinyl-tag-artist]");
    var vTagEq = vinylDesk.querySelector("[data-vinyl-tag-eq]");
    var audio = vinylDesk.querySelector("[data-vinyl-audio]");
    var recSpans = Array.prototype.slice.call(vinylDesk.querySelectorAll("[data-record-item]"));

    if (!vStage || !vCanvas || !recSpans.length) {
      return;
    }

    /* Randomize the order of the records on every page load! */
    for (var si = recSpans.length - 1; si > 0; si -= 1) {
      var sj = Math.floor(Math.random() * (si + 1));
      var tmpSpan = recSpans[si];
      recSpans[si] = recSpans[sj];
      recSpans[sj] = tmpSpan;
    }

    var vw = vStage.clientWidth || 400;
    var vh = vStage.clientHeight || 372;

    var vRenderer = new THREE.WebGLRenderer({ canvas: vCanvas, alpha: true, antialias: true });
    vRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    vRenderer.setSize(vw, vh, false);
    vRenderer.outputEncoding = THREE.sRGBEncoding;
    vRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    vRenderer.toneMappingExposure = 1.04;
    vRenderer.shadowMap.enabled = true;
    vRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var vScene = new THREE.Scene();
    vScene.environment = buildStudioEnvironment(THREE, vRenderer);

    var vCamera = new THREE.PerspectiveCamera(32.5, vw / vh, 0.1, 45);
    var baseCam = new THREE.Vector3(-0.78, 3.68, 7.85);
    var lookAtPt = new THREE.Vector3(0.02, 1.36, -0.18);
    vCamera.position.copy(baseCam);
    vCamera.lookAt(lookAtPt);

    vScene.add(new THREE.HemisphereLight(0xffffff, 0xeae4d9, 0.68));
    var keyL = new THREE.DirectionalLight(0xfffcf6, 0.88);
    keyL.position.set(-3.8, 8.6, 6.0);
    keyL.castShadow = true;
    keyL.shadow.mapSize.width = 1024;
    keyL.shadow.mapSize.height = 1024;
    keyL.shadow.camera.left = -4.2;
    keyL.shadow.camera.right = 4.2;
    keyL.shadow.camera.top = 4.8;
    keyL.shadow.camera.bottom = -2.0;
    keyL.shadow.bias = -0.0006;
    vScene.add(keyL);

    var baseRigRotY = -0.22;
    var rigGroup = new THREE.Group();
    rigGroup.rotation.y = baseRigRotY;
    rigGroup.position.set(0.06, -0.18, 0.0);
    vScene.add(rigGroup);

    var floorShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 4.5),
      new THREE.ShadowMaterial({ opacity: 0.26 })
    );
    floorShadowMesh.rotation.x = -Math.PI / 2;
    floorShadowMesh.position.set(0, -0.02, 0.05);
    floorShadowMesh.receiveShadow = true;
    rigGroup.add(floorShadowMesh);

    var floatingShelfMat = new THREE.MeshStandardMaterial({
      color: 0xe6e2d8,
      roughness: 0.52,
      metalness: 0.02
    });
    var chalkPlinthMat = new THREE.MeshStandardMaterial({
      color: 0xf0ede5,
      roughness: 0.40,
      metalness: 0.03
    });
    var matteBlackMat = new THREE.MeshStandardMaterial({
      color: 0x16181c,
      roughness: 0.56,
      metalness: 0.22
    });
    var velvetPlatterMat = new THREE.MeshStandardMaterial({
      color: 0x131417,
      roughness: 0.90,
      metalness: 0.03
    });
    var gunmetalRimMat = new THREE.MeshStandardMaterial({
      color: 0x9aa0a8,
      metalness: 0.88,
      roughness: 0.22
    });
    var brushedSilverMat = new THREE.MeshStandardMaterial({
      color: 0xd8dce2,
      metalness: 0.86,
      roughness: 0.20
    });
    var knobSilverMat = new THREE.MeshStandardMaterial({
      color: 0xdcdfe6,
      metalness: 0.88,
      roughness: 0.18
    });
    var brightChromeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      metalness: 0.94,
      roughness: 0.09
    });

    var underShelf = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.075, 2.74), floatingShelfMat);
    underShelf.position.set(0.02, 0.02, 0.02);
    underShelf.castShadow = true;
    underShelf.receiveShadow = true;
    rigGroup.add(underShelf);

    var ttGroup = new THREE.Group();
    ttGroup.position.set(0, 0.058, 0.02);
    rigGroup.add(ttGroup);

    var footGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.065, 24);
    [
      [-1.24, -0.92],
      [1.24, -0.92],
      [-1.24, 0.92],
      [1.24, 0.92]
    ].forEach(function (c) {
      var foot = new THREE.Mesh(footGeo, matteBlackMat);
      foot.position.set(c[0], 0.032, c[1]);
      foot.castShadow = true;
      ttGroup.add(foot);
    });

    var subChassis = new THREE.Mesh(new THREE.BoxGeometry(3.00, 0.062, 2.30), matteBlackMat);
    subChassis.position.set(0, 0.088, 0);
    subChassis.castShadow = true;
    ttGroup.add(subChassis);

    var plinthGeo = new THREE.ExtrudeGeometry(makeRoundedShape(3.14, 2.44, 0.038), {
      depth: 0.19,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 3
    });
    plinthGeo.rotateX(-Math.PI / 2);
    var plinth = new THREE.Mesh(plinthGeo, chalkPlinthMat);
    plinth.position.set(0, 0.125, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.userData.part = "deck";
    ttGroup.add(plinth);

    var platterCenter = new THREE.Vector3(-0.27, 0.33, 0.02);
    var platterGroup = new THREE.Group();
    platterGroup.position.copy(platterCenter);
    ttGroup.add(platterGroup);

    var platterRim = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.03, 0.092, 84), gunmetalRimMat);
    platterRim.position.y = 0.046;
    platterRim.castShadow = true;
    platterRim.receiveShadow = true;
    platterRim.userData.part = "deck";
    platterGroup.add(platterRim);

    var platterMatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, 0.022, 84), velvetPlatterMat);
    platterMatMesh.position.y = 0.098;
    platterMatMesh.receiveShadow = true;
    platterMatMesh.userData.part = "deck";
    platterGroup.add(platterMatMesh);

    var spindlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.175, 20), brightChromeMat);
    spindlePin.position.y = 0.15;
    platterGroup.add(spindlePin);

    var stylusShadowMat = new THREE.MeshBasicMaterial({
      map: createSoftRadialGlowTexture(THREE),
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    var stylusShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), stylusShadowMat);
    stylusShadowPlane.rotation.x = -Math.PI / 2;
    stylusShadowPlane.position.set(platterCenter.x + 0.72, platterCenter.y + 0.13, platterCenter.z + 0.42);
    ttGroup.add(stylusShadowPlane);

    var knobGroup = new THREE.Group();
    knobGroup.position.set(1.08, 0.33, 0.84);
    ttGroup.add(knobGroup);

    var knobCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.20, 0.018, 40), knobSilverMat);
    knobCollar.position.y = 0.009;
    knobCollar.userData.part = "knob";
    knobGroup.add(knobCollar);

    var knobDarkStep = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.032, 36), matteBlackMat);
    knobDarkStep.position.y = 0.028;
    knobDarkStep.userData.part = "knob";
    knobGroup.add(knobDarkStep);

    var knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.165, 0.105, 44), knobSilverMat);
    knobCap.position.y = 0.088;
    knobCap.castShadow = true;
    knobCap.userData.part = "knob";
    knobGroup.add(knobCap);

    var knobTopBevel = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.005, 10, 40), brightChromeMat);
    knobTopBevel.rotation.x = Math.PI / 2;
    knobTopBevel.position.y = 0.14;
    knobGroup.add(knobTopBevel);

    var knobTick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.082, 0.016), matteBlackMat);
    knobTick.position.set(0, 0.088, 0.161);
    knobGroup.add(knobTick);

    var ledMat = new THREE.MeshStandardMaterial({
      color: 0x2a2d34,
      emissive: 0x000000,
      roughness: 0.3
    });
    var pinholeLed = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14), ledMat);
    pinholeLed.position.set(0.80, 0.332, 0.87);
    ttGroup.add(pinholeLed);

    var powerPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.095),
      new THREE.MeshBasicMaterial({
        map: createPowerMarkTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    powerPlane.rotation.x = -Math.PI / 2;
    powerPlane.position.set(1.08, 0.332, 1.09);
    ttGroup.add(powerPlane);

    var gimRoot = new THREE.Group();
    gimRoot.position.set(1.14, 0.33, -0.66);
    ttGroup.add(gimRoot);

    var gimLower = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.205, 0.044, 40), brushedSilverMat);
    gimLower.position.y = 0.022;
    gimLower.castShadow = true;
    gimLower.userData.part = "arm";
    gimRoot.add(gimLower);

    var gimBlackBand = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.055, 32), matteBlackMat);
    gimBlackBand.position.y = 0.068;
    gimRoot.add(gimBlackBand);

    var gimUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.125, 0.065, 32), brushedSilverMat);
    gimUpper.position.y = 0.125;
    gimRoot.add(gimUpper);

    var gimShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 20), matteBlackMat);
    gimShaft.position.y = 0.19;
    gimRoot.add(gimShaft);

    var cueLeverPivot = new THREE.Group();
    cueLeverPivot.position.set(-0.18, 0.11, 0.10);
    gimRoot.add(cueLeverPivot);

    var cueStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 10), brightChromeMat);
    cueStem.rotation.x = Math.PI / 3;
    cueStem.position.set(0, 0.04, 0.06);
    cueStem.userData.part = "arm";
    cueLeverPivot.add(cueStem);

    var cueTip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12), matteBlackMat);
    cueTip.rotation.x = Math.PI / 3;
    cueTip.position.set(0, 0.08, 0.12);
    cueTip.userData.part = "arm";
    cueLeverPivot.add(cueTip);

    var armRestPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.21, 16), matteBlackMat);
    armRestPost.position.set(1.09, 0.43, 0.06);
    ttGroup.add(armRestPost);

    var armRestClip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.038, 0.045), matteBlackMat);
    armRestClip.position.set(1.09, 0.535, 0.06);
    ttGroup.add(armRestClip);

    var armYaw = new THREE.Group();
    armYaw.position.set(0, 0.235, 0);
    gimRoot.add(armYaw);

    var armPitch = new THREE.Group();
    armYaw.add(armPitch);

    var cwSilver = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.15, 32), brushedSilverMat);
    cwSilver.rotation.x = Math.PI / 2;
    cwSilver.position.set(0, 0.01, -0.22);
    cwSilver.castShadow = true;
    cwSilver.userData.part = "arm";
    armPitch.add(cwSilver);

    var cwBlackFace = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.055, 32), matteBlackMat);
    cwBlackFace.rotation.x = Math.PI / 2;
    cwBlackFace.position.set(0, 0.01, -0.13);
    armPitch.add(cwBlackFace);

    var armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, -0.30),
      new THREE.Vector3(0, 0.01, 0.05),
      new THREE.Vector3(-0.02, 0.01, 0.58),
      new THREE.Vector3(-0.08, 0.0, 1.06),
      new THREE.Vector3(-0.15, -0.01, 1.34)
    ]);
    var armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 44, 0.021, 16, false), brightChromeMat);
    armTube.castShadow = true;
    armTube.userData.part = "arm";
    armPitch.add(armTube);

    var hsGroup = new THREE.Group();
    hsGroup.position.set(-0.175, -0.016, 1.42);
    hsGroup.rotation.y = -0.26;
    armPitch.add(hsGroup);

    var hsBody = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.042, 0.23), matteBlackMat);
    hsBody.castShadow = true;
    hsBody.userData.part = "arm";
    hsGroup.add(hsBody);

    var hsCart = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.052, 0.14), matteBlackMat);
    hsCart.position.set(0, -0.035, 0.02);
    hsGroup.add(hsCart);

    var hsFinger = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.10, 10), brightChromeMat);
    hsFinger.rotation.z = -Math.PI / 2.3;
    hsFinger.position.set(0.082, 0.012, -0.02);
    hsGroup.add(hsFinger);

    [-0.94, 0.94].forEach(function (hx) {
      var hingeBlk = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.075, 0.09), matteBlackMat);
      hingeBlk.position.set(hx, 0.355, -1.19);
      ttGroup.add(hingeBlk);

      var hingeCap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.075), brushedSilverMat);
      hingeCap.position.set(hx, 0.398, -1.19);
      ttGroup.add(hingeCap);
    });

    var lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.365, -1.20);
    ttGroup.add(lidPivot);

    var acrylicGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.105,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    var lidW = 3.10;
    var lidH = 0.40;
    var lidD = 2.40;

    var lidTopPane = new THREE.Mesh(new THREE.PlaneGeometry(lidW, lidD), acrylicGlassMat);
    lidTopPane.rotation.x = -Math.PI / 2;
    lidTopPane.position.set(0, lidH, lidD / 2);
    lidTopPane.userData.part = "lid";
    lidPivot.add(lidTopPane);

    var lidFrontPane = new THREE.Mesh(new THREE.PlaneGeometry(lidW, lidH), acrylicGlassMat);
    lidFrontPane.position.set(0, lidH / 2, lidD);
    lidFrontPane.userData.part = "lid";
    lidPivot.add(lidFrontPane);

    var lidBackPane = new THREE.Mesh(new THREE.PlaneGeometry(lidW, lidH * 0.65), acrylicGlassMat);
    lidBackPane.position.set(0, lidH - (lidH * 0.65) / 2, 0);
    lidPivot.add(lidBackPane);

    [-lidW / 2, lidW / 2].forEach(function (sx) {
      var sidePane = new THREE.Mesh(new THREE.PlaneGeometry(lidD, lidH), acrylicGlassMat);
      sidePane.rotation.y = Math.PI / 2;
      sidePane.position.set(sx, lidH / 2, lidD / 2);
      lidPivot.add(sidePane);
    });

    var lidOuterLineMat = new THREE.LineBasicMaterial({
      color: 0x6b7280,
      transparent: true,
      opacity: 0.58
    });
    var lidEdgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(lidW, lidH, lidD)),
      lidOuterLineMat
    );
    lidEdgeLines.position.set(0, lidH / 2, lidD / 2);
    lidPivot.add(lidEdgeLines);

    var lidInnerLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(lidW - 0.045, lidH - 0.03, lidD - 0.045)),
      new THREE.LineBasicMaterial({ color: 0x9aa1ac, transparent: true, opacity: 0.28 })
    );
    lidInnerLines.position.set(0, lidH / 2 + 0.008, lidD / 2);
    lidPivot.add(lidInnerLines);

    /* ---- 3D Circular Infinite-Looping Vinyl Carousel Above Turntable ---- */
    var ringY = 2.18;
    var ringZ = -0.92;
    var ringRadiusX = 1.76;
    var ringRadiusZ = 0.82;

    var carouselGroup = new THREE.Group();
    carouselGroup.position.set(0, ringY, ringZ);
    rigGroup.add(carouselGroup);

    /* Subtle Horizontal Circular Brushed-Silver Orbit Halo Under the Ring */
    var orbitRingMat = new THREE.MeshStandardMaterial({
      color: 0xcbd2dc,
      metalness: 0.7,
      roughness: 0.25,
      transparent: true,
      opacity: 0.28
    });
    var orbitHalo = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.012, 12, 96), orbitRingMat);
    orbitHalo.rotation.x = Math.PI * 0.5;
    orbitHalo.scale.set(1.12, 0.54, 1);
    orbitHalo.position.set(0, 0.02, -0.02);
    carouselGroup.add(orbitHalo);

    var fallbackAccents = [
      "#8c2d25",
      "#9f1239",
      "#6d28d9",
      "#0f766e",
      "#15803d",
      "#0369a1",
      "#92400e",
      "#1d4ed8"
    ];

    var jacketGeo = new THREE.BoxGeometry(1.42, 1.42, 0.038);
    var peekDiscGeo = new THREE.CylinderGeometry(0.66, 0.66, 0.015, 64);

    var recordsData = recSpans.map(function (el, idx) {
      var title = el.getAttribute("data-title") || "Untitled";
      var artist = el.getAttribute("data-artist") || "";
      var initJacketTex = createEditorialJacketTexture(title, artist, idx);
      var initVinylTex = createVinylSurfaceTextures(null, fallbackAccents[idx % fallbackAccents.length]);

      var itemRoot = new THREE.Group();
      carouselGroup.add(itemRoot);

      var sleeveHolder = new THREE.Group();
      sleeveHolder.position.set(0, 0.73, 0);
      sleeveHolder.rotation.x = -0.06;
      itemRoot.add(sleeveHolder);

      var spineMat = new THREE.MeshStandardMaterial({
        color: 0xf1efe9,
        roughness: 0.65,
        transparent: true,
        opacity: 1
      });
      var frontMat = new THREE.MeshStandardMaterial({
        map: initJacketTex,
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.03,
        transparent: true,
        opacity: 1
      });
      var jacketMesh = new THREE.Mesh(jacketGeo, [
        spineMat,
        spineMat,
        spineMat,
        spineMat,
        frontMat,
        spineMat
      ]);
      jacketMesh.castShadow = true;
      jacketMesh.receiveShadow = true;
      jacketMesh.userData.recIndex = idx;
      sleeveHolder.add(jacketMesh);

      var edgeBlackMat = new THREE.MeshStandardMaterial({
        color: 0x0b0d10,
        roughness: 0.22,
        transparent: true,
        opacity: 1
      });
      var discMat = new THREE.MeshPhysicalMaterial({
        map: initVinylTex.map,
        bumpMap: initVinylTex.bump,
        bumpScale: 0.005,
        color: 0xffffff,
        roughness: 0.15,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
        transparent: true,
        opacity: 1
      });
      var peekDisc = new THREE.Mesh(peekDiscGeo, [edgeBlackMat, discMat, discMat]);
      peekDisc.rotation.x = Math.PI / 2;
      peekDisc.position.set(0, 0.17, -0.012);
      peekDisc.castShadow = true;
      peekDisc.userData.recIndex = idx;
      sleeveHolder.add(peekDisc);

      return {
        idx: idx,
        title: title,
        artist: artist,
        itunesId: el.getAttribute("data-itunes-id") || "",
        itunesQuery: el.getAttribute("data-itunes-query") || "",
        audioSrc: el.getAttribute("data-audio") || "",
        previewUrl: "",
        hasRealCover: false,
        jacketTex: initJacketTex,
        vinylTex: initVinylTex,
        itemRoot: itemRoot,
        sleeveHolder: sleeveHolder,
        jacketMesh: jacketMesh,
        spineMat: spineMat,
        frontMat: frontMat,
        peekDisc: peekDisc,
        edgeBlackMat: edgeBlackMat,
        discMat: discMat,
        curPeek: 0.17,
        curHoverScale: 1,
        curZLift: 0,
        curDelta: 0,
        curOpacity: 1
      };
    });

    var numRecords = recordsData.length;

    /* Shortest signed modular angular distance in [-N/2, +N/2) for infinite bi-directional looping */
    var wrapSigned = function (diff, n) {
      var m = ((diff % n) + n) % n;
      return m >= n * 0.5 ? m - n : m;
    };

    var getCenterRecordIdx = function (scrollVal) {
      return ((Math.round(scrollVal) % numRecords) + numRecords) % numRecords;
    };

    var heroEdgeBlackMat = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.22 });
    var initHeroTex = createVinylSurfaceTextures(null, "#8c2d25");
    var heroVinylMat = new THREE.MeshPhysicalMaterial({
      map: initHeroTex.map,
      bumpMap: initHeroTex.bump,
      bumpScale: 0.006,
      roughness: 0.13,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });
    var heroVinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.955, 0.955, 0.022, 84), [
      heroEdgeBlackMat,
      heroVinylMat,
      heroVinylMat
    ]);
    heroVinyl.castShadow = true;
    heroVinyl.receiveShadow = true;
    heroVinyl.visible = false;
    heroVinyl.userData.part = "vinyl";
    rigGroup.add(heroVinyl);

    var ctrl = {
      curScroll: 0,
      targetScroll: 0,
      scrollVel: 0,
      snapTimer: null,
      lastDetentSlot: 0,
      hoveredRec: -1,
      hoverUvX: 0.5,
      hoverUvY: 0.5,
      hoveredPart: "",
      lidHalfShield: false,
      loadedIdx: -1,
      pendingIdx: -1,
      phase: "idle",
      phaseT: 0,
      lidAngle: 0.06,
      armYaw: 0,
      armPitch: 0,
      targetArmYaw: 0,
      targetArmPitch: 0,
      seekGrooveRatio: 0,
      pendingSeekRatio: null,
      resumePlayback: false,
      cueAngle: 0.35,
      spinSpeed: 0,
      spinAngle: 0,
      railReveal: 0,
      dragMode: "",
      downX: 0,
      downY: 0,
      lastDragX: 0,
      dragStartScroll: 0,
      dragMoved: false,
      dragOrbitY: 0,
      curOrbitY: 0,
      tagTargetX: 200,
      tagTargetY: 22,
      tagCurX: 200,
      tagCurY: 22,
      tagInitialized: false,
      slotStartPos: new THREE.Vector3(),
      slotTopClearPos: new THREE.Vector3(),
      spindleLandPos: new THREE.Vector3()
    };

    var scheduleSnapToSlot = function (delayMs) {
      window.clearTimeout(ctrl.snapTimer);
      ctrl.snapTimer = window.setTimeout(function () {
        if (!ctrl.dragMode) {
          ctrl.targetScroll = Math.round(ctrl.targetScroll);
        }
      }, delayMs || 150);
    };

    var rotateRingToRecord = function (recIdx) {
      var delta = wrapSigned(recIdx - ctrl.targetScroll, numRecords);
      ctrl.targetScroll = Math.round(ctrl.targetScroll + delta);
      ctrl.scrollVel = 0;
    };

    var refreshSongTagContent = function () {
      if (!vTag || !vTagTitle || !vTagArtist) {
        return;
      }
      var hov = vinylDesk.classList.contains("is-hovered");
      var centerIdx = getCenterRecordIdx(ctrl.curScroll);
      var targetIdx =
        ctrl.hoveredRec >= 0
          ? ctrl.hoveredRec
          : hov
          ? centerIdx
          : ctrl.loadedIdx;

      if (targetIdx < 0 || targetIdx >= numRecords) {
        vTag.hidden = true;
        return;
      }
      var rec = recordsData[targetIdx];
      vTagTitle.textContent = rec.title;
      vTagArtist.textContent = rec.artist;

      var isLoadedThis = ctrl.loadedIdx === targetIdx;
      var isPlayingThis = isLoadedThis && ctrl.phase === "playing";
      var isPausedThis = isLoadedThis && ctrl.phase === "paused";
      if (vTagEq) {
        vTagEq.hidden = !(isPlayingThis || isPausedThis);
        vTagEq.classList.toggle("is-paused", isPausedThis);
      }
      vTag.hidden = false;
    };

    var projVec = new THREE.Vector3();
    var computeTagAnchorCoords = function () {
      if (!vTag || vTag.hidden) {
        return;
      }
      var sw = vStage.clientWidth || 400;
      var sh = vStage.clientHeight || 372;
      rigGroup.updateMatrixWorld(true);

      var centerIdx = getCenterRecordIdx(ctrl.curScroll);
      var targetIdx = ctrl.hoveredRec >= 0 ? ctrl.hoveredRec : centerIdx;
      var rec = targetIdx >= 0 ? recordsData[targetIdx] : null;
      var onVisibleRing = rec && carouselGroup.visible && Math.abs(rec.curDelta) < 1.65;

      if (
        onVisibleRing &&
        ctrl.hoveredPart !== "knob" &&
        ctrl.hoveredPart !== "arm" &&
        ctrl.hoveredPart !== "vinyl"
      ) {
        projVec.set(0, 1.74, 0.04);
        rec.itemRoot.localToWorld(projVec);
        projVec.project(vCamera);
        var halfTag = Math.max(54, (vTag.offsetWidth || 110) * 0.5);
        var px = (projVec.x * 0.5 + 0.5) * sw;
        var sV = sh / 271.2;
        var py = (-projVec.y * 0.5 + 0.5) * sh - 34 * sV;
        ctrl.tagTargetX = Math.max(halfTag + 6, Math.min(sw - halfTag - 6, px));
        ctrl.tagTargetY = Math.max(3, Math.min(sh - 50 * sV, py));
      } else {
        projVec.set(-0.25, 1.05, 0.45);
        ttGroup.localToWorld(projVec);
        projVec.project(vCamera);
        var halfT = Math.max(54, (vTag.offsetWidth || 110) * 0.5);
        ctrl.tagTargetX = Math.max(halfT + 8, Math.min(sw - halfT - 8, (projVec.x * 0.5 + 0.5) * sw));
        ctrl.tagTargetY = Math.max(12, Math.min(sh - 56, (-projVec.y * 0.5 + 0.5) * sh - 18));
      }

      if (!ctrl.tagInitialized) {
        ctrl.tagCurX = ctrl.tagTargetX;
        ctrl.tagCurY = ctrl.tagTargetY;
        ctrl.tagInitialized = true;
      }
    };

    clearVinylHover = function () {
      ctrl.hoveredRec = -1;
      ctrl.hoveredPart = "";
      refreshSongTagContent();
    };

    /* ---- Multi-Region & Collection-Aware Apple Music Cover + Audio Resolver ---- */
    var artistAliases = {
      "Hins Cheung": ["張敬軒", "张敬轩", "hins cheung"],
      "Joey Yung": ["容祖兒", "容祖儿", "joey yung"],
      "MC Cheung Tinfu": ["張天賦", "张天赋", "mc"],
      "Yoyo Sham": ["岑寧兒", "岑宁儿", "yoyo sham"],
      "Gordon Flanders": ["gordon flanders"],
      "Terence Lam": ["林家謙", "林家谦", "terence lam"],
      "Eason Chan": ["陳奕迅", "陈奕迅", "eason chan"],
      "Dear Jane": ["dear jane"]
    };

    recordsData.forEach(function (rec, idx) {
      var aliases = artistAliases[rec.artist] || [rec.artist.toLowerCase()];

      var matchArtist = function (r) {
        var aName = String((r && r.artistName) || "").toLowerCase();
        for (var a = 0; a < aliases.length; a += 1) {
          if (aName.indexOf(aliases[a].toLowerCase()) !== -1) {
            return true;
          }
        }
        return false;
      };

      var pickBestArtwork = function (results) {
        if (!results || !results.length) {
          return "";
        }
        var bestUrl = "";
        var bestSc = -999;
        for (var k = 0; k < results.length; k += 1) {
          var r = results[k];
          if (!r || !r.artworkUrl100) {
            continue;
          }
          var sc = matchArtist(r) ? 50 : 0;
          var tName = String(r.trackName || r.collectionName || "").toLowerCase();
          if (tName.indexOf("live") === -1) {
            sc += 12;
          }
          if (r.wrapperType === "track") {
            sc += 6;
          }
          if (sc > bestSc) {
            bestSc = sc;
            bestUrl = r.artworkUrl100;
          }
        }
        return bestUrl;
      };

      var pickBestPreview = function (results) {
        if (!results || !results.length) {
          return "";
        }
        var bestPrev = "";
        var bestSc = -999;
        for (var k = 0; k < results.length; k += 1) {
          var r = results[k];
          if (!r || !r.previewUrl) {
            continue;
          }
          var sc = matchArtist(r) ? 50 : 0;
          var tName = String(r.trackName || "").toLowerCase();
          if (tName.indexOf("live") === -1) {
            sc += 15;
          }
          if (tName.indexOf("instrumental") === -1 && tName.indexOf("伴奏") === -1 && tName.indexOf("karaoke") === -1) {
            sc += 15;
          }
          if (sc > bestSc) {
            bestSc = sc;
            bestPrev = r.previewUrl;
          }
        }
        return bestPrev;
      };

      var applyCoverImg = function (img) {
        var potCanvas = makeSafePotCoverCanvas(img);
        if (!potCanvas) {
          return false;
        }
        var coverTex = new THREE.CanvasTexture(potCanvas);
        coverTex.encoding = THREE.sRGBEncoding;
        coverTex.anisotropy = 4;
        coverTex.needsUpdate = true;
        rec.jacketTex = coverTex;
        rec.frontMat.map = coverTex;
        rec.frontMat.needsUpdate = true;
        rec.hasRealCover = true;

        rec.vinylTex = createVinylSurfaceTextures(potCanvas, fallbackAccents[idx % fallbackAccents.length]);
        rec.discMat.map = rec.vinylTex.map;
        rec.discMat.bumpMap = rec.vinylTex.bump;
        rec.discMat.needsUpdate = true;

        if (ctrl.loadedIdx === idx) {
          heroVinylMat.map = rec.vinylTex.map;
          heroVinylMat.bumpMap = rec.vinylTex.bump;
          heroVinylMat.needsUpdate = true;
        }
        return true;
      };

      var applyPayload = function (payload) {
        if (!payload || !payload.results || !payload.results.length) {
          return Promise.resolve(false);
        }
        if (!rec.previewUrl && !rec.audioSrc) {
          var prev = pickBestPreview(payload.results);
          if (prev) {
            rec.previewUrl = prev;
          }
        }
        if (!rec.hasRealCover) {
          var art100 = pickBestArtwork(payload.results);
          if (art100) {
            var hiRes = art100.replace(/100x100[a-z0-9_-]*/i, "600x600bb");
            return loadCleanImage(hiRes).then(function (img) {
              if (img) {
                applyCoverImg(img);
              }
              return Boolean(rec.hasRealCover && (rec.previewUrl || rec.audioSrc));
            });
          }
        }
        return Promise.resolve(Boolean(rec.hasRealCover && (rec.previewUrl || rec.audioSrc)));
      };

      var endpoints = [];
      if (rec.itunesId) {
        endpoints.push("https://itunes.apple.com/lookup?id=" + encodeURIComponent(rec.itunesId) + "&country=HK&entity=song");
        endpoints.push("https://itunes.apple.com/lookup?id=" + encodeURIComponent(rec.itunesId) + "&country=CN&entity=song");
        endpoints.push("https://itunes.apple.com/lookup?id=" + encodeURIComponent(rec.itunesId) + "&country=AU&entity=song");
        endpoints.push("https://itunes.apple.com/lookup?id=" + encodeURIComponent(rec.itunesId) + "&country=US&entity=song");
      }
      if (rec.itunesQuery) {
        endpoints.push("https://itunes.apple.com/search?term=" + encodeURIComponent(rec.itunesQuery) + "&country=HK&entity=song&limit=8");
        endpoints.push("https://itunes.apple.com/search?term=" + encodeURIComponent(rec.itunesQuery) + "&country=TW&entity=song&limit=8");
      }

      var stepEndpoint = function (epIdx) {
        if (epIdx >= endpoints.length || (rec.hasRealCover && (rec.previewUrl || rec.audioSrc))) {
          return;
        }
        jsonp(endpoints[epIdx]).then(applyPayload).then(function (done) {
          if (!done) {
            stepEndpoint(epIdx + 1);
          }
        });
      };
      stepEndpoint(0);
    });

    var synth = null;
    var stopSynth = function () {
      if (!synth) {
        return;
      }
      window.clearInterval(synth.timer);
      try {
        synth.noise.stop();
        synth.ctx.close();
      } catch (e) {}
      synth = null;
    };

    var startSynth = function () {
      stopSynth();
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        return;
      }
      var ctx = new Ctx();
      var b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      var ch = b.getChannelData(0);
      for (var i = 0; i < ch.length; i += 1) {
        ch[i] = Math.random() > 0.997 ? (Math.random() * 2 - 1) * 0.09 : (Math.random() * 2 - 1) * 0.0035;
      }
      var ns = ctx.createBufferSource();
      ns.buffer = b;
      ns.loop = true;
      var g = ctx.createGain();
      g.gain.value = 0.11;
      ns.connect(g);
      g.connect(ctx.destination);
      ns.start();
      var chords = [
        [261.6, 329.6, 392.0, 493.9],
        [220.0, 261.6, 329.6, 392.0],
        [174.6, 220.0, 261.6, 349.2],
        [196.0, 246.9, 293.7, 392.0]
      ];
      var step = 0;
      var playChord = function () {
        if (ctx.state === "suspended") {
          ctx.resume();
        }
        var now = ctx.currentTime;
        chords[step++ % chords.length].forEach(function (f) {
          var o = ctx.createOscillator();
          var og = ctx.createGain();
          o.frequency.value = f;
          og.gain.setValueAtTime(0.0001, now);
          og.gain.exponentialRampToValueAtTime(0.024, now + 0.15);
          og.gain.exponentialRampToValueAtTime(0.0008, now + 2.3);
          o.connect(og);
          og.connect(ctx.destination);
          o.start(now);
          o.stop(now + 2.4);
        });
      };
      playChord();
      synth = { ctx: ctx, noise: ns, timer: window.setInterval(playChord, 2400) };
    };

    var fadeTimer = null;
    var pauseAudioKeepPosition = function () {
      window.clearInterval(fadeTimer);
      if (audio) {
        audio.pause();
      }
      stopSynth();
      vinylDesk.classList.remove("is-spinning-idle");
      refreshSongTagContent();
    };

    var stopAudioReset = function () {
      pauseAudioKeepPosition();
      if (audio) {
        try {
          audio.currentTime = 0;
        } catch (e) {}
      }
      ctrl.seekGrooveRatio = 0;
      ledMat.color.setHex(0x2a2d34);
      ledMat.emissive.setHex(0x000000);
    };

    var startAudio = function (rec, resumeCurrentPos, customRatio) {
      ledMat.color.setHex(0xfffbeb);
      ledMat.emissive.setHex(0xf59e0b);
      vinylDesk.classList.add("is-spinning-idle");
      playMicroFoley("stylus");
      refreshSongTagContent();

      var src = rec.audioSrc || rec.previewUrl || "";
      if (audio && src) {
        var sameTrack = audio.getAttribute("data-current-src") === src;
        if (!sameTrack) {
          audio.src = src;
          audio.setAttribute("data-current-src", src);
        }
        audio.volume = 0.08;
        if (typeof customRatio === "number" && audio.duration > 0 && !isNaN(audio.duration)) {
          try {
            audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, customRatio * audio.duration));
          } catch (e) {}
        } else if (!resumeCurrentPos || !sameTrack || audio.ended) {
          try {
            audio.currentTime = 0;
          } catch (e) {}
        }
        var p = audio.play();
        if (p && p.then) {
          p.then(function () {
            if (typeof customRatio === "number" && audio.duration > 0 && !isNaN(audio.duration)) {
              try {
                audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, customRatio * audio.duration));
              } catch (e) {}
            }
            window.clearInterval(fadeTimer);
            fadeTimer = window.setInterval(function () {
              if (!audio || audio.paused) {
                window.clearInterval(fadeTimer);
                return;
              }
              if (audio.volume < 0.94) {
                audio.volume = Math.min(1, audio.volume + 0.08);
              } else {
                audio.volume = 1;
                window.clearInterval(fadeTimer);
              }
            }, 45);
          }).catch(function () {
            startSynth();
          });
        }
      } else {
        startSynth();
      }
    };

    /* Compute 3D extraction coordinates from the front-center slot of the circular carousel */
    var computeSlotTrajectory = function (recIdx) {
      var rec = recordsData[recIdx];
      var curX = rec ? rec.itemRoot.position.x : 0;
      var curZ = rec ? rec.itemRoot.position.z : ringRadiusZ - 0.34;
      var peekVal = rec ? rec.curPeek : 0.22;

      ctrl.slotStartPos.set(curX, ringY + 0.73 + peekVal, ringZ + curZ);
      ctrl.slotTopClearPos.set(curX * 0.4, ringY + 1.76, ringZ + curZ + 0.18);
      ctrl.spindleLandPos.set(
        ttGroup.position.x + platterCenter.x,
        ttGroup.position.y + platterCenter.y + 0.116,
        ttGroup.position.z + platterCenter.z
      );
    };

    var launchVinylFromCarousel = function (recIdx) {
      var rec = recordsData[recIdx];
      ctrl.loadedIdx = recIdx;
      ctrl.seekGrooveRatio = 0;
      rotateRingToRecord(recIdx);
      if (heroVinyl.parent !== rigGroup) {
        rigGroup.attach(heroVinyl);
      }
      computeSlotTrajectory(recIdx);
      playMicroFoley("paper");

      heroVinylMat.map = rec.vinylTex.map;
      heroVinylMat.bumpMap = rec.vinylTex.bump;
      heroVinylMat.needsUpdate = true;

      heroVinyl.position.copy(ctrl.slotStartPos);
      heroVinyl.rotation.set(Math.PI / 2 - 0.06, 0, 0);
      heroVinyl.scale.setScalar(0.69);
      heroVinyl.visible = true;

      ctrl.phase = "extracting_up";
      ctrl.phaseT = 0;
      ctrl.resumePlayback = false;
      ctrl.pendingSeekRatio = null;
      refreshSongTagContent();
    };

    var handleSelectRecord = function (recIdx) {
      if (recIdx < 0 || recIdx >= numRecords) {
        return;
      }
      if (
        ctrl.phase === "extracting_up" ||
        ctrl.phase === "arcing_to_platter" ||
        ctrl.phase === "returning_to_sleeve"
      ) {
        return;
      }
      userHasInteracted = true;

      /* If user clicks one of the faded side records on the circle, smoothly spin it into the solid center first! */
      var curDelta = wrapSigned(recIdx - ctrl.curScroll, numRecords);
      if (Math.abs(curDelta) > 0.38) {
        rotateRingToRecord(recIdx);
        playMicroFoley("detent");
        refreshSongTagContent();
        return;
      }

      if (audio && !audio.src) {
        try {
          audio.load();
        } catch (e) {}
      }
      if (ctrl.loadedIdx === recIdx && (ctrl.phase === "playing" || ctrl.phase === "paused")) {
        stopAudioReset();
        ctrl.pendingIdx = -1;
        rotateRingToRecord(recIdx);
        ctrl.phase = "lifting_arm";
        ctrl.phaseT = 0;
        return;
      }
      if (ctrl.loadedIdx >= 0) {
        stopAudioReset();
        ctrl.pendingIdx = recIdx;
        ctrl.phase = "lifting_arm";
        ctrl.phaseT = 0;
        return;
      }
      launchVinylFromCarousel(recIdx);
    };

    var toggleTurntableCuePause = function () {
      userHasInteracted = true;
      playMicroFoley("detent");
      if (ctrl.loadedIdx < 0) {
        var centerIdx = getCenterRecordIdx(ctrl.curScroll);
        launchVinylFromCarousel(centerIdx);
        return;
      }
      if (ctrl.phase === "playing") {
        pauseAudioKeepPosition();
        ctrl.phase = "paused";
        ctrl.targetArmPitch = 0.095;
        refreshSongTagContent();
      } else if (ctrl.phase === "paused") {
        ctrl.resumePlayback = true;
        ctrl.pendingSeekRatio = null;
        ctrl.phase = "dropping_arm";
        ctrl.phaseT = 0.62;
      }
    };

    var localVinylPt = new THREE.Vector3();
    var handleVinylGrooveClick = function (hit) {
      if (ctrl.loadedIdx < 0 || !hit || !hit.point) {
        toggleTurntableCuePause();
        return;
      }
      localVinylPt.copy(hit.point);
      platterGroup.worldToLocal(localVinylPt);
      var radialDist = Math.hypot(localVinylPt.x, localVinylPt.z);
      if (radialDist < 0.33) {
        toggleTurntableCuePause();
        return;
      }
      var ratio = Math.max(0, Math.min(0.95, (0.91 - radialDist) / 0.55));
      userHasInteracted = true;
      ctrl.seekGrooveRatio = ratio;
      ctrl.pendingSeekRatio = ratio;
      ctrl.resumePlayback = true;
      ctrl.phase = "dropping_arm";
      ctrl.phaseT = 0.48;
    };

    var raycaster = new THREE.Raycaster();
    var pointerNDC = new THREE.Vector2();
    var sleeveHitTargets = [];
    recordsData.forEach(function (r) {
      sleeveHitTargets.push(r.jacketMesh, r.peekDisc);
    });
    var hardwareHitTargets = [
      knobCap,
      knobCollar,
      knobDarkStep,
      armTube,
      hsBody,
      cwSilver,
      gimLower,
      cueStem,
      cueTip,
      heroVinyl,
      plinth,
      platterRim,
      platterMatMesh,
      lidTopPane,
      lidFrontPane
    ];

    var updateRayFromEvent = function (e) {
      var rect = vCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return false;
      }
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, vCamera);
      return true;
    };

    vCanvas.addEventListener("pointerdown", function (e) {
      var rect = vCanvas.getBoundingClientRect();
      var relY = rect.height ? (e.clientY - rect.top) / rect.height : 0.7;
      ctrl.dragMode = relY < 0.52 ? "ring" : "orbit";
      ctrl.downX = e.clientX;
      ctrl.downY = e.clientY;
      ctrl.lastDragX = e.clientX;
      ctrl.dragStartScroll = ctrl.targetScroll;
      ctrl.dragMoved = false;
      ctrl.scrollVel = 0;
      window.clearTimeout(ctrl.snapTimer);
      if (ctrl.dragMode === "ring") {
        vinylDesk.classList.add("is-ring-dragging");
      }
    });

    window.addEventListener(
      "pointermove",
      function (e) {
        if (!ctrl.dragMode) {
          return;
        }
        var dx = e.clientX - ctrl.downX;
        var dy = e.clientY - ctrl.downY;
        if (Math.hypot(dx, dy) > 5) {
          ctrl.dragMoved = true;
        }
        if (!ctrl.dragMoved) {
          return;
        }
        if (ctrl.dragMode === "ring") {
          var stepX = e.clientX - ctrl.lastDragX;
          ctrl.lastDragX = e.clientX;
          var slotsPerPx = 0.0115;
          /* Unbounded infinite circular rotation in either direction */
          ctrl.targetScroll = ctrl.dragStartScroll - dx * slotsPerPx;
          ctrl.scrollVel = -stepX * slotsPerPx * 18;
          vCanvas.style.cursor = "grabbing";
        } else if (ctrl.dragMode === "orbit") {
          ctrl.dragOrbitY = Math.max(-0.22, Math.min(0.22, dx * 0.0022));
          vCanvas.style.cursor = "grabbing";
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerup",
      function () {
        if (!ctrl.dragMode) {
          return;
        }
        if (ctrl.dragMode === "orbit") {
          ctrl.dragOrbitY = 0;
        }
        if (ctrl.dragMode === "ring") {
          vinylDesk.classList.remove("is-ring-dragging");
          scheduleSnapToSlot(220);
        }
        ctrl.dragMode = "";
      },
      { passive: true }
    );

    vCanvas.addEventListener("mousemove", function (e) {
      if (!vinylDesk.classList.contains("is-hovered") || ctrl.dragMode) {
        return;
      }
      if (!updateRayFromEvent(e)) {
        return;
      }

      var sHits = raycaster.intersectObjects(sleeveHitTargets, false);
      var foundRec = -1;
      for (var i = 0; i < sHits.length; i += 1) {
        var ri = sHits[i].object.userData.recIndex;
        if (
          typeof ri === "number" &&
          recordsData[ri] &&
          recordsData[ri].itemRoot.visible &&
          Math.abs(recordsData[ri].curDelta) < 1.85
        ) {
          foundRec = ri;
          if (sHits[i].uv) {
            ctrl.hoverUvX = sHits[i].uv.x;
            ctrl.hoverUvY = sHits[i].uv.y;
          }
          break;
        }
      }

      if (foundRec !== ctrl.hoveredRec) {
        ctrl.hoveredRec = foundRec;
        refreshSongTagContent();
      }

      if (foundRec >= 0) {
        ctrl.hoveredPart = "sleeve";
        vCanvas.style.cursor = "pointer";
        return;
      }

      var hwHits = raycaster.intersectObjects(hardwareHitTargets, false);
      var part = hwHits.length > 0 ? hwHits[0].object.userData.part || "" : "";
      ctrl.hoveredPart = part;

      if (part === "knob" || part === "arm" || part === "deck" || part === "lid" || (part === "vinyl" && ctrl.loadedIdx >= 0)) {
        vCanvas.style.cursor = "pointer";
      } else {
        var rect = vCanvas.getBoundingClientRect();
        var relY = rect.height ? (e.clientY - rect.top) / rect.height : 0.7;
        vCanvas.style.cursor = relY < 0.52 ? "ew-resize" : "grab";
      }
    });

    vCanvas.addEventListener("click", function (e) {
      if (ctrl.dragMoved) {
        ctrl.dragMoved = false;
        return;
      }
      if (!updateRayFromEvent(e)) {
        return;
      }
      var sHits = raycaster.intersectObjects(sleeveHitTargets, false);
      for (var i = 0; i < sHits.length; i += 1) {
        var ri = sHits[i].object.userData.recIndex;
        if (
          typeof ri === "number" &&
          recordsData[ri] &&
          recordsData[ri].itemRoot.visible &&
          Math.abs(recordsData[ri].curDelta) < 1.85
        ) {
          handleSelectRecord(ri);
          return;
        }
      }
      var hwHits = raycaster.intersectObjects(hardwareHitTargets, false);
      if (hwHits.length > 0) {
        var topHit = hwHits[0];
        var part = topHit.object.userData.part || "";
        if (part === "lid") {
          ctrl.lidHalfShield = !ctrl.lidHalfShield;
          playMicroFoley("detent");
        } else if (part === "vinyl") {
          handleVinylGrooveClick(topHit);
        } else {
          toggleTurntableCuePause();
        }
      }
    });

    if (vWake) {
      vWake.addEventListener("click", function () {
        toggleTurntableCuePause();
      });
    }

    /* Infinite Bi-Directional Circular Wheel / Trackpad Scrolling */
    vinylDesk.addEventListener(
      "wheel",
      function (e) {
        if (!vinylDesk.classList.contains("is-hovered")) {
          return;
        }
        e.preventDefault();
        userHasInteracted = true;
        var rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        ctrl.targetScroll += rawDelta * 0.0042;
        ctrl.scrollVel = 0;
        scheduleSnapToSlot(150);
      },
      { passive: false }
    );

    if (audio) {
      audio.addEventListener("ended", function () {
        pauseAudioKeepPosition();
        ctrl.phase = "paused";
        ctrl.targetArmYaw = 0;
        ctrl.targetArmPitch = 0;
        refreshSongTagContent();
      });
    }

    var clock = new THREE.Clock();
    var elapsed = 0;
    var brightWhite = new THREE.Color(0xffffff);
    var fadedSideTint = new THREE.Color(0xeeece6);
    var hsWorldTmp = new THREE.Vector3();

    var tickVinyl = function () {
      window.requestAnimationFrame(tickVinyl);
      var dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      var hov = vinylDesk.classList.contains("is-hovered");
      var inFlight =
        ctrl.phase === "extracting_up" ||
        ctrl.phase === "arcing_to_platter" ||
        ctrl.phase === "returning_to_sleeve";

      /* Inertial circular glide + detent tick when passing each slot */
      if (ctrl.dragMode !== "ring" && Math.abs(ctrl.scrollVel) > 0.004) {
        ctrl.targetScroll += ctrl.scrollVel * dt;
        ctrl.scrollVel *= Math.pow(0.06, dt);
      }
      ctrl.curScroll += (ctrl.targetScroll - ctrl.curScroll) * Math.min(1, dt * 11.5);

      var curRoundedSlot = Math.round(ctrl.curScroll);
      if (curRoundedSlot !== ctrl.lastDetentSlot) {
        ctrl.lastDetentSlot = curRoundedSlot;
        playMicroFoley("sprocket");
        refreshSongTagContent();
      }

      ctrl.curOrbitY += (ctrl.dragOrbitY - ctrl.curOrbitY) * Math.min(1, dt * 10);
      rigGroup.rotation.y = baseRigRotY + ctrl.curOrbitY;

      var tx = baseCam.x + (hov ? mouseNormX * 0.24 : mouseNormX * 0.09);
      var ty = baseCam.y + (hov ? -mouseNormY * 0.14 : 0);
      vCamera.position.x += (tx - vCamera.position.x) * Math.min(1, dt * 5.2);
      vCamera.position.y += (ty - vCamera.position.y) * Math.min(1, dt * 5.2);
      vCamera.lookAt(lookAtPt);

      var openAngle = ctrl.lidHalfShield && !inFlight ? 0.39 : 0.78;
      var targetLid = hov || inFlight ? openAngle : ctrl.phase === "playing" ? 0.24 : 0.06;
      ctrl.lidAngle += (targetLid - ctrl.lidAngle) * Math.min(1, dt * 6.8);
      lidPivot.rotation.x = -ctrl.lidAngle;

      var targetLidLineOp = ctrl.hoveredPart === "lid" ? 0.80 : 0.58;
      lidOuterLineMat.opacity += (targetLidLineOp - lidOuterLineMat.opacity) * Math.min(1, dt * 10);

      var targetReveal = hov || inFlight ? 1 : 0;
      ctrl.railReveal += (targetReveal - ctrl.railReveal) * Math.min(1, dt * 8.5);
      carouselGroup.visible = ctrl.railReveal > 0.015;

      if (carouselGroup.visible) {
        var ringScale = 0.88 + 0.12 * ctrl.railReveal;
        carouselGroup.scale.setScalar(ringScale);
        carouselGroup.position.y = ringY - (1 - ctrl.railReveal) * 0.24;
        orbitRingMat.opacity = 0.26 * ctrl.railReveal;

        recordsData.forEach(function (rec, idx) {
          /* Circular modular offset delta in [-N/2, +N/2) */
          var delta = wrapSigned(idx - ctrl.curScroll, numRecords);
          rec.curDelta = delta;
          var absD = Math.abs(delta);

          /* Hide far-back arc (> 2.35 slots) so back-facing transparent sleeves stay clean */
          if (absD > 2.35) {
            rec.itemRoot.visible = false;
            return;
          }
          rec.itemRoot.visible = true;

          var theta = (delta / numRecords) * Math.PI * 2;
          var cx = Math.sin(theta) * ringRadiusX;
          var cz = Math.cos(theta) * ringRadiusZ - 0.34;
          var cy = (1 - Math.cos(theta)) * 0.04;

          /* Center record (absD ~ 0) is 100% SOLID (opacity 1.0);
             Left & Right flanking records fade softly along the circle! */
          var centerFocus = 1 - smoothstep(0.0, 0.88, absD);
          var outerFade = 1 - smoothstep(1.35, 2.32, absD);
          var baseRingOp = (0.33 + 0.67 * centerFocus) * outerFade * ctrl.railReveal;
          var isRecHov = ctrl.hoveredRec === idx;
          var finalOp = Math.min(1, baseRingOp + (isRecHov && absD > 0.35 ? 0.16 : 0));
          rec.curOpacity = finalOp;

          var isSolidCenter = finalOp > 0.92 && absD < 0.32;
          rec.frontMat.opacity = finalOp;
          rec.spineMat.opacity = finalOp;
          rec.discMat.opacity = finalOp;
          rec.edgeBlackMat.opacity = finalOp;
          rec.frontMat.depthWrite = isSolidCenter;
          rec.spineMat.depthWrite = isSolidCenter;
          rec.discMat.depthWrite = isSolidCenter;
          rec.edgeBlackMat.depthWrite = isSolidCenter;

          /* Render order: farthest faded side sleeves first, solid front-center last */
          var rOrder = Math.round((3 - absD) * 10);
          rec.jacketMesh.renderOrder = rOrder;
          rec.peekDisc.renderOrder = rOrder;

          var targetHovSc = isRecHov ? 1.04 : 1.0;
          rec.curHoverScale += (targetHovSc - rec.curHoverScale) * Math.min(1, dt * 11);
          var ringDepthScale = 0.76 + 0.32 * (0.5 + 0.5 * Math.cos(theta));
          rec.itemRoot.scale.setScalar(ringDepthScale * rec.curHoverScale);
          rec.itemRoot.position.set(cx, cy, cz);

          rec.frontMat.color.lerp(centerFocus > 0.6 ? brightWhite : fadedSideTint, Math.min(1, dt * 10));

          var isOnTurntable = idx === ctrl.loadedIdx;
          rec.peekDisc.visible = !isOnTurntable;

          var targetPeek = isRecHov && !isOnTurntable ? 0.45 : 0.22;
          rec.curPeek += (targetPeek - rec.curPeek) * Math.min(1, dt * 11.5);
          rec.peekDisc.position.y = rec.curPeek;
          if (isRecHov && !isOnTurntable) {
            rec.peekDisc.rotation.y += dt * 0.68;
          }

          /* Tangent circular angle on side sleeves + magnetic cursor tilt on hover */
          var circleTurnY = -Math.sin(theta) * 0.46;
          var targetRotX = isRecHov ? -0.015 + (0.5 - ctrl.hoverUvY) * 0.12 : -0.06;
          var targetRotY = circleTurnY + (isRecHov ? (ctrl.hoverUvX - 0.5) * 0.14 : 0);
          var targetZLift = isRecHov ? 0.06 : 0;

          rec.sleeveHolder.rotation.x += (targetRotX - rec.sleeveHolder.rotation.x) * Math.min(1, dt * 11);
          rec.sleeveHolder.rotation.y += (targetRotY - rec.sleeveHolder.rotation.y) * Math.min(1, dt * 11);
          rec.curZLift += (targetZLift - rec.curZLift) * Math.min(1, dt * 11);
          rec.sleeveHolder.position.z = rec.curZLift;
        });
      }

      var progRatio = ctrl.seekGrooveRatio || 0;
      if (audio && audio.duration > 0 && !isNaN(audio.duration) && !audio.paused) {
        progRatio = Math.max(0, Math.min(1, audio.currentTime / audio.duration));
        ctrl.seekGrooveRatio = progRatio;
      }
      var grooveTrackYaw = -0.44 - progRatio * 0.12;

      if (ctrl.phase === "extracting_up") {
        computeSlotTrajectory(ctrl.loadedIdx);
        ctrl.phaseT = Math.min(1, ctrl.phaseT + dt / 0.32);
        var ue = easeOutCubic(ctrl.phaseT);
        heroVinyl.position.lerpVectors(ctrl.slotStartPos, ctrl.slotTopClearPos, ue);
        heroVinyl.rotation.set(Math.PI / 2 - 0.06, ue * 0.25, 0);
        heroVinyl.scale.setScalar(0.69 + 0.07 * ue);

        if (ctrl.phaseT >= 1) {
          ctrl.phase = "arcing_to_platter";
          ctrl.phaseT = 0;
        }
      } else if (ctrl.phase === "arcing_to_platter") {
        ctrl.phaseT = Math.min(1, ctrl.phaseT + dt / 0.58);
        var ua = easeInOutCubic(ctrl.phaseT);
        heroVinyl.position.lerpVectors(ctrl.slotTopClearPos, ctrl.spindleLandPos, ua);
        heroVinyl.position.z += Math.sin(ua * Math.PI) * 1.12;
        heroVinyl.position.y += Math.sin(ua * Math.PI) * 0.22;
        heroVinyl.rotation.set((1 - ua) * (Math.PI / 2 - 0.06), 0.25 + ua * Math.PI * 0.75, 0);
        heroVinyl.scale.setScalar(0.76 + 0.24 * ua);

        if (ctrl.phaseT >= 1) {
          platterGroup.attach(heroVinyl);
          heroVinyl.position.set(0, 0.116, 0);
          heroVinyl.rotation.set(0, 0, 0);
          heroVinyl.scale.setScalar(1);
          ctrl.phase = "dropping_arm";
          ctrl.phaseT = 0;
        }
      } else if (ctrl.phase === "dropping_arm") {
        ctrl.phaseT = Math.min(1, ctrl.phaseT + dt / 0.54);
        var p = ctrl.phaseT;
        var destYaw = grooveTrackYaw;
        ctrl.targetArmYaw = destYaw * easeInOutCubic(Math.min(1, p / 0.78));
        ctrl.targetArmPitch =
          p < 0.72
            ? 0.105 * Math.sin((p / 0.72) * Math.PI * 0.5)
            : 0.105 * (1 - (p - 0.72) / 0.28) - 0.018 * ((p - 0.72) / 0.28);

        if (ctrl.phaseT >= 1) {
          ctrl.targetArmYaw = destYaw;
          ctrl.targetArmPitch = -0.018;
          ctrl.phase = "playing";
          var seekR = ctrl.pendingSeekRatio;
          ctrl.pendingSeekRatio = null;
          startAudio(recordsData[ctrl.loadedIdx], Boolean(ctrl.resumePlayback), seekR);
          ctrl.resumePlayback = false;
        }
      } else if (ctrl.phase === "playing") {
        ctrl.targetArmYaw = grooveTrackYaw;
        ctrl.targetArmPitch = -0.018 + Math.sin(ctrl.spinAngle) * 0.0028;
      } else if (ctrl.phase === "paused") {
        var pulse = 0.28 + 0.22 * (Math.sin(elapsed * 3.2) * 0.5 + 0.5);
        ledMat.color.setHex(0xfef3c7);
        ledMat.emissive.setRGB(0.96 * pulse, 0.62 * pulse, 0.04 * pulse);
      } else if (ctrl.phase === "lifting_arm") {
        ctrl.phaseT = Math.min(1, ctrl.phaseT + dt / 0.38);
        var lp = ctrl.phaseT;
        ctrl.targetArmPitch = lp < 0.4 ? 0.11 * (lp / 0.4) : 0.11 * (1 - (lp - 0.4) / 0.6);
        ctrl.targetArmYaw = ctrl.armYaw * (1 - easeInOutCubic(lp));

        if (ctrl.phaseT >= 1) {
          ctrl.targetArmYaw = 0;
          ctrl.targetArmPitch = 0;
          rotateRingToRecord(ctrl.loadedIdx);
          rigGroup.attach(heroVinyl);
          computeSlotTrajectory(ctrl.loadedIdx);
          playMicroFoley("paper");
          ctrl.phase = "returning_to_sleeve";
          ctrl.phaseT = 0;
        }
      } else if (ctrl.phase === "returning_to_sleeve") {
        computeSlotTrajectory(ctrl.loadedIdx);
        ctrl.phaseT = Math.min(1, ctrl.phaseT + dt / 0.52);
        var ur = ctrl.phaseT;
        if (ur < 0.65) {
          var u1 = easeInOutCubic(ur / 0.65);
          heroVinyl.position.lerpVectors(ctrl.spindleLandPos, ctrl.slotTopClearPos, u1);
          heroVinyl.position.z += Math.sin(u1 * Math.PI) * 1.05;
          heroVinyl.rotation.set(u1 * (Math.PI / 2 - 0.06), (1 - u1) * 0.6, 0);
          heroVinyl.scale.setScalar(1 - 0.37 * u1);
        } else {
          var u2 = easeInOutCubic((ur - 0.65) / 0.35);
          heroVinyl.position.lerpVectors(ctrl.slotTopClearPos, ctrl.slotStartPos, u2);
          heroVinyl.rotation.set(Math.PI / 2 - 0.06, 0, 0);
          heroVinyl.scale.setScalar(0.63 - 0.08 * u2);
        }

        if (ctrl.phaseT >= 1) {
          heroVinyl.visible = false;
          ctrl.loadedIdx = -1;
          if (ctrl.pendingIdx >= 0) {
            var nxt = ctrl.pendingIdx;
            ctrl.pendingIdx = -1;
            launchVinylFromCarousel(nxt);
          } else {
            ctrl.phase = "idle";
            refreshSongTagContent();
          }
        }
      }

      ctrl.armYaw += (ctrl.targetArmYaw - ctrl.armYaw) * Math.min(1, dt * 14);
      ctrl.armPitch += (ctrl.targetArmPitch - ctrl.armPitch) * Math.min(1, dt * 14);
      armYaw.rotation.y = ctrl.armYaw;
      armPitch.rotation.x = -ctrl.armPitch;

      if (ctrl.loadedIdx >= 0 && ctrl.armYaw < -0.25) {
        hsGroup.getWorldPosition(hsWorldTmp);
        ttGroup.worldToLocal(hsWorldTmp);
        stylusShadowPlane.position.x = hsWorldTmp.x;
        stylusShadowPlane.position.z = hsWorldTmp.z;
        stylusShadowPlane.position.y = platterCenter.y + 0.129;
        var proxShadow = Math.max(0, Math.min(1, 1 - (ctrl.armPitch + 0.02) * 7));
        stylusShadowMat.opacity = 0.52 * proxShadow;
      } else {
        stylusShadowMat.opacity = 0;
      }

      var targetCue = ctrl.phase === "playing" ? -0.18 : 0.38;
      ctrl.cueAngle += (targetCue - ctrl.cueAngle) * Math.min(1, dt * 10);
      cueLeverPivot.rotation.x = -ctrl.cueAngle;

      var targetKnobY = ctrl.hoveredPart === "knob" ? 0.094 : 0.088;
      knobCap.position.y += (targetKnobY - knobCap.position.y) * Math.min(1, dt * 14);
      knobTopBevel.position.y = knobCap.position.y + 0.052;

      var targetKnobRot = ctrl.phase === "playing" ? -0.62 : ctrl.phase === "paused" ? -0.28 : 0;
      knobCap.rotation.y += (targetKnobRot - knobCap.rotation.y) * Math.min(1, dt * 9);
      knobTick.position.x = Math.sin(knobCap.rotation.y) * 0.161;
      knobTick.position.y = knobCap.position.y;
      knobTick.position.z = Math.cos(knobCap.rotation.y) * 0.161;
      knobTick.rotation.y = knobCap.rotation.y;

      var targetSpin = ctrl.phase === "playing" ? -3.49 : 0;
      ctrl.spinSpeed += (targetSpin - ctrl.spinSpeed) * Math.min(1, dt * 3.8);
      ctrl.spinAngle += ctrl.spinSpeed * dt;
      platterGroup.rotation.y = ctrl.spinAngle;
      if (heroVinyl.parent === platterGroup && heroVinyl.visible) {
        heroVinyl.rotation.z = Math.sin(ctrl.spinAngle) * 0.003;
      }

      if (hov && vTag && vTag.hidden) {
        refreshSongTagContent();
      }
      computeTagAnchorCoords();
      if (vTag && !vTag.hidden) {
        ctrl.tagCurX += (ctrl.tagTargetX - ctrl.tagCurX) * Math.min(1, dt * 15);
        ctrl.tagCurY += (ctrl.tagTargetY - ctrl.tagCurY) * Math.min(1, dt * 15);
        vTag.style.setProperty("--tx", ctrl.tagCurX.toFixed(1) + "px");
        vTag.style.setProperty("--ty", ctrl.tagCurY.toFixed(1) + "px");
      }

      vRenderer.render(vScene, vCamera);
    };

    tickVinyl();

    var syncVinylSize = function () {
      var nw = vStage.clientWidth || 292;
      var nh = vStage.clientHeight || 271;
      vCamera.aspect = nw / nh;
      vCamera.updateProjectionMatrix();
      vRenderer.setSize(nw, nh, false);
    };
    window.addEventListener("resize", syncVinylSize);
    if (window.ResizeObserver) { new window.ResizeObserver(syncVinylSize).observe(vStage); }
  };

  /* ---- 8. Boot Both 3D Desk Scenes ---- */
  ensureThree().then(function (THREE) {
    if (!THREE) {
      return;
    }
    initRolls3D(THREE);
    initVinyl3D(THREE);
  });
})();
