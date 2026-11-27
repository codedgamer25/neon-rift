((function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, { childList: !0, subtree: !0 });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      (t.credentials =
        e.crossOrigin === `use-credentials`
          ? `include`
          : e.crossOrigin === `anonymous`
            ? `omit`
            : `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})(),
  (window.NR = window.NR || {}),
  (function (e) {
    for (
      var t = {
          " ": `...../...../...../...../...../...../.....`,
          A: `.###./#...#/#...#/#####/#...#/#...#/#...#`,
          B: `####./#...#/#...#/####./#...#/#...#/####.`,
          C: `.###./#...#/#..../#..../#..../#...#/.###.`,
          D: `####./#...#/#...#/#...#/#...#/#...#/####.`,
          E: `#####/#..../#..../####./#..../#..../#####`,
          F: `#####/#..../#..../####./#..../#..../#....`,
          G: `.###./#...#/#..../#.###/#...#/#...#/.###.`,
          H: `#...#/#...#/#...#/#####/#...#/#...#/#...#`,
          I: `.###./..#../..#../..#../..#../..#../.###.`,
          J: `..###/...#./...#./...#./...#./#..#./.##..`,
          K: `#...#/#..#./#.#../##.../#.#../#..#./#...#`,
          L: `#..../#..../#..../#..../#..../#..../#####`,
          M: `#...#/##.##/#.#.#/#...#/#...#/#...#/#...#`,
          N: `#...#/##..#/#.#.#/#..##/#...#/#...#/#...#`,
          O: `.###./#...#/#...#/#...#/#...#/#...#/.###.`,
          P: `####./#...#/#...#/####./#..../#..../#....`,
          Q: `.###./#...#/#...#/#...#/#.#.#/#..#./.##.#`,
          R: `####./#...#/#...#/####./#.#../#..#./#...#`,
          S: `.####/#..../#..../.###./....#/....#/####.`,
          T: `#####/..#../..#../..#../..#../..#../..#..`,
          U: `#...#/#...#/#...#/#...#/#...#/#...#/.###.`,
          V: `#...#/#...#/#...#/#...#/#...#/.#.#./..#..`,
          W: `#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#`,
          X: `#...#/#...#/.#.#./..#../.#.#./#...#/#...#`,
          Y: `#...#/#...#/.#.#./..#../..#../..#../..#..`,
          Z: `#####/....#/...#./..#../.#.../#..../#####`,
          0: `.###./#...#/#..##/#.#.#/##..#/#...#/.###.`,
          1: `..#../.##../..#../..#../..#../..#../.###.`,
          2: `.###./#...#/....#/...#./..#../.#.../#####`,
          3: `####./....#/....#/.###./....#/....#/####.`,
          4: `#..#./#..#./#..#./#####/...#./...#./...#.`,
          5: `#####/#..../#..../####./....#/....#/####.`,
          6: `..##./.#.../#..../####./#...#/#...#/.###.`,
          7: `#####/....#/...#./..#../.#.../.#.../.#...`,
          8: `.###./#...#/#...#/.###./#...#/#...#/.###.`,
          9: `.###./#...#/#...#/.####/....#/...#./.##..`,
          ".": `...../...../...../...../...../.##../.##..`,
          ",": `...../...../...../...../.##../.##../.#...`,
          ":": `...../.##../.##../...../.##../.##../.....`,
          ";": `...../.##../.##../...../.##../.##../.#...`,
          "!": `..#../..#../..#../..#../..#../...../..#..`,
          "?": `.###./#...#/....#/..##./..#../...../..#..`,
          "'": `..#../..#../...../...../...../...../.....`,
          '"': `.#.#./.#.#./...../...../...../...../.....`,
          "-": `...../...../...../#####/...../...../.....`,
          "+": `...../..#../..#../#####/..#../..#../.....`,
          "*": `...../.#.#./..#../#####/..#../.#.#./.....`,
          "/": `....#/....#/...#./..#../.#.../#..../#....`,
          "\\": `#..../#..../.#.../..#../...#./....#/....#`,
          "(": `...#./..#../.#.../.#.../.#.../..#../...#.`,
          ")": `.#.../..#../...#./...#./...#./..#../.#...`,
          "[": `..###/..#../..#../..#../..#../..#../..###`,
          "]": `###../..#../..#../..#../..#../..#../###..`,
          "<": `...#./..#../.#.../#..../.#.../..#../...#.`,
          ">": `.#.../..#../...#./....#/...#./..#../.#...`,
          "%": `##..#/##.#./...#./..#../.#.../#.##./..##.`,
          "#": `.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.`,
          "&": `.##../#..#./#.#../.#.../#.#.#/#..#./.##.#`,
          "=": `...../...../#####/...../#####/...../.....`,
          _: `...../...../...../...../...../...../#####`,
          "|": `..#../..#../..#../..#../..#../..#../..#..`,
          "^": `..#../.#.#./#...#/...../...../...../.....`,
          "~": `...../...../.##.#/#..#./...../...../.....`,
          "←": `...../..#../.#.../#####/.#.../..#../.....`,
          "→": `...../..#../...#./#####/...#./..#../.....`,
          "↑": `..#../.###./#.#.#/..#../..#../..#../.....`,
          "↓": `...../..#../..#../#.#.#/.###./..#../.....`,
          "•": `...../...../..#../.###./..#../...../.....`,
        },
        n = 5,
        r = 7,
        i = Object.keys(t),
        a = {},
        o = {},
        s = 0;
      s < i.length;
      s++
    )
      a[i[s]] = s;
    var c = {
        "#3b3060": `#8d80b8`,
        "#6a5a92": `#bcaee0`,
        "#a798c9": `#ece4ff`,
        "#149fc9": `#57f7ff`,
        "#b81c8f": `#ff45c8`,
        "#d18e17": `#ffd24a`,
        "#4e2699": `#8a54f0`,
        "#12a865": `#54ffa8`,
        "#b01e33": `#ff4d5f`,
        "#c4491a": `#ff8a3c`,
      },
      l = `#05030c`;
    function u() {
      return !!(e.save && e.save.readable && e.save.readable());
    }
    function d(e, a, s) {
      var c = e + `|` + a + `|` + (s || `-`),
        l = o[c];
      if (l) return l;
      var u = s ? a : 0,
        d = n * a + u * 2,
        f = r * a + u * 2,
        p = document.createElement(`canvas`),
        m,
        h,
        g;
      ((p.width = i.length * d), (p.height = f), (m = p.getContext(`2d`)));
      function _(e, o, s) {
        m.fillStyle = e;
        for (var c = 0; c < i.length; c++)
          for (var l = t[i[c]].split(`/`), f = c * d + u, p = 0; p < r; p++)
            for (var h = 0; h < n; h++)
              l[p] &&
                l[p][h] === `#` &&
                m.fillRect(f + h * a + o, u + p * a + s, a, a);
      }
      if (s)
        for (g = -1; g <= 1; g++)
          for (h = -1; h <= 1; h++) (h || g) && _(s, h * a, g * a);
      return (_(e, 0, 0), (l = o[c] = { c: p, cw: d, ch: f, pad: u }), l);
    }
    function f(e, t, r) {
      ((t ||= 1), (r ??= t));
      var i = String(e).length;
      return i ? i * (n * t + r) - r : 0;
    }
    function p(e, t, n, r, i) {
      i ||= {};
      var a = i.s || 1,
        o = i.track == null ? a : i.track,
        s = i.col || `#f6f2ff`,
        d = String(t).toUpperCase(),
        p = i.outline,
        h = i.shadow,
        g;
      return (
        u() && ((s = c[s] || s), p || ((p = l), (h = null))),
        (g = f(d, a, o)),
        i.align === `center`
          ? (n = Math.round(n - g / 2))
          : i.align === `right` && (n = Math.round(n - g)),
        (n = Math.round(n)),
        (r = Math.round(r)),
        h &&
          m(
            e,
            d,
            n + (i.sox == null ? a : i.sox),
            r + (i.soy == null ? a : i.soy),
            a,
            o,
            h,
            null,
          ),
        m(e, d, n, r, a, o, s, p),
        g
      );
    }
    function m(e, t, r, i, o, s, c, l) {
      for (
        var u = d(c, o, l), f = n * o + s, p = 0, m = r, h;
        p < t.length;
        p++, m += f
      )
        ((h = a[t[p]]),
          (h ??= a[`?`]),
          e.drawImage(
            u.c,
            h * u.cw,
            0,
            u.cw,
            u.ch,
            m - u.pad,
            i - u.pad,
            u.cw,
            u.ch,
          ));
    }
    e.font = {
      draw: p,
      width: f,
      H: r,
      W: n,
      glyphs: t,
      readable: u,
      has: function (e) {
        return !!t[e];
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    e.cfg = { W: 480, H: 270, TILE: 16, STEP: 1e3 / 60 };
    var t = (e.util = {
      clamp: function (e, t, n) {
        return e < t ? t : e > n ? n : e;
      },
      lerp: function (e, t, n) {
        return e + (t - e) * n;
      },
      approach: function (e, t, n) {
        return e < t ? Math.min(e + n, t) : Math.max(e - n, t);
      },
      sign: function (e) {
        return e < 0 ? -1 : +(e > 0);
      },
      dist: function (e, t, n, r) {
        return Math.hypot(n - e, r - t);
      },
      aabb: function (e, t) {
        return (
          e.x < t.x + t.w &&
          e.x + e.w > t.x &&
          e.y < t.y + t.h &&
          e.y + e.h > t.y
        );
      },
      rectsOverlap: function (e, t, n, r, i, a, o, s) {
        return e < i + o && e + n > i && t < a + s && t + r > a;
      },
      pad: function (e, t) {
        for (e = `` + e; e.length < t;) e = `0` + e;
        return e;
      },
      fmtTime: function (e) {
        var n = Math.floor(e / 60),
          r = Math.floor(n / 60);
        return t.pad(r, 2) + `:` + t.pad(n % 60, 2);
      },
      comma: function (e) {
        return String(Math.floor(e)).replace(/\B(?=(\d{3})+(?!\d))/g, `,`);
      },
      angTo: function (e, t, n, r) {
        return Math.atan2(r - t, n - e);
      },
    });
    function n(e) {
      var t = e >>> 0 || 1,
        n = {
          seed: function (e) {
            return ((t = e >>> 0 || 1), n);
          },
          f: function () {
            t = (t + 1831565813) >>> 0;
            var e = t;
            return (
              (e = Math.imul(e ^ (e >>> 15), e | 1)),
              (e ^= e + Math.imul(e ^ (e >>> 7), e | 61)),
              ((e ^ (e >>> 14)) >>> 0) / 4294967296
            );
          },
          range: function (e, t) {
            return e + n.f() * (t - e);
          },
          i: function (e, t) {
            return Math.floor(e + n.f() * (t - e + 1));
          },
          chance: function (e) {
            return n.f() < e;
          },
          pick: function (e) {
            return e[Math.floor(n.f() * e.length)];
          },
          sign: function () {
            return n.f() < 0.5 ? -1 : 1;
          },
          shuffle: function (e) {
            for (var t = e.length - 1; t > 0; t--) {
              var r = Math.floor(n.f() * (t + 1)),
                i = e[t];
              ((e[t] = e[r]), (e[r] = i));
            }
            return e;
          },
        };
      return n;
    }
    ((e.makeRng = n),
      (e.rng = n(1337)),
      (e.rnd = n(Date.now() & 2147483647 || 7)));
    var r = {
        left: [`KeyA`, `ArrowLeft`],
        right: [`KeyD`, `ArrowRight`],
        up: [`KeyW`, `ArrowUp`],
        down: [`KeyS`, `ArrowDown`],
        jump: [`KeyW`, `ArrowUp`, `Space`],
        melee: [`KeyJ`],
        shoot: [`KeyK`],
        special: [`KeyL`],
        pause: [`KeyP`, `Escape`],
        confirm: [`Enter`, `Space`, `KeyJ`, `NumpadEnter`],
        cancel: [`Escape`, `Backspace`],
        swap: [`KeyQ`, `ShiftLeft`],
        restart: [`KeyR`],
      },
      i = {},
      a = {},
      o = {},
      s = {
        ArrowLeft: 1,
        ArrowRight: 1,
        ArrowUp: 1,
        ArrowDown: 1,
        Space: 1,
        Tab: 1,
        Backspace: 1,
        KeyP: 1,
      },
      c = (e.input = {
        mouse: { x: -99, y: -99, down: !1, clicked: !1, moved: !1 },
        numKey: 0,
        anyHit: !1,
        touch: !1,
        coarse: !1,
        down: function (e) {
          var t = r[e];
          if (!t) return !1;
          for (var n = 0; n < t.length; n++) if (i[t[n]]) return !0;
          return !1;
        },
        hit: function (e) {
          var t = r[e];
          if (!t) return !1;
          for (var n = 0; n < t.length; n++) if (a[t[n]]) return !0;
          return !1;
        },
        released: function (e) {
          var t = r[e];
          if (!t) return !1;
          for (var n = 0; n < t.length; n++) if (o[t[n]]) return !0;
          return !1;
        },
        axis: function () {
          return +!!c.down(`right`) - !!c.down(`left`);
        },
        key: function (e) {
          return !!i[e];
        },
        keyHit: function (e) {
          return !!a[e];
        },
        set: function (e, t) {
          t
            ? (i[e] || ((a[e] = !0), (c.anyHit = !0)), (i[e] = !0))
            : i[e] && ((i[e] = !1), (o[e] = !0));
        },
        endFrame: function () {
          ((a = {}),
            (o = {}),
            (c.numKey = 0),
            (c.anyHit = !1),
            (c.mouse.clicked = !1),
            (c.mouse.moved = !1));
        },
        clear: function () {
          ((i = {}), (a = {}), (o = {}));
        },
      });
    function l(t) {
      (window.addEventListener(
        `keydown`,
        function (t) {
          if (t.repeat) {
            s[t.code] && t.preventDefault();
            return;
          }
          ((i[t.code] = !0),
            (a[t.code] = !0),
            (c.anyHit = !0),
            t.code.indexOf(`Digit`) === 0 && (c.numKey = +t.code.slice(5)),
            s[t.code] && t.preventDefault(),
            e.audio && e.audio.unlock && e.audio.unlock());
        },
        !1,
      ),
        window.addEventListener(
          `keyup`,
          function (e) {
            ((i[e.code] = !1), (o[e.code] = !0));
          },
          !1,
        ),
        window.addEventListener(`blur`, function () {
          c.clear();
        }));
      function n(n) {
        var r = t.getBoundingClientRect();
        ((c.mouse.x = ((n.clientX - r.left) / r.width) * e.cfg.W),
          (c.mouse.y = ((n.clientY - r.top) / r.height) * e.cfg.H),
          (c.mouse.moved = !0));
      }
      (t.addEventListener(`mousemove`, n, !1),
        t.addEventListener(
          `mousedown`,
          function (t) {
            (n(t),
              (c.mouse.down = !0),
              (c.mouse.clicked = !0),
              (c.anyHit = !0),
              e.audio && e.audio.unlock && e.audio.unlock());
          },
          !1,
        ),
        window.addEventListener(
          `mouseup`,
          function () {
            c.mouse.down = !1;
          },
          !1,
        ),
        t.addEventListener(`contextmenu`, function (e) {
          e.preventDefault();
        }));
      function r(n) {
        for (
          var r = t.getBoundingClientRect(), i = [], a, o = 0;
          o < n.length;
          o++
        )
          ((a = n[o]),
            i.push({
              x: ((a.clientX - r.left) / r.width) * e.cfg.W,
              y: ((a.clientY - r.top) / r.height) * e.cfg.H,
            }));
        return i;
      }
      function l(t) {
        return function (n) {
          (n.cancelable && n.preventDefault(),
            (c.touch = !0),
            e.audio && e.audio.unlock && e.audio.unlock());
          var i = r(n.touches),
            a = t === `start` ? r(n.changedTouches) : [];
          if (e.touch) {
            e.touch.feed(i, a, t);
            return;
          }
          a.length &&
            ((c.mouse.x = a[0].x),
            (c.mouse.y = a[0].y),
            (c.mouse.clicked = !0),
            (c.mouse.moved = !0),
            (c.anyHit = !0));
        };
      }
      (t.addEventListener(`touchstart`, l(`start`), { passive: !1 }),
        t.addEventListener(`touchmove`, l(`move`), { passive: !1 }),
        t.addEventListener(`touchend`, l(`end`), { passive: !1 }),
        t.addEventListener(`touchcancel`, l(`end`), { passive: !1 }));
      try {
        c.coarse = !!(
          window.matchMedia && matchMedia(`(pointer: coarse)`).matches
        );
      } catch {}
    }
    var u = (e.engine = {
      canvas: null,
      ctx: null,
      frames: 0,
      fps: 60,
      running: !1,
      slow: 0,
      init: function (t) {
        return (
          (u.canvas = t),
          (u.ctx = t.getContext(`2d`, { alpha: !1 })),
          (u.ctx.imageSmoothingEnabled = !1),
          l(t),
          e.touch && e.touch.init && e.touch.init(t),
          u
        );
      },
      start: function (t, n) {
        ((u.update = t), (u.render = n), (u.running = !0));
        var r = performance.now(),
          i = 0,
          a = r,
          o = 0;
        function s(t) {
          if ((requestAnimationFrame(s), !u.running)) {
            r = t;
            return;
          }
          var n = t - r;
          ((r = t), n > 250 && (n = e.cfg.STEP), (i += n));
          for (var c = 0; i >= e.cfg.STEP && c++ < 6;)
            ((i -= e.cfg.STEP), u.tick());
          (u.render(),
            o++,
            t - a > 500 &&
              ((u.fps = Math.round((o * 1e3) / (t - a))), (o = 0), (a = t)));
        }
        requestAnimationFrame(s);
      },
      tick: function () {
        if ((u.frames++, u.slow > 0 && (u.slow--, u.frames % 3))) {
          e.input.endFrame();
          return;
        }
        u.update() !== !1 && e.input.endFrame();
      },
      step: function (e) {
        for (var t = 0; t < (e || 1); t++) u.tick();
        u.render();
      },
    });
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = `neonrift.v1`,
      n = null;
    function r() {
      try {
        return !!(
          (window.matchMedia && matchMedia(`(pointer: coarse)`).matches) ||
          navigator.maxTouchPoints > 0 ||
          `ontouchstart` in window
        );
      } catch {
        return !1;
      }
    }
    function i() {
      return {
        settings: {
          master: 0.8,
          music: 0.6,
          sfx: 0.8,
          bloom: !0,
          scanlines: !0,
          shake: !0,
          aberration: !0,
          flashes: !0,
          readable: !1,
          fps: !1,
          touch: r(),
        },
        unlocked: [!0, !1, !1],
        scores: [],
        seen: { howto: !1, warn: !1 },
      };
    }
    function a() {
      try {
        var e = localStorage.getItem(t);
        if (!e) return i();
        var n = JSON.parse(e),
          r = i();
        for (var a in r) a in n || (n[a] = r[a]);
        for (var o in r.settings)
          o in n.settings || (n.settings[o] = r.settings[o]);
        for (var s in r.seen) s in n.seen || (n.seen[s] = r.seen[s]);
        return (
          (!Array.isArray(n.unlocked) || n.unlocked.length !== 3) &&
            (n.unlocked = r.unlocked),
          (n.unlocked[0] = !0),
          Array.isArray(n.scores) || (n.scores = []),
          (n.scores = n.scores.filter(function (e) {
            return (
              e &&
              typeof e == `object` &&
              !Array.isArray(e) &&
              typeof e.score == `number` &&
              Number.isFinite(e.score)
            );
          })),
          n
        );
      } catch {
        return i();
      }
    }
    var o = (e.save = {
      data: null,
      load: function () {
        return ((o.data = n || a()), o.data);
      },
      flush: function () {
        n = o.data;
        try {
          return (localStorage.setItem(t, JSON.stringify(o.data)), !0);
        } catch {
          return !1;
        }
      },
      get settings() {
        return o.data.settings;
      },
      readable: function () {
        return !!(o.data && o.data.settings.readable);
      },
      flashes: function () {
        return !!(o.data && o.data.settings.flashes);
      },
      unlocked: function (e) {
        return !!o.data.unlocked[e];
      },
      unlock: function (e) {
        return (
          e >= 0 &&
          e < 3 &&
          !o.data.unlocked[e] &&
          ((o.data.unlocked[e] = !0), o.flush(), !0)
        );
      },
      best: function () {
        return o.data.scores.length ? o.data.scores[0].score : 0;
      },
      addScore: function (e) {
        var t = e.score > o.best();
        return (
          (e.date = new Date().toISOString().slice(0, 10)),
          o.data.scores.push(e),
          o.data.scores.sort(function (e, t) {
            return t.score - e.score;
          }),
          (o.data.scores = o.data.scores.slice(0, 10)),
          o.flush(),
          t
        );
      },
      scores: function () {
        return o.data.scores;
      },
      wipe: function () {
        ((o.data = i()), o.flush());
      },
    });
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    e.pal = {
      ink: `#08040f`,
      out: `#130b24`,
      night: `#0d0720`,
      wht: `#f7f2ff`,
      gry: `#a798c9`,
      gry2: `#6a5a92`,
      gry3: `#3b3060`,
      cy: `#57f7ff`,
      cyD: `#149fc9`,
      cyL: `#d3fdff`,
      cyX: `#0b6d8c`,
      mg: `#ff45c8`,
      mgD: `#b81c8f`,
      mgL: `#ffb0e9`,
      mgX: `#7a1260`,
      vi: `#8a54f0`,
      viD: `#4e2699`,
      viL: `#c9a6ff`,
      viX: `#2c1461`,
      yl: `#ffd24a`,
      ylD: `#d18e17`,
      ylL: `#fff0b0`,
      rd: `#ff4d5f`,
      rdD: `#b01e33`,
      rdL: `#ff9aa5`,
      rdX: `#6d1020`,
      gn: `#54ffa8`,
      gnD: `#12a865`,
      gnL: `#c2ffdd`,
      gnX: `#0a5c3a`,
      or: `#ff8a3c`,
      orD: `#c4491a`,
      bl: `#3a6bff`,
      blD: `#1b2f9c`,
      skin: `#f2c49b`,
      skinD: `#c2865c`,
      skinS: `#8c5237`,
      hair: `#2a2440`,
      hairL: `#4a3f70`,
      coat: `#241a44`,
      coatL: `#3b2b6d`,
      coatD: `#140d2b`,
      metal: `#7c86a8`,
      metalL: `#b9c2dd`,
      metalD: `#414863`,
      metalS: `#232838`,
    };
    function t(e, t) {
      var n = document.createElement(`canvas`);
      ((n.width = Math.max(1, Math.round(e))),
        (n.height = Math.max(1, Math.round(t))));
      var r = n.getContext(`2d`);
      return (
        (r.imageSmoothingEnabled = !1),
        { c: n, x: r, w: n.width, h: n.height }
      );
    }
    function n(e, n, r) {
      var i = t(e, n);
      return (r(i.x, i.w, i.h), i.c);
    }
    function r(e, t, r, i) {
      for (var a = [], o = 0; o < e; o++)
        a.push(
          n(t, r, function (t, n, r) {
            i(t, o, e > 1 ? o / e : 0, n, r);
          }),
        );
      return a;
    }
    function i(e, t, n, r, i, a) {
      ((e.fillStyle = a), e.fillRect(t | 0, n | 0, r | 0, i | 0));
    }
    function a(e, t, n, r, i, a) {
      ((r ||= 0), (i ||= 0), (a ||= 1));
      for (var o = 0; o < t.length; o++)
        for (var s = t[o], c = 0; c < s.length; c++) {
          var l = s[c];
          if (l !== `.` && l !== ` `) {
            var u = n[l];
            u && ((e.fillStyle = u), e.fillRect(r + c * a, i + o * a, a, a));
          }
        }
    }
    function o(n, r, i) {
      i ||= 1;
      for (var a = t(n.width + i * 2, n.height + i * 2), o, s = -i; s <= i; s++)
        for (o = -i; o <= i; o++) (o || s) && a.x.drawImage(n, i + o, i + s);
      return (
        (a.x.globalCompositeOperation = `source-in`),
        (a.x.fillStyle = r || e.pal.ink),
        a.x.fillRect(0, 0, a.w, a.h),
        (a.x.globalCompositeOperation = `source-over`),
        a.x.drawImage(n, i, i),
        a.c
      );
    }
    function s(e, n) {
      var r = t(e.width, e.height);
      return (
        r.x.drawImage(e, 0, 0),
        (r.x.globalCompositeOperation = `source-in`),
        (r.x.fillStyle = n),
        r.x.fillRect(0, 0, r.w, r.h),
        r.c
      );
    }
    function c(e, t, n, r, i, a, o) {
      ((o ||= 1),
        (e.fillStyle = a),
        (t = Math.round(t)),
        (n = Math.round(n)),
        (r = Math.round(r)),
        (i = Math.round(i)));
      for (
        var s = Math.abs(r - t),
          c = Math.abs(i - n),
          l = t < r ? 1 : -1,
          u = n < i ? 1 : -1,
          d = s - c,
          f = (o - 1) >> 1,
          p,
          m = 0;
        m < 900 && (e.fillRect(t - f, n - f, o, o), t !== r || n !== i);
        m++
      )
        ((p = d * 2),
          p > -c && ((d -= c), (t += l)),
          p < s && ((d += s), (n += u)));
    }
    function l(e, t, n, r, a, o, s, l) {
      var u = t + Math.cos(r) * a,
        d = n + Math.sin(r) * a;
      return (
        c(e, t, n, u, d, s, o),
        l && i(e, Math.round(u) - (o >> 1), Math.round(d) - (o >> 1), o, o, l),
        { x: u, y: d }
      );
    }
    function u(e, t, n, r, i) {
      e.fillStyle = i;
      for (var a = -r; a <= r; a++) {
        var o = Math.floor(Math.sqrt(Math.max(0, r * r - a * a)));
        e.fillRect(Math.round(t - o), Math.round(n + a), o * 2 + 1, 1);
      }
    }
    function d(e, t, n, r, i, a) {
      ((a ||= 1), (e.fillStyle = i));
      for (var o = Math.max(10, Math.round(r * 7)), s = 0; s < o; s++) {
        var c = (s / o) * Math.PI * 2;
        e.fillRect(
          Math.round(t + Math.cos(c) * r),
          Math.round(n + Math.sin(c) * r),
          a,
          a,
        );
      }
    }
    function f(e, t, n, r, a, o) {
      (i(e, t + 1, n, r - 2, 1, o),
        i(e, t + 1, n + a - 1, r - 2, 1, o),
        i(e, t, n + 1, 1, a - 2, o),
        i(e, t + r - 1, n + 1, 1, a - 2, o));
    }
    function p(e, t, n, r, i, a, o) {
      ((o ||= 2), (e.fillStyle = a));
      for (var s = 0; s < i; s++)
        for (var c = s % o; c < r; c += o) e.fillRect(t + c, n + s, 1, 1);
    }
    function m(e, t, n, r, i, a) {
      for (
        var o = e.createLinearGradient(0, n, 0, n + i), s = 0;
        s < a.length;
        s++
      )
        o.addColorStop(a[s][0], a[s][1]);
      ((e.fillStyle = o), e.fillRect(t, n, r, i));
    }
    function h(e, t, n, r, i, a) {
      var o = e.createRadialGradient(t, n, 0, t, n, r);
      (o.addColorStop(0, i),
        o.addColorStop(1, a),
        (e.fillStyle = o),
        e.fillRect(t - r, n - r, r * 2, r * 2));
    }
    function g(e, t, n, r, i, a, o, s) {
      for (var c = 0; c < o; c++)
        ((e.fillStyle = a[Math.floor(s.f() * a.length)]),
          e.fillRect(
            t + Math.floor(s.f() * r),
            n + Math.floor(s.f() * i),
            1,
            1,
          ));
    }
    e.paint = {
      cv: t,
      bake: n,
      frames: r,
      px: i,
      map: a,
      outline: o,
      silhouette: s,
      line: c,
      limb: l,
      circle: u,
      ring: d,
      rrect: f,
      dither: p,
      vgrad: m,
      radial: h,
      speckle: g,
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = 40,
      i = 34,
      a = 20,
      o = 32,
      s = 21;
    Math.PI / 2;
    var c = -Math.PI / 2,
      l = `#080512`;
    function u(e, n, r, i, a, o, s, c, l, u, d, f) {
      var p = t.limb(e, n, r, i, a, c, u),
        m = t.limb(e, p.x, p.y, o, s, l, d);
      return (
        f && t.px(e, Math.round(m.x) - 2, Math.round(m.y) - 1, 4, 2, f),
        m
      );
    }
    function d(e, r, i, a, o) {
      var s = Math.round(r),
        c = Math.round(i);
      (t.circle(e, s, c, 5, n.coatD),
        t.px(e, s - 5, c - 2, 10, 6, n.coatD),
        t.circle(e, s, c - 1, 4, n.coat),
        t.px(e, s - 6, c - 3, 3, 6, n.coatD),
        t.px(e, s - 7, c + 1, 2, 3, n.coatD),
        t.px(e, s + 2, c - 4, 4, 3, n.coatD),
        t.px(e, s, c - 1, 5, 4, l),
        t.px(e, s + 1, c, 3, 1, o || n.cy),
        t.px(e, s + 3, c, 1, 1, n.cyL),
        t.px(e, s + 4, c - 2, 1, 3, n.cyD),
        t.px(e, s - 3, c + 4, 7, 2, n.coat),
        t.px(e, s - 6, c + 5, 4, 2, n.coatD));
    }
    function f(e, r, i, a, o) {
      for (var s = 9, c = 0, l, u, d, f; c <= s; c++)
        ((l = c / s),
          (u = r + (a - r) * l),
          (d = i + (o - i) * l),
          (f = 3 + l * 1.6),
          t.px(
            e,
            Math.round(u - f),
            Math.round(d),
            Math.round(f * 2),
            1,
            c > 5 ? n.coat : n.coatD,
          ));
      (t.px(e, Math.round(a) - 3, Math.round(o), 6, 1, n.coatL),
        t.line(e, r + 3, i - 1, a + 3, o + 1, n.cyD, 1),
        t.px(e, Math.round(a) + 2, Math.round(o) + 1, 1, 2, n.cy),
        t.line(e, r - 3, i - 1, a - 3, o + 1, n.viX, 1),
        t.px(e, Math.round(r) - 4, Math.round(i) - 1, 8, 2, `#1d1340`));
    }
    function p(e, r, i, a) {
      for (var o = 0, s, c, l; o < 11; o++)
        ((s = r + Math.cos(a) * o * 0.95),
          (c = i + Math.sin(a) * o * 0.85),
          (l = o > 7 ? 2 : o > 4 ? 3 : 4),
          t.px(
            e,
            Math.round(s - l / 2),
            Math.round(c),
            l,
            1,
            o > 6 ? n.coatD : n.coat,
          ));
      (t.px(
        e,
        Math.round(r + Math.cos(a) * 3),
        Math.round(i + Math.sin(a) * 2.6),
        1,
        3,
        n.coatL,
      ),
        t.px(
          e,
          Math.round(r + Math.cos(a) * 10) - 1,
          Math.round(i + Math.sin(a) * 8.5),
          2,
          1,
          n.coatD,
        ));
    }
    function m(e, r, i, a, o) {
      var s = r + Math.cos(a) * o,
        c = i + Math.sin(a) * o;
      (t.line(e, r, i, s, c, n.cyX, 5),
        t.line(e, r, i, s, c, n.cyD, 4),
        t.line(e, r + Math.cos(a) * 2, i + Math.sin(a) * 2, s, c, n.cy, 3),
        t.line(e, r + Math.cos(a) * 3, i + Math.sin(a) * 3, s, c, n.cyL, 2),
        t.line(e, r + Math.cos(a) * 4, i + Math.sin(a) * 4, s, c, n.wht, 1),
        t.line(e, r - Math.cos(a) * 3, i - Math.sin(a) * 3, r, i, n.metalS, 3),
        t.line(
          e,
          r + Math.cos(a + 1.57) * 2,
          i + Math.sin(a + 1.57) * 2,
          r - Math.cos(a + 1.57) * 2,
          i - Math.sin(a + 1.57) * 2,
          n.metal,
          1,
        ));
    }
    function h(e, r, i, a) {
      var o = Math.cos(a),
        s = Math.sin(a);
      (t.line(e, r - o, i - s, r + o * 6, i + s * 6, n.metalS, 3),
        t.line(e, r + o, i + s, r + o * 6, i + s * 6, n.metalD, 1),
        t.px(
          e,
          Math.round(r + o * 6.5) - 1,
          Math.round(i + s * 6.5) - 1,
          2,
          2,
          n.cyD,
        ),
        t.line(
          e,
          r - o * 1.5 + s * 1,
          i - s * 1.5 - o * 1,
          r - o * 1.5 + s * 3.5,
          i - s * 1.5 - o * 3.5,
          n.metalS,
          2,
        ));
    }
    function g(e, t) {
      var r = a + (t.hx || 0),
        i = s + (t.hy || 0),
        o = t.ta == null ? c : t.ta,
        l = r + Math.cos(o) * 8,
        g = i + Math.sin(o) * 8,
        _ = l + Math.cos(o + (t.ha || 0)) * 5.5,
        v = g + Math.sin(o + (t.ha || 0)) * 5.5,
        y,
        b;
      (p(e, r, i, t.tail == null ? 2.9 : t.tail),
        (y = u(
          e,
          l - 1,
          g + 1,
          t.armB[0],
          5,
          t.armB[1],
          5,
          3,
          2,
          n.coatD,
          n.coatD,
          null,
        )),
        u(
          e,
          r - 1,
          i,
          t.legB[0],
          6,
          t.legB[1],
          6,
          4,
          3,
          n.coatD,
          n.coatD,
          n.hair,
        ),
        !t.bladeFront &&
          t.blade !== 0 &&
          m(e, y.x, y.y, t.bladeA, t.bladeLen || 13),
        f(e, r, i, l, g),
        u(
          e,
          r + 1,
          i,
          t.legF[0],
          6,
          t.legF[1],
          6,
          4,
          3,
          n.coatL,
          n.coat,
          n.metalD,
        ),
        d(e, _, v, o, t.glow),
        (b = u(
          e,
          l + 1,
          g + 1,
          t.armF[0],
          5,
          t.armF[1],
          5,
          3,
          2,
          n.coat,
          n.coatL,
          n.hair,
        )),
        t.gun !== 0 && h(e, b.x, b.y, t.gunA == null ? t.armF[1] : t.gunA),
        t.bladeFront &&
          t.blade !== 0 &&
          m(e, y.x, y.y, t.bladeA, t.bladeLen || 13));
    }
    var _ = {
      idle: [
        {
          hy: 0,
          legF: [1.62, 1.55],
          legB: [1.5, 1.6],
          armF: [1.75, 1.95],
          armB: [1.9, 2.2],
          bladeA: 2.5,
          gunA: 1.9,
          tail: 2.85,
        },
        {
          hy: -1,
          legF: [1.6, 1.55],
          legB: [1.5, 1.6],
          armF: [1.72, 1.9],
          armB: [1.86, 2.15],
          bladeA: 2.45,
          gunA: 1.86,
          tail: 2.8,
        },
        {
          hy: 0,
          legF: [1.62, 1.55],
          legB: [1.5, 1.6],
          armF: [1.75, 1.95],
          armB: [1.9, 2.2],
          bladeA: 2.5,
          gunA: 1.9,
          tail: 2.9,
        },
        {
          hy: 0,
          ta: c + 0.05,
          legF: [1.6, 1.58],
          legB: [1.52, 1.6],
          armF: [1.78, 2],
          armB: [1.94, 2.25],
          bladeA: 2.55,
          gunA: 1.95,
          tail: 3,
        },
      ],
      run: [
        {
          hy: -1,
          ta: c + 0.2,
          legF: [1.05, 1.5],
          legB: [2.15, 2.35],
          armF: [2.1, 2.5],
          armB: [1.15, 1.5],
          bladeA: 1.2,
          gunA: 2.4,
          tail: 3.15,
        },
        {
          hy: 0,
          ta: c + 0.22,
          legF: [1.3, 1.75],
          legB: [1.95, 2.6],
          armF: [2.25, 2.6],
          armB: [1.35, 1.7],
          bladeA: 1.5,
          gunA: 2.5,
          tail: 3.25,
        },
        {
          hy: 1,
          ta: c + 0.18,
          legF: [1.55, 1.62],
          legB: [1.7, 2.7],
          armF: [2.05, 2.45],
          armB: [1.6, 1.95],
          bladeA: 1.9,
          gunA: 2.35,
          tail: 3.1,
        },
        {
          hy: -1,
          ta: c + 0.2,
          legF: [2.15, 2.35],
          legB: [1.05, 1.5],
          armF: [1.15, 1.55],
          armB: [2.1, 2.45],
          bladeA: 2.6,
          gunA: 1.4,
          tail: 3.15,
        },
        {
          hy: 0,
          ta: c + 0.22,
          legF: [1.95, 2.6],
          legB: [1.3, 1.75],
          armF: [1.35, 1.7],
          armB: [2.25, 2.6],
          bladeA: 2.75,
          gunA: 1.55,
          tail: 3.25,
        },
        {
          hy: 1,
          ta: c + 0.18,
          legF: [1.7, 2.7],
          legB: [1.55, 1.62],
          armF: [1.6, 1.95],
          armB: [2.05, 2.4],
          bladeA: 2.5,
          gunA: 1.8,
          tail: 3.1,
        },
      ],
      jump: [
        {
          hy: -1,
          ta: c - 0.12,
          legF: [1.1, 0.85],
          legB: [1.75, 2.5],
          armF: [1.2, 0.8],
          armB: [2.3, 2.7],
          bladeA: 2.9,
          gunA: 0.9,
          tail: 3.3,
        },
        {
          hy: 0,
          ta: c - 0.05,
          legF: [1.25, 1.1],
          legB: [1.8, 2.3],
          armF: [1.4, 1.1],
          armB: [2.2, 2.5],
          bladeA: 2.7,
          gunA: 1.2,
          tail: 3.2,
        },
        {
          hy: 1,
          ta: c + 0.1,
          legF: [1.35, 1.45],
          legB: [1.85, 1.9],
          armF: [1.9, 2.3],
          armB: [1.5, 1.2],
          bladeA: 1,
          gunA: 2.2,
          tail: 2.6,
        },
      ],
      attack: [
        {
          hy: 0,
          ta: c - 0.18,
          legF: [1.5, 1.5],
          legB: [1.85, 1.95],
          armF: [1.9, 2.2],
          armB: [-1.5, -1.1],
          bladeA: -1,
          bladeFront: 1,
          tail: 2.7,
        },
        {
          hy: -1,
          ta: c + 0.1,
          legF: [1.35, 1.5],
          legB: [1.95, 2.1],
          armF: [1.8, 2.1],
          armB: [-0.5, 0],
          bladeA: 0.15,
          bladeFront: 1,
          bladeLen: 15,
          tail: 3,
        },
        {
          hy: 1,
          ta: c + 0.25,
          legF: [1.2, 1.55],
          legB: [2, 2.2],
          armF: [1.7, 2],
          armB: [0.45, 0.75],
          bladeA: 0.9,
          bladeFront: 1,
          bladeLen: 15,
          tail: 3.15,
        },
        {
          hy: 0,
          ta: c + 0.12,
          legF: [1.45, 1.5],
          legB: [1.9, 2.05],
          armF: [1.75, 2],
          armB: [1.15, 1.6],
          bladeA: 1.7,
          bladeFront: 1,
          tail: 3,
        },
      ],
      attack2: [
        {
          hy: 2,
          ta: c + 0.3,
          legF: [1.35, 1.62],
          legB: [1.95, 2.15],
          armF: [2, 2.3],
          armB: [2.3, 2.6],
          bladeA: 2.5,
          bladeFront: 1,
          bladeLen: 14,
          tail: 3.2,
        },
        {
          hy: 0,
          ta: c + 0.12,
          legF: [1.45, 1.55],
          legB: [1.9, 2.05],
          armF: [1.85, 2.15],
          armB: [1.5, 1.85],
          bladeA: 1.55,
          bladeFront: 1,
          bladeLen: 15,
          tail: 3.05,
        },
        {
          hy: -1,
          ta: c - 0.1,
          legF: [1.55, 1.5],
          legB: [1.8, 1.95],
          armF: [1.7, 2],
          armB: [0.55, 0.9],
          bladeA: 0.5,
          bladeFront: 1,
          bladeLen: 16,
          tail: 2.85,
        },
        {
          hy: -2,
          ta: c - 0.22,
          legF: [1.6, 1.5],
          legB: [1.75, 1.9],
          armF: [1.6, 1.9],
          armB: [-0.55, -0.2],
          bladeA: -0.6,
          bladeFront: 1,
          bladeLen: 14,
          tail: 2.6,
        },
      ],
      attack3: [
        {
          hy: 2,
          hx: -2,
          ta: c + 0.34,
          legF: [1.15, 1.7],
          legB: [2.2, 2.3],
          armF: [2.15, 2.45],
          armB: [2.9, 3.2],
          bladeA: 3.2,
          bladeLen: 15,
          tail: 3.4,
        },
        {
          hy: 1,
          hx: 0,
          ta: c + 0.2,
          legF: [1.2, 1.62],
          legB: [2.15, 2.25],
          armF: [2, 2.3],
          armB: [2.15, 2.5],
          bladeA: 2.4,
          bladeFront: 1,
          bladeLen: 17,
          tail: 3.3,
        },
        {
          hy: 0,
          hx: 2,
          ta: c + 0.05,
          legF: [1.3, 1.55],
          legB: [2.05, 2.2],
          armF: [1.8, 2.1],
          armB: [1.15, 1.5],
          bladeA: 1.2,
          bladeFront: 1,
          bladeLen: 18,
          tail: 3.1,
        },
        {
          hy: 0,
          hx: 3,
          ta: c - 0.06,
          legF: [1.42, 1.5],
          legB: [1.95, 2.1],
          armF: [1.7, 2],
          armB: [0.2, 0.45],
          bladeA: 0.2,
          bladeFront: 1,
          bladeLen: 18,
          tail: 2.95,
        },
        {
          hy: 1,
          hx: 3,
          ta: c + 0.16,
          legF: [1.35, 1.58],
          legB: [2, 2.15],
          armF: [1.78, 2.08],
          armB: [-0.1, 0.15],
          bladeA: -0.1,
          bladeFront: 1,
          bladeLen: 15,
          tail: 3.05,
        },
      ],
      spin: [
        {
          hy: 1,
          ta: c + 0.28,
          legF: [1.35, 1.6],
          legB: [1.95, 2.1],
          armF: [1.9, 2.2],
          armB: [-0.15, 0.1],
          bladeA: -0.05,
          bladeFront: 1,
          bladeLen: 17,
          tail: 3.2,
        },
        {
          hy: 2,
          ta: c + 0.12,
          legF: [1.4, 1.58],
          legB: [1.9, 2.05],
          armF: [1.6, 1.75],
          armB: [1.5, 1.7],
          bladeA: 1.6,
          bladeFront: 1,
          bladeLen: 17,
          tail: 3.35,
        },
        {
          hy: 1,
          ta: c - 0.05,
          legF: [1.5, 1.52],
          legB: [1.85, 2],
          armF: [2.05, 2.35],
          armB: [3.05, 3.3],
          bladeA: 3.1,
          bladeLen: 17,
          tail: 2.9,
        },
        {
          hy: 0,
          ta: c + 0.18,
          legF: [1.45, 1.55],
          legB: [1.9, 2.05],
          armF: [1.75, 2.05],
          armB: [4.65, 4.9],
          bladeA: 4.7,
          bladeFront: 1,
          bladeLen: 16,
          tail: 3.05,
        },
      ],
      sweep: [
        {
          hy: 6,
          ta: c + 0.5,
          legF: [1, 1.85],
          legB: [2.35, 1.75],
          armF: [1.4, 1.7],
          armB: [2.55, 2.85],
          bladeA: 2.75,
          bladeLen: 16,
          tail: 3.4,
        },
        {
          hy: 8,
          ta: c + 0.62,
          legF: [0.85, 1.95],
          legB: [2.5, 1.6],
          armF: [1.5, 1.85],
          armB: [1.5, 1.75],
          bladeA: 1.62,
          bladeFront: 1,
          bladeLen: 18,
          tail: 3.5,
        },
        {
          hy: 8,
          ta: c + 0.55,
          legF: [0.8, 2],
          legB: [2.55, 1.55],
          armF: [1.3, 1.5],
          armB: [0.55, 0.5],
          bladeA: 0.42,
          bladeFront: 1,
          bladeLen: 19,
          tail: 3.45,
        },
        {
          hy: 6,
          ta: c + 0.42,
          legF: [0.95, 1.9],
          legB: [2.4, 1.7],
          armF: [1.35, 1.45],
          armB: [0.2, 0.18],
          bladeA: 0.14,
          bladeFront: 1,
          bladeLen: 17,
          tail: 3.3,
        },
      ],
      iai: [
        {
          hy: 3,
          hx: -3,
          ta: c + 0.34,
          legF: [1.15, 1.8],
          legB: [2.3, 1.85],
          armF: [1.9, 2.3],
          armB: [2.85, 3.15],
          bladeA: 3.05,
          bladeLen: 15,
          tail: 3.45,
        },
        {
          hy: 1,
          hx: 3,
          ta: c + 0.02,
          legF: [1.25, 1.55],
          legB: [2.25, 2],
          armF: [0.35, 0.15],
          armB: [0.05, 0],
          bladeA: 0,
          bladeFront: 1,
          bladeLen: 22,
          tail: 3.3,
        },
        {
          hy: 2,
          hx: 4,
          ta: c + 0.1,
          legF: [1.2, 1.6],
          legB: [2.3, 2.05],
          armF: [0.2, 0.05],
          armB: [-0.06, -0.04],
          bladeA: -0.05,
          bladeFront: 1,
          bladeLen: 20,
          tail: 3.35,
        },
      ],
      airslash: [
        {
          hy: 1,
          ta: c + 0.4,
          legF: [1.05, 0.7],
          legB: [1.95, 2.45],
          armF: [1.5, 1.2],
          armB: [0, 0.3],
          bladeA: 0,
          bladeFront: 1,
          bladeLen: 16,
          tail: 3.3,
        },
        {
          hy: 2,
          ta: c + 0.6,
          legF: [0.95, 0.6],
          legB: [2.05, 2.55],
          armF: [1.7, 1.5],
          armB: [1.6, 1.9],
          bladeA: 1.6,
          bladeFront: 1,
          bladeLen: 16,
          tail: 3.45,
        },
        {
          hy: 1,
          ta: c + 0.45,
          legF: [1.1, 0.75],
          legB: [1.9, 2.4],
          armF: [2, 2.3],
          armB: [3.1, 3.4],
          bladeA: 3.1,
          bladeLen: 16,
          tail: 3.3,
        },
        {
          hy: 0,
          ta: c + 0.25,
          legF: [1.2, 0.9],
          legB: [1.85, 2.3],
          armF: [1.3, 1],
          armB: [4.7, 5],
          bladeA: 4.7,
          bladeFront: 1,
          bladeLen: 16,
          tail: 3.15,
        },
      ],
      dive: [
        {
          hy: -1,
          ta: c - 0.05,
          legF: [1.5, 1.45],
          legB: [1.6, 1.55],
          armF: [1.5, 1.55],
          armB: [1.5, 1.55],
          bladeA: 1.57,
          bladeFront: 1,
          bladeLen: 18,
          tail: 2.4,
        },
        {
          hy: 0,
          ta: c,
          legF: [1.52, 1.5],
          legB: [1.58, 1.52],
          armF: [1.55, 1.57],
          armB: [1.55, 1.57],
          bladeA: 1.57,
          bladeFront: 1,
          bladeLen: 20,
          tail: 2.2,
        },
      ],
      shoot: [
        {
          hy: 0,
          ta: c + 0.06,
          legF: [1.62, 1.55],
          legB: [1.45, 1.62],
          armF: [0.12, 0.02],
          armB: [2, 2.35],
          bladeA: 2.7,
          gunA: 0,
          tail: 2.95,
        },
        {
          hy: 0,
          hx: -1,
          ta: c - 0.04,
          legF: [1.62, 1.55],
          legB: [1.45, 1.62],
          armF: [-0.1, -0.25],
          armB: [2.05, 2.4],
          bladeA: 2.75,
          gunA: -0.22,
          tail: 2.9,
        },
        {
          hy: 0,
          ta: c + 0.03,
          legF: [1.62, 1.55],
          legB: [1.45, 1.62],
          armF: [0.08, 0],
          armB: [2, 2.35],
          bladeA: 2.7,
          gunA: -0.02,
          tail: 2.95,
        },
      ],
      dodge: [
        {
          hy: 4,
          ta: c + 0.7,
          legF: [1, 1.9],
          legB: [2.4, 2],
          armF: [0.8, 0.3],
          armB: [2.6, 2.9],
          bladeA: 3,
          gunA: 0.4,
          tail: 3.4,
        },
        {
          hy: 6,
          ta: c + 1,
          legF: [0.7, 2.1],
          legB: [2.6, 1.7],
          armF: [0.5, 0.1],
          armB: [2.8, 3.1],
          bladeA: 3.1,
          gunA: 0.2,
          tail: 3.5,
        },
        {
          hy: 4,
          ta: c + 0.8,
          legF: [1.1, 1.7],
          legB: [2.3, 2.2],
          armF: [0.9, 0.5],
          armB: [2.5, 2.8],
          bladeA: 2.9,
          gunA: 0.5,
          tail: 3.35,
        },
      ],
      hurt: [
        {
          hy: -1,
          hx: -2,
          ta: c - 0.45,
          legF: [1.75, 1.5],
          legB: [1.35, 1.7],
          armF: [2.5, 3],
          armB: [3.3, 3.6],
          bladeA: 3.5,
          gunA: 2.9,
          tail: 2.3,
          glow: `#ff8a9c`,
        },
        {
          hy: 1,
          hx: -1,
          ta: c - 0.3,
          legF: [1.8, 1.6],
          legB: [1.3, 1.75],
          armF: [2.7, 3.1],
          armB: [3.4, 3.7],
          bladeA: 3.6,
          gunA: 3,
          tail: 2.4,
          glow: `#ff8a9c`,
        },
      ],
      die: [
        {
          hy: 0,
          ta: c - 0.5,
          legF: [1.8, 1.6],
          legB: [1.3, 1.7],
          armF: [2.6, 3.2],
          armB: [3.4, 3.8],
          bladeA: 3.7,
          gunA: 3.1,
          tail: 2.2,
          glow: `#ff6b7d`,
        },
        {
          hy: 3,
          ta: c - 0.8,
          legF: [2, 1.4],
          legB: [1.1, 1.9],
          armF: [2.9, 3.4],
          armB: [3.6, 3.9],
          bladeA: 3.9,
          gunA: 3.3,
          tail: 2,
          glow: `#c86070`,
        },
        {
          hy: 7,
          ta: c - 1.2,
          legF: [2.4, 1.2],
          legB: [0.9, 2.2],
          armF: [3.1, 3.6],
          armB: [3.8, 4],
          bladeA: 4,
          gunA: 3.4,
          tail: 1.8,
          glow: `#8c4a58`,
        },
        {
          hy: 10,
          ta: Math.PI - 0.25,
          legF: [0.3, 0.1],
          legB: [0.15, -0.1],
          armF: [3.3, 3.5],
          armB: [3.9, 3.6],
          bladeA: 3.4,
          gunA: 3.4,
          tail: 0.3,
          glow: `#6b3a48`,
        },
        {
          hy: 11,
          ta: Math.PI - 0.1,
          legF: [0.15, 0.05],
          legB: [0.1, -0.05],
          armF: [3.4, 3.4],
          armB: [3.5, 3.4],
          bladeA: 3.3,
          gunA: 3.3,
          tail: 0.15,
          glow: `#4a2b38`,
        },
        {
          hy: 11,
          ta: Math.PI,
          legF: [0.05, 0],
          legB: [0, 0],
          armF: [3.3, 3.3],
          armB: [3.4, 3.3],
          bladeA: 3.2,
          gunA: 3.2,
          tail: 0,
          glow: `#33202c`,
        },
      ],
    };
    e.bakePlayer = function () {
      var n = {},
        s,
        c,
        l;
      for (s in _) {
        for (l = [], c = 0; c < _[s].length; c++)
          l.push(
            t.outline(
              t.bake(
                r,
                i,
                (function (e) {
                  return function (t) {
                    g(t, e);
                  };
                })(_[s][c]),
              ),
              `#20465c`,
              1,
            ),
          );
        n[s] = l;
      }
      ((n.anchor = { ox: a + 1, oy: o + 1 }),
        (n.pose = _),
        (n.render = g),
        (e.art.player = n));
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = Math.PI / 2;
    function i(e, r, i, a, o, s, c, l) {
      (t.px(e, r, i, a, o, s),
        t.px(e, r, i, a, 1, c),
        t.px(e, r, i + o - 1, a, 1, l || n.metalS));
    }
    function a(e, r, i, a, o, s, c) {
      (t.px(e, r, i, a, o, s),
        t.px(e, r + a - 2, i, Math.min(2, a), 1, c || n.wht));
    }
    function o(e, n, r, i, a, o, s, c, l) {
      var u = t.limb(e, n, r, i, 5, o, s),
        d = t.limb(e, u.x, u.y, a, 5, o - 1, c);
      return (
        l && t.px(e, Math.round(d.x) - 2, Math.round(d.y) - 1, 5, 2, l),
        d
      );
    }
    function s(e, n, r, i, a, o, s, c, l) {
      for (var u = 0; u < a; u++) {
        var d = u / (a - 1),
          f = Math.round(o + (s - o) * d);
        t.px(e, Math.round(n + i / 2 - f / 2), r + u, f, 1, u < 2 ? l : c);
      }
    }
    var c = {
      drone: {
        w: 16,
        h: 14,
        n: 4,
        air: !0,
        draw: function (e, r) {
          var i = [0, -1, 0, 1][r];
          (t.circle(e, 8, 7 + i, 5, n.metalD),
            t.circle(e, 8, 6 + i, 4, n.metal),
            t.px(e, 3, 7 + i, 11, 1, n.metalS),
            a(e, 5, 5 + i, 6, 2, n.rd, n.rdL),
            t.px(e, 0, 7 + i, 3, 2, n.metalD),
            t.px(e, 13, 7 + i, 3, 2, n.metalD),
            t.px(e, 8, 1 + i, 1, 3, n.metalL),
            t.px(e, 7, 0 + i, 2, 1, n.cy),
            t.px(e, 6, 11 + i, 4, 1, n.cyD),
            t.px(e, 7, 12 + i, 2, r % 2 ? 2 : 1, n.cy));
        },
      },
      runner: {
        w: 20,
        h: 22,
        n: 6,
        draw: function (e, a) {
          var c = (a / 6) * Math.PI * 2,
            l = Math.sin(c) * 0.55,
            u = Math.abs(Math.cos(c)) > 0.6 ? -1 : 0;
          (o(
            e,
            8,
            13 + u,
            r - l,
            r + Math.abs(l) * 0.6,
            4,
            n.rdX,
            n.rdD,
            n.metalD,
          ),
            o(
              e,
              11,
              13 + u,
              r + l,
              r + Math.abs(l) * 0.6,
              4,
              n.rdD,
              n.rd,
              n.metal,
            ),
            s(e, 5, 5 + u, 10, 9, 9, 6, n.rdD, n.rd),
            t.px(e, 8, 8 + u, 4, 3, n.ylD),
            t.px(e, 9, 9 + u, 2, 1, n.yl),
            i(e, 6, 1 + u, 8, 4, n.rdD, n.rd, n.rdX),
            t.px(e, 7, 2 + u, 2, 1, n.yl),
            t.px(e, 11, 2 + u, 2, 1, n.yl),
            t.px(e, 9, 0 + u, 2, 1, n.rdL));
          var d = t.limb(e, 13, 7 + u, -0.25 + l * 0.4, 6, 3, n.rdD);
          (t.line(e, d.x, d.y, d.x + 4, d.y - 1, n.metalL, 1),
            t.line(e, d.x, d.y, d.x + 4, d.y + 2, n.metalL, 1),
            t.limb(e, 6, 7 + u, Math.PI + 0.4 - l * 0.4, 6, 3, n.rdX));
        },
      },
      sniper: {
        w: 20,
        h: 28,
        n: 4,
        sets: { idle: [0, 1], aim: [2, 3] },
        draw: function (e, a) {
          var c = a >= 2,
            l = a % 2 ? 1 : 0;
          (o(e, 8, 16, r - 0.22, r + 0.16, 4, n.mgX, n.mgD, n.metalD),
            o(e, 11, 16, r + 0.22, r - 0.16, 4, n.mgD, n.mg, n.metal),
            s(e, 6, 8, 8, 9, 8, 6, n.mgD, n.mg),
            t.px(e, 8, 11, 4, 2, n.viL),
            i(e, 5, 3, 10, 5, n.mgD, n.mgL, n.mgX),
            t.circle(e, 13, 5, 2, c ? n.rd : n.rdD),
            t.px(e, 13, 5, 1, 1, n.wht),
            t.px(e, 4, 2, 4, 1, n.mg));
          var u = c ? 0 : 0.5,
            d = 10,
            f = 11;
          (t.line(
            e,
            d - 3,
            f + Math.sin(u) * 3,
            d + Math.cos(u) * 9,
            f + Math.sin(u) * 9,
            n.metalD,
            3,
          ),
            t.line(
              e,
              d,
              f + Math.sin(u) * 1,
              d + Math.cos(u) * 9,
              f + Math.sin(u) * 9,
              n.metal,
              1,
            ),
            t.px(
              e,
              Math.round(d + Math.cos(u) * 9),
              Math.round(f + Math.sin(u) * 9) - 1,
              2,
              2,
              c ? (l ? n.rdL : n.rd) : n.mgD,
            ),
            t.limb(e, 9, 10, u - 0.3, 5, 3, n.mgD));
        },
      },
      heavy: {
        w: 30,
        h: 28,
        n: 6,
        sets: { walk: [0, 1, 2, 3], fire: [4, 5] },
        draw: function (e, s) {
          var c = s >= 4,
            l = (s / 4) * Math.PI * 2,
            u = c ? 0 : Math.sin(l) * 0.35,
            d = c ? 0 : Math.abs(Math.cos(l)) > 0.6 ? -1 : 0,
            f = c ? (s === 4 ? 2 : 1) : 0;
          (o(
            e,
            11,
            19 + d,
            r - u,
            r + Math.abs(u) * 0.5,
            6,
            n.metalS,
            n.metalD,
            n.metalD,
          ),
            o(
              e,
              19,
              19 + d,
              r + u,
              r + Math.abs(u) * 0.5,
              6,
              n.metalD,
              n.metal,
              n.metalL,
            ),
            i(e, 5, 7 + d, 20, 12, n.metalD, n.metal, n.metalS),
            t.px(e, 7, 10 + d, 16, 1, n.orD),
            t.px(e, 12, 12 + d, 6, 5, n.orD),
            t.px(e, 13, 13 + d, 4, 3, n.or),
            t.px(e, 14, 14 + d, 2, 1, n.ylL),
            i(e, 10, 2 + d, 10, 5, n.metalS, n.metalD, n.metalS),
            a(e, 12, 4 + d, 6, 2, n.rd, n.rdL),
            i(e, 1 - f, 6 + d, 8, 5, n.metalS, n.metalD, n.metalS),
            i(e, 21 + f, 6 + d, 8, 5, n.metalS, n.metalD, n.metalS),
            t.px(e, 0, 7 + d, 2, 3, c ? n.ylL : n.metalD),
            t.px(e, 28, 7 + d, 2, 3, c ? n.ylL : n.metalD),
            t.px(e, 6, 19 + d, 18, 1, n.ylD));
        },
      },
      turret: {
        w: 20,
        h: 12,
        n: 1,
        draw: function (e) {
          (i(e, 2, 5, 16, 7, n.metalD, n.metal, n.metalS),
            t.px(e, 0, 9, 20, 3, n.metalS),
            t.px(e, 3, 6, 2, 1, n.ylD),
            t.px(e, 15, 6, 2, 1, n.ylD),
            t.px(e, 4, 10, 1, 1, n.gry3),
            t.px(e, 15, 10, 1, 1, n.gry3));
          for (var r = 0; r < 20; r += 4) t.px(e, r, 8, 2, 1, n.ylD);
        },
        extra: function () {
          return {
            head: t.outline(
              t.bake(20, 10, function (e) {
                (t.circle(e, 7, 5, 5, n.metalD),
                  t.circle(e, 6, 4, 4, n.metal),
                  t.px(e, 8, 3, 12, 4, n.metalS),
                  t.px(e, 8, 4, 12, 1, n.metalD),
                  t.px(e, 18, 3, 2, 4, n.rd),
                  t.px(e, 19, 4, 1, 2, n.rdL),
                  a(e, 4, 3, 4, 2, n.rd, n.rdL));
              }),
              n.ink,
              1,
            ),
          };
        },
      },
      flyer: {
        w: 24,
        h: 14,
        n: 4,
        air: !0,
        draw: function (e, r) {
          var i = [0, -2, 0, 2][r],
            o = [0, -1, 0, 1][r];
          (t.line(e, 6, 6 + o, 1, 6 + o + i, n.viD, 3),
            t.line(e, 18, 6 + o, 23, 6 + o + i, n.viD, 3),
            t.px(e, 1, 6 + o + i, 3, 1, n.mg),
            t.px(e, 20, 6 + o + i, 3, 1, n.mg),
            s(e, 6, 3 + o, 12, 8, 10, 7, n.viD, n.viL),
            t.px(e, 8, 4 + o, 8, 1, n.vi),
            a(e, 9, 6 + o, 6, 2, n.cy, n.cyL),
            t.px(e, 9, 10 + o, 6, 2, n.metalS),
            t.px(e, 10, 11 + o, 4, 1, n.yl),
            t.px(e, 5, 8 + o, 2, 2, n.cyD),
            t.px(e, 17, 8 + o, 2, 2, n.cyD),
            t.px(e, 5, 10 + o, 2, r % 2 ? 2 : 1, n.cy),
            t.px(e, 17, 10 + o, 2, r % 2 ? 2 : 1, n.cy));
        },
      },
      shieldbot: {
        w: 24,
        h: 26,
        n: 4,
        draw: function (e, s) {
          var c = (s / 4) * Math.PI * 2,
            l = Math.sin(c) * 0.3,
            u = Math.abs(Math.cos(c)) > 0.6 ? -1 : 0;
          (o(
            e,
            9,
            16 + u,
            r - l,
            r + Math.abs(l) * 0.5,
            5,
            n.metalS,
            n.metalD,
            n.metalD,
          ),
            o(
              e,
              13,
              16 + u,
              r + l,
              r + Math.abs(l) * 0.5,
              5,
              n.metalD,
              n.metal,
              n.metalL,
            ),
            i(e, 6, 6 + u, 12, 10, n.metalD, n.metal, n.metalS),
            t.px(e, 8, 9 + u, 8, 1, n.gnD),
            t.px(e, 10, 11 + u, 4, 3, n.gnD),
            t.px(e, 11, 12 + u, 2, 1, n.gnL),
            i(e, 8, 1 + u, 9, 5, n.metalS, n.metalD, n.metalS),
            a(e, 10, 3 + u, 5, 2, n.gn, n.gnL),
            t.limb(e, 17, 9 + u, 0.2, 5, 3, n.metalD));
        },
        extra: function () {
          return {
            shield: t.frames(2, 10, 22, function (e, r) {
              var i = r ? n.gn : n.gnD;
              (t.px(
                e,
                2,
                1,
                5,
                20,
                r ? `rgba(84,255,168,0.5)` : `rgba(18,168,101,0.42)`,
              ),
                t.px(e, 1, 0, 3, 22, n.gnD),
                t.px(e, 2, 0, 2, 22, i));
              for (var a = 2; a < 20; a += 4)
                (t.px(e, 4, a, 4, 1, i), t.px(e, 6, a + 2, 3, 1, n.gnD));
              t.px(e, 0, 2, 1, 18, r ? n.gnL : n.gn);
            }),
          };
        },
      },
      crawler: {
        w: 18,
        h: 12,
        n: 4,
        draw: function (e, r) {
          for (var i = [0, 1, 0, -1][r], o = 0; o < 4; o++) {
            var c = 3 + o * 4,
              l = o % 2 ? i : -i;
            t.line(e, c, 7, c - 2 + l, 11, n.mgX, 2);
          }
          (s(e, 3, 3, 12, 5, 12, 9, n.mgD, n.mg),
            t.px(e, 5, 4, 8, 1, n.mgL),
            a(e, 3, 5, 3, 2, n.yl, n.ylL),
            a(e, 12, 5, 3, 2, n.yl, n.ylL),
            t.px(e, 7, 2, 4, 1, n.mg));
        },
      },
      bomber: {
        w: 16,
        h: 16,
        n: 4,
        air: !0,
        draw: function (e, r) {
          var i = [0, -1, 0, 1][r],
            o = r % 2;
          (t.circle(e, 8, 9 + i, 5, n.orD),
            t.circle(e, 8, 8 + i, 4, n.or),
            t.px(e, 3, 9 + i, 11, 1, n.rdX),
            a(e, 6, 7 + i, 5, 2, n.rd, n.rdL),
            t.px(e, 7, 2 + i, 2, 3, n.metalD),
            t.px(e, 6, 0 + i, 4, 2, o ? n.ylL : n.rdD),
            t.px(e, 1, 9 + i, 3, 2, n.orD),
            t.px(e, 12, 9 + i, 3, 2, n.orD),
            t.px(e, 6, 13 + i, 4, o ? 2 : 1, n.yl));
        },
      },
      mine: {
        w: 14,
        h: 14,
        n: 4,
        air: !0,
        draw: function (e, r) {
          for (var i = 2 + (r % 2), a = 0; a < 8; a++) {
            var o = (a / 8) * Math.PI * 2;
            t.line(
              e,
              7 + Math.cos(o) * 4,
              7 + Math.sin(o) * 4,
              7 + Math.cos(o) * 6.5,
              7 + Math.sin(o) * 6.5,
              n.metalD,
              2,
            );
          }
          (t.circle(e, 7, 7, 4, n.metalD),
            t.circle(e, 6, 6, 3, n.metal),
            t.circle(e, 7, 7, i, r % 2 ? n.rdL : n.rd),
            t.px(e, 6, 6, 1, 1, n.wht));
        },
      },
    };
    e.bakeEnemies = function () {
      var r = {},
        i,
        a,
        o,
        s;
      for (i in c) {
        for (a = c[i], s = [], o = 0; o < a.n; o++)
          s.push(
            t.outline(
              t.bake(
                a.w,
                a.h,
                (function (e, t) {
                  return function (n) {
                    e.draw(n, t);
                  };
                })(a, o),
              ),
              n.ink,
              1,
            ),
          );
        if (
          ((r[i] = {
            f: s,
            w: a.w,
            h: a.h,
            ox: (a.w >> 1) + 1,
            oy: a.air ? (a.h >> 1) + 1 : a.h + 1,
            air: !!a.air,
            sets: a.sets || null,
          }),
          a.extra)
        ) {
          var l = a.extra();
          for (var u in l) r[i][u] = l[u];
        }
      }
      e.art.enemy = r;
    };
    var l = 104,
      u = 90;
    function d(e, a) {
      var c = [0, -1, 0, 1][a],
        l = a % 2 ? 3 : 1,
        u;
      for (
        t.px(e, 30, 80 + c, 12, 3, n.cyX),
          t.px(e, 62, 80 + c, 12, 3, n.cyX),
          t.px(e, 33, 82 + c, 6, l, n.cy),
          t.px(e, 65, 82 + c, 6, l, n.cy),
          o(e, 40, 54 + c, r - 0.12, r + 0.1, 11, n.viX, n.viD, n.metalD),
          o(e, 64, 54 + c, r + 0.12, r - 0.1, 11, n.viD, n.vi, n.metal),
          t.px(e, 28, 78 + c, 18, 4, n.metalD),
          t.px(e, 58, 78 + c, 18, 4, n.metalD),
          t.px(e, 28, 78 + c, 18, 1, n.metal),
          t.px(e, 58, 78 + c, 18, 1, n.metal),
          s(e, 30, 16 + c, 44, 40, 40, 34, n.viD, n.viL),
          t.px(e, 38, 22 + c, 28, 2, n.mgD),
          t.px(e, 36, 48 + c, 32, 3, n.viX),
          u = 0;
        u < 5;
        u++
      )
        t.px(e, 38 + u * 6, 52 + c, 4, 2, n.ylD);
      for (
        t.circle(e, 52, 36 + c, 8, n.cyX),
          t.circle(e, 52, 36 + c, 6, a % 2 ? n.cy : n.cyD),
          t.circle(e, 52, 36 + c, 3, n.cyL),
          t.ring(e, 52, 36 + c, 10, n.cyD, 1),
          i(e, 4, 12 + c, 26, 20, n.metalD, n.metal, n.metalS),
          i(e, 74, 12 + c, 26, 20, n.metalD, n.metal, n.metalS),
          u = 0;
        u < 3;
        u++
      )
        (t.px(e, 7, 16 + c + u * 6, 20, 4, n.metalS),
          t.px(e, 77, 16 + c + u * 6, 20, 4, n.metalS),
          t.px(e, 8, 17 + c + u * 6, 6, 2, n.mgD),
          t.px(e, 78, 17 + c + u * 6, 6, 2, n.mgD));
      (i(e, 0, 36 + c, 24, 12, n.metalS, n.metalD, n.metalS),
        i(e, 80, 36 + c, 24, 12, n.metalS, n.metalD, n.metalS),
        t.px(e, 0, 39 + c, 4, 6, n.cyD),
        t.px(e, 100, 39 + c, 4, 6, n.cyD),
        t.px(e, 6, 40 + c, 14, 2, n.mgD),
        t.px(e, 84, 40 + c, 14, 2, n.mgD),
        i(e, 40, 2 + c, 24, 14, n.metalD, n.metalL, n.metalS),
        t.px(e, 44, 0 + c, 4, 3, n.metalS),
        t.px(e, 56, 0 + c, 4, 3, n.metalS),
        t.px(e, 42, 12 + c, 20, 2, n.metalS));
    }
    e.bakeBoss = function () {
      var r = t
          .frames(4, l, u, function (e, t) {
            d(e, t);
          })
          .map(function (e) {
            return t.outline(e, n.ink, 1);
          }),
        i = [
          [n.cy, n.cyD, n.cyL],
          [n.yl, n.ylD, n.ylL],
          [n.rd, n.rdD, n.rdL],
        ].map(function (e) {
          return t.bake(20, 8, function (r) {
            var i, a, o, s;
            for (
              t.px(r, 0, 0, 20, 8, n.metalS),
                t.px(r, 1, 1, 18, 6, `#0a0714`),
                i = 0;
              i < 4;
              i++
            )
              for (a = 0; a < 2; a++)
                ((o = 2 + i * 4),
                  (s = 2 + a * 3),
                  t.px(r, o, s, 3, 2, e[1]),
                  t.px(r, o, s, 2, 1, e[0]),
                  t.px(r, o, s, 1, 1, e[2]));
          });
        });
      e.art.boss = {
        f: r,
        visor: i,
        w: l,
        h: u,
        ox: (l >> 1) + 1,
        oy: u + 1,
        visorAt: { x: -9, y: -85 },
      };
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = {
        k: n.ink,
        o: n.out,
        w: n.wht,
        g: n.gry,
        G: n.gry2,
        d: n.gry3,
        c: n.cy,
        C: n.cyD,
        l: n.cyL,
        x: n.cyX,
        m: n.mg,
        M: n.mgD,
        p: n.mgL,
        r: n.rd,
        R: n.rdD,
        s: n.rdL,
        v: n.vi,
        V: n.viD,
        u: n.viL,
        y: n.yl,
        Y: n.ylD,
        e: n.ylL,
        n: n.gn,
        N: n.gnD,
        h: n.gnL,
        a: n.or,
        A: n.orD,
        b: n.bl,
        B: n.blD,
        t: n.metal,
        T: n.metalD,
        i: n.metalL,
        S: n.metalS,
      };
    function i(e, i) {
      return t.outline(
        t.bake(e[0].length, e.length, function (n) {
          t.map(n, e, r);
        }),
        n.ink,
        i ?? 1,
      );
    }
    var a = [
        [
          `..YYYY..`,
          `.YeeeeY.`,
          `YeyywyeY`,
          `YeyyyyeY`,
          `YeyyyyeY`,
          `YeyyyyeY`,
          `.YeeeeY.`,
          `..YYYY..`,
        ],
        [
          `...YY...`,
          `..YeeY..`,
          `..YywY..`,
          `..YyyY..`,
          `..YyyY..`,
          `..YyyY..`,
          `..YeeY..`,
          `...YY...`,
        ],
        [
          `...Y....`,
          `...Ye...`,
          `...Yw...`,
          `...Ye...`,
          `...Ye...`,
          `...Ye...`,
          `...Ye...`,
          `...Y....`,
        ],
        [
          `...YY...`,
          `..YeeY..`,
          `..YwyY..`,
          `..YyyY..`,
          `..YyyY..`,
          `..YyyY..`,
          `..YeeY..`,
          `...YY...`,
        ],
      ],
      o = [
        [
          `..CCCC..`,
          `.CccccC.`,
          `CclllccC`,
          `CclwlccC`,
          `CcllccCC`,
          `CcccccCC`,
          `.CCccCC.`,
          `..CCCC..`,
        ],
        [
          `...CC...`,
          `..CccC..`,
          `.CcllcC.`,
          `CclwlccC`,
          `CclllccC`,
          `.CcccCC.`,
          `..CCCC..`,
          `...CC...`,
        ],
      ],
      s = [
        `.TTTTTTTT.`,
        `TiwwwwwwiT`,
        `Tww.rr.wwT`,
        `TwwrrrrwwT`,
        `TwwrrrrwwT`,
        `Tww.rr.wwT`,
        `TiwwwwwwiT`,
        `.TTTTTTTT.`,
      ],
      c = [
        `..TTTT..`,
        `.TccccT.`,
        `.TclccT.`,
        `.TcclcT.`,
        `.TclllT.`,
        `.TcclcT.`,
        `.TcclcT.`,
        `.TccccT.`,
        `.TTTTTT.`,
        `..T..T..`,
      ],
      l = {
        dmg: [
          `r....r..`,
          `.r..r...`,
          `..rr....`,
          `..sr....`,
          `.r..r...`,
          `r....r..`,
          `...rr...`,
          `..r..r..`,
        ],
        triple: [
          `..y.....`,
          `...y.e..`,
          `..y..e..`,
          `.....e..`,
          `..y..e..`,
          `...y.e..`,
          `..y.....`,
          `........`,
        ],
        shield: [
          `.bbbbbb.`,
          `bBllllBb`,
          `bBl..lBb`,
          `bBl..lBb`,
          `bBllllBb`,
          `.bBllBb.`,
          `..bBBb..`,
          `...bb...`,
        ],
        speed: [
          `....nn..`,
          `...nn...`,
          `..nnnn..`,
          `.nnhn...`,
          `...nn...`,
          `..nn....`,
          `.nn.....`,
          `n.......`,
        ],
      };
    function u(e, i, a) {
      return t.outline(
        t.bake(14, 14, function (n) {
          (t.rrect(n, 0, 0, 14, 14, i),
            t.px(n, 1, 1, 12, 12, `rgba(8,4,15,0.86)`),
            t.px(n, 1, 1, 12, 1, i),
            t.map(n, l[a], r, 3, 3),
            t.px(n, 1, 1, 1, 1, e),
            t.px(n, 12, 12, 1, 1, e));
        }),
        n.ink,
        1,
      );
    }
    function d(e) {
      return t.outline(
        t.bake(20, 12, function (r) {
          e === `pistol`
            ? (t.px(r, 3, 4, 10, 4, n.metalD),
              t.px(r, 3, 4, 10, 1, n.metal),
              t.px(r, 13, 5, 3, 2, n.metalS),
              t.px(r, 16, 5, 2, 2, n.cy),
              t.px(r, 4, 8, 4, 4, n.metalS),
              t.px(r, 5, 8, 2, 3, n.metalD))
            : e === `laser`
              ? (t.px(r, 1, 4, 16, 4, n.metalD),
                t.px(r, 1, 4, 16, 1, n.metal),
                t.px(r, 5, 5, 8, 2, n.cyD),
                t.px(r, 6, 5, 2, 2, n.cy),
                t.px(r, 10, 5, 2, 2, n.cy),
                t.px(r, 17, 5, 3, 2, n.cyL),
                t.px(r, 4, 8, 4, 4, n.metalS),
                t.px(r, 8, 2, 5, 2, n.metalS))
              : e === `shotgun`
                ? (t.px(r, 2, 3, 15, 3, n.metalD),
                  t.px(r, 2, 6, 15, 3, n.metalS),
                  t.px(r, 17, 3, 3, 3, n.gry3),
                  t.px(r, 17, 6, 3, 3, n.gry3),
                  t.px(r, 2, 3, 15, 1, n.metal),
                  t.px(r, 0, 5, 5, 5, n.viD),
                  t.px(r, 1, 6, 3, 3, n.vi))
                : e === `rocket`
                  ? (t.px(r, 1, 3, 16, 5, n.metalD),
                    t.px(r, 1, 3, 16, 1, n.metal),
                    t.px(r, 17, 4, 3, 3, n.metalS),
                    t.px(r, 6, 1, 6, 2, n.metalS),
                    t.px(r, 7, 1, 2, 1, n.rd),
                    t.px(r, 0, 4, 2, 3, n.rd),
                    t.px(r, 0, 5, 1, 1, n.ylL),
                    t.px(r, 4, 8, 4, 4, n.metalS))
                  : (t.line(r, 3, 10, 17, 1, n.cyX, 5),
                    t.line(r, 3, 10, 17, 1, n.cyD, 3),
                    t.line(r, 5, 9, 17, 1, n.cy, 2),
                    t.line(r, 6, 8, 16, 2, n.cyL, 1),
                    t.line(r, 1, 11, 5, 8, n.metalS, 3),
                    t.line(r, 2, 8, 6, 11, n.metal, 1));
        }),
        n.ink,
        1,
      );
    }
    var f = {
      hp: [
        `.rr.rr.`,
        `rsrrsrr`,
        `rrrrrrr`,
        `rrrrrrr`,
        `.rrrrr.`,
        `..rrr..`,
        `...r...`,
      ],
      bolt: [
        `...cc..`,
        `..cc...`,
        `.cccc..`,
        `cclc...`,
        `..cc...`,
        `.cc....`,
        `cc.....`,
      ],
      xp: [
        `...c...`,
        `..ccc..`,
        `.ccccc.`,
        `ccclccc`,
        `.ccccc.`,
        `..ccc..`,
        `...c...`,
      ],
      coin: [
        `.YYYY..`,
        `YeyywY.`,
        `YeyyyY.`,
        `YeyyyY.`,
        `YeyyyY.`,
        `YeeeeY.`,
        `.YYYY..`,
      ],
      gear: [
        `.g.g.g.`,
        `gGGGGGg`,
        `.GddG..`,
        `gGd.dGg`,
        `.GddG..`,
        `gGGGGGg`,
        `.g.g.g.`,
      ],
      trophy: [
        `yyyyyyy`,
        `yeeeeey`,
        `yyeeeyy`,
        `..yey..`,
        `...y...`,
        `..yyy..`,
        `.yyyyy.`,
      ],
      quest: [
        `.ccccc.`,
        `cc...cc`,
        `.....cc`,
        `...ccc.`,
        `..cc...`,
        `.......`,
        `..cc...`,
      ],
      play: [
        `n......`,
        `nn.....`,
        `nnn....`,
        `nnnn...`,
        `nnn....`,
        `nn.....`,
        `n......`,
      ],
      quit: [
        `..rrr..`,
        `.r.r.r.`,
        `r..r..r`,
        `r..r..r`,
        `r.....r`,
        `.r...r.`,
        `..rrr..`,
      ],
      lock: [
        `.yyyyy.`,
        `yY...Yy`,
        `yY...Yy`,
        `YYYYYYY`,
        `YYeYYYY`,
        `YYeYYYY`,
        `YYYYYYY`,
      ],
      arrowL: [
        `...c...`,
        `..cc...`,
        `.ccccc.`,
        `cccccc.`,
        `.ccccc.`,
        `..cc...`,
        `...c...`,
      ],
      arrowR: [
        `...c...`,
        `...cc..`,
        `.ccccc.`,
        `.cccccc`,
        `.ccccc.`,
        `...cc..`,
        `...c...`,
      ],
      check: [
        `......n`,
        `.....nn`,
        `....nn.`,
        `n..nn..`,
        `nn.nn..`,
        `.nnn...`,
        `..n....`,
      ],
      warn: [
        `...y...`,
        `..yey..`,
        `..yky..`,
        `.yykyy.`,
        `.yyyyy.`,
        `yyykyyy`,
        `yyyyyyy`,
      ],
      skull: [
        `.wwwww.`,
        `wwwwwww`,
        `wkwkwkw`,
        `wwwwwww`,
        `.wkwkw.`,
        `..www..`,
        `.w.w.w.`,
      ],
      star: [
        `...y...`,
        `...y...`,
        `y..y..y`,
        `.yyyyy.`,
        `..yyy..`,
        `.yy.yy.`,
        `y.....y`,
      ],
    };
    e.bakeItems = function () {
      var l = e.art,
        p;
      for (p in ((l.coin = a.map(function (e) {
        return i(e);
      })),
      (l.orb = o.map(function (e) {
        return i(e);
      })),
      (l.health = i(s)),
      (l.energy = i(c)),
      (l.pow = {
        dmg: u(n.rd, n.rdD, `dmg`),
        triple: u(n.yl, n.ylD, `triple`),
        shield: u(n.bl, n.blD, `shield`),
        speed: u(n.gn, n.gnD, `speed`),
      }),
      (l.wpn = {
        pistol: d(`pistol`),
        laser: d(`laser`),
        shotgun: d(`shotgun`),
        rocket: d(`rocket`),
        blade: d(`blade`),
      }),
      (l.crate = t.outline(
        t.bake(16, 14, function (e) {
          (t.px(e, 0, 0, 16, 14, n.metalD),
            t.px(e, 0, 0, 16, 2, n.metal),
            t.px(e, 0, 12, 16, 2, n.metalS),
            t.px(e, 2, 3, 12, 8, n.metalS),
            t.px(e, 1, 1, 1, 12, n.metalL),
            t.px(e, 14, 1, 1, 12, n.metalL));
          for (var i = 0; i < 4; i++) t.px(e, 2 + i * 4, 12, 2, 2, n.ylD);
          t.map(e, [`.cc.`, `c..c`, `..c.`, `.c..`, `....`, `.c..`], r, 6, 3);
        }),
        n.ink,
        1,
      )),
      (l.icon = {}),
      f))
        l.icon[p] = i(f[p], 0);
      l.rift = t.frames(6, 28, 40, function (e, r) {
        var i = r / 6,
          a,
          o,
          s;
        for (
          t.radial(
            e,
            14,
            20,
            14,
            `rgba(255,69,200,0.55)`,
            `rgba(255,69,200,0)`,
          ),
            a = 0;
          a < 34;
          a++
        )
          ((o = (a / 34) * Math.PI * 2 + i * Math.PI * 2),
            (s = 5 + Math.sin(o * 2 + i * 6) * 2),
            t.px(
              e,
              14 + Math.cos(o) * (s + 2),
              20 + Math.sin(o) * (s + 6),
              2,
              2,
              a % 3 ? n.mg : n.cy,
            ));
        for (a = 0; a < 16; a++)
          ((o = (a / 16) * Math.PI * 2 - i * Math.PI * 4),
            t.px(e, 14 + Math.cos(o) * 3, 20 + Math.sin(o) * 5, 2, 2, n.wht));
        (t.circle(e, 14, 20, 3 + (r % 2), n.mgL),
          t.circle(e, 14, 20, 2, n.wht));
      });
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal;
    function r(e, n, r, i, a, o, s, c) {
      for (var l = Math.max(12, Math.round(i * 6)), u = 0, d, f, p; u <= l; u++)
        for (d = u / l, f = o + (s - o) * d, p = 0; p < c.length; p++) {
          var m = i - p * (a / c.length);
          t.px(e, n + Math.cos(f) * m - 1, r + Math.sin(f) * m - 1, 2, 2, c[p]);
        }
    }
    e.bakeFx = function () {
      var i = e.art,
        a = e.makeRng(90210);
      ((i.bullet = t.outline(
        t.bake(8, 4, function (e) {
          (t.px(e, 0, 1, 8, 2, n.ylD),
            t.px(e, 3, 1, 5, 2, n.yl),
            t.px(e, 6, 1, 2, 2, n.ylL));
        }),
        n.ink,
        0,
      )),
        (i.pellet = t.bake(4, 4, function (e) {
          (t.px(e, 0, 1, 4, 2, n.ylD), t.px(e, 2, 1, 2, 2, n.ylL));
        })),
        (i.laser = t.bake(16, 4, function (e) {
          (t.px(e, 0, 1, 16, 2, n.cyD),
            t.px(e, 2, 1, 14, 1, n.cy),
            t.px(e, 10, 0, 6, 4, n.cyL));
        })),
        (i.rocket = t.frames(2, 16, 8, function (e, r) {
          (t.px(e, 5, 2, 8, 4, n.metalD),
            t.px(e, 5, 2, 8, 1, n.metalL),
            t.px(e, 13, 3, 3, 2, n.rd),
            t.px(e, 15, 3, 1, 2, n.rdL),
            t.px(e, 5, 1, 3, 1, n.metal),
            t.px(e, 5, 6, 3, 1, n.metal),
            t.px(e, 1, 3, 4, 2, r ? n.ylL : n.or),
            t.px(e, 0, 3, 2, 2, r ? n.or : n.rd));
        })),
        (i.missile = t.frames(2, 14, 6, function (e, r) {
          (t.px(e, 4, 1, 8, 4, n.mgD),
            t.px(e, 4, 1, 8, 1, n.mgL),
            t.px(e, 12, 2, 2, 2, n.mg),
            t.px(e, 0, 2, 4, 2, r ? n.mgL : n.mg));
        })),
        (i.ebullet = t.bake(6, 6, function (e) {
          (t.circle(e, 3, 3, 2, n.rdD), t.circle(e, 3, 3, 1, n.rdL));
        })),
        (i.elaser = t.bake(14, 4, function (e) {
          (t.px(e, 0, 1, 14, 2, n.rdD),
            t.px(e, 2, 1, 12, 1, n.rd),
            t.px(e, 9, 0, 5, 4, n.rdL));
        })),
        (i.bossorb = t.frames(2, 12, 12, function (e, r) {
          (t.circle(e, 6, 6, 5, n.mgX),
            t.circle(e, 6, 6, 4 - r, n.mgD),
            t.circle(e, 6, 6, 2, n.mgL),
            t.px(e, 5, 5, 1, 1, n.wht));
        })),
        (i.plasmaball = t.frames(2, 16, 16, function (e, r) {
          (t.circle(e, 8, 8, 6 - r, n.cyX),
            t.circle(e, 8, 8, 4, n.cyD),
            t.circle(e, 8, 8, 2 + r, n.cyL));
        })),
        (i.slash = t.frames(3, 40, 36, function (e, t) {
          var i = 15 + t * 3,
            a = -1.15 + t * 0.25,
            o = 0.95 + t * 0.3;
          (r(e, 6, 18, i, 5, a, o, [n.cyL, n.cy, n.cyD]),
            r(e, 6, 18, i - 4, 3, a + 0.1, o - 0.1, [
              `rgba(211,253,255,0.85)`,
            ]));
        })),
        (i.slashUp = t.frames(3, 40, 40, function (e, t) {
          var i = 16 + t * 3,
            a = 1.35 - t * 0.3,
            o = -0.75 - t * 0.25;
          (r(e, 5, 22, i, 5, a, o, [n.mgL, n.mg, n.mgD]),
            r(e, 5, 22, i - 4, 3, a - 0.1, o + 0.1, [
              `rgba(255,176,233,0.85)`,
            ]));
        })),
        (i.slashBig = t.frames(4, 64, 52, function (e, t) {
          var i = 22 + t * 6,
            a = -1.45 + t * 0.18,
            o = 1.45 - t * 0.14,
            s;
          for (
            r(e, 4, 26, i, 8, a, o, [n.wht, n.cyL, n.cy, n.cyD]),
              r(e, 4, 26, i - 7, 4, a + 0.16, o - 0.16, [n.mgL, n.mg]),
              s = 0;
            s < 2 && t < 3;
            s++
          )
            r(
              e,
              4,
              26,
              i - 13 - s * 5,
              2,
              a + 0.38 + s * 0.2,
              o - 0.38 - s * 0.2,
              [`rgba(247,242,255,` + (0.4 - s * 0.16) + `)`],
            );
        })),
        (i.slashSpin = t.frames(4, 44, 44, function (e, t) {
          var i = 17 + t,
            a = t * 1.7,
            o = a + 4.4 + t * 0.4;
          (r(e, 22, 22, i, 5, a, o, [n.cyL, n.cy, n.cyD]),
            r(e, 22, 22, i - 5, 3, a + 0.3, o - 0.3, [
              `rgba(211,253,255,0.7)`,
            ]));
        })),
        (i.slashDive = t.frames(3, 30, 52, function (e, t) {
          var i = 18 + t * 4,
            a = 0.55 - t * 0.12,
            o = 2.6 + t * 0.12;
          (r(e, 15, 6, i, 6, a, o, [n.ylL, n.yl, n.ylD]),
            r(e, 15, 6, i - 5, 3, a + 0.12, o - 0.12, [
              `rgba(255,240,176,0.85)`,
            ]));
        })),
        (i.slashLow = t.frames(3, 48, 36, function (e, t) {
          var i = 18 + t * 3,
            a = 2.35 - t * 0.2,
            o = 0.05 - t * 0.12;
          (r(e, 14, 8, i, 6, a, o, [n.viL, n.vi, n.viD]),
            r(e, 14, 8, i - 5, 3, a - 0.12, o + 0.12, [
              `rgba(201,166,255,0.85)`,
            ]));
        })),
        (i.slashThrust = t.frames(3, 44, 18, function (e, r) {
          for (var i = 22 + r * 9, a = 0, o, s; a < i; a++)
            ((o = a / i),
              (s = Math.max(1, Math.round((1 - o) * 4 * (1 - r * 0.18)))),
              t.px(e, 4 + a, 9 - s, 1, s * 2, a > i - 8 ? n.cyD : n.cy));
          (t.px(e, 4, 8, i - 4, 1, n.wht),
            t.px(e, 4 + i - 6, 7, 6, 4, n.cyL),
            t.px(e, 2, 6, 3, 6, r ? n.cyD : n.cyL));
        })),
        (i.arcPivot = {
          slash: [6, 18],
          slashUp: [5, 22],
          slashBig: [4, 26],
          slashSpin: [22, 22],
          slashDive: [15, 6],
          slashLow: [14, 8],
          slashThrust: [4, 9],
        }),
        (i.muzzle = t.frames(3, 12, 10, function (e, r) {
          var i = 4 - r;
          (t.circle(e, 2, 5, i, n.ylL),
            t.px(e, 2, 4, 6 - r * 2, 2, n.yl),
            t.px(e, 2 + (6 - r * 2), 4, 3, 2, n.ylD),
            r || (t.px(e, 3, 1, 2, 2, n.yl), t.px(e, 3, 7, 2, 2, n.yl)));
        })),
        (i.hit = t.frames(4, 16, 16, function (e, r) {
          var i = 7,
            a,
            o,
            s = 2 + r * 3;
          for (a = 0; a < i; a++)
            ((o = (a / i) * Math.PI * 2 + r * 0.4),
              t.px(
                e,
                8 + Math.cos(o) * s,
                8 + Math.sin(o) * s,
                2,
                2,
                r < 2 ? n.wht : n.yl,
              ),
              t.px(
                e,
                8 + Math.cos(o) * (s + 2),
                8 + Math.sin(o) * (s + 2),
                1,
                1,
                n.ylD,
              ));
          r < 2 && t.circle(e, 8, 8, 3 - r, n.wht);
        })),
        (i.shieldhit = t.frames(3, 18, 24, function (e, r) {
          for (var i = 0; i < 20; i++) {
            var a = i / 20,
              o = a * 22,
              s = 3 + Math.sin(a * Math.PI) * (4 - r);
            t.px(e, 6 + Math.sin(a * 8 + r) * 2, o, s, 1, r ? n.gnL : n.gn);
          }
        })),
        (i.explosion = t.frames(8, 48, 48, function (e, r) {
          var i = 5 + r * 5,
            o,
            s,
            c;
          for (
            r < 6 &&
              (t.circle(
                e,
                24,
                24,
                Math.max(1, i - 6),
                r < 2 ? n.wht : r < 4 ? n.ylL : n.or,
              ),
              t.circle(e, 24, 24, Math.max(1, i - 10), n.wht)),
              t.ring(e, 24, 24, i, r < 3 ? n.ylL : r < 5 ? n.or : n.rdD, 2),
              t.ring(e, 24, 24, i - 3, r < 4 ? n.yl : n.orD, 2),
              o = 0;
            o < 16;
            o++
          )
            ((s = (o / 16) * Math.PI * 2 + r * 0.2),
              (c = i + 2 + a.f() * 5),
              t.px(
                e,
                24 + Math.cos(s) * c,
                24 + Math.sin(s) * c,
                2,
                2,
                r > 4 ? n.gry3 : n.or,
              ));
          if (r > 3)
            for (o = 0; o < 10; o++)
              ((s = (o / 10) * Math.PI * 2 - r * 0.3),
                t.circle(
                  e,
                  24 + Math.cos(s) * (i - 4),
                  24 + Math.sin(s) * (i - 4),
                  3,
                  r > 5 ? n.gry3 : n.orD,
                ));
        })),
        (i.shock = t.frames(5, 72, 28, function (e, r) {
          for (var i = 8 + r * 13, a = 3 + r * 4, o = 0, s; o < 60; o++)
            ((s = (o / 60) * Math.PI * 2),
              t.px(
                e,
                36 + Math.cos(s) * i,
                20 + Math.sin(s) * a,
                2,
                2,
                r < 2 ? n.cyL : r < 4 ? n.cy : n.cyD,
              ));
          for (o = 0; o < 40; o++)
            ((s = (o / 40) * Math.PI * 2),
              t.px(
                e,
                36 + Math.cos(s) * (i - 5),
                20 + Math.sin(s) * (a - 1),
                1,
                1,
                n.cyD,
              ));
        })),
        (i.spawnfx = t.frames(4, 24, 24, function (e, r) {
          (t.ring(e, 12, 12, 10 - r * 2, r % 2 ? n.mg : n.mgD, 2),
            t.ring(e, 12, 12, 4 + r * 2, n.mgL, 1));
        })),
        (i.dust = t.frames(3, 12, 8, function (e, r) {
          (t.circle(e, 4 + r, 6 - r, 2 + r, r > 1 ? n.gry3 : n.gry2),
            t.circle(e, 8, 6, 1 + r, n.gry3));
        })));
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = e.cfg.TILE,
      i = [
        {
          base: `#241a44`,
          hi: `#3b2b6d`,
          dk: `#120b26`,
          trim: n.mg,
          glow: n.mgD,
          det: n.vi,
          wet: `#4a2a7a`,
        },
        {
          base: `#1d2b2c`,
          hi: `#2f4747`,
          dk: `#0e1a1b`,
          trim: n.gn,
          glow: n.gnD,
          det: n.metal,
          wet: `#2a4a3c`,
        },
        {
          base: `#2b2447`,
          hi: `#473b73`,
          dk: `#181235`,
          trim: n.cy,
          glow: n.cyD,
          det: n.viL,
          wet: `#3a5a8a`,
        },
      ];
    function a(e, i, a) {
      return t.bake(r, r, function (o) {
        if (
          (t.px(o, 0, 0, r, r, e.base),
          t.dither(o, 0, 0, r, r, e.dk, 4),
          t.speckle(o, 0, 0, r, r, [e.hi, e.dk], 14, a),
          i === 0)
        )
          (t.px(o, 0, 7, r, 1, e.dk),
            t.px(o, 7, 0, 1, 7, e.dk),
            t.px(o, 3, 8, 1, 8, e.dk),
            a.chance(0.35) &&
              (t.px(o, 9, 2, 4, 3, n.ylD), t.px(o, 10, 3, 2, 1, n.ylL)));
        else if (i === 1) {
          if (
            (t.px(o, 0, 0, r, 1, e.hi),
            t.px(o, 0, r - 1, r, 1, e.dk),
            t.px(o, 2, 2, 1, 1, n.metal),
            t.px(o, 13, 2, 1, 1, n.metal),
            t.px(o, 2, 13, 1, 1, n.metal),
            t.px(o, 13, 13, 1, 1, n.metal),
            a.chance(0.3))
          )
            for (var s = 0; s < r; s += 4) t.px(o, s, 6, 2, 3, n.ylD);
        } else
          (t.px(o, 0, 0, 1, r, e.hi),
            t.px(o, r - 1, 0, 1, r, e.dk),
            t.px(o, 2, 2, 12, 1, e.hi),
            t.px(o, 2, 12, 12, 1, e.dk),
            a.chance(0.3) && t.px(o, 5, 5, 6, 5, e.dk));
      });
    }
    function o(e, i, a) {
      return t.bake(r, r, function (o) {
        if (
          (t.px(o, 0, 0, r, r, e.base),
          t.dither(o, 0, 4, r, r - 4, e.dk, 4),
          t.px(o, 0, 3, r, 2, e.hi),
          t.px(o, 0, 0, r, 3, e.hi),
          t.px(o, 0, 0, r, 1, e.trim),
          t.px(o, 0, 1, r, 1, e.glow),
          t.speckle(o, 0, 5, r, r - 5, [e.hi, e.dk], 10, a),
          i === 0 &&
            a.chance(0.5) &&
            (t.px(o, 4, 2, 3, 1, e.wet), t.px(o, 10, 2, 2, 1, e.wet)),
          i === 1)
        )
          for (var s = 0; s < r; s += 5) t.px(o, s, 5, 3, 1, n.ylD);
        i === 2 && t.px(o, 3, 5, 10, 1, e.det);
      });
    }
    function s(e, i) {
      return t.bake(r, 7, function (a) {
        (t.px(a, 0, 0, r, 5, e.base),
          t.px(a, 0, 0, r, 1, e.trim),
          t.px(a, 0, 1, r, 1, e.hi),
          t.px(a, 0, 4, r, 1, e.dk),
          t.px(a, 1, 5, r - 2, 1, e.glow),
          t.px(a, 3, 6, 3, 1, e.glow),
          t.px(a, 10, 6, 3, 1, e.glow),
          i === 1 &&
            (t.px(a, 0, 2, r, 1, n.ylD), t.px(a, 2, 2, 2, 1, n.metalS)));
      });
    }
    function c(e) {
      return t.bake(r, r, function (e) {
        (t.px(e, 0, 12, r, 4, n.metalS), t.px(e, 0, 12, r, 1, n.metalD));
        for (var i = 0; i < 4; i++) {
          var a = i * 4;
          (t.line(e, a + 2, 1, a, 12, n.metalD, 1),
            t.line(e, a + 2, 1, a + 3, 12, n.metal, 1),
            t.px(e, a + 2, 1, 1, 2, n.rdL),
            t.px(e, a + 1, 4, 2, 8, n.metalD));
        }
        t.px(e, 0, 15, r, 1, n.rdX);
      });
    }
    function l(e, i) {
      var a =
        i === 1
          ? [n.gnX, n.gnD, n.gn, n.gnL]
          : i === 0
            ? [n.mgX, n.mgD, n.mg, n.mgL]
            : [n.cyX, n.cyD, n.cy, n.cyL];
      return t.frames(2, r, r, function (e, n) {
        (t.px(e, 0, 3, r, r - 3, a[1]), t.dither(e, 0, 5, r, r - 5, a[0], 3));
        for (var i = 0; i < r; i++) {
          var o = 2 + Math.round(Math.sin((i + n * 4) * 0.7) * 1.4);
          (t.px(e, i, 3 + o - 2, 1, 2, a[2]),
            t.px(e, i, 3 + o - 3, 1, 1, a[3]));
        }
      });
    }
    e.bakeTiles = function () {
      e.art.tiles = i.map(function (n, i) {
        var u = e.makeRng(4e3 + i * 77);
        return {
          mid: [a(n, i, u), a(n, i, u), a(n, i, u)],
          top: [o(n, i, u), o(n, i, u)],
          plat: s(n, i),
          spike: c(n),
          liquid: l(n, i),
          edgeL: t.bake(2, r, function (e) {
            (t.px(e, 0, 0, 1, r, n.dk), t.px(e, 1, 0, 1, r, n.hi));
          }),
          edgeR: t.bake(2, r, function (e) {
            (t.px(e, 1, 0, 1, r, n.dk), t.px(e, 0, 0, 1, r, n.hi));
          }),
          theme: n,
        };
      });
    };
    var u = {
      ne: [
        `..######..`,
        `.....#....`,
        `..#####...`,
        `.##..#....`,
        `#....#....`,
        `.....#....`,
        `....#.....`,
        `...#......`,
        `..#.......`,
        `..........`,
      ],
      o: [
        `...####...`,
        `.....#....`,
        `.######...`,
        `.....##...`,
        `....#.#...`,
        `...#..#...`,
        `..#...#...`,
        `.#....#...`,
        `......#...`,
        `.....##...`,
      ],
      n: [
        `.#######..`,
        `.......##.`,
        `........#.`,
        `.......#..`,
        `......#...`,
        `.....#....`,
        `....#.....`,
        `...#......`,
        `..........`,
        `..........`,
      ],
    };
    function d() {
      return t.outline(
        t.bake(16, 42, function (e) {
          (t.px(e, 0, 0, 16, 42, `#150b22`),
            t.rrect(e, 0, 0, 16, 42, n.mgD),
            t.px(e, 1, 1, 14, 40, `rgba(255,69,200,0.10)`));
          var r = { "#": n.mgL };
          (t.map(e, u.ne, r, 3, 2),
            t.map(e, u.o, r, 3, 15),
            t.map(e, u.n, r, 3, 28),
            t.px(e, 7, 0, 2, 1, n.wht));
        }),
        n.ink,
        1,
      );
    }
    function f(r, i, a) {
      var o = r.length * 8 + 6;
      return t.outline(
        t.bake(14, o, function (n) {
          (t.px(n, 0, 0, 14, o, `#12081e`), t.rrect(n, 0, 0, 14, o, a));
          for (var s = 0; s < r.length; s++)
            e.font.draw(n, r[s], 7, 4 + s * 8, {
              s: 1,
              col: i,
              align: `center`,
            });
        }),
        n.ink,
        1,
      );
    }
    e.bakeDeco = function () {
      var r = [{}, {}, {}];
      ((r[0].kana = d()),
        (r[0].hotel = f(`HOTEL`, n.cyL, n.cyD)),
        (r[0].bar = f(`BAR`, n.ylL, n.ylD)),
        (r[0].vend = t.outline(
          t.bake(14, 22, function (e) {
            (t.px(e, 0, 0, 14, 22, n.metalS),
              t.px(e, 1, 1, 12, 14, n.mgX),
              t.px(e, 2, 2, 10, 12, `rgba(255,176,233,0.25)`));
            for (var r = 0; r < 3; r++)
              (t.px(e, 3, 3 + r * 4, 8, 2, n.mg),
                t.px(e, 3, 5 + r * 4, 8, 1, n.mgD));
            (t.px(e, 1, 16, 12, 5, n.metalD), t.px(e, 3, 18, 8, 2, n.ink));
          }),
          n.ink,
          1,
        )),
        (r[0].cone = t.outline(
          t.bake(10, 12, function (e) {
            t.px(e, 0, 10, 10, 2, n.orD);
            for (var r = 0; r < 10; r++)
              t.px(
                e,
                5 - Math.round(r / 2.4),
                10 - r,
                1 + Math.round(r / 1.2),
                1,
                r % 4 < 2 ? n.or : n.wht,
              );
          }),
          n.ink,
          1,
        )),
        (r[1].pipe = t.outline(
          t.bake(12, 32, function (e) {
            (t.px(e, 2, 0, 8, 32, n.metalD),
              t.px(e, 3, 0, 2, 32, n.metal),
              t.px(e, 1, 6, 10, 4, n.metalS),
              t.px(e, 1, 22, 10, 4, n.metalS),
              t.px(e, 4, 12, 4, 8, n.gnD));
          }),
          n.ink,
          1,
        )),
        (r[1].tank = t.outline(
          t.bake(20, 26, function (e) {
            (t.px(e, 1, 2, 18, 22, n.metalD),
              t.px(e, 2, 3, 16, 20, n.metalS),
              t.px(e, 3, 4, 14, 18, n.gnX),
              t.px(e, 4, 12, 12, 10, n.gnD),
              t.px(e, 4, 12, 12, 1, n.gn),
              t.px(e, 0, 0, 20, 3, n.metalD),
              t.px(e, 0, 23, 20, 3, n.metalD),
              t.px(e, 8, 0, 4, 26, `rgba(84,255,168,0.12)`));
          }),
          n.ink,
          1,
        )),
        (r[1].warn = t.outline(
          t.bake(14, 12, function (e) {
            (t.px(e, 0, 0, 14, 12, n.ylD),
              t.px(e, 1, 1, 12, 10, n.yl),
              t.px(e, 6, 3, 2, 5, n.ink),
              t.px(e, 6, 9, 2, 1, n.ink));
          }),
          n.ink,
          1,
        )),
        (r[1].screen = t.outline(
          t.bake(18, 14, function (e) {
            (t.px(e, 0, 0, 18, 14, n.metalS), t.px(e, 1, 1, 16, 12, `#04120e`));
            for (var r = 0; r < 5; r++)
              t.px(e, 2, 2 + r * 2, 3 + ((r * 5) % 12), 1, n.gn);
            t.px(e, 12, 9, 4, 3, n.gnD);
          }),
          n.ink,
          1,
        )),
        (r[2].antenna = t.outline(
          t.bake(10, 34, function (e) {
            (t.px(e, 4, 0, 2, 34, n.metalD),
              t.px(e, 4, 0, 1, 34, n.metal),
              t.px(e, 2, 8, 6, 1, n.metalS),
              t.px(e, 1, 16, 8, 1, n.metalS),
              t.px(e, 3, 0, 4, 2, n.cy));
          }),
          n.ink,
          1,
        )),
        (r[2].dish = t.outline(
          t.bake(18, 18, function (e) {
            (t.circle(e, 9, 8, 7, n.metalD),
              t.circle(e, 9, 8, 5, n.metalS),
              t.circle(e, 9, 8, 2, n.cyD),
              t.px(e, 8, 8, 2, 9, n.metalD));
          }),
          n.ink,
          1,
        )),
        (r[2].holo = t.outline(
          t.bake(16, 20, function (e) {
            (t.px(e, 6, 16, 4, 4, n.metalD),
              t.px(e, 2, 2, 12, 14, `rgba(87,247,255,0.16)`),
              t.rrect(e, 2, 2, 12, 14, n.cyD));
            for (var r = 0; r < 4; r++) t.px(e, 4, 4 + r * 3, 6 + r, 1, n.cy);
          }),
          n.ink,
          1,
        )),
        (r[0].barrel =
          r[1].barrel =
          r[2].barrel =
            t.outline(
              t.bake(12, 16, function (e) {
                (t.px(e, 0, 1, 12, 14, n.metalD),
                  t.px(e, 1, 0, 10, 16, n.metalD),
                  t.px(e, 2, 1, 3, 14, n.metal),
                  t.px(e, 0, 4, 12, 2, n.metalS),
                  t.px(e, 0, 10, 12, 2, n.metalS),
                  t.px(e, 4, 6, 5, 4, n.ylD));
              }),
              n.ink,
              1,
            )),
        (e.art.deco = r));
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = 480,
      i = 270;
    function a(e, i, a, o) {
      for (var s = 0; s < a; s++) {
        var c = Math.floor(i.f() * r),
          l = Math.floor(i.f() * o),
          u = i.f();
        t.px(
          e,
          c,
          l,
          u > 0.9 ? 2 : 1,
          1,
          u > 0.8 ? n.wht : u > 0.5 ? n.viL : n.gry2,
        );
      }
    }
    function o(e, i, a, o, s, c, l, u, d, f) {
      for (var p = -8; p < r + 8;) {
        var m = i.i(l, u),
          h = i.i(s, c),
          g = p,
          _ = a - h,
          v = i.pick(o);
        if (
          (t.px(e, g, _, m, h, v),
          t.px(e, g, _, m, 1, o[0]),
          t.px(e, g + m - 1, _, 1, h, `#0d0720`),
          d)
        )
          for (var y = _ + 3; y < a - 2; y += 4)
            for (var b = g + 2; b < g + m - 2; b += 4)
              i.chance(d) &&
                t.px(
                  e,
                  b,
                  y,
                  2,
                  2,
                  i.chance(0.25) ? n.cy : i.chance(0.4) ? n.mg : n.ylD,
                );
        if (
          (i.chance(0.3) &&
            (t.px(e, g + (m >> 1), _ - i.i(4, 12), 1, 12, v),
            t.px(e, g + (m >> 1) - 1, _ - 12, 3, 2, n.rd)),
          f && i.chance(0.35))
        ) {
          var x = i.i(3, 6),
            S = i.i(8, 18),
            C = g + i.i(1, Math.max(1, m - x - 1)),
            w = _ + i.i(4, Math.max(5, h - S)),
            T = i.chance(0.5) ? n.mg : n.cy;
          (t.px(e, C, w, x, S, T), t.px(e, C + 1, w + 1, x - 2, S - 2, n.wht));
        }
        p += m + i.i(1, 4);
      }
    }
    function s(e, n, i, a, o, s, c) {
      for (var l = 0; l < i; l++)
        for (
          var u = n.f() * r,
            d = o + n.f() * (s - o),
            f = (6 + n.f() * 10) * c,
            p = 0;
          p < 7;
          p++
        ) {
          var m = (n.f() - 0.5) * f * 3.4,
            h = (n.f() - 0.5) * f * 0.7;
          t.circle(e, u + m, d + h, f * (0.5 + n.f() * 0.6), a[p % a.length]);
        }
    }
    function c() {
      var s = [],
        c = e.makeRng(11);
      return (
        s.push({
          sx: 0.04,
          sy: 0.02,
          c: t.bake(r, i, function (e) {
            (t.vgrad(e, 0, 0, r, i, [
              [0, `#0b1226`],
              [0.42, `#2a1352`],
              [0.72, `#5f1a6e`],
              [1, `#9c2470`],
            ]),
              a(e, c, 150, 150),
              t.radial(
                e,
                140,
                176,
                172,
                `rgba(38,138,170,0.40)`,
                `rgba(38,138,170,0)`,
              ),
              t.radial(
                e,
                408,
                196,
                120,
                `rgba(38,120,150,0.26)`,
                `rgba(38,120,150,0)`,
              ),
              t.radial(
                e,
                372,
                62,
                60,
                `rgba(255,210,74,0.30)`,
                `rgba(255,210,74,0)`,
              ),
              t.circle(e, 372, 62, 30, n.ylL),
              t.circle(e, 372, 62, 28, n.yl),
              t.circle(e, 362, 54, 4, n.ylD),
              t.circle(e, 380, 70, 5, n.ylD),
              t.circle(e, 376, 50, 3, n.ylD),
              t.px(e, 300, 40, 60, 2, `rgba(255,176,233,0.25)`));
          }),
        }),
        s.push({
          sx: 0.16,
          sy: 0.06,
          c: t.bake(r, i, function (e) {
            o(
              e,
              c,
              200,
              [`#1d0f3c`, `#251448`, `#180b32`],
              40,
              120,
              14,
              34,
              0.18,
              !1,
            );
          }),
        }),
        s.push({
          sx: 0.34,
          sy: 0.12,
          c: t.bake(r, i, function (e) {
            o(
              e,
              c,
              226,
              [`#301659`, `#3b1f6e`, `#260f46`],
              50,
              150,
              18,
              40,
              0.3,
              !0,
            );
          }),
        }),
        s.push({
          sx: 0.62,
          sy: 0.2,
          c: t.bake(r, i, function (e) {
            o(e, c, 262, [`#100823`, `#160b2c`], 60, 170, 26, 52, 0.16, !0);
            for (var n = 0; n < 6; n++) {
              var r = n * 90 + 10;
              t.line(
                e,
                r,
                120 + (n % 3) * 20,
                r + 90,
                130 + ((n + 1) % 3) * 20,
                `#0a0518`,
                1,
              );
            }
          }),
        }),
        s
      );
    }
    function l() {
      var a = [],
        o = e.makeRng(22);
      return (
        a.push({
          sx: 0.03,
          sy: 0.02,
          c: t.bake(r, i, function (e) {
            t.vgrad(e, 0, 0, r, i, [
              [0, `#04100e`],
              [0.5, `#07231d`],
              [1, `#0a2c22`],
            ]);
            for (var n = 0; n < r; n += 24) t.px(e, n, 0, 1, i, `#0a2a22`);
            for (var a = 0; a < i; a += 24) t.px(e, 0, a, r, 1, `#0a2a22`);
            t.speckle(e, 0, 0, r, i, [`#12483a`, `#0d3329`], 260, o);
          }),
        }),
        a.push({
          sx: 0.18,
          sy: 0.06,
          c: t.bake(r, i, function (e) {
            (t.radial(
              e,
              240,
              130,
              130,
              `rgba(84,255,168,0.22)`,
              `rgba(84,255,168,0)`,
            ),
              t.radial(
                e,
                240,
                132,
                74,
                `rgba(255,138,60,0.26)`,
                `rgba(255,138,60,0)`,
              ),
              t.px(e, 196, 0, 88, i, `#123a30`),
              t.px(e, 200, 0, 80, i, `#17493c`));
            for (var r = 0; r < i; r += 22)
              (t.px(e, 196, r, 88, 6, `#0e2b24`),
                t.px(e, 204, r + 2, 72, 2, n.gnD));
            (t.px(e, 214, 0, 8, i, `rgba(84,255,168,0.45)`),
              t.px(e, 258, 0, 8, i, `rgba(84,255,168,0.30)`),
              t.px(e, 60, 60, 40, 150, `#123a30`),
              t.px(e, 380, 40, 46, 170, `#123a30`),
              t.px(e, 64, 64, 32, 20, n.gnX),
              t.px(e, 384, 44, 38, 22, n.gnX));
            for (var a = 0; a < 5; a++) {
              var o = 46 + a * 44,
                s = a % 2 ? 402 : 74;
              (t.radial(
                e,
                s,
                o,
                20,
                `rgba(255,77,95,0.42)`,
                `rgba(255,77,95,0)`,
              ),
                t.px(e, s - 2, o - 2, 5, 5, n.rdD),
                t.px(e, s - 1, o - 1, 3, 3, n.rd),
                t.px(e, s, o, 1, 1, n.rdL));
            }
          }),
        }),
        a.push({
          sx: 0.38,
          sy: 0.14,
          c: t.bake(r, i, function (e) {
            for (var n = 0; n < 10; n++) {
              var a = n * 52 + o.i(0, 20),
                s = o.i(6, 14);
              (t.px(e, a, 0, s, i, `#1d3b36`),
                t.px(e, a + 1, 0, 2, i, `#2c5c50`),
                t.px(e, a - 2, o.i(30, 200), s + 4, 6, `#16302c`));
            }
            for (var c = 0; c < 4; c++) {
              var l = 60 + c * 55;
              (t.px(e, 0, l, r, 4, `#1a3833`), t.px(e, 0, l, r, 1, `#2f6156`));
              for (var u = 0; u < r; u += 16)
                t.px(e, u, l + 4, 2, 8, `#16302c`);
            }
          }),
        }),
        a.push({
          sx: 0.66,
          sy: 0.22,
          c: t.bake(r, i, function (e) {
            for (var n = 0; n < 7; n++) {
              var r = n * 74 + 8;
              (t.px(e, r, 0, 12, i, `#060d0c`),
                t.px(e, r + 12, 0, 3, i, `#030706`));
              for (var a = 0; a < i; a += 30)
                t.px(e, r - 6, a, 24, 5, `#060d0c`);
            }
          }),
        }),
        a
      );
    }
    function u() {
      var a = [],
        o = e.makeRng(33);
      return (
        a.push({
          sx: 0.02,
          sy: 0.02,
          c: t.bake(r, i, function (e) {
            (t.vgrad(e, 0, 0, r, i, [
              [0, `#1b2044`],
              [0.32, `#3a2a63`],
              [0.58, `#7b5689`],
              [0.8, `#b081a0`],
              [1, `#d9a394`],
            ]),
              t.radial(
                e,
                120,
                182,
                84,
                `rgba(255,232,214,0.42)`,
                `rgba(255,232,214,0)`,
              ),
              t.circle(e, 120, 182, 22, `#ffeadb`),
              t.px(e, 0, 196, r, 2, `rgba(255,226,206,0.30)`));
            for (var n = 0; n < 5; n++)
              t.px(e, 0, 150 + n * 14, r, 3, `rgba(255,255,255,0.05)`);
          }),
        }),
        a.push({
          sx: 0.12,
          sy: 0.05,
          c: t.bake(r, i, function (e) {
            s(
              e,
              o,
              16,
              [
                `rgba(176,129,160,0.50)`,
                `rgba(217,163,148,0.42)`,
                `rgba(110,90,140,0.38)`,
              ],
              120,
              230,
              1.5,
            );
          }),
        }),
        a.push({
          sx: 0.3,
          sy: 0.1,
          c: t.bake(r, i, function (e) {
            for (var a = 0; a < 7; a++) {
              var s = o.i(0, r - 30),
                c = o.i(14, 30),
                l = o.i(90, 220),
                u = i - l;
              (t.px(e, s, u, c, l, `#3b2a5e`),
                t.px(e, s, u, 2, l, `#6b6390`),
                t.px(e, s + (c >> 1) - 1, u - 20, 2, 20, `#3b2a5e`),
                t.px(e, s + (c >> 1) - 2, u - 22, 4, 3, n.cy));
              for (var d = u + 6; d < i - 6; d += 8)
                t.px(
                  e,
                  s + 3,
                  d,
                  c - 6,
                  2,
                  o.chance(0.5)
                    ? `rgba(87,247,255,0.40)`
                    : `rgba(255,206,236,0.28)`,
                );
            }
          }),
        }),
        a.push({
          sx: 0.55,
          sy: 0.18,
          c: t.bake(r, i, function (e) {
            s(
              e,
              o,
              12,
              [`rgba(206,176,186,0.72)`, `rgba(232,204,192,0.58)`],
              170,
              265,
              2.1,
            );
          }),
        }),
        a
      );
    }
    e.bakeBackgrounds = function () {
      ((e.art.bg = [c(), l(), u()]),
        (e.art.thumb = e.art.bg.map(function (r, i) {
          return t.bake(132, 74, function (a) {
            var o = e.art.tiles[i],
              s,
              c;
            for (
              a.fillStyle = n.night, a.fillRect(0, 0, 132, 74), s = 0;
              s < r.length;
              s++
            )
              a.drawImage(r[s].c, 48, 56, 384, 214, 0, 0, 132, 74);
            for (
              a.fillStyle = `rgba(8,4,18,0.20)`,
                a.fillRect(0, 0, 132, 74),
                c = 0;
              c < 132;
              c += 16
            )
              a.drawImage(o.top[(c >> 4) % o.top.length], c, 58);
            t.rrect(
              a,
              0,
              0,
              132,
              74,
              i === 0 ? n.mgD : i === 1 ? n.gnD : n.cyD,
            );
          });
        })));
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    e.art = {};
    var t = [
      [
        `building the city blocks`,
        function () {
          e.bakeTiles();
        },
      ],
      [
        `hanging the neon signs`,
        function () {
          e.bakeDeco();
        },
      ],
      [
        `painting the skyline`,
        function () {
          e.bakeBackgrounds();
        },
      ],
      [
        `waking the rift runner`,
        function () {
          e.bakePlayer();
        },
      ],
      [
        `assembling the machines`,
        function () {
          e.bakeEnemies();
        },
      ],
      [
        `booting the sky sentinel`,
        function () {
          e.bakeBoss();
        },
      ],
      [
        `minting coins & power-ups`,
        function () {
          e.bakeItems();
        },
      ],
      [
        `charging the effects`,
        function () {
          e.bakeFx();
        },
      ],
    ];
    e.assets = {
      total: t.length,
      bake: function (e, n, r) {
        var i = 0;
        function a() {
          if (i >= t.length) {
            n();
            return;
          }
          var o = t[i];
          try {
            o[1]();
          } catch (e) {
            if (r) r(e, o[0]);
            else throw e;
            return;
          }
          (i++, e && e(i / t.length, o[0]), setTimeout(a, 0));
        }
        a();
      },
      bakeSync: function () {
        for (var e = 0; e < t.length; e++) t[e][1]();
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = null,
      n,
      r,
      i,
      a,
      o,
      s,
      c = !1,
      l = null,
      u = null,
      d = 0,
      f = 0,
      p = 0,
      m = {},
      h = 0,
      g = -9;
    function _(e) {
      return 440 * 2 ** ((e - 69) / 12);
    }
    function v(e, t) {
      return e + Math.random() * (t - e);
    }
    function y(e, t) {
      return e * 2 ** (t / 1200);
    }
    var b = null,
      x = 2;
    function S() {
      for (
        var e = Math.floor(t.sampleRate * x),
          n = t.createBuffer(1, e, t.sampleRate),
          r = n.getChannelData(0),
          i = 0;
        i < e;
        i++
      )
        r[i] = Math.random() * 2 - 1;
      return n;
    }
    function C(e, n) {
      for (
        var r = Math.floor(t.sampleRate * e),
          i = t.createBuffer(2, r, t.sampleRate),
          a = 0,
          o,
          s,
          c;
        a < 2;
        a++
      )
        for (o = i.getChannelData(a), s = 0; s < r; s++)
          ((c = (1 - s / r) ** n),
            (o[s] = (Math.random() * 2 - 1) * c * (s < 60 ? s / 60 : 1)));
      return i;
    }
    function w(e, t, n, r, i, a) {
      var o = Math.max(1e-4, i);
      (e.gain.setValueAtTime(1e-4, t),
        e.gain.linearRampToValueAtTime(o, t + n),
        a && e.gain.setValueAtTime(o, t + n + a),
        e.gain.exponentialRampToValueAtTime(1e-4, t + n + (a || 0) + r));
    }
    function T(e, n) {
      if ((e.connect(n.bus || a), n.wet && o)) {
        var r = t.createGain();
        ((r.gain.value = n.wet), e.connect(r), r.connect(o));
      }
    }
    function E(e) {
      if (c) {
        var n = e.at || t.currentTime,
          r = t.createOscillator(),
          i = t.createGain(),
          a = e.det ? y(e.f0, v(-e.det, e.det)) : e.f0,
          o = e.a == null ? 0.004 : e.a;
        ((r.type = e.type || `square`),
          r.frequency.setValueAtTime(a, n),
          e.f1 &&
            r.frequency[
              e.exp ? `exponentialRampToValueAtTime` : `linearRampToValueAtTime`
            ](Math.max(1, e.f1 * (a / e.f0)), n + e.dur),
          w(i, n, o, e.dur, e.vol == null ? 0.3 : e.vol, e.sus),
          r.connect(i),
          T(i, e),
          r.start(n),
          r.stop(n + e.dur + o + (e.sus || 0) + 0.03));
      }
    }
    function D(e) {
      if (c) {
        var n = e.at || t.currentTime,
          r = t.createBufferSource(),
          i = t.createBiquadFilter(),
          a = t.createGain(),
          o = e.a == null ? 0.003 : e.a;
        ((r.buffer = b ||= S()),
          (i.type = e.filter || `bandpass`),
          (i.Q.value = e.q || 1),
          i.frequency.setValueAtTime(e.f0, n),
          e.f1 &&
            i.frequency.exponentialRampToValueAtTime(
              Math.max(40, e.f1),
              n + e.dur,
            ),
          w(a, n, o, e.dur, e.vol == null ? 0.3 : e.vol, e.sus),
          r.connect(i),
          i.connect(a),
          T(a, e),
          r.start(n, v(0, Math.max(0, x - e.dur - (e.sus || 0) - 0.15))),
          r.stop(n + e.dur + o + (e.sus || 0) + 0.06));
      }
    }
    function O(e) {
      D({
        f0: e.f0 || 4200,
        q: 0.7,
        filter: `highpass`,
        dur: e.dur || 0.008,
        a: 5e-4,
        vol: e.vol == null ? 0.12 : e.vol,
        at: e.at,
        bus: e.bus,
        wet: e.wet,
      });
    }
    function k(e) {
      var t = [1, 1.414, 1.932, 2.53],
        n,
        r = e.vol == null ? 0.1 : e.vol,
        i = y(e.f0, v(-(e.det || 25), e.det || 25));
      for (n = 0; n < (e.n || 3); n++)
        E({
          type: n ? `sine` : `triangle`,
          f0: i * t[n],
          dur: (e.dur || 0.12) / (1 + n * 0.55),
          vol: r / (1 + n * 1.5),
          at: e.at,
          bus: e.bus,
          wet: e.wet,
          a: 0.001,
        });
    }
    function A(e) {
      E({
        type: `sine`,
        f0: e.f0,
        f1: e.f1 || e.f0 * 0.35,
        dur: e.dur || 0.3,
        vol: e.vol == null ? 0.24 : e.vol,
        exp: 1,
        a: 0.002,
        at: e.at,
        bus: e.bus,
        wet: e.wet,
      });
    }
    function j(e) {
      var t = e.vol == null ? 0.12 : e.vol,
        n = e.dur || 0.18;
      (E({
        type: `triangle`,
        f0: e.f0,
        dur: n,
        vol: t,
        a: 0.002,
        at: e.at,
        wet: e.wet,
        bus: e.bus,
      }),
        E({
          type: `triangle`,
          f0: y(e.f0, 9),
          dur: n * 0.8,
          vol: t * 0.6,
          a: 0.002,
          at: e.at,
          wet: e.wet,
          bus: e.bus,
        }),
        E({
          type: `sine`,
          f0: e.f0 * 2,
          dur: n * 0.45,
          vol: t * 0.35,
          a: 0.001,
          at: e.at,
          bus: e.bus,
        }));
    }
    var M = {
        hit: 0.035,
        kill: 0.05,
        coin: 0.03,
        xp: 0.045,
        melee: 0.04,
        melee2: 0.04,
        melee4: 0.04,
        laser: 0.035,
        shoot: 0.04,
        shotgun: 0.05,
        block: 0.04,
        hurt: 0.07,
        land: 0.07,
        ui: 0.02,
      },
      N = { hit: 2, kill: 2, coin: 2, block: 2 };
    function P(e) {
      var n = M[e],
        r,
        i;
      return (
        !n ||
        ((r = t.currentTime),
        (i = m[e]),
        !i || r - i.t >= n
          ? ((m[e] = { t: r, n: 1 }), !0)
          : i.n < (N[e] || 1) && (i.n++, !0))
      );
    }
    var F = {
        jump: function () {
          (E({
            type: `square`,
            f0: 300,
            f1: 660,
            dur: 0.1,
            vol: 0.14,
            exp: 1,
            det: 40,
          }),
            D({ f0: 1200, f1: 2600, dur: 0.09, vol: 0.07, q: 0.8 }));
        },
        land: function () {
          (O({ vol: 0.07, f0: 3e3 }),
            D({
              f0: 520,
              f1: 110,
              dur: 0.1,
              vol: 0.15,
              q: 0.6,
              filter: `lowpass`,
            }),
            A({ f0: 110, f1: 50, dur: 0.09, vol: 0.11 }));
        },
        dodge: function () {
          (D({
            f0: 1700,
            f1: 280,
            dur: 0.26,
            vol: 0.19,
            q: 0.7,
            a: 0.02,
            wet: 0.12,
          }),
            E({
              type: `sine`,
              f0: 420,
              f1: 150,
              dur: 0.2,
              vol: 0.07,
              exp: 1,
              a: 0.03,
            }));
        },
        melee: function () {
          (O({ vol: 0.1, f0: 3600 }),
            D({ f0: 3200, f1: 700, dur: 0.14, vol: 0.2, q: 1.8, wet: 0.16 }),
            k({ f0: 1150, dur: 0.11, vol: 0.09, wet: 0.22 }),
            E({
              type: `triangle`,
              f0: 620,
              f1: 210,
              dur: 0.11,
              vol: 0.09,
              exp: 1,
              det: 30,
            }));
        },
        melee2: function () {
          (O({ vol: 0.1, f0: 4200 }),
            D({ f0: 3900, f1: 900, dur: 0.13, vol: 0.2, q: 2, wet: 0.16 }),
            k({ f0: 1480, dur: 0.1, vol: 0.09, wet: 0.24 }),
            E({
              type: `triangle`,
              f0: 780,
              f1: 280,
              dur: 0.1,
              vol: 0.09,
              exp: 1,
              det: 30,
            }));
        },
        melee3: function () {
          (O({ vol: 0.16, f0: 3e3 }),
            D({ f0: 3400, f1: 240, dur: 0.3, vol: 0.26, q: 1.1, wet: 0.3 }),
            k({ f0: 900, dur: 0.26, vol: 0.11, n: 4, wet: 0.34 }),
            E({
              type: `sawtooth`,
              f0: 560,
              f1: 110,
              dur: 0.26,
              vol: 0.15,
              exp: 1,
            }),
            A({ f0: 165, f1: 48, dur: 0.28, vol: 0.2, wet: 0.2 }));
        },
        melee4: function () {
          (D({ f0: 2400, f1: 1600, dur: 0.14, vol: 0.2, q: 2.4, wet: 0.2 }),
            D({
              f0: 1700,
              f1: 2600,
              dur: 0.14,
              vol: 0.16,
              q: 2.4,
              at: t.currentTime + 0.11,
              wet: 0.2,
            }),
            k({ f0: 1320, dur: 0.2, vol: 0.08, wet: 0.3 }),
            E({
              type: `triangle`,
              f0: 700,
              f1: 1250,
              dur: 0.22,
              vol: 0.1,
              exp: 1,
              det: 25,
            }));
        },
        sweep: function () {
          (O({ vol: 0.09, f0: 1800 }),
            D({
              f0: 1400,
              f1: 320,
              dur: 0.24,
              vol: 0.22,
              q: 0.9,
              filter: `lowpass`,
              wet: 0.14,
            }),
            E({
              type: `sawtooth`,
              f0: 430,
              f1: 160,
              dur: 0.22,
              vol: 0.12,
              exp: 1,
              det: 25,
            }),
            A({ f0: 120, f1: 60, dur: 0.16, vol: 0.1 }));
        },
        iai: function () {
          (O({ vol: 0.13, f0: 6e3 }),
            D({ f0: 5400, f1: 2200, dur: 0.13, vol: 0.2, q: 3.2, wet: 0.34 }),
            k({ f0: 2100, dur: 0.22, vol: 0.09, det: 15, wet: 0.42 }),
            E({
              type: `triangle`,
              f0: 520,
              f1: 190,
              dur: 0.18,
              vol: 0.11,
              exp: 1,
              at: t.currentTime + 0.05,
            }));
        },
        dive: function () {
          (D({ f0: 800, f1: 2800, dur: 0.24, vol: 0.2, q: 1.2, a: 0.04 }),
            E({
              type: `triangle`,
              f0: 280,
              f1: 1e3,
              dur: 0.22,
              vol: 0.11,
              exp: 1,
              a: 0.03,
            }));
        },
        slam: function () {
          (O({ vol: 0.2, f0: 2400 }),
            D({ f0: 1900, f1: 80, dur: 0.36, vol: 0.28, q: 0.8, wet: 0.3 }),
            E({ type: `square`, f0: 190, f1: 44, dur: 0.3, vol: 0.16, exp: 1 }),
            A({ f0: 130, f1: 34, dur: 0.4, vol: 0.26, wet: 0.22 }));
        },
        shoot: function () {
          (O({ vol: 0.13, f0: 4600 }),
            E({
              type: `square`,
              f0: 900,
              f1: 210,
              dur: 0.06,
              vol: 0.13,
              exp: 1,
              det: 70,
            }),
            D({ f0: 2600, f1: 900, dur: 0.05, vol: 0.09, q: 0.8, wet: 0.1 }));
        },
        laser: function () {
          (E({
            type: `sawtooth`,
            f0: 1900,
            f1: 480,
            dur: 0.06,
            vol: 0.1,
            exp: 1,
            det: 60,
          }),
            E({
              type: `square`,
              f0: 2600,
              f1: 1e3,
              dur: 0.04,
              vol: 0.05,
              exp: 1,
              det: 60,
              wet: 0.2,
            }),
            D({ f0: 5200, dur: 0.03, vol: 0.05, q: 1.4 }));
        },
        shotgun: function () {
          (O({ vol: 0.2, f0: 3200 }),
            D({
              f0: 1300,
              f1: 90,
              dur: 0.26,
              vol: 0.28,
              q: 0.5,
              filter: `lowpass`,
              wet: 0.24,
            }),
            E({
              type: `square`,
              f0: 210,
              f1: 58,
              dur: 0.16,
              vol: 0.12,
              exp: 1,
              det: 40,
            }),
            A({ f0: 150, f1: 42, dur: 0.2, vol: 0.2 }));
        },
        rocket: function () {
          (D({
            f0: 320,
            f1: 1700,
            dur: 0.32,
            vol: 0.17,
            q: 0.7,
            a: 0.03,
            wet: 0.16,
          }),
            E({
              type: `sawtooth`,
              f0: 64,
              f1: 120,
              dur: 0.3,
              vol: 0.11,
              a: 0.02,
            }));
        },
        boom: function () {
          (O({ vol: 0.22, f0: 2e3, dur: 0.014 }),
            D({
              f0: 900,
              f1: 48,
              dur: 0.5,
              vol: 0.3,
              q: 0.4,
              filter: `lowpass`,
              wet: 0.4,
            }),
            A({ f0: 125, f1: 30, dur: 0.42, vol: 0.26, wet: 0.24 }),
            D({
              f0: 220,
              dur: 0.5,
              vol: 0.09,
              q: 0.5,
              filter: `lowpass`,
              a: 0.06,
              at: t.currentTime + 0.05,
            }));
        },
        hit: function () {
          (O({ vol: 0.09, f0: 5200, dur: 0.006 }),
            E({
              type: `square`,
              f0: 520,
              f1: 220,
              dur: 0.045,
              vol: 0.09,
              exp: 1,
              det: 90,
            }));
        },
        block: function () {
          (k({ f0: 1900, dur: 0.14, vol: 0.13, det: 40, wet: 0.3 }),
            D({ f0: 4200, dur: 0.05, vol: 0.08, q: 1.6 }));
        },
        hurt: function () {
          (E({
            type: `sawtooth`,
            f0: 300,
            f1: 88,
            dur: 0.22,
            vol: 0.19,
            exp: 1,
            det: 30,
          }),
            D({
              f0: 700,
              f1: 180,
              dur: 0.16,
              vol: 0.12,
              q: 0.7,
              filter: `lowpass`,
            }),
            A({ f0: 90, f1: 45, dur: 0.2, vol: 0.14 }));
        },
        kill: function () {
          (O({ vol: 0.12, f0: 2600 }),
            D({ f0: 1500, f1: 130, dur: 0.22, vol: 0.18, q: 0.7, wet: 0.18 }),
            E({
              type: `square`,
              f0: 280,
              f1: 70,
              dur: 0.18,
              vol: 0.1,
              exp: 1,
              det: 60,
            }));
        },
        coin: function () {
          var e = t.currentTime,
            n;
          ((h = e - g < 0.4 ? Math.min(h + 1, 7) : 0),
            (g = e),
            (n = 88 + [0, 2, 4, 5, 7, 9, 11, 12][h]),
            j({ f0: _(n), dur: 0.12, vol: 0.1, wet: 0.2 }),
            j({ f0: _(n + 7), dur: 0.1, vol: 0.07, at: e + 0.05, wet: 0.2 }),
            D({ f0: 7e3, dur: 0.02, vol: 0.03, q: 2 }));
        },
        xp: function () {
          E({
            type: `triangle`,
            f0: _(84),
            f1: _(96),
            dur: 0.09,
            vol: 0.08,
            exp: 1,
            det: 20,
            wet: 0.15,
          });
        },
        pickup: function () {
          ([0, 4, 7, 12].forEach(function (e, n) {
            j({
              f0: _(72 + e),
              dur: 0.14,
              vol: 0.1,
              at: t.currentTime + n * 0.045,
              wet: 0.26,
            });
          }),
            D({ f0: 6e3, f1: 9e3, dur: 0.18, vol: 0.04, q: 1.2, a: 0.05 }));
        },
        levelup: function () {
          [0, 5, 9, 12, 16].forEach(function (e, n) {
            j({
              f0: _(69 + e),
              dur: 0.24,
              vol: 0.13,
              at: t.currentTime + n * 0.07,
              wet: 0.34,
            });
          });
        },
        special: function () {
          (D({
            f0: 200,
            f1: 4200,
            dur: 0.42,
            vol: 0.24,
            q: 0.5,
            a: 0.05,
            wet: 0.36,
          }),
            E({
              type: `sawtooth`,
              f0: 90,
              f1: 740,
              dur: 0.42,
              vol: 0.16,
              exp: 1,
              a: 0.04,
            }),
            A({ f0: 70, f1: 40, dur: 0.4, vol: 0.18 }));
        },
        ui: function () {
          (O({ vol: 0.05, f0: 5e3, dur: 0.005 }),
            E({ type: `square`, f0: 560, dur: 0.035, vol: 0.07 }));
        },
        uiSel: function () {
          (E({ type: `square`, f0: 660, dur: 0.05, vol: 0.1, wet: 0.12 }),
            E({
              type: `square`,
              f0: 990,
              dur: 0.07,
              vol: 0.08,
              at: t.currentTime + 0.05,
              wet: 0.12,
            }));
        },
        uiBack: function () {
          E({ type: `square`, f0: 430, f1: 250, dur: 0.09, vol: 0.09, exp: 1 });
        },
        locked: function () {
          (E({
            type: `square`,
            f0: 180,
            f1: 116,
            dur: 0.15,
            vol: 0.12,
            exp: 1,
          }),
            D({ f0: 400, dur: 0.1, vol: 0.06, q: 1 }));
        },
        warn: function () {
          (E({ type: `sawtooth`, f0: 440, dur: 0.18, vol: 0.12, wet: 0.2 }),
            E({
              type: `sawtooth`,
              f0: 330,
              dur: 0.18,
              vol: 0.12,
              at: t.currentTime + 0.2,
              wet: 0.2,
            }));
        },
        thunder: function () {
          var e = t.currentTime;
          (O({ vol: 0.1, f0: 5200, dur: 0.01 }),
            D({ f0: 2600, f1: 300, dur: 0.18, vol: 0.12, q: 0.6, wet: 0.4 }),
            D({
              f0: 260,
              f1: 60,
              dur: 0.9,
              vol: 0.16,
              q: 0.4,
              filter: `lowpass`,
              a: 0.12,
              at: e + 0.26,
              wet: 0.45,
            }),
            A({ f0: 74, f1: 34, dur: 0.8, vol: 0.13, at: e + 0.28 }));
        },
        bossroar: function () {
          var e = t.currentTime;
          (E({
            type: `sawtooth`,
            f0: 70,
            f1: 40,
            dur: 1.2,
            vol: 0.24,
            exp: 1,
            a: 0.05,
            wet: 0.4,
          }),
            E({
              type: `sawtooth`,
              f0: y(70, 22),
              f1: 41,
              dur: 1.2,
              vol: 0.16,
              exp: 1,
              a: 0.05,
            }),
            D({
              f0: 320,
              f1: 55,
              dur: 1.1,
              vol: 0.22,
              q: 0.4,
              filter: `lowpass`,
              a: 0.08,
              wet: 0.36,
            }),
            k({ f0: 240, dur: 0.7, vol: 0.07, n: 4, at: e + 0.1, wet: 0.4 }));
        },
        gameover: function () {
          ([12, 8, 5, 0].forEach(function (e, n) {
            j({
              f0: _(57 + e),
              dur: 0.5,
              vol: 0.15,
              at: t.currentTime + n * 0.22,
              wet: 0.4,
            });
          }),
            A({
              f0: 60,
              f1: 34,
              dur: 1.1,
              vol: 0.12,
              at: t.currentTime + 0.6,
            }));
        },
        victory: function () {
          [0, 4, 7, 12, 16, 19].forEach(function (e, n) {
            j({
              f0: _(69 + e),
              dur: 0.34,
              vol: 0.14,
              at: t.currentTime + n * 0.12,
              wet: 0.38,
            });
          });
        },
        rift: function () {
          (E({
            type: `sine`,
            f0: 200,
            f1: 1300,
            dur: 0.7,
            vol: 0.17,
            exp: 1,
            a: 0.06,
            wet: 0.42,
          }),
            E({
              type: `triangle`,
              f0: y(200, 14),
              f1: 1300,
              dur: 0.7,
              vol: 0.1,
              exp: 1,
              a: 0.06,
            }),
            D({
              f0: 600,
              f1: 2600,
              dur: 0.72,
              vol: 0.13,
              q: 0.6,
              a: 0.08,
              wet: 0.44,
            }));
        },
      },
      I = {
        menu: {
          bpm: 92,
          root: 45,
          prog: [0, -4, -7, -5],
          bass: `x..x..x...x..x..`,
          arp: [0, 7, 12, 16, 19, 16, 12, 7],
          lead: [null, 19, null, 24, null, 23, null, 19],
          kick: `x.......x.......`,
          snare: `....x.......x...`,
          hat: `..x...x...x...x.`,
          wb: `sawtooth`,
          wa: `triangle`,
          wl: `square`,
          vol: 0.9,
        },
        city: {
          bpm: 134,
          root: 40,
          prog: [0, 0, -3, -5],
          bass: `x.x.x.x.x.x.x.x.`,
          arp: [0, 12, 7, 12, 15, 12, 19, 12],
          lead: [24, null, 22, null, 19, null, 22, 24],
          kick: `x...x...x...x...`,
          snare: `....x.......x..x`,
          hat: `..x.x.x...x.x.x.`,
          wb: `sawtooth`,
          wa: `square`,
          wl: `triangle`,
          vol: 1,
        },
        reactor: {
          bpm: 142,
          root: 38,
          prog: [0, -2, -5, -2],
          bass: `xx..xx..x.x.xx..`,
          arp: [0, 3, 7, 10, 12, 10, 7, 3],
          lead: [null, 15, 14, 12, null, 10, 12, null],
          kick: `x..x..x.x..x..x.`,
          snare: `....x.......x...`,
          hat: `x.x.x.x.x.x.x.x.`,
          wb: `square`,
          wa: `sawtooth`,
          wl: `square`,
          vol: 1,
        },
        tower: {
          bpm: 128,
          root: 43,
          prog: [0, 4, -1, 2],
          bass: `x..x..x.x..x....`,
          arp: [0, 7, 11, 14, 19, 14, 11, 7],
          lead: [26, 24, null, 21, 19, null, 21, 24],
          kick: `x.......x.......`,
          snare: `....x.......x...`,
          hat: `..x...x...x...x.`,
          wb: `sawtooth`,
          wa: `triangle`,
          wl: `triangle`,
          vol: 0.95,
        },
        boss: {
          bpm: 156,
          root: 33,
          prog: [0, 0, 1, -1],
          bass: `xxx.xx.xxxx.xx..`,
          arp: [0, 6, 7, 12, 13, 12, 7, 6],
          lead: [null, 24, 25, 24, null, 19, 18, 19],
          kick: `x.x.x.x.x.x.x.x.`,
          snare: `..x...x...x...x.`,
          hat: `xxxxxxxxxxxxxxxx`,
          wb: `square`,
          wa: `sawtooth`,
          wl: `sawtooth`,
          vol: 1.05,
        },
      };
    function L() {
      if (c && u)
        try {
          z();
        } catch {}
    }
    function R(e) {
      ((d += e), (p = Math.floor(d / 16)));
    }
    function z() {
      var e = I[u],
        n = 60 / e.bpm / 4,
        r = t.currentTime,
        a = r + 0.2,
        o;
      for (
        f < r && ((o = Math.ceil((r - f) / n)), (f += o * n), R(o));
        f < a;
      ) {
        var s = d % 16,
          c = e.prog[p % e.prog.length],
          l = f,
          m = e.vol;
        (e.bass[s] === `x` &&
          E({
            type: e.wb,
            f0: _(e.root + c),
            dur: n * 1.6,
            vol: 0.16 * m,
            bus: i,
            at: l,
          }),
          s % 2 == 0 &&
            E({
              type: e.wa,
              f0: _(e.root + 12 + c + e.arp[(s / 2) % e.arp.length]),
              dur: n * 1.1,
              vol: 0.055 * m,
              bus: i,
              at: l,
            }));
        var h = e.lead[s % 8];
        (h != null &&
          s % 2 == 0 &&
          E({
            type: e.wl,
            f0: _(e.root + c + h),
            dur: n * 2.4,
            vol: 0.06 * m,
            bus: i,
            at: l,
          }),
          e.kick[s] === `x` &&
            (E({
              type: `sine`,
              f0: 140,
              f1: 42,
              dur: 0.13,
              vol: 0.4 * m,
              exp: 1,
              bus: i,
              at: l,
            }),
            O({ vol: 0.05 * m, f0: 2600, dur: 0.006, bus: i, at: l })),
          e.snare[s] === `x` &&
            (D({ f0: 1500, f1: 700, dur: 0.09, vol: 0.15 * m, bus: i, at: l }),
            E({
              type: `triangle`,
              f0: 220,
              f1: 150,
              dur: 0.07,
              vol: 0.07 * m,
              exp: 1,
              bus: i,
              at: l,
            })),
          e.hat[s] === `x` &&
            D({ f0: 7e3, dur: 0.03, vol: 0.05 * m, bus: i, at: l, q: 2 }),
          (f += n),
          R(1));
      }
    }
    var B = (e.audio = {
      unlock: function () {
        if (c) {
          t.state === `suspended` && t.resume();
          return;
        }
        var e = window.AudioContext || window.webkitAudioContext;
        if (e) {
          try {
            t = new e();
          } catch {
            return;
          }
          ((n = t.createGain()), (i = t.createGain()), (a = t.createGain()));
          try {
            var l = 2048,
              u = new Float32Array(l),
              d,
              f,
              p,
              m = 0.55;
            for (d = 0; d < l; d++)
              ((f = (d / (l - 1)) * 2 - 1),
                (p = f < 0 ? -1 : 1),
                (f = Math.abs(f)),
                (u[d] =
                  p *
                  (f <= m ? f : m + (1 - m) * Math.tanh((f - m) / (1 - m)))));
            ((r = t.createWaveShaper()), (r.curve = u), (r.oversample = `2x`));
          } catch {
            r = null;
          }
          try {
            ((o = t.createGain()), (o.gain.value = 1));
            var h = t.createBiquadFilter();
            ((h.type = `lowpass`),
              (h.frequency.value = 3400),
              (s = t.createConvolver()),
              (s.buffer = C(0.85, 2.6)));
            var g = t.createGain();
            ((g.gain.value = 0.5),
              o.connect(h),
              h.connect(s),
              s.connect(g),
              g.connect(a));
          } catch {
            o = null;
          }
          (i.connect(n),
            a.connect(n),
            r
              ? (n.connect(r), r.connect(t.destination))
              : n.connect(t.destination),
            (c = !0),
            B.applyVolume(),
            (B.pending &&= (B.music(B.pending), null)));
        }
      },
      applyVolume: function () {
        if (c) {
          var r = e.save.data.settings,
            o = t.currentTime;
          (n.gain.setTargetAtTime(r.master, o, 0.02),
            i.gain.setTargetAtTime(r.music, o, 0.02),
            a.gain.setTargetAtTime(r.sfx, o, 0.02));
        }
      },
      play: function (e) {
        if (c && F[e] && P(e))
          try {
            F[e]();
          } catch {}
      },
      music: function (e) {
        if (!c) {
          ((B.pending = e), (u = e));
          return;
        }
        (u === e && l) ||
          ((u = e),
          (d = 0),
          (p = 0),
          (f = t.currentTime + 0.06),
          (l ||= setInterval(L, 40)));
      },
      stopMusic: function () {
        ((u = null), (l &&= (clearInterval(l), null)));
      },
      get on() {
        return c;
      },
      names: Object.keys(F),
      pending: null,
    });
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.paint,
      n = e.pal,
      r = e.util,
      i = e.cfg.W,
      a = e.cfg.H,
      o = (e.cam = {
        x: 0,
        y: 0,
        tx: 0,
        ty: 0,
        shake: 0,
        sx: 0,
        sy: 0,
        maxX: 1e9,
        maxY: 1e9,
        lock: !1,
        reset: function (e, t, n, r) {
          ((o.x = o.tx = e),
            (o.y = o.ty = t),
            (o.maxX = n),
            (o.maxY = r),
            (o.shake = 0),
            (o.lock = !1));
        },
        follow: function (e, t, n, s) {
          o.lock ||
            ((o.tx = e - i / 2 + n * 40),
            (o.ty = t - a / 2 - 14 + r.clamp(s * 3, -20, 30)));
        },
        focus: function (e, t) {
          ((o.tx = e - i / 2), (o.ty = t - a / 2));
        },
        update: function () {
          if (
            ((o.x = r.lerp(
              o.x,
              r.clamp(o.tx, 0, Math.max(0, o.maxX - i)),
              0.11,
            )),
            (o.y = r.lerp(
              o.y,
              r.clamp(o.ty, 0, Math.max(0, o.maxY - a)),
              0.09,
            )),
            o.shake > 0.2)
          ) {
            var t = o.shake * +!!e.save.data.settings.shake;
            ((o.sx = (Math.random() - 0.5) * t * 2),
              (o.sy = (Math.random() - 0.5) * t * 2),
              (o.shake *= 0.86));
          } else ((o.shake = 0), (o.sx = o.sy = 0));
        },
        ox: function () {
          return Math.round(o.x - o.sx);
        },
        oy: function () {
          return Math.round(o.y - o.sy);
        },
        sees: function (e, t, n, r, s) {
          var c = o.ox(),
            l = o.oy(),
            u = s ?? 0;
          return (
            e + (n || 0) > c - u &&
            e < c + i + u &&
            t + (r || 0) > l - u &&
            t < l + a + u
          );
        },
        kick: function (e) {
          o.shake = Math.min(14, o.shake + e);
        },
      }),
      s = [],
      c = 0;
    function l() {
      for (var e = 0; e < s.length; e++) if (!s[e].on) return s[e];
      var t = { on: !1 };
      return (s.push(t), t);
    }
    e.fx = {
      list: s,
      clear: function () {
        for (var e = 0; e < s.length; e++) s[e].on = !1;
      },
      count: function () {
        return c;
      },
      spark: function (e, t, r, i, a, o) {
        for (var s = 0; s < r; s++) {
          var c = l(),
            u = Math.random() * Math.PI * 2,
            d = (a || 2) * (0.3 + Math.random());
          ((c.on = 1),
            (c.t = `spark`),
            (c.x = e),
            (c.y = t),
            (c.vx = Math.cos(u) * d),
            (c.vy = Math.sin(u) * d),
            (c.life = c.max = (o || 18) * (0.6 + Math.random() * 0.7)),
            (c.col = i || n.yl),
            (c.g = 0.08),
            (c.d = 0.94),
            (c.sz = Math.random() < 0.3 ? 2 : 1));
        }
      },
      dir: function (e, t, n, r, i, a, o, s) {
        for (var c = 0; c < i; c++) {
          var u = l(),
            d = n + (Math.random() - 0.5) * r,
            f = o * (0.4 + Math.random());
          ((u.on = 1),
            (u.t = `spark`),
            (u.x = e),
            (u.y = t),
            (u.vx = Math.cos(d) * f),
            (u.vy = Math.sin(d) * f),
            (u.life = u.max = (s || 14) * (0.6 + Math.random() * 0.8)),
            (u.col = a),
            (u.g = 0.04),
            (u.d = 0.93),
            (u.sz = 1));
        }
      },
      smoke: function (e, t, r, i) {
        for (var a = 0; a < r; a++) {
          var o = l();
          ((o.on = 1),
            (o.t = `smoke`),
            (o.x = e + (Math.random() - 0.5) * 6),
            (o.y = t + (Math.random() - 0.5) * 6),
            (o.vx = (Math.random() - 0.5) * 0.6),
            (o.vy = -0.3 - Math.random() * 0.6),
            (o.life = o.max = 26 + Math.random() * 22),
            (o.col = i || n.gry3),
            (o.g = -0.006),
            (o.d = 0.97),
            (o.sz = 2 + Math.random() * 2));
        }
      },
      anim: function (e, t, n, r, i, a) {
        var o = l();
        return (
          (o.on = 1),
          (o.t = `anim`),
          (o.x = e),
          (o.y = t),
          (o.vx = 0),
          (o.vy = 0),
          (o.f = n),
          (o.fps = r || 3),
          (o.life = o.max = n.length * o.fps),
          (o.sc = i || 1),
          (o.add = !!a),
          (o.g = 0),
          (o.d = 1),
          (o.flip = 0),
          (o.rot = 0),
          (o.px = null),
          (o.py = null),
          o
        );
      },
      specialBurst: function (e, t, n) {
        var r = l();
        return (
          (r.on = 1),
          (r.t = `special`),
          (r.x = e),
          (r.y = t),
          (r.vx = 0),
          (r.vy = 0),
          (r.life = r.max = 34),
          (r.r = n || 132),
          (r.g = 0),
          (r.d = 1),
          (r.rot = Math.random() * Math.PI * 2),
          r
        );
      },
      num: function (e, t, r, i, a) {
        var o = l();
        ((o.on = 1),
          (o.t = `text`),
          (o.x = e),
          (o.y = t),
          (o.vx = (Math.random() - 0.5) * 0.5),
          (o.vy = -1.1),
          (o.life = o.max = 42),
          (o.col = i || n.wht),
          (o.txt = String(r)),
          (o.g = 0.03),
          (o.d = 0.97),
          (o.sz = a ? 2 : 1));
      },
      rain: function (e, t, n) {
        for (var r = 0; r < n; r++) {
          var a = l();
          ((a.on = 1),
            (a.t = `rain`),
            (a.x = e + Math.random() * (i + 60) - 30),
            (a.y = t - 8),
            (a.vx = -1.6),
            (a.vy = 7 + Math.random() * 3),
            (a.life = a.max = 46),
            (a.col = `rgba(180,200,255,0.5)`),
            (a.g = 0),
            (a.d = 1),
            (a.sz = 1));
        }
      },
      float: function (e, t, n, r, o) {
        for (var s = 0; s < n; s++) {
          var c = l();
          ((c.on = 1),
            (c.t = `spark`),
            (c.x = e + Math.random() * i),
            (c.y = t + Math.random() * a),
            (c.vx = (Math.random() - 0.5) * 0.3),
            (c.vy = o
              ? -0.25 - Math.random() * 0.4
              : (Math.random() - 0.5) * 0.3),
            (c.life = c.max = 90 + Math.random() * 60),
            (c.col = r),
            (c.g = 0),
            (c.d = 1),
            (c.sz = 1));
        }
      },
      bolt: function () {
        var t = l(),
          n = 8 + ((Math.random() * 4) | 0),
          r,
          o = !e.save.flashes(),
          s = 50 + Math.random() * (i - 100),
          c = [];
        for (r = 0; r <= n; r++)
          c.push([
            Math.round(s + (Math.random() - 0.5) * 30 + r * 2.2),
            Math.round((a * 0.6 * r) / n) - 6,
          ]);
        ((t.on = 1),
          (t.t = `bolt`),
          (t.pts = c),
          (t.x = 0),
          (t.y = 0),
          (t.vx = 0),
          (t.vy = 0),
          (t.g = 0),
          (t.d = 1),
          (t.sz = 1),
          (t.col = `#e6dcff`),
          (t.soft = o),
          (t.life = t.max = o ? 18 : 10),
          o || e.post.hit(0.16, `#cbb6ff`),
          e.audio && e.audio.play(`thunder`));
      },
      update: function () {
        c = 0;
        for (var e = 0; e < s.length; e++) {
          var t = s[e];
          t.on &&
            (c++,
            (t.x += t.vx),
            (t.y += t.vy),
            t.d !== 1 && ((t.vx *= t.d), (t.vy *= t.d)),
            (t.vy += t.g),
            --t.life <= 0 && (t.on = !1));
        }
      },
      draw: function (t, r, o) {
        for (var c = 0; c < s.length; c++) {
          var l = s[c];
          if (l.on) {
            var u = Math.round(l.x - r),
              d = Math.round(l.y - o),
              f = l.life / l.max;
            if (l.t === `bolt`) {
              var p;
              for (
                t.globalAlpha = l.soft
                  ? 0.4 * (f > 0.78 ? (1 - f) / 0.22 : f / 0.78)
                  : (l.life % 3 == 2 ? 0.35 : 1) * (f > 0.4 ? 1 : f / 0.4),
                  t.strokeStyle = n.viL,
                  t.lineWidth = l.soft ? 2 : 3,
                  t.beginPath(),
                  p = 0;
                p < l.pts.length;
                p++
              )
                p
                  ? t.lineTo(l.pts[p][0], l.pts[p][1])
                  : t.moveTo(l.pts[p][0], l.pts[p][1]);
              for (
                t.stroke(),
                  t.strokeStyle = l.col,
                  t.lineWidth = 1,
                  t.beginPath(),
                  p = 0;
                p < l.pts.length;
                p++
              )
                p
                  ? t.lineTo(l.pts[p][0], l.pts[p][1])
                  : t.moveTo(l.pts[p][0], l.pts[p][1]);
              (t.stroke(), (t.globalAlpha = 1), (t.lineWidth = 1));
              continue;
            }
            if (!(u < -60 || u > i + 60 || d < -60 || d > a + 60)) {
              if (l.t === `special`) {
                var m = 1 - f,
                  h = l.r * (0.14 + m * 0.9),
                  g = Math.sin(m * Math.PI);
                (t.save(),
                  t.translate(u, d),
                  t.rotate(l.rot + m * 1.4),
                  (t.globalCompositeOperation = `lighter`),
                  (t.globalAlpha = 0.58 * g),
                  (t.strokeStyle = n.mgL),
                  (t.lineWidth = 2),
                  t.beginPath(),
                  t.arc(0, 0, h, 0, Math.PI * 2),
                  t.stroke(),
                  (t.globalAlpha = 0.38 * g),
                  (t.strokeStyle = n.cyL),
                  (t.lineWidth = 1),
                  t.beginPath(),
                  t.arc(0, 0, h * 0.68, 0, Math.PI * 2),
                  t.stroke(),
                  (t.globalAlpha = 0.72 * g),
                  (t.strokeStyle = n.wht),
                  (t.lineWidth = 1));
                for (var _ = 0; _ < 10; _++) {
                  var v = _ * Math.PI * 0.2 + m * 0.8,
                    y = h * 0.22,
                    b = h * (0.74 + (_ % 2) * 0.18);
                  (t.beginPath(),
                    t.moveTo(Math.cos(v) * y, Math.sin(v) * y),
                    t.lineTo(Math.cos(v) * b, Math.sin(v) * b),
                    t.stroke());
                }
                ((t.globalCompositeOperation = `source-over`),
                  t.restore(),
                  (t.globalAlpha = 1),
                  (t.lineWidth = 1));
              } else if (l.t === `anim`) {
                var x = Math.min(
                  l.f.length - 1,
                  Math.floor((1 - f) * l.f.length),
                );
                l.add && (t.globalCompositeOperation = `lighter`);
                var S = l.f[x],
                  C = S.width * l.sc,
                  w = S.height * l.sc,
                  T = l.px == null ? C / 2 : l.px * l.sc,
                  E = l.py == null ? w / 2 : l.py * l.sc;
                (l.flip || l.rot
                  ? (t.save(),
                    t.translate(u, d),
                    l.rot && t.rotate(l.rot),
                    l.flip && t.scale(-1, 1),
                    t.drawImage(S, -T, -E, C, w),
                    t.restore())
                  : t.drawImage(S, u - T, d - E, C, w),
                  l.add && (t.globalCompositeOperation = `source-over`));
              } else if (l.t === `text`)
                e.font.draw(t, l.txt, u, d, {
                  s: l.sz,
                  col: l.col,
                  align: `center`,
                  shadow: n.ink,
                });
              else if (l.t === `rain`)
                ((t.fillStyle = l.col), t.fillRect(u, d, 1, 5));
              else if (l.t === `smoke`) {
                ((t.globalAlpha = f * 0.55), (t.fillStyle = l.col));
                var D = l.sz * (2 - f) * 1.6;
                (t.fillRect(u - D, d - D, D * 2, D * 2), (t.globalAlpha = 1));
              } else
                ((t.globalAlpha = f > 0.35 ? 1 : f / 0.35),
                  (t.fillStyle = l.col),
                  t.fillRect(u, d, l.sz, l.sz),
                  (t.globalAlpha = 1));
            }
          }
        }
      },
    };
    var u = (function () {
        var e = document.createElement(`canvas`).getContext(`2d`);
        return ((e.filter = `blur(1px)`), e.filter === `blur(1px)`);
      })(),
      d = t.cv(i / 2, a / 2),
      f = null,
      p = null,
      m = !1;
    function h(e) {
      ((f = t.bake(i, a, function (t) {
        for (var n = e ? 0.1 : 0.22, r = 0; r < a; r += 2)
          ((t.fillStyle = `rgba(4,2,10,` + n + `)`), t.fillRect(0, r, i, 1));
        if (!e)
          for (var o = 0; o < i; o += 3)
            ((t.fillStyle = `rgba(120,80,255,0.035)`), t.fillRect(o, 0, 1, a));
      })),
        (p = t.bake(i, a, function (t) {
          var n = t.createRadialGradient(
            i / 2,
            a / 2,
            a * (e ? 0.55 : 0.4),
            i / 2,
            a / 2,
            a * 0.98,
          );
          (n.addColorStop(0, `rgba(0,0,0,0)`),
            n.addColorStop(1, e ? `rgba(4,1,12,0.34)` : `rgba(4,1,12,0.58)`),
            (t.fillStyle = n),
            t.fillRect(0, 0, i, a),
            (t.fillStyle = `rgba(255,63,208,0.05)`),
            t.fillRect(0, 0, i, 2),
            t.fillRect(0, a - 2, i, 2));
        })),
        (m = !!e));
    }
    e.post = {
      flash: 0,
      flashCol: `#ffffff`,
      aberr: 0,
      hit: function (t, n) {
        (e.save.flashes() || (t = Math.min(t, 0.1)),
          (e.post.flash = Math.max(e.post.flash, t)),
          (e.post.flashCol = n || `#ffffff`));
      },
      apply: function (t) {
        var n = e.save.data.settings,
          r = e.save.readable();
        if (((!f || m !== r) && h(r), n.bloom)) {
          var o = d;
          (o.x.clearRect(0, 0, o.w, o.h),
            (o.x.filter = u
              ? `contrast(3.2) brightness(0.44) blur(1.4px) saturate(1.3)`
              : `none`),
            o.x.drawImage(t.canvas, 0, 0, o.w, o.h),
            (o.x.filter = `none`),
            (t.globalCompositeOperation = `lighter`),
            (t.globalAlpha = u ? (r ? 0.34 : 0.5) : r ? 0.1 : 0.14),
            t.drawImage(o.c, 0, 0, i, a),
            (t.globalAlpha = 1),
            (t.globalCompositeOperation = `source-over`));
        }
        if (n.aberration && e.save.flashes() && e.post.aberr > 0.02) {
          var s = Math.min(0.14, e.post.aberr * 0.14),
            c = Math.round(i * 0.3);
          ((t.globalCompositeOperation = `lighter`),
            (t.globalAlpha = s),
            t.save(),
            t.beginPath(),
            t.rect(0, 0, c, a),
            t.clip(),
            t.drawImage(t.canvas, -2, 0),
            t.restore(),
            t.save(),
            t.beginPath(),
            t.rect(i - c, 0, c, a),
            t.clip(),
            t.drawImage(t.canvas, 2, 0),
            t.restore(),
            (t.globalAlpha = 1),
            (t.globalCompositeOperation = `source-over`),
            (e.post.aberr *= 0.86));
        } else e.post.aberr = 0;
        (n.scanlines && t.drawImage(f, 0, 0),
          t.drawImage(p, 0, 0),
          e.post.flash > 0.01 &&
            ((t.globalAlpha = Math.min(1, e.post.flash)),
            (t.fillStyle = e.post.flashCol),
            t.fillRect(0, 0, i, a),
            (t.globalAlpha = 1),
            (e.post.flash *= 0.82)));
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = [
        {
          id: `pistol`,
          name: `PISTOL`,
          dmg: 13,
          cd: 12,
          spd: 6.5,
          count: 1,
          spread: 0.03,
          life: 80,
          proj: `bullet`,
          sfx: `shoot`,
          energy: 0,
          desc: `RELIABLE SIDEARM`,
        },
        {
          id: `laser`,
          name: `LASER RIFLE`,
          dmg: 9,
          cd: 6,
          spd: 10,
          count: 1,
          spread: 0.015,
          life: 60,
          proj: `laser`,
          sfx: `laser`,
          energy: 0,
          pierce: 1,
          desc: `FAST PIERCING BEAM`,
        },
        {
          id: `shotgun`,
          name: `SHOTGUN`,
          dmg: 8,
          cd: 34,
          spd: 5.6,
          count: 5,
          spread: 0.36,
          life: 26,
          proj: `pellet`,
          sfx: `shotgun`,
          energy: 0,
          knock: 2.2,
          desc: `FIVE PELLET SPREAD`,
        },
        {
          id: `rocket`,
          name: `ROCKET LAUNCHER`,
          dmg: 26,
          cd: 52,
          spd: 4.2,
          count: 1,
          spread: 0,
          life: 120,
          proj: `rocket`,
          sfx: `rocket`,
          energy: 10,
          boom: { r: 44, dmg: 34 },
          desc: `SPLASH DAMAGE · 10 ENERGY`,
        },
      ],
      i = {
        id: `blade`,
        name: `PLASMA BLADE`,
        dmg: 34,
        cd: 22,
        reach: 26,
        desc: `4-HIT KATANA COMBO · ALWAYS READY`,
      },
      a = {};
    (r.forEach(function (e) {
      a[e.id] = e;
    }),
      (a.blade = i));
    var o = [];
    function s() {
      for (var e = 0; e < o.length; e++) if (!o[e].on) return o[e];
      var t = { on: !1 };
      return (o.push(t), t);
    }
    var c = {
      bullet: `bullet`,
      laser: `laser`,
      pellet: `pellet`,
      rocket: `rocket`,
      missile: `missile`,
      ebullet: `ebullet`,
      elaser: `elaser`,
      bossorb: `bossorb`,
      plasmaball: `plasmaball`,
    };
    function l(e) {
      var t = s();
      return (
        (t.on = 1),
        (t.x = e.x),
        (t.y = e.y),
        (t.vx = e.vx),
        (t.vy = e.vy),
        (t.dmg = e.dmg),
        (t.own = e.own || `e`),
        (t.kind = e.kind || `ebullet`),
        (t.life = e.life || 80),
        (t.w = e.w || 6),
        (t.h = e.h || 4),
        (t.pierce = e.pierce || 0),
        (t.hits = 0),
        (t.boom = e.boom || null),
        (t.grav = e.grav || 0),
        (t.homing = e.homing || 0),
        (t.knock = e.knock || 0),
        (t.trail = e.trail || null),
        (t.rot = Math.atan2(t.vy, t.vx)),
        (t.t = 0),
        (t.crit = !!e.crit),
        t.hitList ? (t.hitList.length = 0) : (t.hitList = []),
        t
      );
    }
    function u(t, n) {
      var r = e.world;
      return r ? r.solidAt(t, n) : !1;
    }
    function d(t, n, r, i) {
      var a = e.world,
        o = r - t,
        s = i - n,
        c = Math.ceil(Math.hypot(o, s) / 6),
        l;
      if (!a || c < 2) return !0;
      for (l = 1; l < c; l++)
        if (a.solidAt(t + (o * l) / c, n + (s * l) / c)) return !1;
      return !0;
    }
    function f(r, i, a, o, s, c, l) {
      (e.fx.anim(r, i, e.art.explosion, 3, a / 22, !0),
        e.fx.spark(r, i, 18, n.or, 3.4, 22),
        e.fx.smoke(r, i, 8),
        e.cam.kick(a / 7),
        c || e.audio.play(`boom`),
        e.post.hit(0.18, `#ff8a3c`));
      var u, f, p;
      if (s === `p`) {
        var m = e.game.enemies;
        for (u = 0; u < m.length; u++)
          ((f = m[u]),
            !f.dead &&
              ((p = t.dist(r, i, f.x + f.w / 2, f.y + f.h / 2)),
              p < a &&
                f.hurt(Math.round(o * (1 - (p / a) * 0.5)), r < f.x ? 1 : -1, {
                  aoe: 1,
                  crit: !!(l && l.crit),
                })));
        var h = e.game.boss;
        h &&
          !h.dead &&
          ((p = t.dist(r, i, h.x + h.w / 2, h.y + h.h / 2)),
          p < a + 26 &&
            h.hurt(
              Math.round(o * 0.8 * (1 - (p / (a + 26)) * 0.5)),
              r < h.x ? 1 : -1,
              { aoe: 1, crit: !!(l && l.crit) },
            ));
      } else {
        var g = e.game.player,
          _,
          v;
        g &&
          !g.dead &&
          !g.iframe &&
          ((_ = g.x + g.w / 2),
          (v = g.y + g.h / 2),
          (p = t.dist(r, i, _, v)),
          p < a &&
            d(r, i, _, v) &&
            g.hurt(Math.round(o * (1 - (p / a) * 0.4)), r < g.x ? 1 : -1));
      }
    }
    e.weapons = {
      list: r,
      byId: a,
      blade: i,
      pool: o,
      clear: function () {
        for (var e = 0; e < o.length; e++) o[e].on = !1;
      },
      spawn: l,
      explode: f,
      fire: function (t, r) {
        for (
          var i = t.stats,
            a = t.face,
            o = r.count * (t.pow.triple > 0 ? 3 : 1),
            s = t.x + t.w / 2 + a * 9,
            c = t.y + 9,
            u = 0;
          u < o;
          u++
        ) {
          var d =
              (o > 1
                ? (u - (o - 1) / 2) *
                  (r.count > 1 ? (r.spread * (r.count - 1)) / (o - 1) : 0.13)
                : 0) +
              (Math.random() - 0.5) * r.spread,
            f = Math.random() < i.crit,
            p = i.dmgMul * (t.pow.dmg > 0 ? 2 : 1) * (f ? 2 : 1),
            m = Math.round(r.dmg * p),
            h = r.boom
              ? { r: r.boom.r, dmg: Math.round(r.boom.dmg * p) }
              : null;
          l({
            x: s,
            y: c,
            vx: Math.cos(d) * r.spd * a,
            vy: Math.sin(d) * r.spd,
            dmg: m,
            own: `p`,
            kind: r.proj,
            life: r.life,
            w: 6,
            h: 4,
            pierce: (r.pierce || 0) + i.pierce,
            boom: h,
            knock: r.knock || 0,
            crit: f,
          });
        }
        return (
          e.fx.anim(s + a * 4, c, e.art.muzzle, 2, 1, !0),
          e.fx.dir(s + a * 6, c, a > 0 ? 0 : Math.PI, 0.5, 4, n.yl, 2.4, 10),
          e.audio.play(r.sfx),
          e.cam.kick(r.id === `shotgun` ? 3 : r.id === `rocket` ? 3.5 : 1),
          !0
        );
      },
      update: function () {
        for (
          var r = e.game.player, i = e.game.enemies, a = 0, s, c, l, d;
          a < o.length;
          a++
        )
          if (((c = o[a]), c.on)) {
            if ((c.t++, c.homing && c.homing > 0 && r)) {
              var p = r.x + r.w / 2,
                m = r.y + r.h / 2,
                h = Math.atan2(m - c.y, p - c.x),
                g = Math.atan2(c.vy, c.vx),
                _ = ((h - g + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
                v = Math.hypot(c.vx, c.vy) * 1.006;
              ((g += t.clamp(_, -c.homing, c.homing)),
                (c.vx = Math.cos(g) * v),
                (c.vy = Math.sin(g) * v));
            }
            if (
              ((c.vy += c.grav),
              (c.x += c.vx),
              (c.y += c.vy),
              (c.rot = Math.atan2(c.vy, c.vx)),
              (c.kind === `rocket` || c.kind === `missile`) &&
                e.fx.smoke(c.x, c.y, 1, n.gry3),
              c.kind === `laser` &&
                e.fx.dir(c.x, c.y, c.rot + Math.PI, 0.3, 1, n.cyD, 0.4, 8),
              --c.life <= 0 || u(c.x, c.y))
            ) {
              (c.boom
                ? f(c.x, c.y, c.boom.r, c.boom.dmg, c.own, !1, { crit: c.crit })
                : e.fx.spark(c.x, c.y, 4, c.own === `p` ? n.yl : n.rd, 1.6, 10),
                (c.on = !1));
              continue;
            }
            if (c.own === `p`) {
              for (s = 0; s < i.length; s++)
                if (
                  ((l = i[s]),
                  !(l.dead || l.spawning) &&
                    !(c.hitList && c.hitList.indexOf(l) !== -1) &&
                    t.rectsOverlap(c.x - 2, c.y - 2, 5, 5, l.x, l.y, l.w, l.h))
                ) {
                  if (l.blocks && l.blocks(c)) {
                    (e.audio.play(`block`),
                      e.fx.anim(c.x, c.y, e.art.shieldhit, 3, 1, !0),
                      (c.on = !1));
                    break;
                  }
                  if (
                    (c.hitList && c.hitList.push(l),
                    l.hurt(c.dmg, t.sign(c.vx) || 1, {
                      crit: c.crit,
                      knock: c.knock,
                    }),
                    c.boom)
                  ) {
                    (f(c.x, c.y, c.boom.r, c.boom.dmg, `p`, !1, {
                      crit: c.crit,
                    }),
                      (c.on = !1));
                    break;
                  }
                  if (
                    (e.fx.anim(c.x, c.y, e.art.hit, 2, 1, !0),
                    c.hits++ >= c.pierce)
                  ) {
                    c.on = !1;
                    break;
                  }
                }
              c.on &&
                e.game.boss &&
                !e.game.boss.dead &&
                ((d = e.game.boss),
                (!c.hitList || c.hitList.indexOf(d) === -1) &&
                  t.rectsOverlap(c.x - 2, c.y - 2, 5, 5, d.x, d.y, d.w, d.h) &&
                  (c.hitList && c.hitList.push(d),
                  d.hurt(c.dmg, t.sign(c.vx) || 1, { crit: c.crit }),
                  c.boom
                    ? (f(c.x, c.y, c.boom.r, c.boom.dmg, `p`, !1, {
                        crit: c.crit,
                      }),
                      (c.on = !1))
                    : (e.fx.anim(c.x, c.y, e.art.hit, 2, 1, !0),
                      c.hits++ >= c.pierce && (c.on = !1))));
            } else if (r && !r.dead && !r.iframe) {
              var y = r.projectileHurtbox();
              t.rectsOverlap(c.x - 2, c.y - 2, 5, 5, y.x, y.y, y.w, y.h) &&
                (c.boom
                  ? f(c.x, c.y, c.boom.r, c.boom.dmg, `e`)
                  : r.hurt(c.dmg, t.sign(c.vx) || 1),
                (c.on = !1));
            }
          }
      },
      draw: function (t, n, r) {
        for (var i = 0; i < o.length; i++) {
          var a = o[i];
          if (a.on) {
            var s = e.art[c[a.kind]],
              l = Math.round(a.x - n),
              u = Math.round(a.y - r);
            (s &&
              s.length &&
              a.kind !== `laser` &&
              (s = s[(a.t >> 2) % s.length]),
              s &&
                (t.save(),
                t.translate(l, u),
                t.rotate(Math.round(a.rot / (Math.PI / 8)) * (Math.PI / 8)),
                t.drawImage(s, -(s.width >> 1), -(s.height >> 1)),
                t.restore()));
          }
        }
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = 0.56,
      i = -8.7,
      a = 2.7,
      o = 0.55,
      s = 0.34,
      c = 0.42,
      l = 9.4,
      u = 6.3,
      d = 15,
      f = {
        g: [
          {
            anim: `attack`,
            arc: `slash`,
            dur: 20,
            hit: 5,
            link: 10,
            cd: 18,
            mul: 0.9,
            reach: 26,
            bh: 24,
            knock: 2.8,
            ax: 4,
            ay: 0,
            sfx: `melee`,
            kick: 2.4,
            ab: 0.6,
            push: 1.1,
            w: [4, 1, 8, 7],
            impact: 2,
          },
          {
            anim: `attack2`,
            arc: `slashUp`,
            dur: 19,
            hit: 4,
            link: 9,
            cd: 16,
            mul: 1.05,
            reach: 28,
            bh: 26,
            knock: 3.4,
            ax: 2,
            ay: 3,
            sfx: `melee2`,
            kick: 2.8,
            ab: 0.7,
            push: 1.3,
            w: [3, 1, 8, 7],
            impact: 2,
          },
          {
            anim: `spin`,
            arc: `slashSpin`,
            dur: 22,
            hit: 5,
            link: 11,
            cd: 18,
            mul: 1.3,
            reach: 42,
            bh: 30,
            knock: 4.2,
            ax: 0,
            ay: 1,
            both: 1,
            sfx: `melee4`,
            kick: 3.4,
            ab: 0.8,
            push: 0.6,
            w: [5, 5, 6, 6],
            impact: 1,
          },
          {
            anim: `attack3`,
            arc: `slashBig`,
            dur: 30,
            hit: 8,
            link: 30,
            cd: 26,
            mul: 1.9,
            reach: 40,
            bh: 28,
            knock: 6.5,
            ax: 2,
            ay: 1,
            sfx: `melee3`,
            kick: 5.5,
            ab: 1,
            push: 0,
            lunge: 4.2,
            stop: 6,
            big: 1,
            w: [6, 2, 9, 7, 6],
            impact: 2,
          },
        ],
        a: [
          {
            anim: `airslash`,
            arc: `slashSpin`,
            dur: 18,
            hit: 4,
            link: 8,
            cd: 15,
            mul: 0.95,
            reach: 36,
            bh: 28,
            knock: 3,
            ax: 0,
            ay: 0,
            both: 1,
            air: 1,
            sfx: `melee2`,
            kick: 2.2,
            ab: 0.6,
            w: [4, 3, 6, 5],
            impact: 1,
          },
          {
            anim: `airslash`,
            arc: `slashSpin`,
            dur: 18,
            hit: 4,
            link: 8,
            cd: 15,
            mul: 1.1,
            reach: 38,
            bh: 30,
            knock: 3.4,
            ax: 0,
            ay: 0,
            both: 1,
            air: 1,
            sfx: `melee2`,
            kick: 2.6,
            ab: 0.7,
            w: [4, 3, 6, 5],
            impact: 1,
          },
          {
            anim: `dive`,
            arc: `slashDive`,
            dur: 200,
            hit: 3,
            link: 999,
            cd: 26,
            mul: 1.25,
            reach: 24,
            bh: 38,
            knock: 4,
            ax: 0,
            ay: 13,
            dy: 12,
            both: 1,
            dive: 1,
            sfx: `dive`,
            kick: 3,
            ab: 0.8,
          },
        ],
        low: {
          anim: `sweep`,
          arc: `slashLow`,
          dur: 20,
          hit: 4,
          link: 11,
          cd: 16,
          mul: 1,
          reach: 36,
          bh: 16,
          dy: 8,
          ax: 7,
          ay: 8,
          knock: 3,
          trip: 1,
          next: 1,
          sfx: `sweep`,
          kick: 2.6,
          ab: 0.7,
          push: 1.5,
          w: [3, 1, 9, 7],
          impact: 2,
        },
        iai: {
          anim: `iai`,
          arc: `slashThrust`,
          dur: 22,
          hit: 5,
          link: 12,
          cd: 20,
          mul: 1.4,
          reach: 46,
          bh: 18,
          dy: 1,
          ax: 9,
          ay: 2,
          knock: 4.4,
          next: 2,
          lunge: 5.6,
          stop: 3,
          sfx: `iai`,
          kick: 3.4,
          ab: 0.9,
          w: [5, 10, 7],
          impact: 1,
        },
        rise: {
          anim: `attack2`,
          arc: `slashUp`,
          dur: 18,
          hit: 4,
          link: 9,
          cd: 15,
          mul: 1.1,
          reach: 30,
          bh: 34,
          dy: -5,
          ax: 2,
          ay: -3,
          knock: 3.6,
          upknock: 1,
          air: 1,
          next: 1,
          lift: -5.2,
          sfx: `melee2`,
          kick: 2.6,
          ab: 0.75,
          w: [3, 1, 8, 6],
          impact: 2,
        },
      };
    function p(e, t, n) {
      var r = e.w,
        i,
        a = 0,
        o = 0;
      if (!r || r.length !== t) return Math.floor(n / Math.max(1, e.dur / t));
      for (i = 0; i < t; i++) o += r[i];
      for (n = (n * o) / e.dur, i = 0; i < t; i++)
        if (((a += r[i]), n < a)) return i;
      return t - 1;
    }
    f.poseAt = p;
    function m(e, t) {
      ((this.x = e),
        (this.y = t),
        (this.w = 12),
        (this.h = 24),
        (this.vx = 0),
        (this.vy = 0),
        (this.face = 1),
        (this.onGround = !1),
        (this.jumps = 0),
        (this.maxJumps = 2),
        (this._jumpCanceled = !1),
        (this.coyote = 0),
        (this.buf = 0),
        (this.state = `idle`),
        (this.at = 0),
        (this.frame = 0),
        (this.ft = 0),
        (this.shootT = 0),
        (this.stats = {
          maxHp: 100,
          maxShield: 0,
          dmgMul: 1,
          meleeMul: 1,
          fireMul: 1,
          crit: 0.05,
          pierce: 0,
          speedMul: 1,
          regen: 0.07,
          hpRegen: 0,
          magnet: 30,
          lifesteal: 0,
          dodgeCd: 38,
          coinMul: 1,
        }),
        (this.hp = 100),
        (this.shield = 0),
        (this.energy = 100),
        (this.maxEnergy = 100),
        (this.level = 1),
        (this.xp = 0),
        (this.xpNeed = m.need(1)),
        (this.coins = 0),
        (this.coinCarry = 0),
        (this.kills = 0),
        (this.wi = 0),
        (this.owned = { pistol: !0, laser: !1, shotgun: !1, rocket: !1 }),
        (this.cd = 0),
        (this.mcd = 0),
        (this.dodgeCd = 0),
        (this.dodgeT = 0),
        (this.combo = 0),
        (this.comboT = 0),
        (this.comboHits = 0),
        (this.mbuf = 0),
        (this.atk = null),
        (this.hitDone = !1),
        (this.iaiT = 0),
        (this.gRoll = 0),
        (this.iframe = 0),
        (this.dieT = 0),
        (this.dropT = 0),
        (this.hurtT = 0),
        (this.dead = !1),
        (this.pow = { dmg: 0, triple: 0, speed: 0 }),
        (this.upgrades = []),
        (this.trail = []));
    }
    ((m.need = function (e) {
      return Math.round(60 + 34 * (e - 1) * 1.13 ** (e - 1));
    }),
      (m.prototype.weapons = function () {
        var t = this.owned;
        return e.weapons.list.filter(function (e) {
          return t[e.id];
        });
      }),
      (m.prototype.weapon = function () {
        var t = this.weapons();
        return (
          this.wi >= t.length && (this.wi = 0),
          t[this.wi] || e.weapons.list[0]
        );
      }),
      (m.prototype.swap = function (t) {
        var n = this.weapons();
        n.length < 2 ||
          ((this.wi = (this.wi + t + n.length) % n.length),
          e.audio.play(`ui`),
          e.ui.toast(
            e.art.wpn[
              this.weapon().id === `laser` ? `laser` : this.weapon().id
            ],
            `WEAPON READY`,
            this.weapon().name,
            this.weapon().desc,
          ));
      }),
      (m.prototype.update = function () {
        var f = this.stats,
          p = e.world,
          m,
          h,
          g;
        if (this.dead) {
          (this.dieT++,
            this.animate(),
            (this.vy = Math.min(l, this.vy + r)),
            this.moveY());
          return;
        }
        if (
          (this.cd > 0 && this.cd--,
          this.mcd > 0 && this.mcd--,
          this.dodgeCd > 0 && this.dodgeCd--,
          this.iframe > 0 && this.iframe--,
          this.dropT > 0 && this.dropT--,
          this.shootT > 0 && this.shootT--,
          this.hurtT > 0 && this.hurtT--,
          this.pow.dmg > 0 && this.pow.dmg--,
          this.pow.triple > 0 && this.pow.triple--,
          this.pow.speed > 0 && this.pow.speed--,
          (this.energy = Math.min(this.maxEnergy, this.energy + f.regen)),
          f.hpRegen &&
            this.hp < f.maxHp &&
            (this.hp = Math.min(f.maxHp, this.hp + f.hpRegen)),
          (this.maxHp = f.maxHp),
          (g = this.hurtT <= 0 && this.dodgeT <= 0),
          (m = e.input.axis()),
          g && this.state !== `attack` && m && (this.face = m),
          (h =
            a *
            f.speedMul *
            (this.pow.speed > 0 ? 1.42 : 1) *
            (this.state === `attack` ? 0.4 : 1)),
          g &&
            (this.vx = m
              ? t.approach(this.vx, m * h, this.onGround ? o : s)
              : t.approach(this.vx, 0, this.onGround ? c : 0.14)),
          this._jumpCanceled
            ? ((this.buf = 0), (this._jumpCanceled = !1))
            : e.input.hit(`jump`) && (this.buf = 8),
          this.buf > 0 && this.buf--,
          this.coyote > 0 && this.coyote--,
          this.buf > 0 &&
            this.dodgeT <= 0 &&
            (this.onGround || this.coyote > 0
              ? ((this.vy = i),
                (this.buf = 0),
                (this.coyote = 0),
                (this.onGround = !1),
                (this.jumps = 1),
                e.audio.play(`jump`),
                e.fx.dir(
                  this.x + this.w / 2,
                  this.y + this.h,
                  Math.PI / 2,
                  1.3,
                  6,
                  n.cyD,
                  1.6,
                  12,
                ))
              : (this.jumps || 0) < (this.maxJumps || 2) &&
                ((this.vy = i),
                (this.buf = 0),
                (this.coyote = 0),
                (this.onGround = !1),
                (this.jumps = 2),
                e.audio.play(`jump`),
                e.fx.dir(
                  this.x + this.w / 2,
                  this.y + this.h,
                  Math.PI / 2,
                  1.6,
                  8,
                  n.cy,
                  2,
                  14,
                ))),
          !e.input.down(`jump`) && this.vy < -3.2 && (this.vy = -3.2),
          e.input.hit(`down`) &&
            g &&
            !e.input.hit(`melee`) &&
            (this.onGround && p && p.platUnder(this) && !m
              ? ((this.dropT = 15),
                (this.onGround = !1),
                (this.y += 2),
                e.fx.dir(
                  this.x + this.w / 2,
                  this.y + this.h,
                  -Math.PI / 2,
                  1.4,
                  4,
                  n.gry2,
                  1.2,
                  10,
                ))
              : this.dodgeCd <= 0 &&
                ((this.dodgeT = d),
                (this.dodgeCd = f.dodgeCd),
                (this.gRoll = +!!this.onGround),
                (this.iframe = Math.max(this.iframe, d + 5)),
                (this.vy = Math.min(this.vy, -1.4)),
                (this.state = `dodge`),
                (this.at = 0),
                e.audio.play(`dodge`),
                e.fx.dir(
                  this.x + this.w / 2,
                  this.y + this.h - 6,
                  this.face > 0 ? Math.PI : 0,
                  0.8,
                  12,
                  n.cy,
                  2.6,
                  16,
                ))),
          e.input.hit(`melee`) && (this.mbuf = 9),
          this.iaiT > 0 && this.iaiT--,
          this.dodgeT > 0 &&
            this.dodgeT < d - 3 &&
            this.mbuf > 0 &&
            this.mcd <= 0 &&
            this.hurtT <= 0 &&
            ((this.dodgeT = 0),
            (this.state = `idle`),
            (g = !0),
            (this.iaiT = 3)),
          this.dodgeT > 0
            ? (this.dodgeT--,
              (this.vx = this.face * u * (0.45 + (this.dodgeT / d) * 0.75)),
              (this.vy = Math.min(this.vy + r * 0.25, 2)),
              this.dodgeT % 3 == 0 &&
                e.fx.spark(
                  this.x + this.w / 2,
                  this.y + this.h / 2,
                  2,
                  n.cyD,
                  1,
                  12,
                ),
              this.dodgeT === 0 && (this.state = `idle`))
            : (this.vy = Math.min(
                l,
                this.vy + r * (this.vy < 0 && e.input.down(`jump`) ? 0.86 : 1),
              )),
          this.mbuf > 0 && this.mbuf--,
          this.comboT > 0 &&
            --this.comboT === 0 &&
            ((this.combo = 0), (this.comboHits = 0)),
          this.state === `attack` && this.atk)
        ) {
          var _ = this.atk;
          (this.at++,
            this.at >= _.hit &&
              !this.hitDone &&
              ((this.hitDone = !0), this.melee(_)),
            _.dive
              ? ((this.vy =
                  this.at < 4 ? Math.max(0, this.vy) : Math.max(this.vy, 9.2)),
                (this.vx = t.approach(this.vx, 0, 0.5)),
                this.onGround
                  ? this.slam()
                  : this.at > _.dur && this.endAttack())
              : (_.air &&
                  (this.vy =
                    this.at < 5
                      ? Math.min(this.vy, -1.1)
                      : Math.min(this.vy + r * 0.2, 1.4)),
                this.at >= _.link && this.mbuf > 0
                  ? this.startAttack()
                  : this.at >= _.dur && this.endAttack()));
        } else
          g &&
            this.mbuf > 0 &&
            this.mcd <= 0 &&
            this.dodgeT <= 0 &&
            this.startAttack();
        if (
          g &&
          (e.input.down(`shoot`) || e.input.hit(`shoot`)) &&
          this.cd <= 0 &&
          this.dodgeT <= 0
        ) {
          var v = this.weapon();
          v.energy && this.energy < v.energy
            ? e.input.hit(`shoot`) && e.audio.play(`locked`)
            : (v.energy && (this.energy -= v.energy),
              e.weapons.fire(this, v),
              (this.cd = Math.max(2, Math.round(v.cd / this.stats.fireMul))),
              (this.shootT = 10),
              this.state !== `attack` && (this.state = `shoot`));
        }
        if (
          (g && e.input.hit(`special`) && this.special(),
          e.input.hit(`swap`) && this.swap(1),
          e.input.numKey)
        ) {
          var y = this.weapons();
          e.input.numKey <= y.length &&
            ((this.wi = e.input.numKey - 1), e.audio.play(`ui`));
        }
        (this.moveX(),
          this.moveY(),
          this.pow.speed > 0 &&
            e.engine.frames % 3 == 0 &&
            Math.abs(this.vx) > 1 &&
            (this.trail.push({
              x: this.x,
              y: this.y,
              f: this.face,
              s: this.state,
              i: this.frame,
              t: 10,
            }),
            this.trail.length > 4 && this.trail.shift()));
        for (var b = this.trail.length - 1; b >= 0; b--)
          --this.trail[b].t <= 0 && this.trail.splice(b, 1);
        this.animate();
      }),
      (m.prototype.projectileHurtbox = function () {
        return this.state === `attack` && this.atk === f.low
          ? { x: this.x, y: this.y + this.h - 12, w: this.w, h: 12 }
          : { x: this.x, y: this.y, w: this.w, h: this.h };
      }),
      (m.prototype.moveX = function () {
        var n = e.world,
          r = Math.ceil(Math.abs(this.vx)),
          i = this.vx / (r || 1),
          a;
        if (!n) {
          this.x += this.vx;
          return;
        }
        for (a = 0; a < r; a++) {
          if (n.hitsSolid(this.x + i, this.y, this.w, this.h)) {
            ((this.x =
              i > 0
                ? Math.floor((this.x + this.w + i) / 16) * 16 - this.w - 0.01
                : Math.floor((this.x + i) / 16) * 16 + 16 + 0.01),
              (this.vx = 0));
            break;
          }
          this.x += i;
        }
        this.x = t.clamp(this.x, 0, (n.pw || 1e9) - this.w);
      }),
      (m.prototype.moveY = function () {
        var t = e.world,
          n = Math.ceil(Math.abs(this.vy)),
          r = this.vy / (n || 1),
          i,
          a = this.onGround,
          o;
        if (((this.onGround = !1), !t)) {
          this.y += this.vy;
          return;
        }
        for (i = 0; i < n; i++) {
          if (t.hitsSolid(this.x, this.y + r, this.w, this.h)) {
            (r > 0
              ? ((this.y =
                  Math.floor((this.y + this.h + r) / 16) * 16 - this.h),
                this.land(a))
              : (this.y = Math.floor((this.y + r) / 16) * 16 + 16),
              (this.vy = 0));
            break;
          }
          if (
            r > 0 &&
            this.dropT <= 0 &&
            (o = t.platTop(this.x, this.y + this.h, this.w, r)) != null
          ) {
            ((this.y = o - this.h), (this.vy = 0), this.land(a));
            break;
          }
          this.y += r;
        }
        (a && !this.onGround && this.vy >= 0 && (this.coyote = 7),
          this.y > (t.ph || 1e9) + 60 && !this.dead && this.hurt(999, 0, !0));
      }),
      (m.prototype.land = function (t) {
        ((this.onGround = !0),
          (this.jumps = 0),
          (this.coyote = 0),
          !t &&
            this.vy > 4.2 &&
            (e.audio.play(`land`),
            e.fx.dir(
              this.x + this.w / 2,
              this.y + this.h,
              -Math.PI / 2,
              2.6,
              6,
              n.gry2,
              1.1,
              10,
            ),
            this.vy > 7.6 && e.cam.kick(1.6)));
      }),
      (m.prototype.startAttack = function () {
        var t = !this.onGround,
          r = t ? f.a : f.g,
          i = this.combo,
          a = null;
        (i >= r.length && (i = 0),
          this.iaiT > 0 && (this.gRoll || !e.input.down(`down`))
            ? (a = f.iai)
            : t && e.input.down(`down`)
              ? (i = r.length - 1)
              : e.input.down(`down`)
                ? (a = f.low)
                : t && i === 0 && this.vy < -1.2 && (a = f.rise),
          (a ||= r[i]),
          (this.iaiT = 0),
          (this.atk = a),
          (this.combo = a.next == null ? i + 1 : a.next),
          (this.comboT = a.dur + 28),
          (this.state = `attack`),
          (this.at = 0),
          (this.hitDone = !1),
          (this.mbuf = 0),
          (this.mcd = a.cd),
          a.lunge && (this.vx = this.face * a.lunge),
          a.lift && (this.vy = a.lift),
          a.dive && ((this.vx *= 0.35), (this.vy = -1.6)),
          a.big &&
            e.fx.dir(
              this.x + this.w / 2 + this.face * 6,
              this.y + 12,
              this.face > 0 ? 0 : Math.PI,
              0.7,
              10,
              n.mgL,
              3.4,
              14,
            ));
      }),
      (m.prototype.endAttack = function () {
        ((this.state = `idle`), (this.at = 0), (this.atk = null));
      }),
      (m.prototype.melee = function (t) {
        var r = e.weapons.blade,
          i = this.stats,
          a = 0,
          o,
          s,
          c,
          l;
        t ||= f.g[0];
        var u = this.x + this.w / 2 + (t.both ? 0 : this.face * (t.reach / 2)),
          d = this.y + 11 + (t.dy || 0),
          p = t.bh || 24,
          m = u - t.reach / 2,
          h = d - p / 2,
          g = t.reach,
          _ = e.game.enemies;
        e.audio.play(t.sfx || `melee`);
        for (
          o = 0;
          o < _.length;
          o++
        )
          if (
            ((s = _[o]),
            !(s.dead || s.spawning) &&
              s.x < m + g &&
              s.x + s.w > m &&
              s.y < h + p &&
              s.y + s.h > h)
          ) {
            var y = Math.random() < i.crit + 0.06 + (t.big ? 0.14 : 0),
              b =
                r.dmg *
                t.mul *
                i.dmgMul *
                i.meleeMul *
                (this.pow.dmg > 0 ? 2 : 1) *
                (y ? 2 : 1);
            (s.hurt(b, this.face, { crit: y, knock: t.knock, melee: !0 }),
              t.upknock &&
                !s.d.fixed &&
                (s.vy = Math.min(s.vy, s.d.air ? -3.4 : -5.4)),
              t.trip &&
                !s.d.elite &&
                !s.d.fixed &&
                (s.stun = Math.max(s.stun, 16)),
              a++,
              i.lifesteal && this.heal(b * i.lifesteal));
          }
        if (e.game.boss && !e.game.boss.dead) {
          var x = e.game.boss;
          if (x.x < m + g && x.x + x.w > m && x.y < h + p && x.y + x.h > h) {
            var S = Math.random() < i.crit + 0.06 + (t.big ? 0.14 : 0),
              C =
                r.dmg *
                t.mul *
                i.dmgMul *
                i.meleeMul *
                (this.pow.dmg > 0 ? 2 : 1) *
                (S ? 2 : 1);
            x.hurt(C, this.face, { crit: S, melee: !0 }) &&
              (a++, i.lifesteal && this.heal(C * i.lifesteal));
          }
        }
        a &&
          ((this.comboHits += a),
          (this.comboT = Math.max(this.comboT, 34)),
          e.cam.kick(t.kick || 2.4),
          (e.post.aberr = t.ab || 0.7),
          t.push && (this.vx += this.face * t.push),
          t.stop && (e.game.hitStop = Math.max(e.game.hitStop || 0, t.stop)),
          t.big &&
            (e.post.hit(0.22, n.wht), e.fx.spark(u, d, 16, n.cyL, 3.4, 22)),
          this.comboHits >= 3 && this.combo >= 3 && (e.game.score += 40));
      }),
      (m.prototype.slam = function () {
        var r = this.stats,
          i = 62,
          a = this.x + this.w / 2,
          o = this.y + this.h,
          s,
          c,
          l,
          u =
            e.weapons.blade.dmg *
            1.35 *
            r.dmgMul *
            r.meleeMul *
            (this.pow.dmg > 0 ? 2 : 1);
        for (
          this.endAttack(),
            this.vx *= 0.2,
            e.audio.play(`slam`),
            e.fx.anim(a, o - 4, e.art.shock, 3, 1.4, !0),
            e.fx.dir(a, o, -Math.PI / 2, 2.6, 16, n.ylL, 3.2, 18),
            e.fx.spark(a, o, 14, n.yl, 3, 20),
            e.cam.kick(7),
            e.post.hit(0.24, n.ylL),
            e.post.aberr = 0.9,
            e.game.hitStop = Math.max(e.game.hitStop || 0, 5),
            s = 0;
          s < e.game.enemies.length;
          s++
        )
          ((c = e.game.enemies[s]),
            !(c.dead || c.spawning) &&
              ((l = t.dist(a, o, c.x + c.w / 2, c.y + c.h / 2)),
              l < i &&
                (c.hurt(u * (1 - (l / i) * 0.35), c.x + c.w / 2 < a ? -1 : 1, {
                  knock: 5,
                  aoe: !0,
                }),
                this.comboHits++)));
        e.game.boss &&
          !e.game.boss.dead &&
          t.dist(
            a,
            o,
            e.game.boss.x + e.game.boss.w / 2,
            e.game.boss.y + e.game.boss.h / 2,
          ) <
            i + 30 &&
          e.game.boss.hurt(u * 0.8, this.face, { aoe: !0 });
      }),
      (m.prototype.special = function () {
        if (this.energy < 50) {
          (e.audio.play(`locked`), e.ui.flash(`NEED 50 ENERGY`));
          return;
        }
        this.energy -= 50;
        var r = this.x + this.w / 2,
          i = this.y + this.h / 2,
          a = 132,
          o,
          s,
          c,
          l = 58 * this.stats.dmgMul * (this.pow.dmg > 0 ? 2 : 1);
        for (
          e.audio.play(`special`),
            e.fx.specialBurst(r, i, a),
            e.fx.anim(r, i, e.art.shock, 3, 2.6, !0),
            e.fx.dir(r, i, 0, Math.PI * 2, 22, n.wht, 5.8, 24),
            e.fx.spark(r, i, 46, n.mg, 5, 26),
            e.fx.spark(r, i, 30, n.cy, 6.5, 30),
            e.cam.kick(9),
            e.post.hit(0.5, n.mgL),
            e.post.aberr = 1.4,
            o = 0;
          o < e.game.enemies.length;
          o++
        )
          ((s = e.game.enemies[o]),
            !(s.dead || s.spawning) &&
              ((c = t.dist(r, i, s.x + s.w / 2, s.y + s.h / 2)),
              c < a &&
                s.hurt(l * (1 - (c / a) * 0.45), s.x + s.w / 2 < r ? -1 : 1, {
                  knock: 5.5,
                  aoe: !0,
                })));
        e.game.boss &&
          !e.game.boss.dead &&
          t.dist(
            r,
            i,
            e.game.boss.x + e.game.boss.w / 2,
            e.game.boss.y + e.game.boss.h / 2,
          ) <
            a + 40 &&
          e.game.boss.hurt(l * 0.7, 1, { aoe: !0 });
      }),
      (m.prototype.hurt = function (t, r, i) {
        if (this.dead || (this.iframe > 0 && !i)) return !1;
        if (((t = Math.max(1, Math.round(t))), this.shield > 0)) {
          var a = Math.min(this.shield, t);
          ((this.shield -= a),
            (t -= a),
            e.audio.play(`block`),
            e.fx.anim(
              this.x + this.w / 2,
              this.y + this.h / 2,
              e.art.shieldhit,
              3,
              1.5,
              !0,
            ),
            a && e.fx.num(this.x + this.w / 2, this.y - 2, a, n.cy));
        }
        return (
          t > 0 &&
            ((this.hp -= t),
            (this.hurtT = 14),
            (this.state = `hurt`),
            (this.at = 0),
            (this.atk = null),
            (this.combo = 0),
            (this.comboT = 0),
            (this.comboHits = 0),
            (this.mbuf = 0),
            (this.vx = (r || -this.face) * 2.6),
            (this.vy = Math.min(this.vy, -2.4)),
            e.fx.num(this.x + this.w / 2, this.y - 2, t, n.rd, !0),
            e.fx.spark(
              this.x + this.w / 2,
              this.y + this.h / 2,
              10,
              n.rd,
              2.4,
              16,
            ),
            e.audio.play(`hurt`),
            e.cam.kick(4.5),
            e.post.hit(0.3, n.rdD),
            (e.post.aberr = 1)),
          (this.iframe = Math.max(this.iframe, 54)),
          this.hp <= 0 && this.die(),
          !0
        );
      }),
      (m.prototype.die = function () {
        this.dead ||
          ((this.hp = 0),
          (this.dead = !0),
          (this.dieT = 0),
          (this.state = `die`),
          (this.at = 0),
          (this.vy = -4.5),
          (this.vx = -this.face * 1.6),
          (this.atk = null),
          (this.combo = 0),
          (this.comboT = 0),
          (this.comboHits = 0),
          e.audio.play(`gameover`),
          e.cam.kick(10),
          e.post.hit(0.55, n.rdD),
          e.fx.spark(this.x + this.w / 2, this.y + this.h / 2, 34, n.rd, 4, 34),
          e.game.onDeath && e.game.onDeath());
      }),
      (m.prototype.heal = function (t) {
        var r = this.hp;
        ((this.hp = Math.min(this.stats.maxHp, this.hp + t)),
          Math.round(this.hp) > Math.round(r) &&
            e.fx.num(
              this.x + this.w / 2,
              this.y - 4,
              `+` + Math.round(this.hp - r),
              n.gn,
            ));
      }),
      (m.prototype.addEnergy = function (e) {
        this.energy = Math.min(this.maxEnergy, this.energy + e);
      }),
      (m.prototype.addShield = function (e) {
        this.shield = Math.min(this.stats.maxShield + e, this.shield + e);
      }),
      (m.prototype.addCoin = function (t) {
        var n = this.coinCarry + t * this.stats.coinMul,
          r = Math.floor(n);
        ((this.coinCarry = n - r),
          (this.coins += r),
          (e.game.score += 12 * r),
          e.audio.play(`coin`));
      }),
      (m.prototype.addXp = function (t) {
        for (this.xp += t, e.audio.play(`xp`); this.xp >= this.xpNeed;)
          ((this.xp -= this.xpNeed), this.levelUp());
      }),
      (m.prototype.levelUp = function () {
        (this.level++,
          (this.xpNeed = m.need(this.level)),
          (this.hp = Math.min(this.stats.maxHp, this.hp + 18)),
          e.audio.play(`levelup`),
          e.post.hit(0.35, n.ylL),
          e.cam.kick(3),
          e.fx.spark(
            this.x + this.w / 2,
            this.y + this.h / 2,
            30,
            n.yl,
            3.2,
            30,
          ),
          e.fx.num(
            this.x + this.w / 2,
            this.y - 10,
            `LEVEL ` + this.level,
            n.ylL,
            !0,
          ),
          e.game.onLevelUp && e.game.onLevelUp());
      }));
    var h = {
      dmg: [`DOUBLE DAMAGE`, `ALL DAMAGE x2 FOR 10S`],
      triple: [`TRIPLE SHOT`, `3 PROJECTILES INSTEAD OF 1`],
      shield: [`SHIELD`, `ABSORBS THE NEXT 50 DAMAGE`],
      speed: [`SPEED`, `MOVE 42% FASTER FOR 10S`],
    };
    ((m.prototype.givePow = function (t) {
      (t === `shield`
        ? (this.shield = Math.max(this.shield, 50 + this.stats.maxShield * 0))
        : (this.pow[t] = 600),
        e.audio.play(`pickup`),
        e.post.hit(0.2, n.wht),
        e.fx.spark(
          this.x + this.w / 2,
          this.y + this.h / 2,
          18,
          n.wht,
          2.6,
          22,
        ),
        e.ui.toast(e.art.pow[t], `POWER-UP COLLECTED!`, h[t][0], h[t][1]));
    }),
      (m.prototype.giveWeapon = function (t) {
        if (this.owned[t]) {
          this.addCoin(3);
          return;
        }
        this.owned[t] = !0;
        for (
          var n = this.weapons(), r = e.weapons.byId[t], i = 0;
          i < n.length;
          i++
        )
          n[i].id === t && (this.wi = i);
        (e.audio.play(`pickup`),
          e.ui.toast(e.art.wpn[t], `WEAPON UNLOCKED!`, r.name, r.desc));
      }),
      (m.prototype.animate = function () {
        var t = e.art.player,
          n,
          r,
          i = 8;
        if (
          ((n = this.dead
            ? `die`
            : this.hurtT > 0
              ? `hurt`
              : this.dodgeT > 0
                ? `dodge`
                : this.state === `attack`
                  ? (this.atk && this.atk.anim) || `attack`
                  : this.onGround
                    ? this.shootT > 0
                      ? `shoot`
                      : Math.abs(this.vx) > 0.45
                        ? `run`
                        : `idle`
                    : `jump`),
          (r = t[n].length),
          n !== this.anim && ((this.anim = n), (this.ft = 0), (this.frame = 0)),
          this.state === `attack` && this.atk && n === this.atk.anim)
        ) {
          var a = this.atk;
          ((this.frame = a.dive ? +(this.at > 3) : p(a, r, this.at)),
            (this.frame = Math.min(r - 1, this.frame)));
        } else
          n === `die`
            ? (this.frame = Math.min(r - 1, Math.floor(this.dieT / 7)))
            : n === `jump`
              ? (this.frame = this.vy < -2 ? 0 : this.vy < 2 ? 1 : 2)
              : n === `hurt`
                ? (this.frame = this.hurtT > 7 ? 0 : 1)
                : (n === `run`
                    ? (i = Math.max(3, 8 - Math.abs(this.vx) * 1.6))
                    : n === `dodge`
                      ? (i = 5)
                      : n === `shoot` && (i = 4),
                  ++this.ft >= i &&
                    ((this.ft = 0), (this.frame = (this.frame + 1) % r)));
      }));
    function g(e, t, n, r, i, a) {
      i < 0
        ? (e.save(),
          e.translate(n, r),
          e.scale(-1, 1),
          e.drawImage(t, -a.anchor.ox, -a.anchor.oy),
          e.restore())
        : e.drawImage(t, n - a.anchor.ox, r - a.anchor.oy);
    }
    ((m.prototype.draw = function (t, r, i) {
      var a = e.art.player,
        o,
        s,
        c,
        l = Math.round(this.x + this.w / 2 - r),
        u = Math.round(this.y + this.h - i);
      for (o = 0; o < this.trail.length; o++)
        ((s = this.trail[o]),
          (t.globalAlpha = 0.1 + (s.t / 10) * 0.22),
          (c = (a[s.s] || a.run)[s.i % (a[s.s] || a.run).length]),
          g(
            t,
            c,
            Math.round(s.x + this.w / 2 - r),
            Math.round(s.y + this.h - i),
            s.f,
            a,
          ),
          (t.globalAlpha = 1));
      if (
        (this.iframe > 0 &&
          !this.dead &&
          Math.floor(e.engine.frames / 3) % 2 &&
          (t.globalAlpha = 0.42),
        this.pow.dmg > 0 &&
          ((t.globalCompositeOperation = `lighter`),
          (t.globalAlpha *= 0.5),
          g(t, a[this.anim][this.frame], l, u - 1, this.face, a),
          (t.globalAlpha =
            this.iframe > 0 && Math.floor(e.engine.frames / 3) % 2 ? 0.42 : 1),
          (t.globalCompositeOperation = `source-over`)),
        g(t, a[this.anim][this.frame], l, u, this.face, a),
        (t.globalAlpha = 1),
        this.shield > 0)
      ) {
        if (typeof window !== 'undefined' && window.NR && window.NR.pixelVFX && typeof window.NR.pixelVFX.drawHexShield === 'function') {
          window.NR.pixelVFX.drawHexShield(t, l, u - 12, 17, window.NR.pixelVFX.shieldTime, window.NR.pixelVFX.activeShieldHits);
        } else {
          var d = 17 + Math.sin(e.engine.frames * 0.14) * 1.2,
            f = 0.3 + Math.min(1, this.shield / 60) * 0.35;
          ((t.globalAlpha = f),
            (t.strokeStyle = n.cyL),
            (t.lineWidth = 1),
            t.beginPath(),
            t.arc(l, u - 12, d, 0, Math.PI * 2),
            t.stroke(),
            (t.globalAlpha = f * 0.3),
            (t.fillStyle = n.cyD),
            t.beginPath(),
            t.arc(l, u - 12, d, 0, Math.PI * 2),
            t.fill(),
            (t.globalAlpha = 1));
        }
      }
      this.dodgeCd > 0 &&
        this.dodgeCd < 8 &&
        !this.dead &&
        ((t.globalAlpha = 0.5),
        e.font.draw(t, `>>`, l, u - 34, { s: 1, col: n.cy, align: `center` }),
        (t.globalAlpha = 1));
    }),
      (m.prototype.reset = function (e, t) {
        ((this.x = e),
          (this.y = t),
          (this.jumps = 0),
          (this._jumpCanceled = !1),
          (this.vx = this.vy = 0),
          (this.face = 1),
          (this.hp = this.stats.maxHp),
          (this.shield = this.stats.maxShield),
          (this.energy = this.maxEnergy),
          (this.dead = !1),
          (this.dieT = 0),
          (this.iframe = 40),
          (this.hurtT = 0),
          (this.dodgeT = 0),
          (this.state = `idle`),
          (this.anim = `idle`),
          (this.frame = 0),
          (this.ft = 0),
          (this.trail.length = 0),
          (this.atk = null),
          (this.combo = 0),
          (this.comboT = 0),
          (this.comboHits = 0),
          (this.mbuf = 0),
          (this.mcd = 0),
          (this.pow.dmg = this.pow.triple = this.pow.speed = 0));
      }),
      (m.prototype.respawn = function (spawnX, spawnY) {
        this.dead = false;
        this.state = 'idle';
        this.anim = 'idle';
        this.frame = 0;
        this.ft = 0;
        this.at = 0;
        this.hp = (this.stats && this.stats.maxHp) || 100;
        this.shield = (this.stats && this.stats.maxShield) || 60;
        this.energy = this.maxEnergy || 100;
        this.vx = 0;
        this.vy = 0;
        this.dieT = 0;
        this.iframe = 60;
        this.hurtT = 0;
        this.dodgeT = 0;
        this.atk = null;
        this.mbuf = 0;
        this.mcd = 0;
        this.combo = 0;
        this.comboT = 0;
        this.comboHits = 0;
        if (spawnX !== undefined) {
          this.x = spawnX;
        } else if (e.world && e.world.spawnX !== undefined) {
          this.x = e.world.spawnX;
        }
        if (spawnY !== undefined) {
          this.y = spawnY;
        } else if (e.world && e.world.spawnY !== undefined) {
          this.y = e.world.spawnY;
        }
        if (this.anat) {
          this.anat.koActive = false;
          this.anat.koCollapse = 0;
          this.anat.headSnap = 0;
          this.anat.bodyCrunch = 0;
          this.anat.templeWhiplash = 0;
          this.anat.slipT = 0;
          this.anat.isSlipping = false;
        }
      }),
      (e.Player = m),
      (e.melee = f));
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = 0.5,
      i = 8.6,
      a = {
        drone: {
          hp: 22,
          dmg: 8,
          xp: 8,
          coin: 1,
          score: 60,
          spd: 1.05,
          air: 1,
          hw: 14,
          hh: 12,
        },
        runner: {
          hp: 30,
          dmg: 12,
          xp: 11,
          coin: 1,
          score: 80,
          spd: 2.15,
          hw: 14,
          hh: 21,
        },
        sniper: {
          hp: 24,
          dmg: 15,
          xp: 13,
          coin: 2,
          score: 110,
          spd: 0.75,
          hw: 14,
          hh: 27,
        },
        heavy: {
          hp: 74,
          dmg: 16,
          xp: 24,
          coin: 3,
          score: 200,
          spd: 0.8,
          hw: 22,
          hh: 27,
          elite: 1,
        },
        turret: {
          hp: 34,
          dmg: 10,
          xp: 12,
          coin: 2,
          score: 100,
          spd: 0,
          hw: 18,
          hh: 12,
          fixed: 1,
        },
        flyer: {
          hp: 26,
          dmg: 11,
          xp: 12,
          coin: 2,
          score: 110,
          spd: 1.35,
          air: 1,
          hw: 18,
          hh: 12,
        },
        shieldbot: {
          hp: 58,
          dmg: 13,
          xp: 19,
          coin: 2,
          score: 170,
          spd: 0.95,
          hw: 16,
          hh: 25,
          elite: 1,
        },
        crawler: {
          hp: 16,
          dmg: 7,
          xp: 6,
          coin: 1,
          score: 45,
          spd: 1.55,
          hw: 16,
          hh: 11,
        },
        bomber: {
          hp: 18,
          dmg: 24,
          xp: 10,
          coin: 1,
          score: 95,
          spd: 1.5,
          air: 1,
          hw: 14,
          hh: 14,
        },
        mine: {
          hp: 12,
          dmg: 22,
          xp: 5,
          coin: 1,
          score: 40,
          spd: 0.3,
          air: 1,
          hw: 12,
          hh: 12,
        },
        ronin: {
          hp: 85,
          dmg: 18,
          xp: 26,
          coin: 3,
          score: 180,
          spd: 2.2,
          hw: 14,
          hh: 21,
          style: `kenjutsu`,
          maxPosture: 85,
          isFighter: !0,
          isRonin: !0,
        },
      };
    function o(t, n, r, i) {
      var o = a[t],
        s = e.art.enemy[t];
      ((i ||= 1),
        (this.kind = t),
        (this.d = o),
        (this.art = s),
        (this.tier = i),
        (this.w = o.hw || s.w),
        (this.h = o.hh || s.h),
        (this.x = n - this.w / 2),
        (this.y = o.air ? r - this.h / 2 : r - this.h),
        (this.hx = this.x),
        (this.hy = this.y),
        (this.vx = 0),
        (this.vy = 0),
        (this.face = -1),
        (this.maxHp = Math.round(o.hp * (1 + 0.34 * (i - 1)))),
        (this.hp = this.maxHp),
        (this.dmg = o.dmg * (1 + 0.2 * (i - 1))),
        (this.dead = !1),
        (this.dieT = 0),
        (this.remove = !1),
        (this.asleep = !0),
        (this.spawning = 0),
        (this.t = (Math.random() * 90) | 0),
        (this.flashT = 0),
        (this.stun = 0),
        (this.tcd = 0),
        (this.cd = 40 + ((Math.random() * 40) | 0)),
        (this.aim = 0),
        (this.dash = 0),
        (this.armed = 0),
        (this.burst = 0),
        (this.onGround = !1),
        (this.frame = 0),
        (this.ft = 0),
        (this.set = null),
        (this.ang = 0),
        (this.bob = Math.random() * Math.PI * 2),
        (this.shielded = t === `shieldbot`));
    }
    ((o.prototype.solid = function (t, n) {
      var r = e.world;
      return r ? r.hitsSolid(t, n, this.w, this.h) : !1;
    }),
      (o.prototype.physics = function () {
        var n = e.world,
          a,
          o,
          s,
          c;
        if (!this.d.fixed) {
          if (this.d.air) {
            ((this.x += this.vx),
              (this.y += this.vy),
              this.solid(this.x, this.y) &&
                ((this.x -= this.vx),
                (this.y -= this.vy),
                this.solid(this.x + this.vx, this.y)
                  ? this.solid(this.x, this.y + this.vy)
                    ? ((this.vx *= -0.5), (this.vy *= -0.5))
                    : (this.y += this.vy)
                  : (this.x += this.vx)),
              n &&
                ((this.x = t.clamp(this.x, 0, n.pw - this.w)),
                (this.y = t.clamp(this.y, -80, n.ph - 4))));
            return;
          }
          for (
            a = Math.ceil(Math.abs(this.vx)), o = this.vx / (a || 1), s = 0;
            s < a;
            s++
          ) {
            if (this.solid(this.x + o, this.y)) {
              ((this.vx = 0), (this.face = -this.face));
              break;
            }
            this.x += o;
          }
          for (
            this.vy = Math.min(i, this.vy + r),
              a = Math.ceil(Math.abs(this.vy)),
              o = this.vy / (a || 1),
              this.onGround = !1,
              s = 0;
            s < a;
            s++
          ) {
            if (this.solid(this.x, this.y + o)) {
              (o > 0
                ? ((this.y =
                    Math.floor((this.y + this.h + o) / 16) * 16 - this.h),
                  (this.onGround = !0))
                : (this.y = Math.floor((this.y + o) / 16) * 16 + 16),
                (this.vy = 0));
              break;
            }
            if (
              o > 0 &&
              n &&
              (c = n.platTop(this.x, this.y + this.h, this.w, o)) != null
            ) {
              ((this.y = c - this.h), (this.vy = 0), (this.onGround = !0));
              break;
            }
            this.y += o;
          }
          (n && (this.x = t.clamp(this.x, 0, n.pw - this.w)),
            n && this.y > n.ph + 40 && ((this.hp = 0), this.die(!0)));
        }
      }),
      (o.prototype.edge = function () {
        var t = e.world,
          n = this.x + (this.face > 0 ? this.w + 2 : -2);
        return !t || !this.onGround
          ? !1
          : t.solidAt(n, this.y + this.h - 4)
            ? !0
            : !(
                t.solidAt(n, this.y + this.h + 4) ||
                t.platAt(n, this.y + this.h + 4)
              );
      }),
      (o.prototype.animate = function () {
        var e = this.art,
          t = e.sets,
          n = null,
          r = 6;
        (t &&
          (n =
            t[this.set || (t.idle ? `idle` : t.walk ? `walk` : null)] ||
            t[Object.keys(t)[0]]),
          (this.kind === `runner` || this.kind === `crawler`) &&
            (r = this.onGround && Math.abs(this.vx) > 0.4 ? 4 : 8),
          this.kind === `bomber` && (r = this.dash > 0 ? 2 : 5),
          ++this.ft >= r &&
            ((this.ft = 0),
            (this.frame = n
              ? n[(n.indexOf(this.frame) + 1) % n.length]
              : (this.frame + 1) % e.f.length),
            n && n.indexOf(this.frame) < 0 && (this.frame = n[0])));
      }));
    var s = {};
    ((o.prototype.update = function () {
      var n = e.game.player,
        r = this.x + this.w / 2,
        i = this.y + this.h / 2,
        a = n.x + n.w / 2,
        o = n.y + n.h / 2,
        c = t.dist(r, i, a, o);
      if (!this.remove) {
        if (this.dead) {
          ++this.dieT > 26 && (this.remove = !0);
          return;
        }
        if (this.asleep) {
          if (c > 292) return;
          ((this.asleep = !1),
            (this.spawning = 22),
            e.fx.anim(r, i, e.art.spawnfx, 4, 1.3, !0));
        }
        if (this.spawning > 0) {
          (this.spawning--, this.physics());
          return;
        }
        if (
          (this.flashT > 0 && this.flashT--,
          this.tcd > 0 && this.tcd--,
          this.cd > 0 && this.cd--,
          this.t++,
          this.stun > 0)
        ) {
          (this.stun--, this.physics(), this.animate());
          return;
        }
        (!n.dead && s[this.kind] && s[this.kind].call(this, n, c, a, o, r, i),
          this.physics(),
          this.touch(n),
          this.animate());
      }
    }),
      (o.prototype.patrol = function () {
        ((this.vx = t.approach(this.vx, this.face * this.d.spd * 0.55, 0.16)),
          this.edge() && ((this.face = -this.face), (this.vx = 0)));
      }),
      (o.prototype.shoot = function (n, r, i, a, o) {
        var s = this.x + this.w / 2,
          c = this.y + this.h * 0.4,
          l = t.angTo(s, c, n, r);
        e.cam.sees(this.x, this.y, this.w, this.h, 10) &&
          ((o ||= {}),
          (l += (o.spread || 0) * (Math.random() - 0.5)),
          e.weapons.spawn({
            x: s + Math.cos(l) * 10,
            y: c + Math.sin(l) * 10,
            vx: Math.cos(l) * i,
            vy: Math.sin(l) * i,
            dmg: Math.round(this.dmg * (o.mul || 1)),
            own: `e`,
            kind: a || `ebullet`,
            life: o.life || 110,
            grav: o.grav || 0,
            homing: o.homing || 0,
            boom: o.boom || null,
          }),
          e.fx.anim(
            s + Math.cos(l) * 9,
            c + Math.sin(l) * 9,
            e.art.muzzle,
            2,
            0.8,
            !0,
          ),
          e.audio.play(o.sfx || `shoot`));
      }),
      (o.prototype.blast = function (t, n) {
        this.dead ||
          ((this.hp = 0),
          (this.dead = !0),
          (this.dieT = 0),
          e.weapons.explode(
            this.x + this.w / 2,
            this.y + this.h / 2,
            t,
            this.dmg * (n || 1),
            `e`,
          ),
          this.reward());
      }),
      (s.drone = function (r, i, a, o, s, c) {
        if (((this.face = a < s ? -1 : 1), this.dash > 0)) {
          (this.dash--, (this.vx *= 0.995), (this.vy *= 0.995));
          return;
        }
        if (this.cd <= 0 && i < 128) {
          var l = t.angTo(s, c, a, o);
          ((this.vx = Math.cos(l) * 3.5),
            (this.vy = Math.sin(l) * 3.5),
            (this.dash = 24),
            (this.cd = 118),
            e.audio.play(`locked`),
            e.fx.spark(s, c, 5, n.rd, 1.6, 12));
          return;
        }
        ((this.vx = t.approach(this.vx, t.sign(a - s) * this.d.spd, 0.07)),
          (this.vy = t.approach(
            this.vy,
            t.clamp((o - 30 - c) * 0.05, -1.3, 1.3) +
              Math.sin(this.bob + this.t * 0.06) * 0.4,
            0.09,
          )));
      }),
      (s.crawler = function (e, n, r, i, a, o) {
        n < 210
          ? ((this.face = r < a ? -1 : 1),
            (this.vx = t.approach(this.vx, this.face * this.d.spd, 0.24)),
            this.onGround && this.edge() && (this.vy = -5.4))
          : this.patrol();
      }),
      (s.runner = function (r, i, a, o, s, c) {
        i < 240
          ? ((this.face = a < s ? -1 : 1),
            (this.vx = t.approach(this.vx, this.face * this.d.spd, 0.3)),
            this.onGround &&
              (this.edge() || (o < c - 26 && Math.abs(a - s) < 70)) &&
              (this.vy = -7.4),
            this.cd <= 0 &&
              Math.abs(a - s) < 26 &&
              Math.abs(o - c) < 24 &&
              ((this.cd = 44),
              (this.set = null),
              e.fx.dir(
                s + this.face * 9,
                c,
                this.face > 0 ? 0 : Math.PI,
                1,
                6,
                n.rd,
                2,
                10,
              ),
              e.audio.play(`melee`),
              r.iframe || r.hurt(this.dmg * 1.15, this.face)))
          : this.patrol();
      }),
      (s.sniper = function (n, r, i, a, o, s) {
        var c = Math.abs(i - o);
        ((this.set = this.aim > 0 ? `aim` : `idle`),
          r < 290 && Math.abs(a - s) < 90
            ? ((this.face = i < o ? -1 : 1),
              c < 96
                ? ((this.vx = t.approach(
                    this.vx,
                    -this.face * this.d.spd,
                    0.12,
                  )),
                  this.onGround && this.edge() && (this.vx = 0))
                : (this.vx = t.approach(this.vx, 0, 0.14)),
              this.aim > 0
                ? --this.aim === 0 &&
                  (this.shoot(i, a, 9.5, `elaser`, {
                    mul: 1,
                    sfx: `laser`,
                    spread: 0.05,
                  }),
                  (this.cd = 76))
                : this.cd <= 0 &&
                  e.cam.sees(this.x, this.y, this.w, this.h, 10) &&
                  ((this.aim = 46), e.audio.play(`warn`)))
            : ((this.aim = 0), this.patrol()));
      }),
      (s.heavy = function (n, r, i, a, o, s) {
        if (((this.set = this.burst > 0 ? `fire` : `walk`), this.burst > 0)) {
          ((this.vx = t.approach(this.vx, 0, 0.2)),
            this.t % 9 == 0 &&
              (this.burst--,
              this.shoot(i, a, 5.4, `ebullet`, { spread: 0.18, mul: 0.55 }),
              e.cam.kick(1)));
          return;
        }
        r < 250
          ? ((this.face = i < o ? -1 : 1),
            Math.abs(i - o) > 62
              ? ((this.vx = t.approach(this.vx, this.face * this.d.spd, 0.1)),
                this.edge() && (this.vx = 0))
              : (this.vx = t.approach(this.vx, 0, 0.12)),
            this.cd <= 0 &&
              Math.abs(a - s) < 80 &&
              ((this.burst = 3), (this.cd = 126)))
          : this.patrol();
      }),
      (s.turret = function (e, n, r, i, a, o) {
        ((this.ang = t.angTo(a, o - 3, r, i)),
          (this.face = Math.cos(this.ang) < 0 ? -1 : 1),
          n < 240 &&
            this.cd <= 0 &&
            (this.shoot(r, i, 5.8, `ebullet`, { spread: 0.06 }),
            (this.cd = 62)));
      }),
      (s.flyer = function (n, r, i, a, o, s) {
        ((this.face = i < o ? -1 : 1),
          (this.vx = t.approach(
            this.vx,
            t.sign(i - o) * this.d.spd * (r > 120 ? 1 : 0.4),
            0.05,
          )),
          (this.vy = t.approach(
            this.vy,
            t.clamp((a - 74 - s) * 0.04, -1, 1) +
              Math.sin(this.bob + this.t * 0.045) * 0.6,
            0.07,
          )),
          this.cd <= 0 &&
            Math.abs(i - o) < 46 &&
            a > s &&
            e.cam.sees(this.x, this.y, this.w, this.h, 10) &&
            ((this.cd = 96),
            e.weapons.spawn({
              x: o,
              y: s + 8,
              vx: this.vx * 0.6,
              vy: 1.2,
              dmg: Math.round(this.dmg),
              own: `e`,
              kind: `missile`,
              life: 150,
              grav: 0.16,
              boom: { r: 34, dmg: Math.round(this.dmg) },
            }),
            e.audio.play(`rocket`)));
      }),
      (s.shieldbot = function (e, n, r, i, a, o) {
        (this.t % 34 == 0 && (this.face = r < a ? -1 : 1),
          n < 250
            ? (Math.abs(r - a) > 40
                ? ((this.vx = t.approach(
                    this.vx,
                    this.face * this.d.spd,
                    0.09,
                  )),
                  this.edge() && (this.vx = 0))
                : (this.vx = t.approach(this.vx, 0, 0.1)),
              this.cd <= 0 &&
                Math.abs(i - o) < 70 &&
                (this.shoot(r, i, 4.6, `ebullet`, { spread: 0.1, mul: 0.8 }),
                (this.cd = 92)))
            : this.patrol());
      }),
      (s.bomber = function (n, r, i, a, o, s) {
        var c = t.angTo(o, s, i, a),
          l = this.d.spd * (r < 96 ? 2.2 : 1);
        ((this.dash = +(r < 96)),
          (this.face = i < o ? -1 : 1),
          (this.vx = t.approach(this.vx, Math.cos(c) * l, 0.11)),
          (this.vy = t.approach(this.vy, Math.sin(c) * l, 0.11)),
          r < 96 && this.t % 10 == 0 && e.audio.play(`locked`),
          r < 15 && this.blast(46, 1));
      }),
      (s.mine = function (r, i, a, o, s, c) {
        var l, u;
        if (this.armed > 0) {
          ((this.vx *= 0.9),
            (this.vy *= 0.9),
            this.armed % 4 == 0 && e.fx.spark(s, c, 2, n.rdL, 1.2, 8),
            --this.armed === 0 && this.blast(52, 1));
          return;
        }
        if (i < 42) {
          ((this.armed = 34), e.audio.play(`warn`));
          return;
        }
        ((l = t.angTo(s, c, a, o)),
          (u = this.d.spd * (i < 140 ? 1 : 0.25)),
          (this.vx = t.approach(this.vx, Math.cos(l) * u, 0.02)),
          (this.vy = t.approach(
            this.vy,
            Math.sin(l) * u + Math.sin(this.bob + this.t * 0.05) * 0.28,
            0.02,
          )));
      }),
      (o.prototype.blocks = function (e) {
        return !this.shielded || this.dead
          ? !1
          : (e.x - (this.x + this.w / 2)) * this.face > 0;
      }),
      (o.prototype.touch = function (e) {
        if (
          !(e.dead || this.dead || this.spawning) &&
          t.rectsOverlap(this.x, this.y, this.w, this.h, e.x, e.y, e.w, e.h)
        ) {
          if (this.kind === `bomber`) {
            this.blast(46, 1);
            return;
          }
          if (this.kind === `mine`) {
            this.blast(52, 1);
            return;
          }
          this.tcd > 0 ||
            e.iframe > 0 ||
            ((this.tcd = 32),
            e.hurt(
              this.dmg * 0.75,
              e.x + e.w / 2 < this.x + this.w / 2 ? -1 : 1,
            ));
        }
      }),
      (o.prototype.hurt = function (t, r, i) {
        this.dead ||
          this.spawning ||
          ((i ||= {}),
          (t = Math.max(1, Math.round(t))),
          (this.hp -= t),
          (this.flashT = 5),
          e.fx.num(
            this.x + this.w / 2 + (Math.random() - 0.5) * 6,
            this.y - 2,
            t,
            i.crit ? n.ylL : n.wht,
            !!i.crit,
          ),
          e.audio.play(`hit`),
          i.knock &&
            !this.d.fixed &&
            ((this.vx += (r || 1) * i.knock * (this.d.elite ? 0.4 : 1)),
            this.d.air || (this.vy = Math.min(this.vy, -1.1)),
            (this.stun = this.d.elite ? 2 : i.melee ? 7 : 3)),
          this.hp <= 0 && this.die());
      }),
      (o.prototype.die = function (t) {
        if (!this.dead) {
          ((this.dead = !0), (this.dieT = 0));
          var r = this.x + this.w / 2,
            i = this.y + this.h / 2;
          (t ||
            (e.fx.anim(r, i, e.art.explosion, 3, this.d.elite ? 1.6 : 1, !0),
            e.fx.spark(r, i, this.d.elite ? 26 : 14, n.or, 3, 22),
            e.fx.smoke(r, i, 4),
            e.audio.play(`kill`),
            e.cam.kick(this.d.elite ? 4 : 2)),
            this.reward());
        }
      }),
      (o.prototype.reward = function () {
        var t = e.game.player,
          n = e.world,
          r = this.x + this.w / 2,
          i = this.y + this.h / 2,
          a,
          o;
        if (
          (e.game.kills++,
          t && t.kills++,
          (e.game.score += Math.round(
            this.d.score * (1 + 0.15 * (this.tier - 1)),
          )),
          n && n.addItem)
        ) {
          for (o = this.d.coin + +(Math.random() < 0.4), a = 0; a < o; a++)
            n.addItem(
              `coin`,
              r,
              i,
              (Math.random() - 0.5) * 2.4,
              -1.6 - Math.random(),
            );
          (n.addItem(
            `orb`,
            r,
            i,
            (Math.random() - 0.5) * 1.4,
            -1.7,
            Math.round(this.d.xp * (1 + 0.12 * (this.tier - 1))),
          ),
            Math.random() < 0.11
              ? n.addItem(`health`, r, i, 0, -1.8)
              : Math.random() < 0.1 && n.addItem(`energy`, r, i, 0, -1.8),
            Math.random() < (this.d.elite ? 0.24 : 0.045) &&
              n.addItem(`pow`, r, i, 0, -2.2),
            this.d.elite &&
              Math.random() < 0.28 &&
              n.addItem(`crate`, r, i, 0, -2));
        }
      }));
    function c(e, t, n, r, i, a) {
      a < 0
        ? (e.save(),
          e.translate(n, r),
          e.scale(-1, 1),
          e.drawImage(t, -i.ox, -i.oy),
          e.restore())
        : e.drawImage(t, n - i.ox, r - i.oy);
    }
    ((o.prototype.draw = function (t, r, i) {
      if (!(this.dead || this.asleep)) {
        var a = this.art,
          o = a.f[this.frame % a.f.length],
          s = e.game.player,
          l = Math.round(this.x + this.w / 2 - r),
          u = Math.round(
            (this.d.air ? this.y + this.h / 2 : this.y + this.h) - i,
          ),
          d = this.face,
          f,
          p,
          m;
        (this.kind === `sniper` &&
          this.aim > 0 &&
          s &&
          ((t.globalAlpha = this.aim % 8 < 4 ? 0.55 : 0.22),
          (t.strokeStyle = n.rd),
          (t.lineWidth = 1),
          t.beginPath(),
          t.moveTo(l + d * 8, u - 17),
          t.lineTo(
            Math.round(s.x + s.w / 2 - r),
            Math.round(s.y + s.h / 2 - i),
          ),
          t.stroke(),
          (t.globalAlpha = 1)),
          this.spawning > 0
            ? ((t.globalAlpha = 0.2 + 0.8 * (1 - this.spawning / 22)),
              (t.globalCompositeOperation = `lighter`),
              c(t, o, l, u, a, d),
              (t.globalCompositeOperation = `source-over`))
            : c(t, o, l, u, a, d),
          (t.globalAlpha = 1),
          this.kind === `turret` &&
            a.head &&
            ((f = this.ang),
            t.save(),
            t.translate(l, u - 6),
            d < 0 && (t.scale(-1, 1), (f = Math.PI - f)),
            t.rotate(f),
            t.drawImage(a.head, -8, -6),
            t.restore()),
          this.shielded &&
            a.shield &&
            (t.save(),
            t.translate(l, u),
            d < 0 && t.scale(-1, 1),
            t.drawImage(a.shield[(this.t >> 4) % a.shield.length], 5, -25),
            t.restore()),
          this.flashT > 0 &&
            ((t.globalCompositeOperation = `lighter`),
            (t.globalAlpha = 0.8),
            c(t, o, l, u, a, d),
            (t.globalCompositeOperation = `source-over`),
            (t.globalAlpha = 1)),
          this.d.elite &&
            this.hp < this.maxHp &&
            ((p = 22),
            (m = Math.max(0, this.hp / this.maxHp)),
            (t.fillStyle = n.ink),
            t.fillRect(l - (p >> 1) - 1, u - a.oy - 7, p + 2, 4),
            (t.fillStyle = n.rdD),
            t.fillRect(l - (p >> 1), u - a.oy - 6, p, 2),
            (t.fillStyle = n.gn),
            t.fillRect(l - (p >> 1), u - a.oy - 6, Math.round(p * m), 2)));
      }
    }),
      (e.Enemy = o),
      (e.enemies = {
        DEF: a,
        kinds: Object.keys(a),
        make: function (e, t, n, r) {
          return new o(e, t, n, r);
        },
        spawn: function (t, n, r, i) {
          var a = new o(t, n, r, i);
          return (
            (a.asleep = !1),
            (a.spawning = 22),
            e.fx.anim(n, r, e.art.spawnfx, 4, 1.3, !0),
            e.game.enemies.push(a),
            a
          );
        },
        update: function () {
          for (var t = e.game.enemies, n = 0; n < t.length; n++) t[n].update();
          for (n = t.length - 1; n >= 0; n--) t[n].remove && t.splice(n, 1);
        },
        draw: function (t, n, r) {
          for (var i = e.game.enemies, a = 0; a < i.length; a++)
            i[a].draw(t, n, r);
        },
        alive: function () {
          for (var t = e.game.enemies, n = 0, r = 0; r < t.length; r++)
            t[r].dead || n++;
          return n;
        },
      }));
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = {
        1: [`sweep`, `volley`, `volley`, `sweep`],
        2: [`volley`, `summon`, `slam`, `sweep`, `slam`],
        3: [`spiral`, `slam`, `volley`, `beam`, `sweep`, `summon`],
      };
    function i(e, t, n) {
      ((n ||= 1),
        (this.kind = `boss`),
        (this.tier = n),
        (this.w = 72),
        (this.h = 80),
        (this.x = e - this.w / 2),
        (this.y = t - this.h),
        (this.baseY = this.y),
        (this.homeX = e),
        (this.vx = 0),
        (this.vy = 0),
        (this.face = -1),
        (this.maxHp = Math.round(1500 * (1 + 0.16 * (n - 1)))),
        (this.hp = this.maxHp),
        (this.dmg = 17 * (1 + 0.12 * (n - 1))),
        (this.phase = 1),
        (this.dead = !1),
        (this.dieT = 0),
        (this.spawning = 0),
        (this.remove = !1),
        (this.t = 0),
        (this.cd = 96),
        (this.act = null),
        (this.at = 0),
        (this.step = 0),
        (this.flashT = 0),
        (this.stagger = 0),
        (this.iframe = 0),
        (this.tcd = 0),
        (this.frame = 0),
        (this.ft = 0),
        (this.bob = 0),
        (this.plan = 0),
        (this.intro = 170),
        (this.slamY = 0),
        (this.spin = 0),
        (this.charge = 0),
        (this.floorY = this.y + this.h + 84));
    }
    ((i.prototype.blocks = function () {
      return !1;
    }),
      (i.prototype.cx = function () {
        return this.x + this.w / 2;
      }),
      (i.prototype.cy = function () {
        return this.y + this.h / 2;
      }),
      (i.prototype.update = function () {
        var t = e.game.player,
          r = e.world;
        if (!this.remove) {
          if (
            (this.t++,
            ++this.ft >= 7 &&
              ((this.ft = 0),
              (this.frame = (this.frame + 1) % e.art.boss.f.length)),
            this.flashT > 0 && this.flashT--,
            this.iframe > 0 && this.iframe--,
            this.tcd > 0 && this.tcd--,
            this.dead)
          ) {
            this.dying();
            return;
          }
          if (this.intro > 0) {
            (this.intro--,
              (this.y = this.baseY + Math.sin(this.t * 0.05) * 4),
              this.intro === 150 && e.audio.play(`bossroar`),
              this.intro % 26 == 0 &&
                e.fx.spark(this.cx(), this.cy(), 8, n.cy, 2, 20));
            return;
          }
          if (this.stagger > 0) {
            (this.stagger--,
              (this.y = this.baseY + Math.sin(this.t * 0.3) * 3),
              (this.x += (this.homeX - this.w / 2 - this.x) * 0.03),
              this.stagger % 7 == 0 &&
                e.fx.spark(
                  this.cx() + (Math.random() - 0.5) * 60,
                  this.cy() + (Math.random() - 0.5) * 50,
                  4,
                  n.or,
                  2.4,
                  18,
                ));
            return;
          }
          if (((this.face = t.x + t.w / 2 < this.cx() ? -1 : 1), this.act)) {
            (this.run(t), this.touch(t));
            return;
          }
          (this.hover(t, r), this.touch(t), --this.cd <= 0 && this.pick());
        }
      }),
      (i.prototype.hover = function (r, i) {
        var a = r.x + r.w / 2 - this.w / 2 + this.face * -30,
          o = 24,
          s = (i ? i.pw : 960) - this.w - 24;
        ((a = t.clamp(a, o, s)),
          (this.vx = t.approach(
            this.vx,
            t.clamp(
              (a - this.x) * 0.03,
              -1.5 - this.phase * 0.35,
              1.5 + this.phase * 0.35,
            ),
            0.05,
          )),
          (this.x = t.clamp(this.x + this.vx, o, s)),
          (this.y = t.lerp(
            this.y,
            this.baseY + Math.sin(this.t * 0.045) * 6,
            0.14,
          )),
          this.t % 5 == 0 &&
            e.fx.dir(
              this.cx() - 20,
              this.y + this.h - 4,
              Math.PI / 2,
              0.6,
              1,
              n.cyD,
              1.2,
              10,
            ),
          this.t % 5 == 2 &&
            e.fx.dir(
              this.cx() + 20,
              this.y + this.h - 4,
              Math.PI / 2,
              0.6,
              1,
              n.cyD,
              1.2,
              10,
            ));
      }),
      (i.prototype.pick = function () {
        var t = r[this.phase];
        ((this.act = t[this.plan++ % t.length]),
          (this.at = 0),
          (this.step = 0),
          (this.charge = 0),
          this.act === `summon` &&
            e.enemies.alive() > 7 &&
            (this.act = `volley`));
      }),
      (i.prototype.done = function (e) {
        ((this.act = null),
          (this.at = 0),
          (this.cd = Math.max(26, (e || 70) - this.phase * 12)));
      }),
      (i.prototype.run = function (r) {
        var i = r.x + r.w / 2,
          a = r.y + r.h / 2,
          o,
          s,
          c,
          l,
          u,
          d;
        switch (
          (this.at++,
          this.act !== `slam` &&
            (this.y = t.lerp(
              this.y,
              this.baseY + Math.sin(this.t * 0.05) * 4,
              0.1,
            )),
          this.act)
        ) {
          case `sweep`:
            if (
              ((o = this.cx() + this.face * 40),
              (s = this.y + 44),
              this.at === 1 && (e.audio.play(`warn`), (this.charge = 1)),
              this.at < 46)
            ) {
              (this.at % 5 == 0 && e.fx.spark(o, s, 4, n.cy, 1.6, 12),
                this.at === 45 && (this.tgt = t.angTo(o, s, i, a)));
              break;
            }
            ((this.charge = 0),
              this.at % 3 == 0 &&
                this.at < 110 &&
                ((c = (this.at - 46) / 62),
                (l = this.tgt + (c - 0.5) * 1.05),
                e.weapons.spawn({
                  x: o,
                  y: s,
                  vx: Math.cos(l) * 7.2,
                  vy: Math.sin(l) * 7.2,
                  dmg: Math.round(this.dmg * 0.65),
                  own: `e`,
                  kind: `elaser`,
                  life: 120,
                }),
                e.audio.play(`laser`)),
              this.at > 114 && this.done(76));
            break;
          case `volley`:
            (this.at === 1 && e.audio.play(`warn`),
              this.at > 12 &&
                this.at % 9 == 0 &&
                this.step < 5 &&
                (this.step++,
                (u = this.cx() + (this.step % 2 ? -34 : 34)),
                (d = this.y + 18),
                e.weapons.spawn({
                  x: u,
                  y: d,
                  vx: this.step % 2 ? -1.7 : 1.7,
                  vy: -2.6,
                  dmg: Math.round(this.dmg * 0.8),
                  own: `e`,
                  kind: `missile`,
                  life: 200,
                  grav: 0.05,
                  homing: 0.03 + this.phase * 0.006,
                  boom: { r: 32, dmg: Math.round(this.dmg * 0.7) },
                }),
                e.audio.play(`rocket`)),
              this.at > 72 && this.done(64));
            break;
          case `summon`:
            (this.at === 1 && (e.audio.play(`rift`), e.post.hit(0.2, n.cyL)),
              this.at % 20 == 0 &&
                this.step < (this.phase >= 3 ? 3 : 2) &&
                (this.step++,
                (u = t.clamp(
                  this.cx() + (this.step === 2 ? -66 : 66),
                  30,
                  (e.world ? e.world.pw : 900) - 30,
                )),
                (d = this.y + 34),
                e.enemies.spawn(
                  this.phase >= 3 && this.step === 3 ? `bomber` : `drone`,
                  u,
                  d,
                  this.tier + 1,
                )),
              this.at > 78 && this.done(58));
        }
        this.act && this.run2(r, i, a);
      }),
      (i.prototype.run2 = function (r, i, a) {
        var o = e.world,
          s,
          c;
        switch (this.act) {
          case `slam`:
            if ((this.at === 1 && e.audio.play(`warn`), this.at < 32)) {
              ((this.y =
                this.baseY -
                (this.at / 32) * 34 +
                Math.sin(this.t * 0.4) * 1.5),
                (this.x = t.clamp(
                  this.x + t.clamp((i - this.cx()) * 0.07, -3.4, 3.4),
                  20,
                  (o ? o.pw : 960) - this.w - 20,
                )),
                (this.vy = 0));
              break;
            }
            ((this.vy = Math.min(16, this.vy + 2)),
              (this.y += this.vy),
              (this.y + this.h >= this.floorY ||
                (o && o.hitsSolid(this.x + 8, this.y, this.w - 16, this.h))) &&
                ((this.y = this.floorY - this.h), this.slam(r), this.done(84)));
            break;
          case `spiral`:
            if (
              (this.at === 1 &&
                (e.audio.play(`special`),
                (this.spin = 0),
                e.post.hit(0.2, n.mgL)),
              this.at % 4 == 0 && this.at < 104)
            ) {
              for (s = 0; s < 2; s++)
                ((c = this.spin + s * Math.PI),
                  e.weapons.spawn({
                    x: this.cx(),
                    y: this.cy(),
                    vx: Math.cos(c) * 3.1,
                    vy: Math.sin(c) * 3.1,
                    dmg: Math.round(this.dmg * 0.55),
                    own: `e`,
                    kind: `bossorb`,
                    life: 160,
                  }));
              this.spin += 0.46;
            }
            this.at > 116 && this.done(72);
            break;
          case `beam`:
            (this.at === 1 && e.audio.play(`warn`),
              this.at > 24 &&
                this.at % 16 == 0 &&
                this.step < 3 &&
                (this.step++,
                e.weapons.spawn({
                  x: this.cx() + this.face * 30,
                  y: this.cy(),
                  vx: this.face * 2.3,
                  vy: -0.5,
                  dmg: Math.round(this.dmg * 0.85),
                  own: `e`,
                  kind: `plasmaball`,
                  life: 240,
                  homing: 0.024,
                  boom: { r: 36, dmg: Math.round(this.dmg * 0.6) },
                }),
                e.audio.play(`rift`)),
              this.at > 84 && this.done(66));
        }
      }),
      (i.prototype.slam = function (t) {
        var r = this.cx(),
          i = this.floorY,
          a;
        for (
          e.cam.kick(12),
            e.post.hit(0.4, n.ylL),
            e.audio.play(`boom`),
            e.fx.anim(r, i - 6, e.art.shock, 3, 3.2, !0),
            e.fx.dir(r, i - 4, -Math.PI / 2, 2.6, 26, n.ylD, 4, 24),
            e.fx.smoke(r, i - 4, 10),
            a = -1;
          a <= 1;
          a += 2
        )
          e.weapons.spawn({
            x: r + a * 34,
            y: i - 9,
            vx: a * 4.4,
            vy: 0,
            dmg: Math.round(this.dmg),
            own: `e`,
            kind: `plasmaball`,
            life: 100,
          });
        (!t.dead &&
          t.onGround &&
          Math.abs(t.y + t.h - i) < 16 &&
          Math.abs(t.x + t.w / 2 - r) < 150 &&
          t.hurt(this.dmg * 0.8, t.x + t.w / 2 < r ? -1 : 1),
          (this.vy = 0));
      }),
      (i.prototype.touch = function (e) {
        this.dead ||
          this.intro > 0 ||
          e.dead ||
          this.tcd > 0 ||
          e.iframe > 0 ||
          (t.rectsOverlap(
            this.x + 6,
            this.y + 6,
            this.w - 12,
            this.h - 12,
            e.x,
            e.y,
            e.w,
            e.h,
          ) &&
            ((this.tcd = 40),
            e.hurt(this.dmg * 0.7, e.x + e.w / 2 < this.cx() ? -1 : 1)));
      }),
      (i.prototype.hurt = function (t, r, i) {
        if (this.dead || this.intro > 0 || this.iframe > 0) return !1;
        var a, o;
        return (
          (t = Math.max(1, Math.round(t))),
          (this.hp -= t),
          (this.flashT = 4),
          e.fx.num(
            this.cx() + (Math.random() - 0.5) * 44,
            this.y + 22 + Math.random() * 30,
            t,
            i && i.crit ? n.ylL : n.wht,
            !!(i && i.crit),
          ),
          e.audio.play(`hit`),
          this.hp <= 0
            ? (this.die(), !0)
            : ((a = this.hp / this.maxHp),
              (o = a > 0.66 ? 1 : a > 0.33 ? 2 : 3),
              o > this.phase &&
                ((this.phase = o),
                (this.stagger = 90),
                (this.iframe = 90),
                (this.act = null),
                (this.cd = 26),
                e.audio.play(`bossroar`),
                e.cam.kick(10),
                e.post.hit(0.4, this.phase === 3 ? n.rdL : n.ylL),
                e.fx.spark(this.cx(), this.cy(), 40, n.or, 4, 30),
                e.fx.smoke(this.cx(), this.cy(), 12),
                e.ui.flash &&
                  e.ui.flash(`PHASE ` + this.phase + ` // SENTINEL ENRAGED`)),
              !0)
        );
      }),
      (i.prototype.die = function () {
        this.dead ||
          ((this.dead = !0),
          (this.hp = 0),
          (this.dieT = 0),
          (this.act = null),
          e.audio.play(`bossroar`),
          e.cam.kick(12),
          (e.game.score += 5e3 * this.tier),
          e.game.kills++,
          e.game.player && e.game.player.kills++);
      }),
      (i.prototype.dying = function () {
        if ((this.dieT++, (this.y += 0.1), this.dieT % 7 == 0)) {
          var t = this.x + Math.random() * this.w,
            r = this.y + Math.random() * this.h;
          (e.fx.anim(t, r, e.art.explosion, 3, 1.4, !0),
            e.fx.spark(t, r, 10, n.or, 3, 20),
            e.audio.play(`boom`),
            e.cam.kick(3));
        }
        (this.dieT === 118 &&
          (e.fx.anim(this.cx(), this.cy(), e.art.explosion, 4, 5, !0),
          e.post.hit(0.9, n.wht),
          e.cam.kick(14),
          e.audio.play(`boom`),
          e.fx.spark(this.cx(), this.cy(), 60, n.ylL, 5, 40),
          e.world && e.world.openExit && e.world.openExit()),
          this.dieT === 152 && e.game.onBossDead && e.game.onBossDead());
      }),
      (i.prototype.draw = function (t, r, i) {
        var a = e.art.boss,
          o = a.f[this.frame % a.f.length],
          s = a.visor[Math.min(2, this.phase - 1)],
          c = Math.round(this.cx() - r),
          l = Math.round(this.y + this.h - i),
          u = this.face,
          d;
        if (!(this.dead && this.dieT > 128)) {
          for (
            this.dead && this.dieT % 6 > 3 && (t.globalAlpha = 0.6), d = 0;
            d < 2;
            d++
          ) {
            if (d === 1) {
              if (this.flashT <= 0) break;
              ((t.globalCompositeOperation = `lighter`),
                (t.globalAlpha = 0.75));
            }
            (t.save(),
              t.translate(c, l),
              u < 0 && t.scale(-1, 1),
              t.drawImage(o, -a.ox, -a.oy),
              t.drawImage(s, a.visorAt.x, a.visorAt.y),
              t.restore());
          }
          if (
            ((t.globalCompositeOperation = `source-over`),
            (t.globalAlpha = 1),
            this.charge)
          ) {
            var f = 5 + (this.at % 10) * 0.8;
            ((t.globalAlpha = 0.7),
              (t.fillStyle = n.cyL),
              t.beginPath(),
              t.arc(c + u * 40, Math.round(this.y + 44 - i), f, 0, Math.PI * 2),
              t.fill(),
              (t.globalAlpha = 1));
          }
          this.intro > 0 &&
            this.intro % 24 < 14 &&
            e.font.draw(t, `SKY SENTINEL`, c, Math.round(this.y - i) - 16, {
              s: 1,
              col: n.rdL,
              align: `center`,
              shadow: n.ink,
            });
        }
      }),
      (e.Boss = i),
      (e.boss = {
        spawn: function (t, n, r, a) {
          var o = new i(t, n, r);
          return (a != null && (o.floorY = a), (e.game.boss = o), o);
        },
      }));
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = 16,
      i = [
        {
          name: `NEON CITY`,
          short: `NEON CITY`,
          full: `AREA 1: NEON CITY`,
          theme: 0,
          music: `city`,
          tier: 1,
          stages: 3,
          sub: `RAIN, NEON, AND A CITY THAT WANTS YOU GONE`,
          pool: [`drone`, `runner`, `crawler`, `turret`, `sniper`, `flyer`],
        },
        {
          name: `UNDERGROUND REACTOR`,
          short: `REACTOR`,
          full: `AREA 2: UNDERGROUND REACTOR`,
          theme: 1,
          music: `reactor`,
          tier: 2,
          stages: 3,
          sub: `COOLANT, PLASMA, AND NO WAY BACK`,
          pool: [
            `crawler`,
            `drone`,
            `heavy`,
            `shieldbot`,
            `turret`,
            `mine`,
            `bomber`,
          ],
        },
        {
          name: `SKY TOWER`,
          short: `SKY TOWER`,
          full: `AREA 3: SKY TOWER`,
          theme: 2,
          music: `tower`,
          tier: 3,
          stages: 3,
          sub: `ONE LAST CLIMB TO THE RIFT`,
          pool: [
            `flyer`,
            `sniper`,
            `runner`,
            `heavy`,
            `bomber`,
            `shieldbot`,
            `mine`,
          ],
        },
      ],
      a = [`dmg`, `triple`, `shield`, `speed`];
    function o(e, t, n, a) {
      ((this.cols = e),
        (this.rows = t),
        (this.area = n),
        (this.stage = a),
        (this.theme = i[n].theme),
        (this.g = new Uint8Array(e * t)),
        (this.pw = e * r),
        (this.ph = t * r),
        (this.items = []),
        (this.deco = []),
        (this.spawns = []),
        (this.exit = null),
        (this.exitOpen = !1),
        (this.spawnX = 32),
        (this.spawnY = 0),
        (this.bossStage = !1),
        (this.t = 0),
        (this.bossAt = null),
        (this.floorY = this.ph));
    }
    ((o.prototype.at = function (e, t) {
      return e < 0 || e >= this.cols
        ? 1
        : t < 0 || t >= this.rows
          ? 0
          : this.g[t * this.cols + e];
    }),
      (o.prototype.set = function (e, t, n) {
        e < 0 ||
          e >= this.cols ||
          t < 0 ||
          t >= this.rows ||
          (this.g[t * this.cols + e] = n);
      }),
      (o.prototype.solid = function (e, t) {
        var n = this.at(e, t);
        return n === 1 || n === 2;
      }),
      (o.prototype.solidAt = function (e, t) {
        return this.solid(Math.floor(e / r), Math.floor(t / r));
      }),
      (o.prototype.platAt = function (e, t) {
        return this.at(Math.floor(e / r), Math.floor(t / r)) === 3;
      }),
      (o.prototype.hitsSolid = function (e, t, n, i) {
        for (
          var a = Math.floor(e / r),
            o = Math.floor((e + n - 0.01) / r),
            s = Math.floor(t / r),
            c = Math.floor((t + i - 0.01) / r),
            l,
            u = s;
          u <= c;
          u++
        )
          for (l = a; l <= o; l++) if (this.solid(l, u)) return !0;
        return !1;
      }),
      (o.prototype.platTop = function (e, t, n, i) {
        var a = t + i,
          o = Math.floor(a / r),
          s = o * r,
          c = Math.floor(e / r),
          l = Math.floor((e + n - 0.01) / r),
          u;
        if (t > s + 0.01) return null;
        for (u = c; u <= l; u++) if (this.at(u, o) === 3) return s;
        return null;
      }),
      (o.prototype.platUnder = function (e) {
        for (
          var t = Math.floor((e.y + e.h + 2) / r),
            n = Math.floor(e.x / r),
            i = Math.floor((e.x + e.w - 0.01) / r),
            a = n;
          a <= i;
          a++
        )
          if (this.at(a, t) === 3) return !0;
        return !1;
      }),
      (o.prototype.hazard = function (e, t, n, i) {
        var a = Math.floor(e / r),
          o = Math.floor((e + n - 0.01) / r),
          s = Math.floor(t / r),
          c = Math.floor((t + i - 0.01) / r),
          l,
          u,
          d,
          f = 0;
        for (u = s; u <= c; u++)
          for (l = a; l <= o; l++)
            ((d = this.at(l, u)), (d === 4 || d === 5) && (f = d));
        return f;
      }),
      (o.prototype.groundY = function (e, t) {
        for (var n = Math.max(0, t | 0); n < this.rows; n++)
          if (this.solid(e, n)) return n * r;
        return this.ph;
      }),
      (o.prototype.addItem = function (e, t, n, r, i, o) {
        var s = {
          kind: e,
          x: t,
          y: n,
          vx: r || 0,
          vy: i || 0,
          t: (Math.random() * 40) | 0,
          val: o || 0,
          taken: 0,
        };
        return (
          e === `pow` && (s.pk = a[(Math.random() * a.length) | 0]),
          this.items.push(s),
          s
        );
      }),
      (o.prototype.pick = function (t, r) {
        switch (((t.taken = 8), t.kind)) {
          case `coin`:
            (r.addCoin(1), e.fx.spark(t.x, t.y, 4, n.yl, 1.6, 12));
            break;
          case `orb`:
            (r.addXp(t.val || 8),
              e.fx.num(t.x, t.y - 4, `+` + (t.val || 8) + ` XP`, n.viL),
              e.fx.spark(t.x, t.y, 5, n.viL, 1.6, 14));
            break;
          case `health`:
            (r.heal(30),
              e.audio.play(`pickup`),
              e.fx.spark(t.x, t.y, 8, n.gn, 2, 16));
            break;
          case `energy`:
            (r.addEnergy(50),
              e.audio.play(`pickup`),
              e.fx.num(t.x, t.y - 4, `+ENERGY`, n.cyL),
              e.fx.spark(t.x, t.y, 8, n.cy, 2, 16));
            break;
          case `pow`:
            r.givePow(t.pk);
            break;
          case `crate`:
            this.openCrate(r, t);
        }
      }),
      (o.prototype.openCrate = function (t, r) {
        var i = [],
          a;
        for (a in t.owned) t.owned[a] || i.push(a);
        (e.fx.spark(r.x, r.y, 14, n.metalL, 2.4, 18),
          e.fx.smoke(r.x, r.y, 3),
          i.length
            ? t.giveWeapon(i[(Math.random() * i.length) | 0])
            : (t.addCoin(5), t.addEnergy(30), e.audio.play(`pickup`)));
      }),
      (o.prototype.updateItems = function (e) {
        var n,
          i,
          a,
          o = e.stats.magnet,
          s,
          c = e.x + e.w / 2,
          l = e.y + e.h / 2,
          u;
        for (n = this.items.length - 1; n >= 0; n--) {
          if (((i = this.items[n]), i.t++, i.taken)) {
            --i.taken <= 0 && this.items.splice(n, 1);
            continue;
          }
          if (
            ((a = t.dist(i.x, i.y, c, l)),
            !e.dead && a < o && (i.kind === `coin` || i.kind === `orb`)
              ? ((s = t.angTo(i.x, i.y, c, l)),
                (i.vx = t.clamp(i.vx + Math.cos(s) * 0.55, -5.5, 5.5)),
                (i.vy = t.clamp(i.vy + Math.sin(s) * 0.55, -5.5, 5.5)))
              : ((i.vy = Math.min(6, i.vy + 0.3)), (i.vx *= 0.95)),
            (i.x += i.vx),
            (i.y += i.vy),
            i.vy > 0 && this.solidAt(i.x, i.y + 5)
              ? ((i.y = Math.floor((i.y + 5) / r) * r - 5),
                (i.vy = 0),
                (i.vx *= 0.7))
              : i.vy > 0 &&
                (u = this.platTop(i.x, i.y + 5 - i.vy, 1, i.vy)) != null &&
                ((i.y = u - 5), (i.vy = 0), (i.vx *= 0.7)),
            i.vx && this.solidAt(i.x + t.sign(i.vx) * 5, i.y) && (i.vx *= -0.5),
            i.y > this.ph + 48)
          ) {
            this.items.splice(n, 1);
            continue;
          }
          !e.dead && a < 13 && this.pick(i, e);
        }
      }),
      (o.prototype.update = function (r) {
        var i, a;
        (this.t++,
          this.updateItems(r),
          r.dead ||
            ((i = this.hazard(r.x + 2, r.y + 5, r.w - 4, r.h - 6)),
            i &&
              r.iframe <= 0 &&
              (r.hurt(i === 4 ? 18 : 13, 0),
              (r.vy = -6.4),
              (r.vx = -r.face * 2.2),
              e.fx.spark(
                r.x + r.w / 2,
                r.y + r.h,
                10,
                i === 4 ? n.rd : n.gn,
                2.2,
                16,
              )),
            (a = this.exit),
            a &&
              this.exitOpen &&
              e.game.onExit &&
              t.rectsOverlap(r.x, r.y, r.w, r.h, a.x - 12, a.y - 38, 24, 40) &&
              e.game.onExit()),
          this.theme === 0
            ? e.fx.rain(e.cam.ox(), e.cam.oy(), 2)
            : this.t % 12 == 0 &&
              e.fx.float(
                e.cam.ox(),
                e.cam.oy(),
                1,
                this.theme === 1 ? n.gnD : n.cyD,
                1,
              ));
      }),
      (o.prototype.openExit = function () {
        this.exitOpen ||
          ((this.exitOpen = !0),
          e.audio.play(`rift`),
          e.post.hit(0.3, n.mgL),
          this.exit &&
            (e.fx.spark(this.exit.x, this.exit.y - 18, 34, n.mgL, 3.4, 34),
            e.fx.spark(this.exit.x, this.exit.y - 18, 18, n.cyL, 4.4, 30)),
          e.ui && e.ui.flash && e.ui.flash(`THE RIFT IS OPEN // ESCAPE`));
      }));
    var s = e.cfg.W,
      c = e.cfg.H;
    ((o.prototype.drawBg = function (r, i, a) {
      var o = e.art.bg[this.theme],
        l,
        u,
        d,
        f,
        p;
      for (
        r.fillStyle = n.night,
          r.fillRect(0, 0, s, c),
          r.globalAlpha = 0.82,
          l = 0;
        l < o.length;
        l++
      )
        for (
          u = o[l],
            d = -((((i * u.sx) % s) + s) % s),
            f = -t.clamp(Math.round(a * u.sy * 0.5), 0, 16),
            p = 0;
          p < 2;
          p++
        )
          r.drawImage(u.c, Math.round(d) + p * s, f);
      r.globalAlpha = 1;
    }),
      (o.prototype.draw = function (t, n, i) {
        for (
          var a = e.art.tiles[this.theme],
            o = this.g,
            l = this.cols,
            u = Math.max(0, (n / r) | 0),
            d = Math.min(l - 1, ((n + s) / r) | 0),
            f = Math.max(0, (i / r) | 0),
            p = Math.min(this.rows - 1, ((i + c) / r) | 0),
            m,
            h = f,
            g,
            _,
            v,
            y;
          h <= p;
          h++
        )
          for (y = h * l, v = h * r - i, m = u; m <= d; m++)
            if (((g = o[y + m]), g)) {
              if (((_ = m * r - n), g === 1))
                t.drawImage(a.mid[(m * 3 + h * 5) % a.mid.length], _, v);
              else if (g === 2) t.drawImage(a.top[m % a.top.length], _, v);
              else if (g === 3) {
                t.drawImage(a.plat, _, v);
                continue;
              } else if (g === 4) {
                t.drawImage(a.spike, _, v);
                continue;
              } else {
                t.drawImage(a.liquid[(this.t >> 4) % a.liquid.length], _, v);
                continue;
              }
              (this.solid(m - 1, h) || t.drawImage(a.edgeL, _, v),
                this.solid(m + 1, h) || t.drawImage(a.edgeR, _ + r - 2, v));
            }
      }),
      (o.prototype.drawDeco = function (e, t, n) {
        for (var r = 0, i, a; r < this.deco.length; r++)
          ((i = this.deco[r]),
            (a = Math.round(i.x - t)),
            !(a < -80 || a > s + 80) &&
              (e.drawImage(i.im, a, Math.round(i.y - n)),
              i.glow &&
                (this.t + r * 7) % 90 > 8 &&
                ((e.globalCompositeOperation = `lighter`),
                (e.globalAlpha = 0.22),
                e.drawImage(i.im, a, Math.round(i.y - n)),
                (e.globalCompositeOperation = `source-over`),
                (e.globalAlpha = 1))));
      }),
      (o.prototype.drawItems = function (t, n, r) {
        for (var i = e.art, a = 0, o, c, l, u; a < this.items.length; a++)
          ((o = this.items[a]),
            (l = Math.round(o.x - n)),
            !(l < -24 || l > s + 24) &&
              ((u = Math.round(o.y - r + Math.sin(o.t * 0.11) * 1.4)),
              (c =
                o.kind === `coin`
                  ? i.coin[(o.t >> 3) % i.coin.length]
                  : o.kind === `orb`
                    ? i.orb[(o.t >> 4) % i.orb.length]
                    : o.kind === `health`
                      ? i.health
                      : o.kind === `energy`
                        ? i.energy
                        : o.kind === `pow`
                          ? i.pow[o.pk]
                          : i.crate),
              o.taken && ((t.globalAlpha = o.taken / 8), (u -= 8 - o.taken)),
              (o.kind === `pow` ||
                o.kind === `health` ||
                o.kind === `energy`) &&
                ((t.globalCompositeOperation = `lighter`),
                (t.globalAlpha *= 0.35),
                t.drawImage(c, l - (c.width >> 1), u - (c.height >> 1) - 1),
                (t.globalCompositeOperation = `source-over`),
                (t.globalAlpha = o.taken ? o.taken / 8 : 1)),
              t.drawImage(c, l - (c.width >> 1), u - (c.height >> 1)),
              (t.globalAlpha = 1)));
      }),
      (o.prototype.drawExit = function (t, r, i) {
        var a = this.exit,
          o,
          c,
          l;
        a &&
          ((o = e.art.rift[(this.t >> 3) % e.art.rift.length]),
          (c = Math.round(a.x - r)),
          (l = Math.round(a.y - i)),
          !(c < -60 || c > s + 60) &&
            (this.exitOpen
              ? ((t.globalCompositeOperation = `lighter`),
                (t.globalAlpha = 0.4),
                t.drawImage(o, c - (o.width >> 1), l - o.height),
                (t.globalCompositeOperation = `source-over`),
                (t.globalAlpha = 1))
              : (t.globalAlpha = 0.22),
            t.drawImage(o, c - (o.width >> 1), l - o.height),
            (t.globalAlpha = 1),
            this.exitOpen &&
              this.t % 46 < 30 &&
              e.font.draw(t, `ESCAPE`, c, l - o.height - 12, {
                s: 1,
                col: n.mgL,
                align: `center`,
                shadow: n.ink,
              })));
      }));
    var l = [
        [`kana`, `hotel`, `bar`],
        [`pipe`, `screen`, `warn`],
        [`antenna`, `dish`, `holo`],
      ],
      u = [
        [`vend`, `cone`, `barrel`],
        [`tank`, `barrel`, `warn`],
        [`dish`, `barrel`, `holo`],
      ];
    function d(e, t, n) {
      var r;
      if (!(t < 0 || t >= e.cols))
        for (r = Math.max(0, n); r < e.rows; r++) e.set(t, r, r === n ? 2 : 1);
    }
    function f(e, t, n, r) {
      for (var i = 0; i < r; i++) e.at(t + i, n) === 0 && e.set(t + i, n, 3);
    }
    function p(e, t, n) {
      for (var r = 0; r < n; r++)
        (e.set(t + r, e.rows - 1, 5), e.set(t + r, e.rows - 2, 5));
    }
    function m(t, n, i, a, o) {
      var s = e.art.deco[t.theme],
        c,
        d;
      (a >= 4 &&
        n.chance(0.55) &&
        ((c = n.pick(u[t.theme])),
        (d = s[c]),
        d &&
          t.deco.push({
            im: d,
            x: (i + n.i(1, a - 2)) * r,
            y: o * r - d.height,
            glow: c === `holo` || c === `vend` || c === `warn`,
          })),
        n.chance(0.46) &&
          ((c = n.pick(l[t.theme])),
          (d = s[c]),
          d &&
            t.deco.push({
              im: d,
              x: (i + n.i(0, Math.max(0, a - 1))) * r,
              y: Math.max(4, o * r - d.height - n.i(40, 96)),
              glow: 1,
            })));
    }
    function h(e, t, n, i, a) {
      for (var o = t.i(2, 5), s = 0; s < o; s++)
        e.addItem(`coin`, (n + t.i(0, Math.max(0, i - 1))) * r + 8, a * r - 10);
    }
    function g(t, n, i, a, o, s, c, l) {
      var u, d, f, p;
      if (n.chance(l))
        for (d = n.chance(0.28) ? 2 : 1, u = 0; u < d; u++)
          ((f = n.pick(s)),
            (p = (i + n.i(1, Math.max(1, a - 1))) * r),
            t.spawns.push({
              kind: f,
              x: p,
              tier: c,
              y: e.enemies.DEF[f].air ? o * r - n.i(36, 78) : o * r,
            }));
    }
    function _(n, a, s) {
      for (
        var c = i[n],
          l = e.makeRng(s),
          u = 96 + a * 14 + n * 10,
          _ = 22,
          v = new o(u, _, n, a),
          y = e.levels.tier(n, a),
          b = 0.5 + n * 0.09 + a * 0.06,
          x = _ - 5,
          S = 8,
          C,
          w = 0,
          T,
          E,
          D,
          O,
          k;
        w < 8;
        w++
      )
        d(v, w, x);
      for (
        v.spawnX = 34, v.spawnY = x * r - 26, v.floorY = x * r;
        S < u - 12 && ((C = Math.min(l.i(5, 10), u - 12 - S)), !(C < 3));
      ) {
        for (w = 0; w < C; w++) d(v, S + w, x);
        if (
          (m(v, l, S, C, x),
          l.chance(0.55) && h(v, l, S, C, x),
          g(v, l, S, C, x, c.pool, y, b),
          l.chance(0.5) &&
            ((O = x - l.i(3, 4)),
            f(v, S + l.i(0, 2), O, l.i(3, 5)),
            l.chance(0.42)
              ? v.addItem(
                  l.chance(0.5) ? `health` : `energy`,
                  (S + 2) * r + 8,
                  O * r - 14,
                )
              : h(v, l, S, Math.min(C, 4), O)),
          (S += C),
          (E = l.f()),
          E < 0.42 && S < u - 18)
        )
          ((D = l.i(2, 4)),
            n === 1 && p(v, S, D),
            D >= 3 && l.chance(0.55) && f(v, S + 1, x - l.i(2, 3), D - 1),
            (S += D),
            (x = t.clamp(x + l.i(-2, 2), 7, _ - 3)));
        else if (E < 0.76) x = t.clamp(x + l.i(-2, 3), 7, _ - 3);
        else {
          for (k = l.i(2, 3), w = 0; w < k * 3; w++) d(v, S + w, x);
          for (T = 1; T <= k; T++) f(v, S + (T - 1) * 3, x - T * 3, 3);
          (v.addItem(`coin`, (S + k * 3 - 2) * r + 8, (x - k * 3) * r - 10),
            (x = t.clamp(x - k * 3, 7, _ - 3)),
            (S += k * 3));
        }
      }
      for (w = S; w < u; w++) d(v, w, x);
      return (
        m(v, l, u - 11, 9, x),
        v.addItem(`health`, (u - 10) * r, x * r - 14),
        (v.exit = { x: (u - 5) * r, y: x * r }),
        (v.exitOpen = !0),
        v
      );
    }
    function v(t, n, a) {
      var s = i[t],
        c = e.makeRng(a),
        p = 42,
        m = 20,
        h = new o(p, m, t, n),
        g = m - 4,
        _ = e.art.deco[h.theme],
        v,
        y,
        b;
      for (h.bossStage = !0, v = 0; v < p; v++) d(h, v, g);
      for (v = 0; v < 2; v++)
        for (y = 0; y < m; y++) (h.set(v, y, 1), h.set(p - 1 - v, y, 1));
      for (
        f(h, 6, g - 5, 5),
          f(h, p - 11, g - 5, 5),
          f(h, (p >> 1) - 3, g - 9, 6),
          h.spawnX = 6 * r,
          h.spawnY = g * r - 26,
          h.floorY = g * r,
          h.bossAt = {
            x: (p >> 1) * r,
            y: g * r - 96,
            tier: s.tier,
            floorY: g * r,
          },
          h.exit = { x: (p - 4) * r, y: g * r },
          h.exitOpen = !1,
          h.addItem(`health`, 5 * r, g * r - 14),
          h.addItem(`energy`, (p - 6) * r, g * r - 14),
          v = 0;
        v < 4;
        v++
      )
        ((b = _[c.pick(u[h.theme])]),
          b &&
            h.deco.push({
              im: b,
              x: (4 + v * 9) * r,
              y: g * r - b.height,
              glow: 1,
            }));
      return (
        (b = _[c.pick(l[h.theme])]),
        b && h.deco.push({ im: b, x: (p >> 1) * r - 8, y: 8, glow: 1 }),
        h
      );
    }
    e.levels = {
      AREAS: i,
      World: o,
      T: r,
      count: i.length,
      area: function (e) {
        return i[t.clamp(e | 0, 0, i.length - 1)];
      },
      stages: function (e) {
        return i[t.clamp(e | 0, 0, i.length - 1)].stages;
      },
      isBoss: function (e, n) {
        return n >= i[t.clamp(e | 0, 0, 2)].stages;
      },
      tier: function (e, t) {
        return 1 + e * 0.9 + (t - 1) * 0.35;
      },
      build: function (n, r, a) {
        ((n = t.clamp(n | 0, 0, i.length - 1)),
          (r = t.clamp(r | 0, 1, i[n].stages)),
          (a = (a || (Math.random() * 1e6) | 0) + n * 977 + r * 6151));
        var o = e.levels.isBoss(n, r) ? v(n, r, a) : _(n, r, a);
        return ((e.world = o), o);
      },
      populate: function (t, n) {
        var r, i;
        for (n.length = 0, r = 0; r < t.spawns.length; r++)
          ((i = t.spawns[r]), n.push(e.enemies.make(i.kind, i.x, i.y, i.tier)));
        return n;
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.pal,
      n = e.util,
      r = e.font,
      i = e.cfg.W,
      a = e.cfg.H;
    function o(e, t, n, r, i, a) {
      ((e.fillStyle = a), e.fillRect(t | 0, n | 0, r | 0, i | 0));
    }
    function s(e, t, n, r, i, a) {
      ((e.fillStyle = a),
        e.fillRect(t | 0, n | 0, r | 0, 1),
        e.fillRect(t | 0, (n + i - 1) | 0, r | 0, 1),
        e.fillRect(t | 0, n | 0, 1, i | 0),
        e.fillRect((t + r - 1) | 0, n | 0, 1, i | 0));
    }
    function c(e, t, n, r, i, a) {
      ((e.fillStyle = a),
        e.fillRect(t + 1, n + 1, 3, 1),
        e.fillRect(t + 1, n + 1, 1, 3),
        e.fillRect(t + r - 4, n + 1, 3, 1),
        e.fillRect(t + r - 2, n + 1, 1, 3),
        e.fillRect(t + 1, n + i - 2, 3, 1),
        e.fillRect(t + 1, n + i - 4, 1, 3),
        e.fillRect(t + r - 4, n + i - 2, 3, 1),
        e.fillRect(t + r - 2, n + i - 4, 1, 3));
    }
    function l(e, n, r, i, a, l) {
      l ||= {};
      var u = l.col || t.cy;
      ((e.globalAlpha = l.alpha == null ? 0.88 : l.alpha),
        o(e, n, r, i, a, l.fill || `#0b0620`),
        (e.globalAlpha = 1),
        l.glow &&
          ((e.globalAlpha = 0.25),
          s(e, n - 2, r - 2, i + 4, a + 4, u),
          (e.globalAlpha = 1)),
        s(e, n, r, i, a, u),
        c(e, n, r, i, a, l.tick || u));
    }
    function u(e, r, i, a, c, l, u, d, f) {
      f ||= {};
      var p;
      ((l = n.clamp(l, 0, 1)),
        o(e, r, i, a, c, f.bg || `#180d30`),
        s(e, r - 1, i - 1, a + 2, c + 2, f.edge || t.gry3),
        (p = Math.round(a * l)),
        !(p <= 0) &&
          (o(e, r, i, p, c, d || u),
          c > 2 && o(e, r, i + 1, p, c - 2, u),
          (e.globalAlpha = 0.4),
          o(e, r, i, p, 1, t.wht),
          (e.globalAlpha = 1)));
    }
    function d(e, t, n) {
      for (
        var i = [], a = ``, o = String(e).split(` `), s = 0, c;
        s < o.length;
        s++
      )
        ((c = a ? a + ` ` + o[s] : o[s]),
          r.width(c, n, n) > t && a ? (i.push(a), (a = o[s])) : (a = c));
      return (a && i.push(a), i);
    }
    function f(e, t, n, i, a, o) {
      for (var s = d(t, a, o.s || 1), c = 0; c < s.length; c++)
        r.draw(e, s[c], n, i + c * ((o.s || 1) * 8), o);
      return s.length * ((o.s || 1) * 8);
    }
    function p(n, i, a, o, c, u, d, f) {
      f ||= {};
      var p = r.readable(),
        m = f.s || (p ? 2 : 1),
        h = p ? null : f.icon,
        g = o + (u >> 1) - Math.floor((r.H * m) / 2);
      return (
        l(n, a, o, c, u, {
          col: d ? t.cy : t.gry3,
          fill: d ? `#1c1044` : `#090516`,
          alpha: d ? 0.95 : 0.72,
        }),
        d &&
          ((n.globalAlpha = 0.35 + Math.sin(e.engine.frames * 0.15) * 0.22),
          s(n, a - 2, o - 2, c + 4, u + 4, t.mg),
          (n.globalAlpha = 1),
          r.draw(n, `>`, a + 5, o + (u >> 1) - 3, { s: 1, col: t.mgL }),
          r.draw(n, `<`, a + c - 9, o + (u >> 1) - 3, { s: 1, col: t.mgL })),
        h && n.drawImage(h, a + 12, o + (u >> 1) - 4),
        r.draw(n, i, a + (c >> 1) + (h ? 6 : 0), g, {
          s: m,
          col: f.col || (d ? t.cyL : t.gry),
          align: `center`,
          shadow: t.ink,
        }),
        f.note &&
          r.draw(n, f.note, a + c - 8, o + (u >> 1) - 3, {
            s: 1,
            col: t.gry2,
            align: `right`,
          }),
        { x: a, y: o, w: c, h: u }
      );
    }
    function m(n, i, a, o, c, u) {
      var d = u.col || t.vi,
        p = u.icon;
      return (
        l(n, i, a, o, c, {
          col: u.sel ? t.ylL : d,
          fill: u.sel ? `#241640` : `#0c0722`,
          alpha: 0.95,
          glow: !!u.sel,
        }),
        u.sel &&
          ((n.globalAlpha = 0.3 + Math.sin(e.engine.frames * 0.18) * 0.2),
          s(n, i - 3, a - 3, o + 6, c + 6, t.yl),
          (n.globalAlpha = 1)),
        p &&
          ((n.globalCompositeOperation = `lighter`),
          (n.globalAlpha = 0.4),
          n.drawImage(p, i + (o >> 1) - (p.width >> 1), a + 9),
          (n.globalCompositeOperation = `source-over`),
          (n.globalAlpha = 1),
          n.drawImage(p, i + (o >> 1) - (p.width >> 1), a + 10)),
        r.draw(n, u.title, i + (o >> 1), a + 32, {
          s: 1,
          col: u.sel ? t.ylL : t.wht,
          align: `center`,
          shadow: t.ink,
        }),
        f(n, u.desc, i + (o >> 1), a + 46, o - 10, {
          s: 1,
          col: u.sel ? t.wht : t.gry,
          align: `center`,
        }),
        u.tag &&
          r.draw(n, u.tag, i + (o >> 1), a + c - 12, {
            s: 1,
            col: d,
            align: `center`,
          }),
        { x: i, y: a, w: o, h: c }
      );
    }
    function h(n, i, a, o) {
      var s = `NEON`,
        c = `RIFT`,
        l = r.width(s, o, o),
        u = r.width(c, o, o),
        d = 6 * o,
        f = l + d + u,
        p = Math.round(i - f / 2),
        m = 0.55 + Math.sin(e.engine.frames * 0.06) * 0.2;
      return (
        (n.globalCompositeOperation = `lighter`),
        (n.globalAlpha = m),
        r.draw(n, s, p, a + 1, { s: o, col: t.cyD }),
        r.draw(n, c, p + l + d, a + 1, { s: o, col: t.mgD }),
        (n.globalCompositeOperation = `source-over`),
        (n.globalAlpha = 1),
        r.draw(n, s, p, a, { s: o, col: t.cyL, shadow: t.cyX, soy: o, sox: o }),
        r.draw(n, c, p + l + d, a, {
          s: o,
          col: t.mgL,
          shadow: t.mgX,
          soy: o,
          sox: o,
        }),
        f
      );
    }
    var g = [],
      _ = [],
      v = null,
      y = { hp: 1, xp: 0, boss: 1 };
    function b(e, o, s) {
      var c = 226,
        u = 48,
        d = (i - c) >> 1,
        f = a - 74 - s * (u + 4),
        p = o.t < 12 ? o.t / 12 : o.life - o.t < 14 ? (o.life - o.t) / 14 : 1;
      ((p = n.clamp(p, 0, 1)),
        (e.globalAlpha = p),
        (f += Math.round((1 - p) * 12)),
        l(e, d, f, c, u, {
          col: t.mg,
          fill: `#12071f`,
          alpha: 0.9 * p,
          glow: 1,
        }),
        o.icon &&
          (e.drawImage(o.icon, d + 9, f + (u >> 1) - (o.icon.height >> 1)),
          (e.globalCompositeOperation = `lighter`),
          (e.globalAlpha = p * 0.4),
          e.drawImage(o.icon, d + 9, f + (u >> 1) - (o.icon.height >> 1) - 1),
          (e.globalCompositeOperation = `source-over`),
          (e.globalAlpha = p)),
        r.draw(e, o.title, d + 34, f + 8, { s: 1, col: t.mgL, shadow: t.ink }),
        r.draw(e, o.name, d + 34, f + 20, { s: 1, col: t.wht, shadow: t.ink }),
        o.desc &&
          r.draw(e, o.desc, d + 34, f + 32, {
            s: 1,
            col: t.gry,
            shadow: t.ink,
          }),
        (e.globalAlpha = 1));
    }
    function x(e, a, o) {
      var s = a.t < 8 ? a.t / 8 : (a.life - a.t) / (a.life - 8),
        c = 84 + o * 22 - Math.round((1 - s) * 6);
      ((s = n.clamp(s, 0, 1)),
        (e.globalAlpha = s),
        r.draw(e, a.txt, i >> 1, c, {
          s: 2,
          col: a.col,
          align: `center`,
          shadow: t.ink,
          sox: 2,
          soy: 2,
        }),
        (e.globalAlpha = s * 0.35),
        (e.globalCompositeOperation = `lighter`),
        r.draw(e, a.txt, i >> 1, c - 1, { s: 2, col: a.col, align: `center` }),
        (e.globalCompositeOperation = `source-over`),
        (e.globalAlpha = 1));
    }
    function S(e, a) {
      var s = a.t < 16 ? a.t / 16 : a.life - a.t < 26 ? (a.life - a.t) / 26 : 1,
        c = 320,
        l = 46,
        u = (i - c) >> 1,
        d = 58;
      ((s = n.clamp(s, 0, 1)),
        (e.globalAlpha = s),
        o(e, 0, d - 4, i, l + 8, `rgba(8,4,15,0.55)`),
        (e.fillStyle = t.cy),
        (e.globalAlpha = s * 0.8),
        e.fillRect(u - 30, d - 4, c + 60, 1),
        e.fillRect(u - 30, d + l + 3, c + 60, 1),
        (e.globalAlpha = s),
        r.draw(e, a.full, i >> 1, d + 8, {
          s: 2,
          col: t.cyL,
          align: `center`,
          shadow: t.cyX,
          sox: 2,
          soy: 2,
        }),
        a.sub &&
          r.draw(e, a.sub, i >> 1, d + 30, {
            s: 1,
            col: t.mgL,
            align: `center`,
            shadow: t.ink,
          }),
        (e.globalAlpha = 1));
    }
    function C(n, r) {
      for (
        var a = e.art,
          o = [
            [`dmg`, r.pow.dmg],
            [`triple`, r.pow.triple],
            [`speed`, r.pow.speed],
          ],
          s = 0,
          c = 0,
          l,
          d;
        c < o.length;
        c++
      )
        o[c][1] <= 0 ||
          ((l = i - 24),
          (d = 46 + s * 22),
          n.drawImage(a.pow[o[c][0]], l, d),
          u(n, l + 1, d + 17, 14, 2, o[c][1] / 600, t.ylL, t.ylD),
          s++);
      r.shield > 0 &&
        ((l = i - 24),
        (d = 46 + s * 22),
        n.drawImage(a.pow.shield, l, d),
        u(n, l + 1, d + 17, 14, 2, Math.min(1, r.shield / 50), t.cyL, t.cyD));
    }
    function w(e, i, a) {
      var s = 80,
        c = 8,
        u = n.clamp(i.comboT / 48, 0, 1);
      (l(e, c, a, s, 15, { col: t.ylD, fill: `#170e04`, alpha: 0.8 }),
        r.draw(e, `COMBO x` + i.comboHits, c + 5, a + 3, {
          s: 1,
          col: i.comboHits >= 4 ? t.ylL : t.yl,
          shadow: t.ink,
        }),
        o(e, c + 1, a + 11, Math.round((s - 2) * u), 1, t.ylL));
    }
    function T(e, a, c, l) {
      var u = (i - l) >> 1,
        d = Math.max(0, a.hp / a.maxHp),
        f;
      ((y.boss = n.lerp(y.boss, d, 0.16)),
        r.draw(e, `SKY SENTINEL`, i >> 1, c - 12, {
          s: 1,
          col: t.rdL,
          align: `center`,
          shadow: t.ink,
        }),
        o(e, u, c, l, 8, `#1c0a16`),
        s(e, u - 1, c - 1, l + 2, 10, t.rdD),
        (f = Math.round(l * y.boss)),
        f > 0 &&
          ((e.globalAlpha = 0.5), o(e, u, c, f, 8, t.rdL), (e.globalAlpha = 1)),
        (f = Math.round(l * d)),
        f > 0 && (o(e, u, c, f, 8, t.rdD), o(e, u, c + 1, f, 6, t.rd)),
        (e.fillStyle = t.ink),
        e.fillRect(u + Math.round(l * 0.34), c, 1, 8),
        e.fillRect(u + Math.round(l * 0.67), c, 1, 8),
        r.draw(e, `PHASE ` + a.phase, u + l + 6, c + 1, {
          s: 1,
          col: t.ylL,
          shadow: t.ink,
        }));
    }
    function E(s, c, d) {
      var f = e.art,
        p = c.stats,
        m = c.weapon(),
        h = f.wpn[m.id],
        g = n.clamp(c.hp / p.maxHp, 0, 1),
        _,
        v = e.levels.area(d.area),
        b,
        x = !!(e.touch && e.touch.on),
        S = x ? 40 : a - 32;
      ((y.hp = y.hp < g ? g : n.lerp(y.hp, g, 0.14)),
        s.drawImage(f.icon.hp, 8, 10),
        u(s, 18, 9, 104, 8, g, t.rd, t.rdD),
        y.hp > g &&
          ((_ = Math.round(104 * (y.hp - g))),
          (s.globalAlpha = 0.5),
          o(s, 18 + Math.round(104 * g), 9, _, 8, t.rdL),
          (s.globalAlpha = 1)),
        r.draw(s, Math.ceil(c.hp) + `/` + Math.round(p.maxHp), 119, 10, {
          s: 1,
          col: t.wht,
          align: `right`,
          shadow: t.ink,
        }),
        c.shield > 0 &&
          u(
            s,
            18,
            4,
            104,
            2,
            Math.min(1, c.shield / Math.max(50, p.maxShield)),
            t.cyL,
            t.cyD,
          ),
        s.drawImage(f.icon.bolt, 8, 21),
        u(s, 18, 21, 76, 6, c.energy / c.maxEnergy, t.cy, t.cyD),
        m.energy &&
          r.draw(s, m.energy + `E`, 98, 22, {
            s: 1,
            col: c.energy >= m.energy ? t.cyL : t.rd,
            shadow: t.ink,
          }),
        u(s, 18, 31, 104, 3, c.xp / c.xpNeed, t.vi, t.viD),
        r.draw(s, `LV ` + c.level, 126, 29, {
          s: 1,
          col: t.ylL,
          shadow: t.ink,
        }),
        r.draw(s, v.full, i >> 1, 9, {
          s: 1,
          col: t.cyL,
          align: `center`,
          shadow: t.cyX,
        }),
        r.draw(
          s,
          d.world && d.world.bossStage
            ? `BOSS`
            : `STAGE ` + d.stage + `/` + v.stages,
          i >> 1,
          19,
          { s: 1, col: t.gry, align: `center`, shadow: t.ink },
        ),
        s.drawImage(f.icon.coin, i - 15, 9),
        r.draw(s, n.comma(c.coins), i - 19, 10, {
          s: 1,
          col: t.ylL,
          align: `right`,
          shadow: t.ink,
        }),
        r.draw(s, n.comma(d.score), i - 8, 21, {
          s: 1,
          col: t.wht,
          align: `right`,
          shadow: t.ink,
        }),
        r.draw(s, n.fmtTime(d.time || 0), i - 8, 31, {
          s: 1,
          col: t.gry,
          align: `right`,
          shadow: t.ink,
        }),
        l(s, 8, S, 118, 24, { col: t.gry3, fill: `#0a0518`, alpha: 0.7 }),
        s.drawImage(h, 12, S + 3),
        (b = c.weapons().length),
        r.draw(s, m.name, 12 + h.width + 4, S + 4, {
          s: 1,
          col: t.cyL,
          shadow: t.ink,
        }),
        r.draw(
          s,
          c.wi + 1 + `/` + b + (b > 1 ? `  [Q]` : ``),
          12 + h.width + 4,
          S + 14,
          { s: 1, col: t.gry2, shadow: t.ink },
        ),
        C(s, c),
        c.comboHits >= 2 && c.comboT > 0 && w(s, c, x ? S + 26 : a - 50),
        d.boss &&
          !d.boss.dead &&
          d.boss.intro <= 0 &&
          T(s, d.boss, x ? 44 : a - 24, x ? 208 : 264),
        e.save.settings.fps &&
          r.draw(s, e.engine.fps + ` FPS`, x ? 132 : i - 8, x ? 44 : a - 12, {
            s: 1,
            col: t.gn,
            align: x ? `left` : `right`,
            shadow: t.ink,
          }));
    }
    e.ui = {
      rect: o,
      border: s,
      panel: l,
      bar: u,
      button: p,
      card: m,
      logo: h,
      wrap: f,
      words: d,
      hud: E,
      ticks: c,
      text: function (e, t, n, i, a) {
        return r.draw(e, t, n, i, a || {});
      },
      dim: function (e, n, r) {
        ((e.globalAlpha = n),
          o(e, 0, 0, i, a, r || t.ink),
          (e.globalAlpha = 1));
      },
      scrim: function (e, n) {
        ((e.globalAlpha = n ?? 0.72),
          o(e, 0, 0, i, a, `#07030f`),
          (e.globalAlpha = 0.06));
        for (var r = 0; r < a; r += 4) o(e, 0, r, i, 1, t.cy);
        e.globalAlpha = 1;
      },
      toast: function (e, t, n, r) {
        (g.push({ icon: e, title: t, name: n, desc: r, t: 0, life: 186 }),
          g.length > 3 && g.shift());
      },
      flash: function (e, n) {
        (_.push({ txt: e, col: n || t.mgL, t: 0, life: 82 }),
          _.length > 2 && _.shift());
      },
      banner: function (e, t, n) {
        v = { full: e, sub: t || ``, t: 0, life: n || 190 };
      },
      clear: function () {
        ((g.length = 0), (_.length = 0), (v = null), (y.hp = 1), (y.boss = 1));
      },
      busy: function () {
        return !!v || _.length > 0;
      },
      update: function () {
        for (var e = g.length - 1; e >= 0; e--)
          ++g[e].t >= g[e].life && g.splice(e, 1);
        for (e = _.length - 1; e >= 0; e--)
          ++_[e].t >= _[e].life && _.splice(e, 1);
        v && ++v.t >= v.life && (v = null);
      },
      drawOverlays: function (e) {
        for (var t = 0; t < g.length; t++) b(e, g[t], t);
        for (t = 0; t < _.length; t++) x(e, _[t], t);
        v && S(e, v);
      },
    };
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.pal,
      n = e.font;
    (e.cfg.W, e.cfg.H);
    var r = 3,
      i = [
        {
          id: `l`,
          code: `ArrowLeft`,
          x: 8,
          y: 214,
          w: 48,
          h: 48,
          gl: `←`,
          col: `cy`,
          combat: 1,
        },
        {
          id: `r`,
          code: `ArrowRight`,
          x: 60,
          y: 214,
          w: 48,
          h: 48,
          gl: `→`,
          col: `cy`,
          combat: 1,
        },
        {
          id: `d`,
          code: `ArrowDown`,
          x: 34,
          y: 162,
          w: 48,
          h: 48,
          gl: `→`,
          col: `vi`,
          combat: 1,
        },
        {
          id: `j`,
          code: `KeyJ`,
          x: 360,
          y: 214,
          w: 48,
          h: 48,
          tx: `ATK`,
          col: `mg`,
          combat: 1,
        },
        {
          id: `u`,
          code: `ArrowUp`,
          x: 412,
          y: 214,
          w: 48,
          h: 48,
          tx: `JMP`,
          col: `cy`,
          combat: 1,
        },
        {
          id: `k`,
          code: `KeyK`,
          x: 360,
          y: 162,
          w: 48,
          h: 48,
          tx: `GUN`,
          col: `yl`,
          combat: 1,
        },
        {
          id: `s`,
          code: `KeyL`,
          x: 412,
          y: 162,
          w: 48,
          h: 48,
          tx: `SPC`,
          col: `vi`,
          combat: 1,
        },
        {
          id: `q`,
          code: `KeyQ`,
          x: 330,
          y: 5,
          w: 24,
          h: 24,
          tx: `Q`,
          col: `gry`,
          sm: 1,
          combat: 1,
        },
        {
          id: `p`,
          code: `Escape`,
          x: 360,
          y: 5,
          w: 24,
          h: 24,
          tx: `||`,
          col: `gry`,
          sm: 1,
        },
        {
          id: `f`,
          code: null,
          x: 390,
          y: 5,
          w: 24,
          h: 24,
          tx: `[]`,
          col: `gry`,
          sm: 1,
          tap: 1,
        },
      ],
      a = [];
    function o() {
      var t = e.input,
        n = e.save && e.save.data ? e.save.settings : null;
      return !!(
        n &&
        n.touch &&
        (t.touch || t.coarse) &&
        e.game &&
        e.game.state !== `boot`
      );
    }
    function s(t) {
      return !t.combat || (e.game && e.game.state === `play`);
    }
    function c(e, t) {
      for (var n = 0, a; n < i.length; n++)
        if (
          ((a = i[n]),
          s(a) &&
            e >= a.x - r &&
            e <= a.x + a.w + r &&
            t >= a.y - r &&
            t <= a.y + a.h + r)
        )
          return a;
      return null;
    }
    function l() {
      var e = document,
        t = e.documentElement,
        n,
        r;
      try {
        if (e.fullscreenElement || e.webkitFullscreenElement)
          ((r = e.exitFullscreen || e.webkitExitFullscreen), r && r.call(e));
        else if (
          ((n = t.requestFullscreen || t.webkitRequestFullscreen),
          n && n.call(t),
          screen.orientation && screen.orientation.lock)
        ) {
          var i = screen.orientation.lock(`landscape`);
          i && i.catch && i.catch(function () {});
        }
      } catch {}
    }
    function u(t, n) {
      !!t.on !== n &&
        ((t.on = n),
        n
          ? ((t.f0 = e.engine.frames),
            t.code && e.input.set(t.code, !0),
            t.tap && l(),
            t.sm && e.audio && e.audio.play(`ui`))
          : t.code &&
            (e.engine.frames - t.f0 < 1
              ? a.indexOf(t) < 0 && a.push(t)
              : e.input.set(t.code, !1)));
    }
    var d = (e.touch = {
      on: !1,
      pads: i,
      fullscreen: l,
      active: o,
      init: function () {
        d.on = o();
      },
      feed: function (t, n, r) {
        var a,
          s = {},
          l = null,
          f;
        if (((d.on = o()), !d.on)) n.length && (l = n[0]);
        else {
          for (a = 0; a < t.length; a++)
            ((f = c(t[a].x, t[a].y)), f && (s[f.id] = 1));
          for (a = 0; a < n.length; a++) c(n[a].x, n[a].y) || (l = n[a]);
          for (a = 0; a < i.length; a++) u(i[a], !!s[i[a].id]);
        }
        if (l) {
          var p = e.input.mouse;
          ((p.x = l.x),
            (p.y = l.y),
            (p.clicked = !0),
            (p.moved = !0),
            (e.input.anyHit = !0));
        }
      },
      poll: function () {
        var t, n;
        for (d.on = o(), t = 0; t < i.length; t++)
          ((n = i[t]), n.on && (!d.on || !s(n)) && u(n, !1));
        for (t = a.length - 1; t >= 0; t--)
          ((n = a[t]),
            !(e.engine.frames - n.f0 < 2) &&
              (!n.on && n.code && e.input.set(n.code, !1), a.splice(t, 1)));
      },
      draw: function (r) {
        var a,
          c,
          l = e.ui,
          u,
          f;
        if (((d.on = o()), d.on && l))
          for (a = 0; a < i.length; a++)
            ((c = i[a]),
              s(c) &&
                ((u = t[c.col] || t.cy),
                (f = !!c.on),
                (r.globalAlpha = f ? 0.92 : 0.55),
                l.rect(r, c.x, c.y, c.w, c.h, f ? `#2a1560` : `#080417`),
                (r.globalAlpha = f ? 1 : 0.72),
                l.border(r, c.x, c.y, c.w, c.h, u),
                l.ticks(r, c.x, c.y, c.w, c.h, u),
                (r.globalAlpha = 1),
                c.gl
                  ? n.draw(r, c.gl, c.x + (c.w >> 1), c.y + (c.h >> 1) - 10, {
                      s: 3,
                      col: f ? t.wht : u,
                      align: `center`,
                      shadow: t.ink,
                      sox: 2,
                      soy: 2,
                    })
                  : n.draw(
                      r,
                      c.tx,
                      c.x + (c.w >> 1),
                      c.y + (c.h >> 1) - (c.sm ? 3 : 7),
                      {
                        s: c.sm ? 1 : 2,
                        col: f ? t.wht : u,
                        align: `center`,
                        shadow: t.ink,
                      },
                    )));
      },
    });
  })(window.NR));
var e = `modulepreload`,
  t = function (e, t) {
    return new URL(e, t).href;
  },
  n = {},
  r = function (r, i, a) {
    let o = Promise.resolve();
    if (i && i.length > 0) {
      let r = document.getElementsByTagName(`link`),
        s = document.querySelector(`meta[property=csp-nonce]`),
        c = s?.nonce || s?.getAttribute(`nonce`);
      function l(e) {
        return Promise.all(
          e.map((e) =>
            Promise.resolve(e).then(
              (e) => ({ status: `fulfilled`, value: e }),
              (e) => ({ status: `rejected`, reason: e }),
            ),
          ),
        );
      }
      function u(e) {
        return import.meta.resolve
          ? import.meta.resolve(e)
          : new URL(e, import.meta.url).href;
      }
      o = l(
        i
          .map((i) => {
            if (((i = t(i, a)), (i = u(i)), i in n)) return;
            n[i] = !0;
            let o = i.endsWith(`.css`);
            for (let e = r.length - 1; e >= 0; e--) {
              let t = r[e];
              if (t.href === i && (!o || t.rel === `stylesheet`)) return;
            }
            let s = document.createElement(`link`);
            if (
              ((s.rel = o ? `stylesheet` : e),
              o || (s.as = `script`),
              (s.crossOrigin = ``),
              (s.href = i),
              c && s.setAttribute(`nonce`, c),
              document.head.appendChild(s),
              o)
            )
              return new Promise((e, t) => {
                (s.addEventListener(`load`, e),
                  s.addEventListener(`error`, () =>
                    t(Error(`Unable to preload CSS for ${i}`)),
                  ));
              });
          })
          .filter((e) => e !== void 0),
      );
    }
    function s(e) {
      let t = new Event(`vite:preloadError`, { cancelable: !0 });
      if (((t.payload = e), window.dispatchEvent(t), !t.defaultPrevented))
        throw e;
    }
    return o.then((e) => {
      for (let t of e || []) t.status === `rejected` && s(t.reason);
      return r().catch(s);
    });
  },
  i = 1e5;
async function a(e) {
  return (
    await r(() => import(`./dist-BVHvDm7Y.js`), [], import.meta.url)
  ).init(e);
}
function o(e, t, n) {
  var r = Error(t || e);
  return ((r.code = e), n && (r.cause = n), r);
}
function s(e, t) {
  var n = e && e.error ? e.error : e,
    r = String((n && (n.type || n.name || n.code)) || ``),
    i = String((n && n.message) || t || `Nimiq request failed`);
  return o(
    /cancel|deni|reject|declin|permission/i.test(r + ` ` + i)
      ? `CANCELLED`
      : `PROVIDER_ERROR`,
    i,
    e,
  );
}
function c(e) {
  return !!(e && typeof e == `object` && e.error);
}
function l(e) {
  return new TextEncoder().encode(e).length;
}
function u(e) {
  e ||= {};
  var t = e.init || a,
    n = null,
    r = null,
    u = 0,
    d = !1,
    f = { status: `idle`, accounts: [], error: ``, busy: `` };
  function p() {
    return {
      status: f.status,
      accounts: f.accounts.slice(),
      error: f.error,
      busy: f.busy,
      available: f.status === `ready`,
    };
  }
  async function m() {
    var e;
    if (!n) throw o(`UNAVAILABLE`, `Nimiq Pay is unavailable`);
    try {
      e = await n.listAccounts();
    } catch (e) {
      throw s(e, `Could not read wallet accounts`);
    }
    if (c(e)) throw s(e, `Could not read wallet accounts`);
    if (!Array.isArray(e))
      throw o(`PROVIDER_ERROR`, `Wallet returned invalid accounts`);
    return (
      (f.accounts = e.filter(function (e) {
        return typeof e == `string` && e.length > 0;
      })),
      (f.status = f.accounts.length ? `ready` : `empty`),
      (f.error = f.accounts.length ? `` : `No Nimiq account is available`),
      p()
    );
  }
  function h() {
    return n
      ? Promise.resolve(p())
      : r ||
          ((f.status = `connecting`),
          (f.error = ``),
          (r = Promise.resolve()
            .then(function () {
              return t({ timeout: e.timeout || 1e4 });
            })
            .then(function (e) {
              if (
                !e ||
                typeof e.listAccounts != `function` ||
                typeof e.sendBasicTransactionWithData != `function`
              )
                throw o(`PROVIDER_ERROR`, `Nimiq provider is invalid`);
              return ((n = e), m());
            })
            .catch(function (e) {
              return (
                (n = null),
                (f.accounts = []),
                (f.status = `unavailable`),
                (f.error = s(e, `Open this game in Nimiq Pay`).message),
                p()
              );
            })
            .finally(function () {
              r = null;
            })),
          r);
  }
  async function g(e) {
    var t, r;
    if (d) throw o(`BUSY`, `A wallet request is already open`);
    if (!e || typeof e.recipient != `string` || !e.recipient.trim())
      throw o(`INVALID_REQUEST`, `Payment recipient is missing`);
    if (typeof e.data != `string` || !e.data || l(e.data) > 64)
      throw o(`INVALID_REQUEST`, `Payment data must contain 1 to 64 bytes`);
    if ((n || (await h()), !n || f.status !== `ready`))
      throw o(`UNAVAILABLE`, f.error || `Nimiq Pay is unavailable`);
    ((t = u), (d = !0), (f.busy = `payment`), (f.error = ``));
    try {
      try {
        r = await n.sendBasicTransactionWithData({
          recipient: e.recipient.trim(),
          value: i,
          data: e.data,
        });
      } catch (e) {
        throw s(e, `Payment request failed`);
      }
      if (c(r)) throw s(r, `Payment request failed`);
      if (t !== u) throw o(`STALE`, `Payment result is no longer active`);
      if (typeof r != `string` || !r)
        throw o(
          `PROVIDER_ERROR`,
          `Wallet returned an invalid transaction hash`,
        );
      return { hash: r, account: f.accounts[0] || `` };
    } finally {
      ((d = !1), t === u && (f.busy = ``));
    }
  }
  function _() {
    ((u += 1), (f.busy = ``));
  }
  return {
    initialize: h,
    refreshAccounts: m,
    pay: g,
    invalidate: _,
    status: p,
    price: i,
  };
}
(typeof window < `u` &&
  ((window.NR = window.NR || {}),
  (window.NR.nimiq = u()),
  window.NR.nimiq.initialize()),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.pal,
      n = e.util,
      r = e.font,
      i = e.cfg.W,
      a = e.cfg.H,
      o = e.ui;
    function s(e, t) {
      return (
        t && e.x >= t.x && e.x <= t.x + t.w && e.y >= t.y && e.y <= t.y + t.h
      );
    }
    function c(e) {
      ((this.n = e), (this.i = 0), (this.rects = []));
    }
    c.prototype.act = function (t) {
      var n = e.input,
        r = n.mouse,
        i,
        a = 0,
        o = t ? `right` : `down`,
        c = t ? `left` : `up`;
      if (
        (n.hit(o) && ((this.i = (this.i + 1) % this.n), (a = 1)),
        n.hit(c) && ((this.i = (this.i + this.n - 1) % this.n), (a = 1)),
        a && e.audio.play(`ui`),
        r.moved)
      )
        for (i = 0; i < this.rects.length; i++)
          s(r, this.rects[i]) &&
            this.i !== i &&
            ((this.i = i), e.audio.play(`ui`));
      if (r.clicked) {
        for (i = 0; i < this.rects.length; i++)
          if (s(r, this.rects[i]))
            return ((this.i = i), e.audio.play(`ui`), `ok`);
      }
      return n.hit(`confirm`) ? `ok` : n.hit(`cancel`) ? `back` : null;
    };
    function l(e, n, a) {
      (r.draw(e, n, i >> 1, 16, {
        s: 2,
        col: t.cyL,
        align: `center`,
        shadow: t.cyX,
        sox: 2,
        soy: 2,
      }),
        (e.globalAlpha = 0.7),
        o.rect(e, 60, 34, i - 120, 1, t.mgD),
        (e.globalAlpha = 1),
        a &&
          r.draw(e, a, i >> 1, 40, {
            s: 1,
            col: t.gry,
            align: `center`,
            shadow: t.ink,
          }));
    }
    function u(n, o) {
      (e.touch && e.touch.on && (o = `TAP TO SELECT  -  || BACK`),
        r.draw(n, o, i >> 1, a - 13, {
          s: 1,
          col: t.gry2,
          align: `center`,
          shadow: t.ink,
        }));
    }
    function d(e, n, a, o, s) {
      (r.draw(e, n, 132, o, { s: 1, col: t.gry, shadow: t.ink }),
        r.draw(e, a, i - 132, o, {
          s: 1,
          col: s || t.wht,
          align: `right`,
          shadow: t.ink,
        }));
    }
    function f(t, n) {
      return e.engine.frames % t < n;
    }
    var p = {};
    p.boot = {
      update: function () {},
      draw: function (n) {
        var s = e.game.boot;
        (o.rect(n, 0, 0, i, a, t.night),
          o.logo(n, i >> 1, 88, 4),
          r.draw(n, `SURVIVE // EXPLORE // ESCAPE`, i >> 1, 122, {
            s: 1,
            col: t.mgL,
            align: `center`,
          }),
          o.bar(n, 110, 156, 260, 8, s.p, t.cy, t.cyD),
          r.draw(n, (s.label || `booting`) + `...`, i >> 1, 172, {
            s: 1,
            col: t.gry,
            align: `center`,
          }),
          r.draw(n, Math.round(s.p * 100) + `%`, i >> 1, 186, {
            s: 1,
            col: t.cyL,
            align: `center`,
          }),
          u(n, `NEON RIFT - SURVIVE THE CHAOS. FIND THE RIFT. ESCAPE.`));
      },
    };
    var m = [
        `NEON RIFT USES FLASHING LIGHTS, LIGHTNING, BLOOM, SCREEN SHAKE AND FAST COLOUR CHANGES.`,
        `A VERY SMALL NUMBER OF PEOPLE MAY HAVE A SEIZURE WHEN EXPOSED TO FLASHING LIGHT.`,
        `STOP PLAYING AND TALK TO A DOCTOR IF YOU FEEL DIZZY, DISORIENTED OR NAUSEOUS, YOUR VISION CHANGES, OR YOUR EYES OR MUSCLES TWITCH.`,
        `PLAY IN A WELL-LIT ROOM, SIT BACK FROM THE SCREEN, AND TAKE A BREAK EVERY 30 MINUTES.`,
      ],
      h = new c(2);
    ((p.warn = {
      enter: function () {
        ((h.i = 0), e.audio.music(`menu`));
      },
      update: function () {
        var n = h.act(!0);
        (n === `ok` || n === `back`) &&
          (n === `back` || h.i === 1
            ? ((e.save.settings.flashes = !1),
              e.audio.play(`uiSel`),
              e.ui.flash(`REDUCED FLASHES ON`, t.gnL))
            : e.audio.play(`ui`),
          (e.save.data.seen.warn = !0),
          e.save.flush(),
          e.game.go(`title`));
      },
      draw: function (n) {
        var a,
          s = 56,
          c = 190,
          d = 214,
          f = !e.save.flashes(),
          p = !!(e.touch && e.touch.on);
        for (
          l(
            n,
            p ? `FLASH WARNING` : `PHOTOSENSITIVITY WARNING`,
            p ? `PHOTOSENSITIVITY - PLEASE READ` : `PLEASE READ BEFORE PLAYING`,
          ),
            o.panel(n, 34, 48, i - 68, 152, {
              col: t.yl,
              fill: `#150c04`,
              alpha: 0.9,
              glow: 1,
            }),
            n.drawImage(e.art.icon.warn, 42, 52),
            a = 0;
          a < m.length;
          a++
        )
          s +=
            o.wrap(n, m[a], i >> 1, s, i - 116, {
              s: 1,
              col: a === 2 ? t.ylL : t.wht,
              align: `center`,
              shadow: t.ink,
            }) + 6;
        (r.draw(
          n,
          `REDUCED FLASHES DIMS SCREEN FLASHES, LIGHTNING AND COLOUR FRINGING`,
          i >> 1,
          186,
          { s: 1, col: t.gry, align: `center`, shadow: t.ink },
        ),
          (h.rects.length = 0),
          h.rects.push(
            o.button(n, `CONTINUE`, 40, d, c, 22, h.i === 0, {
              icon: e.art.icon.check,
            }),
          ),
          h.rects.push(
            o.button(
              n,
              f ? `FLASHES OFF` : `REDUCED FLASHES`,
              250,
              d,
              c,
              22,
              h.i === 1,
              { icon: e.art.icon.warn },
            ),
          ),
          u(n, `ARROWS CHOOSE - ENTER CONFIRM - BOTH ARE IN SETTINGS`));
      },
    }),
      (p.title = {
        enter: function () {
          e.audio.music(`menu`);
        },
        update: function () {
          (e.input.hit(`confirm`) || e.input.mouse.clicked) &&
            (e.audio.play(`ui`), e.game.go(`menu`));
        },
        draw: function (a) {
          var s = e.save.best();
          (o.logo(a, i >> 1, 66, 5),
            (a.globalAlpha = 0.8),
            o.rect(a, 96, 112, i - 192, 1, t.mgD),
            (a.globalAlpha = 1),
            r.draw(a, `SURVIVE // EXPLORE // ESCAPE`, i >> 1, 122, {
              s: 1,
              col: t.cyL,
              align: `center`,
              shadow: t.cyX,
            }),
            r.draw(a, `A NEON PLATFORM SHOOTER`, i >> 1, 138, {
              s: 1,
              col: t.gry,
              align: `center`,
            }),
            s &&
              r.draw(a, `BEST ` + n.comma(s), i >> 1, 158, {
                s: 1,
                col: t.ylL,
                align: `center`,
                shadow: t.ink,
              }),
            f(60, 38) &&
              r.draw(
                a,
                e.touch && e.touch.on ? `TAP TO START` : `PRESS ENTER TO START`,
                i >> 1,
                190,
                { s: 1, col: t.wht, align: `center`, shadow: t.mgX },
              ),
            r.draw(
              a,
              e.save.flashes()
                ? `CONTAINS FLASHING LIGHTS - SEE SETTINGS`
                : `REDUCED FLASHES ON - SEE SETTINGS`,
              i >> 1,
              214,
              { s: 1, col: t.gry2, align: `center`, shadow: t.ink },
            ),
            u(a, `NEON RIFT - SURVIVE THE CHAOS. FIND THE RIFT. ESCAPE.`));
        },
      }));
    var g = [
        [`PLAY`, `play`],
        [`SETTINGS`, `gear`],
        [`HIGH SCORES`, `trophy`],
        [`HOW TO PLAY`, `quest`],
        [`QUIT`, `quit`],
      ],
      _ = new c(g.length);
    p.menu = {
      enter: function () {
        e.audio.music(`menu`);
      },
      update: function () {
        var t = _.act(!1);
        if (t === `ok`)
          switch ((e.audio.play(`ui`), _.i)) {
            case 0:
              e.game.go(`area`);
              break;
            case 1:
              ((e.screens.ret = `menu`), e.game.go(`settings`));
              break;
            case 2:
              e.game.go(`scores`);
              break;
            case 3:
              ((e.screens.ret = `menu`), e.game.go(`howto`));
              break;
            case 4:
              e.game.quit();
          }
        else t === `back` && (e.audio.play(`ui`), e.game.go(`title`));
      },
      draw: function (n) {
        var a,
          s = 92,
          c = 190,
          l = (i - c) >> 1;
        for (
          o.logo(n, i >> 1, 30, 3),
            r.draw(n, `SURVIVE // EXPLORE // ESCAPE`, i >> 1, 62, {
              s: 1,
              col: t.mgL,
              align: `center`,
            }),
            _.rects.length = 0,
            a = 0;
          a < g.length;
          a++
        )
          _.rects.push(
            o.button(n, g[a][0], l, s + a * 26, c, 20, _.i === a, {
              icon: e.art.icon[g[a][1]],
            }),
          );
        u(n, `ARROWS / WASD MOVE - ENTER SELECT - ESC BACK`);
      },
    };
    var v = new c(3);
    p.area = {
      enter: function () {
        for (e.audio.music(`menu`); v.i > 0 && !e.save.unlocked(v.i);) v.i--;
      },
      update: function () {
        var n = v.act(!0),
          r = e.levels.AREAS;
        n === `ok`
          ? e.save.unlocked(v.i)
            ? (e.audio.play(`uiSel`), e.game.play(v.i))
            : (e.audio.play(`locked`),
              e.ui.flash(
                `LOCKED // ESCAPE ` + r[Math.max(0, v.i - 1)].name,
                t.rdL,
              ))
          : n === `back` && (e.audio.play(`uiBack`), e.game.go(`menu`));
      },
      draw: function (n) {
        var a = e.levels.AREAS,
          s,
          c,
          d = 58,
          p = 140,
          m = 134,
          h,
          g,
          _ = e.art.thumb,
          y = e.art.icon;
        for (
          l(n, `SELECT AREA`, a[v.i].sub), v.rects.length = 0, s = 0;
          s < 3;
          s++
        )
          ((c = 15 + s * 155),
            (h = v.i === s),
            (g = e.save.unlocked(s)),
            o.panel(n, c, d, p, m, {
              col: h ? t.cyL : t.gry3,
              fill: h ? `#1a1040` : `#090516`,
              alpha: h ? 0.95 : 0.7,
              glow: h,
            }),
            (n.globalAlpha = g ? 1 : 0.28),
            n.drawImage(_[s], c + 4, d + 5),
            (n.globalAlpha = 1),
            g || n.drawImage(y.lock, c + (p >> 1) - 3, d + 38),
            o.wrap(n, s + 1 + `. ` + a[s].name, c + (p >> 1), d + 84, p - 12, {
              s: 1,
              col: g ? (h ? t.cyL : t.wht) : t.gry2,
              align: `center`,
              shadow: t.ink,
            }),
            r.draw(n, `THREAT`, c + 10, d + 108, { s: 1, col: t.gry2 }),
            o.bar(n, c + 50, d + 109, 78, 4, (s + 1) / 3, t.rd, t.rdD),
            r.draw(
              n,
              g ? a[s].stages + ` STAGES + BOSS` : `LOCKED`,
              c + (p >> 1),
              d + 120,
              { s: 1, col: g ? t.gnL : t.rdL, align: `center`, shadow: t.ink },
            ),
            v.rects.push({ x: c, y: d, w: p, h: m }));
        (f(50, 34) &&
          (n.drawImage(y.arrowL, 4, d + (m >> 1) - 3),
          n.drawImage(y.arrowR, i - 11, d + (m >> 1) - 3)),
          u(n, `ARROWS SELECT - ENTER START - ESC BACK`));
      },
    };
    var y = [
        [`A / D  or  ←→`, `MOVE`],
        [`W  or  ↑`, `JUMP`],
        [`S  or  ↓`, `DODGE / DROP / LOW CUT`],
        [`J`, `ATTACK - KATANA COMBO`],
        [`K`, `SHOOT (RANGED)`],
        [`L`, `SPECIAL (50 ENERGY)`],
        [`Q  or  1-4`, `SWAP WEAPON`],
        [`P  or  ESC`, `PAUSE`],
      ],
      b = [
        [`← →`, `MOVE`],
        [`JMP`, `JUMP (HOLD = HIGHER)`],
        [`→`, `DODGE / DROP / LOW CUT`],
        [`ATK`, `ATTACK - KATANA COMBO`],
        [`GUN`, `SHOOT (RANGED)`],
        [`SPC`, `SPECIAL (50 ENERGY)`],
        [`Q`, `SWAP WEAPON`],
        [`||   []`, `PAUSE / FULLSCREEN`],
      ],
      x = [
        `• J J J J = 4-HIT KATANA COMBO`,
        `• DOWN+J = LOW SWEEP CUT`,
        `• DODGE THEN J = IAI THRUST`,
        `• AIR: J LIFTS, DOWN+J DIVES`,
        `• DODGE = BRIEF INVINCIBILITY`,
        `• CRATES DROP NEW WEAPONS`,
        `• LEVEL UP = ONE UPGRADE`,
        `• SENTINEL DOWN = RIFT OPEN`,
      ],
      S = [
        `• ATK ATK ATK ATK = 4-HIT COMBO`,
        `• ↓ + ATK = LOW SWEEP CUT`,
        `• ↓ THEN ATK = IAI THRUST`,
        `• AIR: ATK LIFTS, ↓+ATK DIVES`,
        `• → = DODGE + INVINCIBILITY`,
        `• CRATES DROP NEW WEAPONS`,
        `• LEVEL UP = ONE UPGRADE`,
        `• SENTINEL DOWN = RIFT OPEN`,
      ];
    p.howto = {
      enter: function () {
        (e.audio.music(`menu`),
          e.save.data.seen.howto ||
            ((e.save.data.seen.howto = !0), e.save.flush()));
      },
      update: function () {
        (e.input.hit(`confirm`) ||
          e.input.hit(`cancel`) ||
          e.input.mouse.clicked) &&
          (e.audio.play(`uiBack`), e.game.go(e.screens.ret || `menu`));
      },
      draw: function (n) {
        var a,
          s = 70,
          c,
          d = !!(e.touch && e.touch.on),
          f = d ? b : y;
        for (
          l(n, `HOW TO PLAY`, `SURVIVE // EXPLORE // ESCAPE`),
            o.panel(n, 14, 50, 218, 150, { col: t.cy, alpha: 0.72 }),
            r.draw(n, d ? `TOUCH PADS` : `CONTROLS`, 24, 56, {
              s: 1,
              col: t.cyL,
              shadow: t.cyX,
            }),
            a = 0;
          a < f.length;
          a++
        )
          (r.draw(n, f[a][0], 24, s + a * 16, {
            s: 1,
            col: t.ylL,
            shadow: t.ink,
          }),
            r.draw(n, f[a][1], 224, s + a * 16, {
              s: 1,
              col: t.gry,
              align: `right`,
              shadow: t.ink,
            }));
        for (
          o.panel(n, 248, 50, 218, 150, { col: t.mg, alpha: 0.72 }),
            r.draw(n, `OBJECTIVE`, 258, 56, {
              s: 1,
              col: t.mgL,
              shadow: t.mgX,
            }),
            c = o.wrap(
              n,
              `FIGHT THROUGH 3 AREAS, LEVEL UP, DROP THE SKY SENTINEL AND REACH THE RIFT.`,
              258,
              70,
              198,
              { s: 1, col: t.wht },
            ),
            r.draw(n, `TIPS`, 258, 78 + c, { s: 1, col: t.mgL, shadow: t.mgX }),
            s = 92 + c,
            f = d ? S : x,
            a = 0;
          a < f.length;
          a++
        )
          s += o.wrap(n, f[a], 258, s, 198, { s: 1, col: t.gry }) + 2;
        (n.drawImage(e.art.icon.warn, 92, 206),
          r.draw(
            n,
            `FLASHING LIGHTS - SEE FLASH EFFECTS IN SETTINGS`,
            106,
            208,
            { s: 1, col: t.ylL, shadow: t.ink },
          ),
          r.draw(
            n,
            `HARD TO READ? TURN ON READABLE TEXT IN SETTINGS`,
            i >> 1,
            222,
            { s: 1, col: t.gry, align: `center`, shadow: t.ink },
          ),
          u(n, `ENTER / ESC BACK`));
      },
    };
    var C = [
        [`MASTER VOLUME`, `master`, `v`],
        [`MUSIC`, `music`, `v`],
        [`SOUND FX`, `sfx`, `v`],
        [`NEON BLOOM`, `bloom`, `t`],
        [`SCANLINES / CRT`, `scanlines`, `t`],
        [`SCREEN SHAKE`, `shake`, `t`],
        [`CHROMATIC ABERRATION`, `aberration`, `t`],
        [`FLASH EFFECTS`, `flashes`, `t`],
        [`READABLE TEXT`, `readable`, `t`],
        [`TOUCH PADS`, `touch`, `t`],
        [`SHOW FPS`, `fps`, `t`],
        [`WIPE SAVE DATA`, `wipe`, `a`],
      ],
      w = new c(C.length),
      T = [],
      E = 0;
    ((p.settings = {
      enter: function () {
        E = 0;
      },
      update: function () {
        var r = e.input,
          i = r.mouse,
          a = e.save.settings,
          o = C[w.i],
          s = o[1],
          c = 0,
          l,
          u;
        (E > 0 && E--,
          o[2] === `v` &&
            (r.hit(`right`) && (c = 1),
            r.hit(`left`) && (c = -1),
            c &&
              ((a[s] = n.clamp(Math.round((a[s] + c * 0.1) * 10) / 10, 0, 1)),
              e.audio.applyVolume(),
              e.audio.play(`ui`),
              e.save.flush())),
          (l = w.act(!1)),
          l === `ok`
            ? ((o = C[w.i]),
              (s = o[1]),
              o[2] === `t`
                ? ((a[s] = !a[s]), e.audio.play(`uiSel`), e.save.flush())
                : o[2] === `v`
                  ? ((u = T[w.i]),
                    i.clicked &&
                      u &&
                      i.x >= u.x - 2 &&
                      i.x <= u.x + u.w + 2 &&
                      ((a[s] = n.clamp(
                        Math.round(((i.x - u.x) / u.w) * 10) / 10,
                        0,
                        1,
                      )),
                      e.audio.applyVolume(),
                      e.save.flush()))
                  : E > 0
                    ? (e.save.wipe(),
                      e.audio.applyVolume(),
                      (E = 0),
                      e.audio.play(`locked`),
                      e.ui.flash(`SAVE DATA WIPED`, t.rdL))
                    : ((E = 160), e.audio.play(`warn`)))
            : l === `back` &&
              (e.audio.play(`uiBack`), e.game.go(e.screens.ret || `menu`)));
      },
      draw: function (n) {
        var a = e.save.settings,
          s,
          c,
          d,
          f,
          p,
          m,
          h = !!(e.touch && e.touch.on);
        for (
          l(
            n,
            `SETTINGS`,
            h
              ? `TAP A ROW - TAP A BAR TO SET`
              : `LEFT / RIGHT ADJUST - ENTER TOGGLE`,
          ),
            w.rects.length = 0,
            s = 0;
          s < C.length;
          s++
        )
          ((c = C[s]),
            (d = 49 + s * 17),
            (f = w.i === s),
            o.panel(n, 58, d, i - 116, 16, {
              col: f ? t.cy : t.gry3,
              fill: f ? `#17103a` : `#090516`,
              alpha: f ? 0.92 : 0.55,
            }),
            r.draw(n, c[0], 66, d + 4, {
              s: 1,
              col: f ? t.wht : t.gry,
              shadow: t.ink,
            }),
            c[2] === `v`
              ? ((p = a[c[1]]),
                (T[s] = { x: i - 150, y: d + 5, w: 58, h: 5 }),
                o.bar(n, i - 150, d + 5, 58, 5, p, t.cy, t.cyD),
                r.draw(n, Math.round(p * 100) + `%`, i - 66, d + 4, {
                  s: 1,
                  col: t.cyL,
                  align: `right`,
                }))
              : c[2] === `t`
                ? ((m = !!a[c[1]]),
                  r.draw(n, m ? `ON` : `OFF`, i - 76, d + 4, {
                    s: 1,
                    col: m ? t.gnL : t.gry2,
                    align: `right`,
                  }),
                  m && n.drawImage(e.art.icon.check, i - 72, d + 4))
                : r.draw(
                    n,
                    E > 0 ? `PRESS AGAIN` : h ? `TAP` : `ENTER`,
                    i - 66,
                    d + 4,
                    { s: 1, col: E > 0 ? t.rdL : t.gry2, align: `right` },
                  ),
            w.rects.push({ x: 58, y: d, w: i - 116, h: 16 }));
        u(n, `ESC BACK`);
      },
    }),
      (p.scores = {
        enter: function () {
          e.audio.music(`menu`);
        },
        update: function () {
          (e.input.hit(`confirm`) ||
            e.input.hit(`cancel`) ||
            e.input.mouse.clicked) &&
            (e.audio.play(`uiBack`), e.game.go(`menu`));
        },
        draw: function (a) {
          var s = e.save.scores(),
            c,
            d,
            f,
            p = e.levels.AREAS;
          for (
            l(a, `HIGH SCORES`, s.length ? `TOP ` + s.length + ` RUNS` : ``),
              o.panel(a, 56, 54, i - 112, 182, {
                col: t.gry3,
                fill: `#080413`,
                alpha: 0.95,
              }),
              s.length &&
                a.drawImage(
                  e.art.icon.trophy,
                  (i >> 1) -
                    Math.round(r.width(`TOP ` + s.length + ` RUNS`, 1, 1) / 2) -
                    14,
                  40,
                ),
              s.length ||
                (r.draw(a, `NO RUNS YET`, i >> 1, 120, {
                  s: 2,
                  col: t.gry2,
                  align: `center`,
                }),
                r.draw(a, `ESCAPE THE RIFT AND GET ON THE BOARD`, i >> 1, 146, {
                  s: 1,
                  col: t.gry,
                  align: `center`,
                })),
              r.draw(a, `SCORE`, 96, 62, { s: 1, col: t.gry2 }),
              r.draw(a, `REACHED`, 208, 62, { s: 1, col: t.gry2 }),
              r.draw(a, `LV`, 322, 62, { s: 1, col: t.gry2 }),
              r.draw(a, `TIME`, i - 96, 62, {
                s: 1,
                col: t.gry2,
                align: `right`,
              }),
              c = 0;
            c < s.length && c < 10;
            c++
          )
            ((d = s[c]),
              (f = 78 + c * 17),
              c === 0 &&
                o.panel(a, 60, f - 4, i - 120, 15, {
                  col: t.yl,
                  fill: `#241a08`,
                  alpha: 0.5,
                }),
              r.draw(a, c + 1 + `.`, 68, f, { s: 1, col: c ? t.gry2 : t.ylL }),
              r.draw(a, n.comma(d.score), 96, f, {
                s: 1,
                col: c ? t.wht : t.ylL,
                shadow: t.ink,
              }),
              r.draw(
                a,
                (d.escaped ? `ESCAPED ` : ``) +
                  ((p[d.area || 0] || p[0]).short ||
                    (p[d.area || 0] || p[0]).name) +
                  (d.escaped ? `` : ` ` + (d.stage || 1)),
                208,
                f,
                { s: 1, col: t.gry },
              ),
              r.draw(a, String(d.level || 1), 322, f, { s: 1, col: t.viL }),
              r.draw(a, n.fmtTime(d.time || 0), i - 96, f, {
                s: 1,
                col: t.gry,
                align: `right`,
              }));
          u(a, `ENTER / ESC BACK`);
        },
      }));
    var D = [
        [`RESUME`, `play`],
        [`SETTINGS`, `gear`],
        [`RESTART`, `arrowR`],
        [`MAIN MENU`, `quit`],
      ],
      O = new c(D.length);
    p.pause = {
      enter: function () {
        O.i = 0;
      },
      update: function () {
        var t;
        if (e.input.hit(`pause`)) {
          (e.audio.play(`uiBack`), e.game.resume());
          return;
        }
        if (((t = O.act(!1)), t === `ok`))
          switch ((e.audio.play(`uiSel`), O.i)) {
            case 0:
              e.game.resume();
              break;
            case 1:
              ((e.screens.ret = `pause`), e.game.go(`settings`));
              break;
            case 2:
              e.game.restart();
              break;
            case 3:
              e.game.toMenu();
          }
        else t === `back` && (e.audio.play(`uiBack`), e.game.resume());
      },
      draw: function (a) {
        var s = e.game,
          c,
          l = 170,
          d = (i - l) >> 1,
          f = 116;
        for (
          o.scrim(a, 0.68),
            r.draw(a, `PAUSED`, i >> 1, 30, {
              s: 3,
              col: t.cyL,
              align: `center`,
              shadow: t.cyX,
              sox: 2,
              soy: 2,
            }),
            o.panel(a, 84, 72, i - 168, 32, { col: t.mgD, alpha: 0.82 }),
            r.draw(a, e.levels.area(s.area).full, i >> 1, 78, {
              s: 1,
              col: t.mgL,
              align: `center`,
              shadow: t.ink,
            }),
            r.draw(
              a,
              `STAGE ` +
                s.stage +
                ` - SCORE ` +
                n.comma(s.score) +
                ` - ` +
                n.fmtTime(s.time),
              i >> 1,
              92,
              { s: 1, col: t.gry, align: `center`, shadow: t.ink },
            ),
            O.rects.length = 0,
            c = 0;
          c < D.length;
          c++
        )
          O.rects.push(
            o.button(a, D[c][0], d, f + c * 26, l, 20, O.i === c, {
              icon: e.art.icon[D[c][1]],
            }),
          );
        u(a, `P / ESC RESUME`);
      },
    };
    var k = [
        {
          t: `PLASMA BLADE`,
          d: `+25% MELEE DAMAGE`,
          tag: `MELEE`,
          k: [`wpn`, `blade`],
          c: `cy`,
          f: function (e) {
            e.stats.meleeMul += 0.25;
          },
        },
        {
          t: `RAPID FIRE`,
          d: `+35% FIRE RATE`,
          tag: `RANGED`,
          k: [`wpn`, `laser`],
          c: `yl`,
          f: function (e) {
            e.stats.fireMul += 0.35;
          },
        },
        {
          t: `SHIELD CORE`,
          d: `+50 SHIELD`,
          tag: `DEFENCE`,
          k: [`pow`, `shield`],
          c: `bl`,
          f: function (e) {
            ((e.stats.maxShield += 50), e.addShield(50));
          },
        },
        {
          t: `HEAVY ROUNDS`,
          d: `+20% ALL DAMAGE`,
          tag: `OFFENCE`,
          k: [`pow`, `dmg`],
          c: `rd`,
          f: function (e) {
            e.stats.dmgMul += 0.2;
          },
        },
        {
          t: `VITALITY`,
          d: `+25 MAX HP AND HEAL`,
          tag: `DEFENCE`,
          k: [`icon`, `hp`],
          c: `gn`,
          f: function (e) {
            ((e.stats.maxHp += 25), e.heal(25));
          },
        },
        {
          t: `CRIT MODULE`,
          d: `+8% CRITICAL CHANCE`,
          tag: `OFFENCE`,
          k: [`icon`, `star`],
          c: `yl`,
          f: function (e) {
            e.stats.crit += 0.08;
          },
        },
        {
          t: `PIERCING SHOTS`,
          d: `SHOTS PASS THROUGH 1 MORE`,
          tag: `RANGED`,
          k: [`wpn`, `pistol`],
          c: `vi`,
          f: function (e) {
            e.stats.pierce += 1;
          },
        },
        {
          t: `SERVO LEGS`,
          d: `+12% SPEED, FASTER DODGE`,
          tag: `MOBILITY`,
          k: [`pow`, `speed`],
          c: `gn`,
          f: function (e) {
            ((e.stats.speedMul += 0.12),
              (e.stats.dodgeCd = Math.max(14, e.stats.dodgeCd - 7)));
          },
        },
        {
          t: `NANO REPAIR`,
          d: `HEAL AND RECHARGE OVER TIME`,
          tag: `DEFENCE`,
          k: [`icon`, `hp`],
          c: `gn`,
          f: function (e) {
            ((e.stats.hpRegen += 0.022), (e.stats.regen += 0.06));
          },
        },
        {
          t: `COIN MAGNET`,
          d: `+PICKUP RANGE, +25% COINS`,
          tag: `LOOT`,
          k: [`icon`, `coin`],
          c: `yl`,
          f: function (e) {
            ((e.stats.magnet += 28), (e.stats.coinMul += 0.25));
          },
        },
        {
          t: `LIFE SIPHON`,
          d: `MELEE HITS HEAL 12%`,
          tag: `MELEE`,
          k: [`icon`, `skull`],
          c: `rd`,
          f: function (e) {
            e.stats.lifesteal += 0.12;
          },
        },
        {
          t: `ENERGY CELL`,
          d: `+40 MAX ENERGY`,
          tag: `SPECIAL`,
          k: [`icon`, `bolt`],
          c: `cy`,
          f: function (e) {
            ((e.maxEnergy += 40), e.addEnergy(40));
          },
        },
      ],
      A = new c(3),
      j = [];
    p.levelup = {
      enter: function () {
        var t = k.slice(),
          n;
        for (j.length = 0, n = 0; n < 3 && t.length; n++)
          j.push(t.splice((Math.random() * t.length) | 0, 1)[0]);
        ((A.n = j.length), (A.i = +(j.length > 1)), e.audio.play(`levelup`));
      },
      update: function () {
        var n = A.act(!0),
          r = j[A.i];
        n === `ok` &&
          r &&
          (r.f(e.game.player),
          e.game.player.upgrades.push(r.t),
          e.audio.play(`uiSel`),
          e.post.hit(0.25, t.ylL),
          e.ui.flash(r.t + ` INSTALLED`, t.ylL),
          e.game.resume());
      },
      draw: function (n) {
        var a,
          s,
          c,
          l = 84,
          d = 140,
          f = 106;
        for (
          o.scrim(n, 0.74),
            r.draw(n, `LEVEL UP!`, i >> 1, 24, {
              s: 3,
              col: t.ylL,
              align: `center`,
              shadow: t.orD,
              sox: 2,
              soy: 2,
            }),
            r.draw(n, `CHOOSE AN UPGRADE`, i >> 1, 58, {
              s: 1,
              col: t.wht,
              align: `center`,
              shadow: t.ink,
            }),
            r.draw(n, `LEVEL ` + e.game.player.level, i >> 1, 70, {
              s: 1,
              col: t.viL,
              align: `center`,
              shadow: t.ink,
            }),
            A.rects.length = 0,
            a = 0;
          a < j.length;
          a++
        )
          ((s = j[a]),
            (c = 15 + a * 155),
            A.rects.push(
              o.card(n, c, l, d, f, {
                icon: e.art[s.k[0]][s.k[1]],
                title: s.t,
                desc: s.d,
                tag: s.tag,
                sel: A.i === a,
                col: t[s.c],
              }),
            ));
        u(n, `ARROWS CHOOSE - ENTER TAKE IT`);
      },
    };
    function M(e, r, i) {
      (d(e, `FINAL SCORE`, n.comma(r.score || 0), i, t.ylL),
        d(e, `COINS COLLECTED`, n.comma(r.coins || 0), i + 18, t.yl),
        d(e, `ENEMIES DEFEATED`, n.comma(r.kills || 0), i + 36, t.rdL),
        d(e, `LEVEL REACHED`, String(r.level || 1), i + 54, t.viL),
        d(e, `TIME`, n.fmtTime(r.time || 0), i + 72, t.cyL));
    }
    var N = new c(2);
    ((p.gameover = {
      enter: function () {
        ((N.i = 0), (N.n = 2), e.audio.music(`menu`));
      },
      update: function () {
        var t = N.act(!0);
        if (e.input.hit(`restart`)) {
          (e.audio.play(`uiSel`), e.game.restart());
          return;
        }
        t === `ok`
          ? (e.audio.play(`uiSel`),
            N.i === 0 ? e.game.restart() : e.game.toMenu())
          : t === `back` && (e.audio.play(`uiBack`), e.game.toMenu());
      },
      draw: function (n) {
        var a = e.game.run || {},
          s = e.levels.area(a.area || 0),
          c = 130,
          l = 208;
        (o.scrim(n, 0.82),
          r.draw(n, `GAME OVER`, i >> 1, 24, {
            s: 3,
            col: t.rdL,
            align: `center`,
            shadow: t.rdX,
            sox: 2,
            soy: 2,
          }),
          r.draw(
            n,
            `YOU FELL IN ` + s.name + ` - STAGE ` + (a.stage || 1),
            i >> 1,
            54,
            { s: 1, col: t.gry, align: `center`, shadow: t.ink },
          ),
          o.panel(n, 100, 70, i - 200, 116, { col: t.rdD, alpha: 0.85 }),
          M(n, a, 82),
          a.best &&
            f(50, 32) &&
            r.draw(n, `NEW HIGH SCORE!`, i >> 1, 168, {
              s: 1,
              col: t.ylL,
              align: `center`,
              shadow: t.orD,
            }),
          (N.rects.length = 0),
          N.rects.push(
            o.button(n, `RESTART`, (i >> 1) - c - 6, l, c, 22, N.i === 0, {
              icon: e.art.icon.arrowR,
            }),
          ),
          N.rects.push(
            o.button(n, `MAIN MENU`, (i >> 1) + 6, l, c, 22, N.i === 1, {
              icon: e.art.icon.quit,
            }),
          ),
          u(n, `R RESTART - ESC MAIN MENU`));
      },
    }),
      (p.win = {
        enter: function () {
          (e.audio.music(`menu`), e.audio.play(`victory`));
        },
        update: function () {
          (e.input.hit(`confirm`) ||
            e.input.hit(`cancel`) ||
            e.input.mouse.clicked) &&
            (e.audio.play(`uiSel`), e.game.afterWin());
        },
        draw: function (n) {
          var s = e.game.run || {},
            c = e.levels.area(s.area || 0),
            l = e.engine.frames,
            d = (s.area || 0) + 1,
            p = 150;
          (o.scrim(n, 0.78),
            (n.globalCompositeOperation = `lighter`),
            (n.globalAlpha = e.save.flashes()
              ? 0.16 + Math.sin(l * 0.05) * 0.06
              : 0.12),
            o.rect(n, 0, 0, i, a, t.mgX),
            (n.globalCompositeOperation = `source-over`),
            (n.globalAlpha = 1),
            r.draw(n, `ESCAPE SUCCESSFUL!`, i >> 1, 22, {
              s: 2,
              col: t.cyL,
              align: `center`,
              shadow: t.cyX,
              sox: 2,
              soy: 2,
            }),
            r.draw(n, `YOU ESCAPED THE COLLAPSING CITY!`, i >> 1, 46, {
              s: 1,
              col: t.mgL,
              align: `center`,
              shadow: t.mgX,
            }),
            o.panel(n, 100, 62, i - 200, 116, {
              col: t.cy,
              alpha: 0.85,
              glow: 1,
            }),
            M(n, s, 74),
            s.best &&
              f(46, 30) &&
              r.draw(n, `NEW HIGH SCORE!`, i >> 1, 162, {
                s: 1,
                col: t.ylL,
                align: `center`,
                shadow: t.orD,
              }),
            s.unlocked && d < e.levels.count
              ? r.draw(
                  n,
                  `AREA ` + (d + 1) + ` UNLOCKED - ` + e.levels.area(d).name,
                  i >> 1,
                  186,
                  { s: 1, col: t.gnL, align: `center`, shadow: t.gnX },
                )
              : d >= e.levels.count &&
                r.draw(
                  n,
                  `ALL AREAS CLEARED - ` + c.name + ` WAS THE LAST DOOR`,
                  i >> 1,
                  186,
                  { s: 1, col: t.ylL, align: `center`, shadow: t.ink },
                ),
            o.button(n, `CONTINUE`, (i - p) >> 1, 204, p, 22, !0, {
              icon: e.art.icon.check,
            }),
            u(n, `ENTER CONTINUE`));
        },
      }),
      (e.screens = {
        map: p,
        ret: `menu`,
        has: function (e) {
          return !!p[e];
        },
        enter: function (e, t) {
          var n = p[e];
          n && n.enter && n.enter(t);
        },
        update: function () {
          var t = p[e.game.state];
          t && t.update && t.update();
        },
        draw: function (t) {
          var n = p[e.game.state];
          n && n.draw && n.draw(t);
        },
      }));
  })(window.NR),
  (window.NR = window.NR || {}),
  (function (e) {
    var t = e.util,
      n = e.pal,
      r = e.cfg.W,
      i = e.cfg.H,
      a = e.cfg.TILE,
      o = null,
      s = null,
      c = {},
      l = { pause: 1, levelup: 1, gameover: 1, win: 1 },
      u = (e.game = {
        state: `boot`,
        boot: { p: 0, label: `waking up` },
        player: null,
        enemies: [],
        boss: null,
        world: null,
        area: 0,
        stage: 1,
        score: 0,
        kills: 0,
        time: 0,
        seed: 0,
        run: null,
        pendingUp: 0,
        dying: 0,
        exitFlag: 0,
        hitStop: 0,
      });
    ((u.go = function (t) {
      ((u.state = t), e.screens && e.screens.has(t) && e.screens.enter(t));
    }),
      (u.quit = function () {
        (e.audio.play(`uiBack`),
          e.audio.stopMusic(),
          u.go(`title`),
          e.ui.flash(`THANKS FOR PLAYING`, n.mgL));
        try {
          window.close();
        } catch {}
      }));
    function d(n, a, o) {
      var s = e.levels.area(n),
        c = u.player,
        l = e.levels.build(n, a, u.seed + n * 101 + a * 31),
        d,
        f,
        p;
      ((u.world = l),
        (u.area = n),
        (u.stage = a),
        e.weapons.clear(),
        e.fx.clear(),
        e.ui.clear(),
        (u.enemies.length = 0),
        (u.boss = null),
        e.levels.populate(l, u.enemies),
        (c ||= u.player = new e.Player(l.spawnX, l.spawnY)),
        (d = c.hp),
        (f = c.shield),
        (p = c.energy),
        c.reset(l.spawnX, l.spawnY),
        o ||
          ((c.hp = t.clamp(d + 25, 1, c.stats.maxHp)),
          (c.shield = f),
          (c.energy = Math.max(p, 45))),
        e.cam.reset(l.spawnX - r / 2, l.spawnY - i / 2, l.pw, l.ph),
        e.cam.focus(l.spawnX + 40, l.spawnY),
        (u.dying = 0),
        (u.exitFlag = 0),
        (u.hitStop = 0),
        l.bossAt
          ? (e.boss.spawn(
              l.bossAt.x,
              l.bossAt.y,
              l.bossAt.tier,
              l.bossAt.floorY,
            ),
            e.audio.music(`boss`),
            e.ui.banner(
              `BOSS: SKY SENTINEL`,
              `THE RIFT OPENS WHEN IT FALLS`,
              210,
            ))
          : (e.audio.music(s.music),
            e.ui.banner(
              s.full,
              `STAGE ` + a + `/` + s.stages + ` - ` + s.sub,
            )));
    }
    ((u.newRun = function (n) {
      ((n = t.clamp(n | 0, 0, e.levels.count - 1)),
        (u.seed = (Math.random() * 1e6) | 0),
        (u.score = 0),
        (u.kills = 0),
        (u.time = 0),
        (u.pendingUp = 0),
        (u.run = null),
        (u.player = new e.Player(0, 0)),
        d(n, 1, !0),
        u.go(`play`));
    }),
      (u.play = function (e) {
        u.newRun(e);
      }),
      (u.respawn = function (spawnX, spawnY) {
        u.dying = 0;
        u.hitStop = 0;
        u.exitFlag = 0;
        if (typeof window !== 'undefined' && window.NR && window.NR.anatomy) {
          window.NR.anatomy._koSlowMo = 0;
          window.NR.anatomy.koSlowMo = 0;
          window.NR.anatomy.slowMoTickCount = 0;
        }
        if (e.weapons && e.weapons.clear) e.weapons.clear();
        if (e.fx && e.fx.clear) e.fx.clear();
        var sx = (spawnX !== undefined) ? spawnX : ((u.world && u.world.spawnX !== undefined) ? u.world.spawnX : 100);
        var sy = (spawnY !== undefined) ? spawnY : ((u.world && u.world.spawnY !== undefined) ? u.world.spawnY : 100);
        if (u.player) {
          if (typeof u.player.respawn === 'function') {
            u.player.respawn(sx, sy);
          } else if (typeof u.player.reset === 'function') {
            u.player.reset(sx, sy);
            if (u.player.anat) {
              u.player.anat.koActive = false;
              u.player.anat.koCollapse = 0;
            }
          }
        }
        if (e.cam) {
          e.cam.reset && e.cam.reset(sx - 240, sy - 135, (u.world && u.world.pw) || 960, (u.world && u.world.ph) || 540);
          e.cam.focus && e.cam.focus(sx + 40, sy);
        }
        u.go('play');
      }),
      (e.respawn = u.respawn),
      (typeof window !== 'undefined' && (window.NR = window.NR || {}, window.NR.game = window.NR.game || u, window.NR.game.respawn = u.respawn)),
      (u.restart = function () {
        if (typeof u.respawn === 'function' && u.world) {
          u.respawn();
        } else {
          u.newRun(u.area);
        }
      }),
      (u.resume = function () {
        u.pendingUp > 0 && u.player && !u.player.dead
          ? (u.pendingUp--, u.go(`levelup`))
          : u.go(`play`);
      }),
      (u.toMenu = function () {
        ((u.world = null),
          (e.world = null),
          (u.boss = null),
          (u.enemies.length = 0),
          (u.run = null),
          e.weapons.clear(),
          e.fx.clear(),
          e.ui.clear(),
          (e.screens.ret = `menu`),
          u.go(`menu`));
      }),
      (u.afterWin = function () {
        var t = u.area + 1;
        ((u.world = null),
          (e.world = null),
          (u.boss = null),
          (u.enemies.length = 0),
          e.weapons.clear(),
          e.fx.clear(),
          e.ui.clear(),
          t < e.levels.count && e.save.unlocked(t)
            ? u.go(`area`)
            : u.go(`scores`));
      }));
    function f(t) {
      var n = u.player,
        r = u.area + 1,
        i = !1,
        a,
        o;
      u.run ||
        (t &&
          ((u.score += 2500 + 900 * u.area),
          r < e.levels.count && (i = e.save.unlock(r))),
        (a = {
          score: u.score,
          coins: n ? n.coins : 0,
          kills: u.kills,
          level: n ? n.level : 1,
          area: u.area,
          stage: u.stage,
          time: u.time,
          escaped: !!t,
        }),
        (o = e.save.addScore(a)),
        (u.run = {
          score: a.score,
          coins: a.coins,
          kills: a.kills,
          level: a.level,
          area: a.area,
          stage: a.stage,
          time: a.time,
          escaped: a.escaped,
          best: o,
          unlocked: i,
        }),
        u.go(t ? `win` : `gameover`));
    }
    function p() {
      var t = e.levels.area(u.area);
      u.stage < t.stages
        ? ((u.score += 400 + 300 * u.stage),
          e.audio.play(`victory`),
          d(u.area, u.stage + 1, !1),
          u.go(`play`))
        : f(!0);
    }
    ((u.onDeath = function () {
      u.dying = 110;
    }),
      (u.onLevelUp = function () {
        u.pendingUp++;
      }),
      (u.onBossDead = function () {
        ((u.boss = null),
          e.audio.music(e.levels.area(u.area).music),
          e.ui.flash(`SENTINEL DOWN`, n.ylL));
      }),
      (u.onExit = function () {
        u.state !== `play` ||
          u.exitFlag ||
          ((u.exitFlag = 1),
          e.audio.play(`rift`),
          e.post.hit(0.45, n.mgL),
          e.cam.kick(4));
      }));
    function m() {
      var n = u.world,
        r = u.player,
        i,
        o,
        s,
        c,
        l,
        d,
        f,
        p;
      !n ||
        n.bossStage ||
        r.dead ||
        ((s = Math.max(150, 320 - u.area * 40 - u.stage * 25)),
        !(u.time % s !== 0 || u.time < 240) &&
          ((i = e.levels.area(u.area)),
          (o = 6 + u.area + u.stage),
          !(e.enemies.alive() >= o) &&
            ((c = i.pool[(Math.random() * i.pool.length) | 0]),
            (l = e.enemies.DEF[c]),
            !l.fixed &&
              ((d = t.clamp(
                r.x + (r.face > 0 ? 268 : -268),
                3 * a,
                n.pw - 3 * a,
              )),
              (f = n.groundY(Math.floor(d / a), 0)),
              !(f >= n.ph) &&
                ((p =
                  e.levels.tier(u.area, u.stage) +
                  Math.min(1.2, u.time / 5400)),
                e.enemies.spawn(c, d, l.air ? f - 56 : f, p))))));
    }
    var h = 0;
    function g() {
      var t = u.world;
      t &&
        (u.area === 0 || t.bossStage) &&
        (--h > 0 ||
          ((h = 260 + ((Math.random() * 420) | 0)),
          u.time > 90 && e.fx.bolt()));
    }
    var _ = 0;
    function v() {
      var t = e.save.settings;
      if (!t.bloom || !(e.touch && e.touch.on)) {
        _ = 0;
        return;
      }
      if (e.engine.fps >= 40) {
        _ = 0;
        return;
      }
      ++_ < 240 ||
        ((_ = 0),
        (t.bloom = !1),
        e.save.flush(),
        e.ui.flash(`BLOOM OFF - LOW FPS`, n.ylL));
    }
    function y() {
      var t = u.player,
        n = u.world;
      if (!t || !n) {
        u.go(`menu`);
        return;
      }
      if (e.input.hit(`pause`)) {
        (e.audio.play(`uiBack`), u.go(`pause`));
        return;
      }
      if (u.hitStop > 0)
        return (u.hitStop--, e.cam.update(), e.fx.update(), e.ui.update(), !1);
      if (
        (t.dead || u.time++,
        t.update(),
        e.enemies.update(),
        u.boss && u.boss.update(),
        e.weapons.update(),
        n.update(t),
        m(),
        g(),
        e.cam.follow(t.x + t.w / 2, t.y + t.h / 2, t.face, t.vy),
        e.cam.update(),
        e.fx.update(),
        e.ui.update(),
        v(),
        u.exitFlag)
      ) {
        ((u.exitFlag = 0), p());
        return;
      }
      if (u.dying > 0) {
        if (--u.dying === 0) {
          if (typeof u.respawn === 'function') {
            u.respawn();
          } else {
            f(!1);
          }
        }
        return;
      }
      u.pendingUp > 0 && !e.ui.busy() && (u.pendingUp--, u.go(`levelup`));
    }
    function b() {
      if ((e.touch && e.touch.poll(), u.state === `play`)) return y();
      (e.ui.update(),
        (u.state === `gameover` || u.state === `win`) &&
          (e.fx.update(), e.cam.update()),
        u.state !== `boot` && e.screens.update());
    }
    var x = 0;
    function S(t) {
      var a = e.art && e.art.bg && e.art.bg[0],
        o,
        s,
        c;
      if (((t.fillStyle = n.night), t.fillRect(0, 0, r, i), a)) {
        for (x += 0.32, o = 0; o < a.length; o++)
          ((s = a[o]),
            (c = -((((x * s.sx * 1.4) % r) + r) % r)),
            t.drawImage(s.c, Math.round(c), 0),
            t.drawImage(s.c, Math.round(c) + r, 0));
        (e.fx.rain(0, 0, 1),
          e.fx.update(),
          e.fx.draw(t, 0, 0),
          (t.globalAlpha = 0.45),
          (t.fillStyle = `#07030f`),
          t.fillRect(0, 0, r, i),
          (t.globalAlpha = 1));
      }
    }
    function C(t) {
      var n = u.world,
        r = e.cam.ox(),
        i = e.cam.oy();
      (n.drawBg(t, r, i),
        n.drawDeco(t, r, i),
        n.draw(t, r, i),
        n.drawExit(t, r, i),
        n.drawItems(t, r, i),
        e.enemies.draw(t, r, i),
        u.boss && u.boss.draw(t, r, i),
        u.player && u.player.draw(t, r, i),
        e.weapons.draw(t, r, i),
        e.fx.draw(t, r, i),
        e.ui.hud(t, u.player, u),
        e.ui.drawOverlays(t));
    }
    function w() {
      if (u.state === `boot`) {
        (e.screens.draw(s), e.post.apply(s));
        return;
      }
      (u.world && u.player
        ? (C(s),
          u.state !== `play` &&
            (l[u.state] || e.ui.scrim(s, 0.8), e.screens.draw(s)))
        : (S(s), e.screens.draw(s), e.ui.drawOverlays(s)),
        e.touch && e.touch.draw(s),
        e.post.apply(s));
    }
    function T(e) {
      (c.msg && (c.msg.textContent = e),
        c.boot && (c.boot.style.display = ``),
        (u.boot.label = e),
        console.error(`NEON RIFT: ` + e));
    }
    function E() {
      if (
        ((o = document.getElementById(`game`)),
        (c.boot = document.getElementById(`boot`)),
        (c.bar = document.querySelector(`#boot-bar i`)),
        (c.msg = document.getElementById(`boot-msg`)),
        !o)
      ) {
        T(`canvas #game is missing`);
        return;
      }
      (e.save.load(),
        (s = e.engine.init(o).ctx),
        e.engine.start(b, w),
        e.assets.bake(
          function (e, t) {
            ((u.boot.p = e),
              (u.boot.label = t),
              c.bar && (c.bar.style.width = Math.round(e * 100) + `%`),
              c.msg && (c.msg.textContent = t + `…`));
          },
          function () {
            ((u.boot.p = 1),
              (u.boot.label = `ready`),
              c.boot && (c.boot.style.display = `none`));
            try {
              e.audio.applyVolume();
            } catch {}
            u.go(e.save.data.seen.warn ? `title` : `warn`);
          },
          function (e, t) {
            T(`art failed at "` + t + `": ` + ((e && e.message) || e));
          },
        ));
    }
    function D(e) {
      var t = [],
        n = { maxGap: 0, maxUp: 0, walls: 0 },
        r,
        i,
        a,
        o = null,
        s = 0,
        c,
        l,
        u,
        d;
      for (r = 0; r < e.cols; r++) {
        if (((a = null), e.solid(r, 0))) n.walls++;
        else {
          for (a = [], i = 0; i < e.rows; i++)
            if (e.at(r, i) === 3) a.push(i);
            else if (e.solid(r, i)) {
              a.push(i);
              break;
            }
          a.length || (a = null);
        }
        t.push(a);
      }
      for (r = 0; r < e.cols; r++) {
        if (!t[r]) {
          (s++, s > n.maxGap && (n.maxGap = s));
          continue;
        }
        if (((s = 0), o)) {
          for (c = 99, l = 0; l < o.length; l++)
            for (u = 0; u < t[r].length; u++)
              ((d = o[l] - t[r][u]), d < 0 && (d = 0), d < c && (c = d));
          c > n.maxUp && (n.maxUp = c);
        }
        o = t[r];
      }
      return n;
    }
    ((window.__nr = u),
      (window.__step = function (t) {
        return (
          e.engine.step(t || 1),
          { state: u.state, frames: e.engine.frames, fps: e.engine.fps }
        );
      }),
      (window.__goto = function (n, r, i) {
        return (
          n === `play`
            ? ((e.save.data.unlocked = [!0, !0, !0]),
              u.newRun(r | 0),
              (i = t.clamp(i | 0, 1, e.levels.stages(u.area))),
              i > 1 && d(u.area, i, !1),
              u.go(`play`))
            : u.go(n),
          u.state
        );
      }),
      (window.__selftest = function (n) {
        var a = { ok: !0, errors: [], stages: [], screens: [] },
          o = e.save.data.unlocked.slice(),
          c,
          l,
          d,
          f;
        n ||= 90;
        function p(e, t) {
          try {
            t();
          } catch (t) {
            a.errors.push(e + ` -> ` + ((t && t.stack) || t));
          }
        }
        for (
          p(`art`, function () {
            for (
              var t = [
                  `tiles`,
                  `bg`,
                  `thumb`,
                  `player`,
                  `enemy`,
                  `boss`,
                  `wpn`,
                  `pow`,
                  `icon`,
                  `coin`,
                  `orb`,
                  `rift`,
                  `deco`,
                  `slash`,
                  `slashUp`,
                  `slashBig`,
                  `slashSpin`,
                  `slashDive`,
                  `slashLow`,
                  `slashThrust`,
                  `shock`,
                ],
                n = 0;
              n < t.length;
              n++
            )
              e.art[t[n]] || a.errors.push(`art missing: ` + t[n]);
            for (
              t = [
                `idle`,
                `run`,
                `jump`,
                `attack`,
                `attack2`,
                `attack3`,
                `spin`,
                `sweep`,
                `iai`,
                `airslash`,
                `dive`,
                `shoot`,
                `dodge`,
                `hurt`,
                `die`,
              ],
                n = 0;
              n < t.length;
              n++
            )
              (e.art.player || {})[t[n]] ||
                a.errors.push(`pose missing: ` + t[n]);
          }),
            p(`touch`, function () {
              var n = e.touch,
                o,
                s,
                c,
                l,
                u,
                d = {
                  ArrowLeft: `left`,
                  ArrowRight: `right`,
                  ArrowDown: `down`,
                  ArrowUp: `jump`,
                  KeyJ: `melee`,
                  KeyK: `shoot`,
                  KeyL: `special`,
                  Escape: `pause`,
                  KeyQ: `swap`,
                };
              if (!n) {
                a.errors.push(`touch: module missing`);
                return;
              }
              for (o = n.pads, s = 0; s < o.length; s++) {
                for (
                  l = o[s],
                    (l.x < 0 || l.y < 0 || l.x + l.w > r || l.y + l.h > i) &&
                      a.errors.push(`touch: pad ` + l.id + ` off screen`),
                    c = s + 1;
                  c < o.length;
                  c++
                )
                  ((u = o[c]),
                    t.rectsOverlap(l.x, l.y, l.w, l.h, u.x, u.y, u.w, u.h) &&
                      a.errors.push(
                        `touch: pads ` + l.id + ` and ` + u.id + ` overlap`,
                      ));
                l.code &&
                  (e.input.set(l.code, !0),
                  e.input.down(d[l.code]) ||
                    a.errors.push(`touch: pad ` + l.id + ` presses nothing`),
                  e.input.set(l.code, !1));
              }
              e.input.clear();
            }),
            p(`swings`, function () {
              var t = e.melee,
                n = [],
                r,
                i,
                o,
                s,
                c,
                l;
              if (!t) {
                a.errors.push(`melee table missing`);
                return;
              }
              for (
                n = t.g.concat(t.a, [t.low, t.iai, t.rise]), i = 0;
                i < n.length;
                i++
              )
                if (((s = n[i]), !s.dive && s.w)) {
                  if (
                    ((r = (e.art.player[s.anim] || []).length),
                    s.w.length !== r)
                  ) {
                    a.errors.push(
                      `swing ` +
                        s.anim +
                        `: ` +
                        s.w.length +
                        ` weights for ` +
                        r +
                        ` poses`,
                    );
                    continue;
                  }
                  for (o = 0, c = 0; o < s.w.length; o++) c += s.w[o];
                  (c !== s.dur &&
                    a.errors.push(
                      `swing ` +
                        s.anim +
                        `: weights sum ` +
                        c +
                        ` but dur ` +
                        s.dur,
                    ),
                    (l = t.poseAt(s, r, s.hit)),
                    s.impact != null &&
                      l !== s.impact &&
                      a.errors.push(
                        `swing ` +
                          s.anim +
                          `: pose ` +
                          l +
                          ` on hit frame, wanted ` +
                          s.impact,
                      ));
                }
            }),
            p(`a11y`, function () {
              var t = e.save.settings,
                n = t.flashes,
                r = t.readable,
                i = e.post.flash;
              (e.screens.has(`warn`) ||
                a.errors.push(`a11y: no warning screen`),
                (!e.save.data.seen || !(`warn` in e.save.data.seen)) &&
                  a.errors.push(`a11y: seen.warn missing`),
                (t.flashes = !1),
                (e.post.flash = 0),
                e.post.hit(0.9, `#ffffff`),
                e.post.flash > 0.11 &&
                  a.errors.push(
                    `a11y: reduced flashes let ` + e.post.flash + ` through`,
                  ),
                (e.post.flash = 0),
                e.fx.bolt(),
                e.post.flash > 0 &&
                  a.errors.push(`a11y: lightning still flashed the screen`),
                (t.flashes = !0),
                (e.post.flash = 0),
                e.post.hit(0.9, `#ffffff`),
                e.post.flash < 0.89 &&
                  a.errors.push(`a11y: flashes on but the flash was clamped`),
                (t.readable = !0),
                e.font.readable() ||
                  a.errors.push(`a11y: readable text not seen by the font`),
                e.font.draw(s, `READABLE 0123`, 8, 8, { s: 1, col: `#6a5a92` }),
                (t.flashes = n),
                (t.readable = r),
                (e.post.flash = i),
                e.fx.clear());
            }),
            l = 0;
          l < e.levels.count;
          l++
        )
          for (d = 1; d <= e.levels.stages(l); d++)
            p(
              `area ` + (l + 1) + ` stage ` + d,
              (function (t, r) {
                return function () {
                  var i,
                    o,
                    s = `a` + (t + 1) + `s` + r;
                  (window.__goto(`play`, t, r),
                    e.engine.step(n),
                    (i = u.world),
                    (o = D(i)),
                    a.stages.push({
                      id: s,
                      cols: i.cols,
                      foes: u.enemies.length,
                      boss: !!u.boss,
                      gap: o.maxGap,
                      up: o.maxUp,
                      hp: Math.round(u.player.hp),
                      y: Math.round(u.player.y),
                      state: u.state,
                    }),
                    i.exit || a.errors.push(s + `: no rift`),
                    o.maxGap > 5 &&
                      a.errors.push(s + `: gap of ` + o.maxGap + ` tiles`),
                    o.maxUp > 4 &&
                      a.errors.push(s + `: step up of ` + o.maxUp + ` tiles`),
                    i.bossStage &&
                      !u.boss &&
                      a.errors.push(s + `: boss never spawned`),
                    u.player.y > i.ph &&
                      a.errors.push(s + `: player fell out of the world`),
                    u.state !== `play` &&
                      u.state !== `levelup` &&
                      a.errors.push(s + `: state ` + u.state));
                };
              })(l, d),
            );
        for (c = Object.keys(e.screens.map), f = 0; f < c.length; f++)
          p(
            `screen ` + c[f],
            (function (t) {
              return function () {
                ((u.run ||= {
                  score: 12345,
                  coins: 42,
                  kills: 17,
                  level: 6,
                  area: 0,
                  stage: 2,
                  time: 1830,
                  escaped: !0,
                  best: !0,
                  unlocked: !0,
                }),
                  (u.state = t),
                  e.screens.enter(t),
                  e.screens.update(),
                  e.screens.draw(s),
                  a.screens.push(t));
              };
            })(c[f]),
          );
        return (
          (u.run = null),
          (e.save.data.unlocked = o),
          e.save.flush(),
          u.toMenu(),
          (a.ok = a.errors.length === 0),
          a
        );
      }),
      document.readyState === `loading`
        ? document.addEventListener(`DOMContentLoaded`, E, !1)
        : E());
  })(window.NR));
