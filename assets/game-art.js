// Canvas illustrations shared by Phaser scenes. All drawing happens at texture creation.
function drawingTools(ctx) {
    ctx.lineJoin = ctx.lineCap = 'round';

    function gradient(top, bottom, ...colors) {
        const fill = ctx.createLinearGradient(0, top, 0, bottom);
        colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
        return fill;
    }
    function paint(shape, fill, stroke, width = 1.4) {
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (stroke) {
            ctx.lineWidth = width;
            ctx.strokeStyle = stroke;
            ctx.stroke(shape);
        }
    }
    function path(d, ...style) {
        paint(new Path2D(d), ...style);
    }
    function oval(x, y, rx, ry, ...style) {
        const shape = new Path2D();
        shape.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        paint(shape, ...style);
    }
    function pair(draw) {
        ctx.save();
        draw();
        ctx.scale(-1, 1);
        draw();
        ctx.restore();
    }

    function box(x, y, w, h, r, ...style) {
        const shape = new Path2D();
        shape.roundRect(x, y, w, h, r);
        paint(shape, ...style);
    }
    return { gradient, paint, path, oval, box, pair };
}

// Draw each volunteer once per outfit, expression and display size. Render from
// curves at 4x, then downsample for the road so small details stay smooth in WebGL.
function volunteerTexture(scene, character, isPlayer2, smiling, preview = false) {
    const key = `volunteer-${character}-${isPlayer2}-${smiling}-${preview}`;
    if (scene.textures.exists(key)) return key;

    const canvas = document.createElement('canvas');
    canvas.width = 64 * 4;
    canvas.height = 88 * 4;
    const ctx = canvas.getContext('2d');
    ctx.scale(4, 4);
    ctx.translate(32, 52);
    drawVolunteer(ctx, character, isPlayer2, smiling);

    const scale = preview ? 4 : 1;
    const texture = scene.textures.createCanvas(key, 64 * scale, 88 * scale);
    const output = texture.getContext();
    output.imageSmoothingQuality = 'high';
    output.drawImage(canvas, 0, 0, 64 * scale, 88 * scale);
    texture.refresh();
    return key;
}

