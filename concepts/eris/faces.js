// The eight mask expressions from Koji's art (reference/expressions.png), drawn on a canvas.
// Used for ERIS's visor and for the buttons in the viewer.
{
  const W = 512, H = 678, S = 1506;          // canvas size, and pixels per metre on the visor
  const X = x => W / 2 + x * S, Y = y => H - y * S;
  const BLUE = '#80c0ff', RED = '#f86666';
  // ears: lift (0 back, 1 up); tilt: head roll; nod: head pitch; fx: floating symbols
  const FACES = {
    neutral: { label: 'Neutral', ears: .47 }, happy: { label: 'Happy', ears: .47, tilt: .05 }, love: { label: 'Love', ears: .95, tilt: -.1, fx: 'hearts' },
    surprised: { label: 'Surprised', ears: .95, nod: -.1, fx: 'bangs' }, confused: { label: 'Confused', ears: .02, tilt: .2 }, speechless: { label: 'Speechless', ears: .02, fx: 'dots' },
    angry: { label: 'Angry', ears: .02, nod: .12, fx: 'anger' }, alert: { label: 'Alert', ears: .04 },
  };
  function draw(c, name, { open = 1, look = 0, t = 0 } = {}) {
    c.save(); c.clearRect(0, 0, W, H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    // Path helper in metres around a centre; `open` squashes eyes shut for blinks and changes
    const path = (cx, cy, squash, f) => { c.save(); c.translate(X(cx), Y(cy)); c.scale(S, -S * squash); c.beginPath(); f(); c.closePath(); c.restore(); c.fill(); };
    const ink = col => { c.fillStyle = c.shadowColor = col; c.shadowBlur = 16; };
    const eyes = (f, dy = 0) => [-1, 1].forEach(s => path(s * .063 + look * .012, .24 + dy, Math.max(.04, open), () => f(s)));
    const oval = (rx, ry) => c.ellipse(0, 0, rx, ry, 0, 0, 7);
    ink(BLUE);
    if (name === 'neutral') eyes(() => { c.moveTo(-.034, .03); c.quadraticCurveTo(-.034, .05, -.02, .054); c.quadraticCurveTo(0, .058, .02, .054); c.quadraticCurveTo(.034, .05, .034, .03); c.bezierCurveTo(.038, -.02, .024, -.058, 0, -.058); c.bezierCurveTo(-.024, -.058, -.038, -.02, -.034, .03); });
    if (name === 'happy' || name === 'love') eyes(() => { c.moveTo(-.043, -.034); c.bezierCurveTo(-.036, .055, .036, .055, .043, -.034); c.bezierCurveTo(.022, -.008, -.022, -.008, -.043, -.034); });
    if (name === 'love') { c.strokeStyle = c.shadowColor = '#ff5f6e'; c.lineWidth = 5; c.shadowBlur = 8; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s * .07 + (i - 3) * .0105, y = .182 - Math.abs(i - 3) * .0012; c.beginPath(); c.moveTo(X(x - .003), Y(y - .012)); c.lineTo(X(x + .003), Y(y + .012)); c.stroke(); } }
    if (name === 'surprised') {
      eyes(() => oval(.033, .056));
      path(0, .052, .55 + .45 * open, () => { c.moveTo(-.066, -.02); c.bezierCurveTo(-.08, .05, -.04, .058, 0, .055); c.bezierCurveTo(.04, .052, .08, .02, .064, -.02); c.bezierCurveTo(.04, -.056, -.04, -.056, -.066, -.02); });
    }
    if (name === 'confused') {
      path(-.063 + look * .012, .235, open, () => oval(.031, .056));
      path(.062 + look * .012, .222, open, () => { c.moveTo(-.036, .022); c.quadraticCurveTo(.004, .022, .037, .042); c.bezierCurveTo(.04, -.02, .022, -.05, .002, -.05); c.bezierCurveTo(-.022, -.05, -.036, -.01, -.036, .022); });
      c.save(); c.translate(X(.088), Y(.335)); c.rotate(.3 + Math.sin(t * 2.4) * .12); c.strokeStyle = BLUE; c.lineWidth = 25; c.beginPath(); c.arc(0, -18, 31, Math.PI * 1.02, Math.PI * 2.3); c.quadraticCurveTo(2, 18, 0, 34); c.stroke(); c.fillRect(-13, 50, 26, 24); c.restore();
    }
    if (name === 'speechless') {
      c.shadowBlur = 8; for (const s of [-1, 1]) path(s * .063 + look * .012, .225, 1, () => oval(.0065, .0065 * Math.max(.2, open)));
      if (t % 1.6 < 1.15) for (const x of [.099, .121]) c.fillRect(X(x) - 13, Y(.275), 26, 54);
    }
    if (name === 'angry') {
      ink(RED); eyes(s => { c.moveTo(s * -.032, .022); c.quadraticCurveTo(s * .008, .026, s * .033, .054); c.bezierCurveTo(s * .042, -.01, s * .026, -.054, s * .002, -.054); c.bezierCurveTo(s * -.022, -.054, s * -.034, -.014, s * -.032, .022); });
      const j = Math.sin(t * 34) * .0015;
      path(0, .046 + j, 1, () => { c.moveTo(-.1, .034); c.quadraticCurveTo(-.094, .05, -.08, .046);
        for (const [x, y] of [[-.07, .018], [-.058, .034], [-.042, .008], [-.024, .026], [-.004, .004], [.016, .026], [.032, .008], [.05, .034], [.062, .02]]) c.lineTo(x, y);
        c.quadraticCurveTo(.076, .052, .092, .044); c.quadraticCurveTo(.106, .03, .084, .006);
        for (const [x, y] of [[.066, -.006], [.056, .002], [.046, -.026], [.028, -.012], [.014, -.036], [-.004, -.016], [-.022, -.036], [-.036, -.01], [-.054, -.024], [-.064, .002]]) c.lineTo(x, y);
        c.quadraticCurveTo(-.09, .01, -.1, .034); });
    }
    if (name === 'alert') {
      const k = .5 + .5 * Math.cos(t * 6); c.shadowBlur = 0; c.fillStyle = `rgb(${40 + 17 * k},${138 + 23 * k},${225 + 30 * k})`; c.fillRect(0, 0, W, H);
      ink('#ffffff'); c.save(); c.translate(X(-.01), Y(.245)); c.rotate(.1); c.scale(1, .3 + .7 * open);
      c.beginPath(); c.moveTo(-34, -186); c.quadraticCurveTo(4, -204, 38, -182); c.quadraticCurveTo(30, -40, 16, 62); c.quadraticCurveTo(0, 74, -16, 62); c.quadraticCurveTo(-32, -40, -34, -186); c.fill();
      c.beginPath(); c.ellipse(0, 122, 24, 28, 0, 0, 7); c.fill(); c.restore();
    }
    // Soft studio highlight at the upper corner
    c.shadowBlur = 0; const g = c.createRadialGradient(X(.112), Y(.352), 0, X(.112), Y(.352), 74); g.addColorStop(0, 'rgba(235,240,248,.62)'); g.addColorStop(.35, 'rgba(200,206,216,.2)'); g.addColorStop(1, 'rgba(200,206,216,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  }
  ERIS.faces = { FACES, draw, W, H, S };
}