function drawVolunteer(ctx, character, isPlayer2, smiling) {
    const female = character === 'female';
    const ink = '#111b30';
    const hair = female ? (isPlayer2 ? '#8d3526' : '#502335') : '#49282a';
    const hairLight = female ? (isPlayer2 ? '#df7736' : '#a2463c') : '#88422a';
    const skinShadow = isPlayer2 ? '#aa5431' : '#e98550';
    const skin = isPlayer2 ? '#ec9958' : '#ffbd80';
    const irisOuterColor = isPlayer2 ? '#102d3a' : '#251b27';
    const lipOutline = '#551e26';
    const accent = female ? (isPlayer2 ? '#9862ff' : '#ef3882') : (isPlayer2 ? '#3783ed' : '#ef4134');
    const accentLight = female ? '#ff9acb' : (isPlayer2 ? '#86d9ff' : '#ff9253');
    const vest = isPlayer2 ? '#ffa529' : '#d1f431';
    const vestShade = isPlayer2 ? '#df551c' : '#7eb62b';
    const { path, oval, pair } = drawingTools(ctx);

    // High ponytail behind the collar. Both faces turn slightly towards travel.
    oval(0, 30, 23, 4, '#0007');
    if (female) {
        path('M-10 -36 C-15 -51 -29 -45 -27 -34 Q-25 -24 -31 -23 Q-27 -19 -22 -22 L-24 -18 Q-11 -18 -14 -32Z', hair, ink, 1.8);
        path('M-25 -31 C-29 -45 -14 -45 -16 -34 Q-22 -43 -25 -31 M-24 -26 Q-20 -28 -21 -34 Q-17 -26 -24 -26', hairLight);
        oval(-14, -36, 3, 5, accent, ink);
    }

    // A wide stance, rolled boot tops and thick soles.
    pair(() => {
        path('M0 5 L13 5 L12 13 L15 17 L4 23 L1 13 L0 14Z', '#375276', ink, 1.7);
        path('M2 10 L13 8 L12 12 L6 13 L5 17Z', '#1c304e');
        path('M3 17 L15 15 L14 23 Q22 23 21 30 Q17 33 4 31Z', '#203552', ink, 1.8);
        path('M4 27 L5 18 L12 17 L11 24 L16 24 Q19 24 19 27 Q13 25 9 28Z', '#456987');
        path('M3 16 L15 14 L16 18 L3 20Z', '#8ad5d9', ink);
        path('M4 29 Q12 30 21 28', null, ink, 2.4);
    });

    // Fitted rain jacket and reflective vest. Hands line up with the carried newts.
    pair(() => {
        path('M10 -14 Q18 -16 21 -10 L26 -1 L17 6 L10 -1Z', '#41668a', ink, 1.8);
        path('M17 -7 L20 -8 L25 -1 L17 4 L14 -1 L20 -2Z', '#243450');
        path('M17 0 L25 -5 L28 -1 L19 5Z', '#aff4ec', ink);
        path('M19 4 Q16 -1 19 -2 Q21 -3 23 1 Q28 -3 30 2 Q31 7 26 9 Q19 11 19 4Z', '#4ec3c2', ink, 1.8);
        path('M20 4 Q26 6 29 1 Q29 9 22 8Z', '#21718b');
        path('M23 1 Q25 2 24 4 M26 5 L27 7', null, '#183950', 1.1);
    });
    path('M-15 -12 Q-17 -21 0 -18 Q17 -21 15 -12 L6 -5 H-6Z', '#4c7293', ink, 1.8);
    ctx.save();
    if (female) ctx.scale(0.88, 1);
    path('M-8 -16 L-17 -12 L-14 3 L-15 9 Q0 12 15 9 L14 3 L17 -12 L8 -16Z', vest, ink, 1.8);
    path('M-16 -11 L-12 -7 L-10 6 L13 6 L14 8 Q0 11 -14 8Z', vestShade);
    pair(() => {
        path('M10 -14 L9 2', null, '#ff8925', 6.2);
        path('M10 -14 L9 2', null, '#fffde6', 3.3);
    });
    path('M-13 2 Q1 4 13 2', null, '#ff8925', 6);
    path('M-13 2 Q1 4 13 2', null, '#fffde6', 3.2);
    path('M-9 -15 L1 -4 L9 -15Z', '#23364c', ink);
    path('M1 -4 V10', null, ink, 1.9);
    path('M1 -4 V-1', null, '#f4fffd', 1.1);
    ctx.restore();
    path('M-6 -19 L-5 -14 L1 -8 L6 -14 V-20Z', skinShadow, ink, 1.5);

    // Different silhouettes: a tapered cheek and swept hair, or a square jaw
    // and pronounced chin. Leave space for the brows below the lamp.
    if (female) {
        path('M-14 -20 C-20 -25 -18 -42 -8 -46 Q6 -53 14 -40 Q20 -34 13 -22 L2 -14 Q-7 -12 -14 -20Z', hair, ink, 1.8);
        path('M-12 -34 Q-4 -43 12 -36 L13 -27 Q17 -23 11 -19 Q7 -13 2 -14 Q-5 -15 -10 -22Z', skin, ink, 1.6);
        path('M-8 -28 Q-6 -18 6 -16 Q1 -12 -9 -22Z', skinShadow);
    } else {
        path('M-13 -36 L13 -37 L13 -25 C17 -22 16 -15 12 -14 Q7 -12 0 -14 Q-10 -14 -11 -25Z', skin, ink, 1.8);
        path('M-10 -29 Q-8 -15 12 -15 Q6 -12 -4 -16 Q-11 -18 -10 -29', skinShadow);
        path('M-15 -38 L-14 -24 L-9 -23 L-8 -32 L-3 -36Z', hair, ink);
        path('M-4 -17 L-3 -16 M-1 -16 L0 -15 M9 -16 L10 -16.5', null, '#ad603b', 0.9);
    }
    path('M-9 -27 C-16 -33 -19 -22 -10 -21', skin, ink, 1.6);
    path('M-13 -25 Q-12 -27 -11 -24', null, skinShadow, 1.6);
    if (female) oval(-11, -21, 1.7, 1.7, '#ffe158', ink, 1);

    // Clear whites, small pupils and independently posed eyebrows.
    for (const x of [-2.5, 8]) {
        const radius = x < 0 ? 3.55 : 3;
        oval(x, -27.8, radius, 3.7, '#fffcf4', ink, 1.05);
        oval(x + 0.85, -27.6, 1.45, 2.2, irisOuterColor);
        oval(x + 1.3, -28.6, 0.5, 0.6, '#fff');
    }
    const browWidth = female ? 1.45 : 1.9;
    path(smiling ? 'M-7 -32.5 Q-4 -35.5 1 -33' : 'M-7 -32.5 Q-4 -34 1 -33', null, hair, browWidth);
    path(smiling ? 'M5 -33 Q9 -35 11 -32.5' : 'M6 -33 Q9 -35 11 -33', null, hair, browWidth);
    if (female) {
        path('M-6 -29 L-8 -32 L-4 -31 M10 -31 L13 -32 L11 -29', ink);
        for (const [x, y] of [[-6, -24], [-4, -23], [-7, -22], [10, -23], [12, -24]]) oval(x, y, 0.55, 0.55, '#ae5637');
        path('M3 -28 Q4 -26 6 -26 Q8 -23 3 -23', skin, lipOutline, 1.15);
    } else {
        path('M2 -28 C4 -29 9 -25 7 -23 Q6 -22 2 -23', isPlayer2 ? '#d97842' : '#ff9962', lipOutline, 1.3);
    }
    if (smiling) {
        path('M-4 -22 Q2 -20 11 -22 Q9 -16 4 -16.7 Q0 -16 -4 -22Z', lipOutline, lipOutline, 1.1);
        path('M-2 -21.1 Q4 -19.8 10 -21.2 Q7 -17.5 1 -19Z', '#fffdf0');
        path('M1 -17.8 Q4 -19 6 -17.4 Q4 -16.4 1 -17.8', '#ff7771');
        path('M-5 -21 Q-5 -23 -3 -22.7', null, lipOutline, 1.1);
    } else {
        path('M-2 -20 Q3 -17 9 -20.5', null, lipOutline, 1.6);
        path('M8 -21 Q10 -21.5 10 -20', null, lipOutline, 1.1);
    }

    if (female) {
        path('M-10 -24 Q-15 -29 -14 -38 Q-7 -49 12 -39 Q6 -35 -4 -36 L-10 -30Z', hair);
        path('M-13 -34 C-10 -43 0 -42 6 -40 Q-6 -41 -13 -34', hairLight);
        path('M-16 -38 Q-1 -46 14 -41 L15 -36 Q0 -41 -15 -33Z', accent, ink, 1.5);
        path('M-12 -38 L-4 -40', null, accentLight, 1.5);
    } else {
        oval(-3, -47, 3, 1.8, accent, ink);
        path('M-16 -34 Q-18 -47 -3 -47 Q12 -48 14 -37 L-15 -32Z', accent, ink, 1.8);
        path('M-15 -35 Q-14 -45 -4 -46 Q-10 -43 -8 -36Z', '#42172460');
        path('M-6 -36 Q13 -41 22 -38 Q27 -35 13 -35 Q4 -38 -6 -36Z', accent, ink, 1.5);
        path('M10 -38 Q19 -39 21 -37.5', null, accentLight, 1.2);
    }
    // Headlamps and reflective bands stay distinct for each teammate.
    oval(3, -40.5, 5.3, 4.9, '#455779', ink, 1.5);
    oval(3.5, -40.6, 3.55, 3.55, '#ffbc36', ink, 1);
    oval(3.4, -41.3, 2.5, 2.6, '#ffffde');
}

function createVolunteer(scene, character, isPlayer2 = false, preview = false) {
    const key = volunteerTexture(scene, character, isPlayer2, false, preview);
    return scene.add.image(0, 0, key).setOrigin(0.5, 52 / 88).setDisplaySize(64, 88);
}

// The feet slide back by exactly the distance travelled during the stance
// part of a stride, then lift and swing forward. Diagonal pairs alternate.
const NEWT_STRIDE = 22;
const NEWT_FRAMES = 32;

function createNewtAtlas(scene) {
    if (scene.textures.exists('walking-newt')) return;
    const atlas = scene.textures.createCanvas('walking-newt', 1024, 320);
    const ctx = atlas.getContext();
    for (let i = 0; i <= NEWT_FRAMES; i++) {
        const x = 128 * (i % 8);
        const y = 64 * Math.floor(i / 8);
        ctx.save();
        ctx.translate(x + 64, y + 32);
        ctx.scale(2, 2);
        const resting = i === NEWT_FRAMES;
        if (resting) ctx.scale(0.72, 0.72);
        drawNewt(ctx, i / NEWT_FRAMES, resting);
        ctx.restore();
        atlas.add(resting ? 'rest' : i, 0, x, y, 128, 64);
    }
    atlas.refresh();
}

function drawNewt(ctx, stride, resting) {
    const { oval, path, paint, gradient } = drawingTools(ctx);
    const phase = stride * 2 * Math.PI;
    const outline = '#30190f';
    // A lateral wave propagates down the spine and grows towards the tail.
    function spine(x) {
        const tail = Math.max(0, -x - 6);
        if (resting) return -0.012 * tail * tail;
        return (1.65 + 0.26 * tail) * Math.sin(phase + x * 0.17);
    }
    oval(5, 1.7, 20, 6.5, '#0006');
    for (const front of [true, false]) {
        for (const side of [-1, 1]) {
            const joint = front ? 10 : -6;
            const t = (stride + (side > 0 ? 0.5 : 0) + (front ? 0 : 0.5)) % 1;
            const swing = Math.max(0, (t - 0.55) / 0.45);
            const reach = t < 0.55 ? 0.275 - t : -0.275 * Math.cos(Math.PI * swing);
            const x = joint + (front ? 1 : -2) + (resting ? 0 : NEWT_STRIDE * reach);
            const y = side * (resting ? 7 : 10 - 2.5 * Math.sin(Math.PI * swing));
            const elbow = (x + joint) / 2 + (front ? -3 : 3);
            const leg = `M${joint} ${spine(joint)} L${elbow} ${side * 6} L${x} ${y}`;
            path(leg, null, outline, 4.1);
            path(leg, null, '#d66922', 3);
            path(leg, null, '#ffa548', 1.1);
            const toes = front ? 4 : 5;
            for (let i = 0; i < toes; i++) {
                const angle = (front ? 0.9 : 1.4) + (i / (toes - 1) - 0.5) * 1.8;
                path(`M${x} ${y} l${3.1 * Math.cos(angle)} ${side * 3.1 * Math.sin(angle)}`, null, '#ffad54', 0.95);
            }
        }
    }
    function body(inset) {
        const shape = new Path2D();
        for (const sign of [-1, 1]) {
            for (let j = 0; j <= 45; j++) {
                const x = sign < 0 ? j - 30 : 15 - j;
                const r = x < -6 ? 0.3 + (x + 30) * 0.14 : 3.65 + 1.1 * Math.sin((x + 6) / 6);
                shape.lineTo(x, spine(x) + sign * Math.max(0.08, r - inset));
            }
        }
        shape.closePath();
        return shape;
    }
    paint(body(0), '#ff9325', outline, 1.1);
    paint(body(1.15), gradient(-5, 5, '#e89845', '#93512d', '#552f23'));
    for (let x = -21; x < 14; x += 2) {
        const y = spine(x);
        oval(x, y - 0.65, 0.85, 0.48, '#ffcf8199');
        if (x > -7) oval(x, y + Math.sin(x * 7) * 2, 0.55, 0.6, '#512819bb');
    }
    ctx.translate(18, spine(15));
    ctx.rotate(resting ? 0 : Math.cos(phase + 2.55) * 0.15);
    path('M-6 -3 Q-3 -6 2 -5.5 C10 -5 10 5 2 5.5 Q-3 6 -6 3', '#ff9c38', outline, 1.1);
    oval(-0.5, -0.4, 7, 4.8, gradient(-5, 5, '#edab5d', '#ac6436', '#6c371f'));
    oval(2, -1.4, 3.3, 1, '#ffdb9177');
    for (const sign of [-1, 1]) {
        oval(2, sign * 4.1, 2.3, 1.85, '#ffcf60', outline, 0.7);
        oval(2.4, sign * 4.1, 1.35, 1.15, '#1e100d');
        oval(2.9, sign * 4 - 0.5, 0.55, 0.5, '#fff');
        oval(5.8, sign * 1.8, 0.5, 0.45, outline);
    }
}

// Draw nose-right once, then mirror the complete vehicle including the beams.
// The solid body fits the existing 90x35, 140x45 or 50x20 collision area.
function createVehicle(scene, type, color, dir) {
    const key = `traffic-${type}-${color}`;
    if (!scene.textures.exists(key)) {
        const texture = scene.textures.createCanvas(key, 512, 144);
        const ctx = texture.getContext();
        ctx.scale(2, 2);
        ctx.translate(96, 36);
        drawVehicle(ctx, type, '#' + color.toString(16).padStart(6, '0'));
        texture.refresh();
    }
    return scene.add.image(0, 0, key).setOrigin(96 / 256, 0.5).setScale(dir * 0.5, 0.5);
}

function drawVehicle(ctx, type, color) {
    const { gradient, oval, path, box } = drawingTools(ctx);
    const truck = type === 'truck';
    const bike = type === 'motorbike';
    const half = truck ? 70 : bike ? 25 : 45;
    const ink = '#080f1c';
    const paint = gradient(-18, 18, '#c5e7ff', color, color, color, '#192335');
    const glass = gradient(-14, 14, '#74adcd', '#21455f', '#0a1728', '#203a53');
    const metal = gradient(-22, 22, '#e6f7ff', '#8297ad', '#506075', '#232e44');
    oval(0, 4, half + 3, bike ? 12 : truck ? 25 : 21, '#0007');
    if (bike) {
        box(-25, -4, 50, 8, 4, metal, ink, 2);
        box(-20, -6, 38, 12, 5, paint, ink);
        oval(14, 0, 8, 7, color, ink);
        path('M10 -6 Q20 0 10 6Z', glass, '#9cc4dc', 1);
        path('M11 -11 V11', null, '#8ba0ae', 2);
        for (const s of [-1, 1]) {
            path(`M-9 ${s * 4} L1 ${s * 9} L11 ${s * 8}`, null, ink, 5);
            path(`M-9 ${s * 4} L1 ${s * 9} L9 ${s * 8}`, null, '#688097', 2);
            box(-15, 6 * s - 1, 10, 2, 1, '#a2bfd5');
        }
        oval(-5, 0, 8, 7, '#28364b', ink);
        path('M-7 -5 L-10 0 L-7 5', null, '#ffe282', 2);
        oval(3, 0, 7, 6.6, gradient(-6, 6, '#ffffff', '#d2dce9', '#657694'), ink);
        path('M5 -5 Q12 0 5 5 L4 0Z', glass, ink, 1);
    } else {
        for (const x of truck ? [-55, -39, 13, 55] : [-29, 27]) {
            for (const s of [-1, 1]) box(x - 6, s * (truck ? 21 : 16) - 2, 12, 4, 1.5, '#344458', ink);
        }
        if (truck) {
            box(6, -14, 36, 28, 3, metal, ink);
            box(-70, -22, 91, 44, 3, metal, ink, 2);
            box(-66, -20, 85, 39, 2, gradient(-20, 20, '#94b4c9', '#ced9df', '#9fb5c6', '#667d95'));
            for (let i = -62; i < 18; i += 6) {
                box(i, -17, 2, 34, 1, '#152e4638');
                box(i + 2, -17, 1, 34, 0.5, '#ffffff88');
            }
            box(24, -21, 46, 42, 8, paint, ink, 2);
            box(27, -17, 18, 34, 4, color, '#ffffff88', 1);
            box(30, -10, 7, 20, 2, metal, ink, 0.8);
            path('M45 -17 L59 -17 Q66 0 59 17 H45 Q51 0 45 -17Z', glass, ink);
            path('M49 -14 L60 -7 L60 0 L49 -8Z', '#ffffff38');
        } else {
            path('M-44 -10 Q-43 -17 -34 -17 H26 Q45 -17 45 -8 V8 Q45 17 26 17 H-34 Q-43 17 -44 10Z', paint, ink, 1.8);
            path('M-34 -11 Q-13 -18 11 -14 L25 -11 Q30 0 25 11 L11 14 Q-13 18 -34 11 Q-30 0 -34 -11Z', glass, ink);
            path('M-31 -9 L-13 -5 V5 L-31 9 M8 -11 L25 -9 M8 11 L25 9', null, ink, 1.4);
            path('M-28 -10 L-20 -11 L0 12 L-8 12Z M5 -12 L13 -12 L26 4 L25 11Z', '#cdefff44');
            path('M-20 -10 Q-6 -13 9 -11 Q14 0 9 11 Q-6 13 -20 10 Q-17 0 -20 -10Z', paint, ink, 1.2);
            box(-14, -9, 18, 18, 4, glass, '#def2ff99', 0.8);
            path('M-12 -8 H-7 L3 5 V8 H0Z', '#c7f0ff44');
            path('M43 -5 Q44 0 43 5', null, ink, 2);
        }
        for (const s of [-1, 1]) {
            ctx.save();
            ctx.scale(1, s);
            if (truck) {
                box(40, 16, 15, 3, 1, ink);
                box(52, 19, 4, 7, 1.5, color, ink);
                for (const x of [-64, -24, 15, 30, 62]) box(x, 19, 3, 2, 0.5, '#ffc44a');
            } else {
                path('M-37 15 Q0 17 34 15 M27 9 L39 6', null, '#ffffff8a', 1);
                path('M15 14 L12 21 Q18 22 19 15Z', color, ink, 1);
                path('M-40 7 L-38 13 L-32 15', null, '#ff594b', 2);
                path('M40 7 L39 12 L32 14', null, '#f0ffff', 2);
            }
            ctx.restore();
        }
    }

    for (const y of bike ? [0] : truck ? [-14, 14] : [-10, 10]) {
        const beam = ctx.createLinearGradient(half, 0, half + 80, 0);
        beam.addColorStop(0, '#c8f3ff63');
        beam.addColorStop(1, '#a2dfff00');
        path(`M${half - 3} ${y - 3} l83 -15 v36 l-83 -15Z`, beam);
        ctx.shadowBlur = 13;
        ctx.shadowColor = '#a4e7ff';
        box(half - 5, y - 3.5, 4, 7, 2, '#efffff');
        ctx.shadowColor = '#ff1400';
        box(-half + 1, y - 3.5, 3.5, 7, 1.5, '#ff3933');
        ctx.shadowBlur = 0;
        box(-half + 1, y - 2, 1.2, 4, 0.6, '#ffbbb0');
    }
}
// Keep the pictogram and lettering separate so both survive at phone size.
function crossingSignTexture(scene, horizontal) {
    const key = horizontal ? 'newt-sign-wide' : 'newt-sign-tall';
    if (scene.textures.exists(key)) return key;
    const w = horizontal ? 128 : 80;
    const h = horizontal ? 46 : 108;
    const texture = scene.textures.createCanvas(key, w * 3, h * 3);
    const ctx = texture.getContext();
    ctx.scale(3, 3);
    const { box, path, oval, gradient } = drawingTools(ctx);
    const black = '#11171c';
    const yellow = '#ffda36';

    // Short galvanized post and rounded warning diamond.
    if (!horizontal) box(37, 51, 6, 56, 1, '#a6b9bd', black, 1.5);
    ctx.save();
    ctx.translate(horizontal ? 23 : 40, horizontal ? 23 : 35);
    if (horizontal) ctx.scale(0.65, 0.65);
    ctx.rotate(Math.PI / 4);
    box(-25, -25, 50, 50, 4, gradient(-25, 25, '#fff16a', yellow, '#ffb719'), black, 1.5);
    box(-22, -22, 44, 44, 2.5, null, black, 2.4);

    // Top-down newt with a broad head, splayed feet and a tapering S-shaped tail.
    ctx.rotate(-Math.PI / 2);
    path('M-19 15 C-9 11 -23 4 -14 -2 Q-9 -6 -3 -5 Q3 -6 9 -4 C17 -11 24 3 15 6 Q12 7 9 4 Q1 6 -5 4 C-17 0 -9 11 -19 15Z', black);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side);
        path('M7 2 L5 9 L11 12 M-5 2 L-9 9 L-4 13', null, black, 3.6);
        path('M13 9 L11 12 L15 13 M11 12 L11 16 M-7 16 L-4 13 L-1 15 M-4 13 L-4 17', null, black, 2);
        oval(15, 3, 1.1, 1.1, yellow);
        ctx.restore();
    }
    ctx.restore();

    // Use system bold lettering to avoid a font download before baking the sign.
    const x = horizontal ? 47 : 1;
    const y = horizontal ? 6 : 69;
    box(x, y, 78, 34, 4, yellow, black, 1.5);
    box(x + 2.5, y + 2.5, 73, 29, 2, null, black, 1.2);
    ctx.fillStyle = black;
    ctx.textAlign = 'center';
    ctx.font = '900 14px Arial, sans-serif';
    ctx.fillText('NEWT', x + 39, y + 16);
    ctx.font = '900 13px Arial, sans-serif';
    ctx.fillText('CROSSING', x + 39, y + 29, 67);
    texture.refresh();
    return key;
}

// Bake the rainy landscape once per scene, independent of the frame rate.
function drawHabitat(scene) {
    const { width, height } = scene.scale;
    const texture = scene.textures.createCanvas('habitat', width, height);
    const ctx = texture.getContext();
    const { gradient, box, oval, path, paint } = drawingTools(ctx);
    const top = scene.topSafe;
    const bottom = scene.botSafe;
    const rand = Math.random;
    const scale = Math.min(1.3, top / 145);

    // Misty layers of evergreen silhouettes, with lighter tips on the near trees.
    box(0, 0, width, top, 0, gradient(0, top, '#112842', '#41676c', '#152934'));
    function pine(x, y, h, shade, light) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale((0.72 + rand() * 0.7) * h / 100, h / 100);
        box(-2, -70, 4, 72, 1, shade);
        for (let tier = 0; tier < 9; tier++) {
            const w = 6 + (8 - tier) * 2.45;
            const base = -14 - tier * 9 + rand() * 5;
            for (const s of [-1, 1]) {
                const tip = (0.77 + rand() * 0.43) * s * w;
                const bough = new Path2D();
                bough.moveTo(0, base - 15);
                bough.quadraticCurveTo(tip * 0.5, base - 1, tip, base + 3);
                for (let j = 5; j >= 0; j--) {
                    bough.lineTo(tip * j / 6, base + 2 - rand() * 6);
                    bough.lineTo(tip * j / 6, base + 4 - rand() * 2);
                }
                paint(bough, shade);
                path(`M0 ${base - 15} Q${tip / 2} ${base - 1} ${tip} ${base + 3} L0 ${base - 7}Z`, light);
            }
        }
        ctx.restore();
    }
    function oak(x, y, h) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(h / 100, h / 100);
        path('M-7 0 Q-1 -22 -8 -40 L-30 -65 L-4 -47 L6 -80 L4 -40 L31 -59 L6 -31 Q3 -17 8 0Z', '#101f22');
        for (let i = 0; i < 22; i++) {
            const dx = (rand() - 0.5) * 76;
            const dy = -58 - rand() * 28 + Math.abs(dx) * 0.42;
            const radius = 10 + rand() * 12;
            const leaves = gradient(dy - radius, dy + radius, '#357151', '#194a38', '#0a2c29');
            oval(dx, dy, radius, radius * 0.8, leaves);
            for (let j = 0; j < 12; j++) {
                const a = rand() * Math.PI * 2;
                oval(dx + radius * Math.cos(a), dy + radius * 0.7 * Math.sin(a), 4, 4, leaves);
            }
        }
        ctx.restore();
    }
    const layers = [['#234950', '#376066'], ['#12393d', '#1d5050'], ['#092929', '#17493e']];
    layers.forEach(([shade, light], i) => {
        const spacing = 14 + i * 13;
        for (let x = -25; x < width + 35; x += spacing * (0.55 + rand())) {
            const height = top * (0.48 + rand() * 0.47) * (1 - 0.08 * i);
            if (i === 2 && rand() < 0.28) oak(x, top, height * 0.83);
            else pine(x, top * (0.81 + 0.09 * i), height, shade, light);
        }
        if (i < 2) box(0, 0, width, top, 0, gradient(0, top, '#93d9d500', '#73bfb833', '#4b959b55'));
    });
    box(0, 0, width, top, 0, gradient(0, top, '#07183080', '#16263100', '#06231855'));
    box(0, top - 35 * scale, width, 35 * scale, 0, gradient(top - 35 * scale, top, '#0a232000', '#092521', '#071a1e'));

    // Reservoir, a broken column of reflected light and rings from the rain.
    box(0, bottom, width, top, 0, gradient(bottom, height, '#0a333f', '#176379', '#124867', '#092744'));
    for (let i = 0; i < width * top / 85; i++) {
        const x = rand() * width;
        const y = bottom + rand() * top;
        const shine = Math.max(0, 1 - Math.abs(x - width * 0.63) / (width * 0.2));
        ctx.globalAlpha = 0.05 + rand() * (0.16 + shine * shine * 0.6);
        oval(x, y, 2 + rand() * 21, 0.25 + rand(), rand() < 0.55 ? '#a1f3ff' : '#042744');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < width * top / 3900; i++) {
        const x = rand() * width;
        const y = bottom + rand() * top;
        const r = 3 + 12 * rand();
        oval(x, y, r, r * 0.23, null, '#94ecff55', 0.9);
        oval(x, y, r * 0.58, r * 0.12, null, '#94ecff44', 0.7);
    }

    // Moss, shore rocks and sedges on the two verges.
    for (const water of [false, true]) {
        for (let x = -8; x < width + 14; x += 5 + rand() * 13) {
            const y = water ? bottom + 3 : top - 5;
            const r = (3 + rand() * 12) * scale;
            if (water) oval(x, y + r * 0.45, r * 1.4, r * 0.45, null, '#87e3eb66', 1);
            oval(x, y, r, r * 0.72, gradient(y - r, y + r, '#718886', '#354952', '#0d2432'), '#102b30', 1);
            if (!water || rand() < 0.26) {
                for (let j = 0; j < 12; j++) {
                    const dx = (rand() - 0.5) * 39 * scale;
                    const dy = (water ? 1 : -1) * (5 + rand() * 20) * scale;
                    const leaf = water ? '#488979' : j < 7 ? '#176049' : '#468848';
                    path(`M${x} ${y} q${dx / 3} ${dy} ${dx} ${dy} q${-dx / 2} 0 ${-dx + 4} ${-dy}Z`, leaf);
                }
            }
        }
    }

    // Wet asphalt. Keep the busiest textures off the playing surface.
    box(0, top, width, scene.roadHeight, 0, gradient(top, bottom, '#192730', '#28313b', '#1a2330', '#283644', '#182630'));
    for (let i = 0; i < width * scene.roadHeight / 60; i++) {
        ctx.fillStyle = rand() > 0.5 ? '#abbfcc12' : '#0000001c';
        ctx.fillRect(rand() * width, top + rand() * scene.roadHeight, rand() * 5, 1);
    }
    for (const edge of [top, bottom]) box(0, edge - 1.5, width, 3, 0, '#98cec8');
    for (let lane = 1; lane < 4; lane++) {
        const y = top + lane * scene.laneHeight;
        if (lane === 2) {
            for (const offset of [-3, 2]) box(0, y + offset, width, 2, 0, '#e6ae48b3');
        } else {
            for (let x = 16; x < width; x += 65) box(x, y - 1.5, 30, 3, 1, '#ccdee38c');
        }
    }
    texture.refresh();
    scene.add.image(0, 0, 'habitat').setOrigin(0);
    scene.events.once('shutdown', () => scene.textures.remove('habitat'));
}
