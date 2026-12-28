// Diagrams of the endpoints-divert docs pages, drawn with the light theme of style.mjs.
// Each entry has the same fields as the entries of covers.mjs.
//
// The Divert pages use Messages (https://github.com/okteto/messages), the
// application of the Divert quickstart: the Shared Namespace (Staging) runs the
// whole application, and Cindy's Overlay Namespace runs only the services she
// changes. Gray rows are shared services, teal rows are Cindy's. Each diagram
// has a wide version and a stacked version for phones, and shows only the
// services that its page explains.
//
// The files of these diagrams have the +1.52 suffix: the docs of 1.51 and
// earlier keep the diagrams of the Movies application, without the suffix.

import { C, text, icon, logo, box, circle } from '../style.mjs';

const MESSAGES = 'messages-staging.okteto.dev/v2/messages';
const ACCOUNTS = 'messages-staging.okteto.dev/v2/accounts';
const ROW = 52;

// A rounded polyline, with an arrowhead at its end unless head is false.
function path(points, { color = C.dim, head = true, dashed = false } = {}) {
  const r = 14;
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === points.length - 1) { d += ` L${x} ${y}`; break; }
    const [px, py] = points[i - 1];
    const [nx, ny] = points[i + 1];
    const l1 = Math.hypot(x - px, y - py);
    const l2 = Math.hypot(nx - x, ny - y);
    const k1 = Math.min(r, l1 / 2) / l1;
    const k2 = Math.min(r, l2 / 2) / l2;
    d += ` L${x - (x - px) * k1} ${y - (y - py) * k1} Q${x} ${y} ${x + (nx - x) * k2} ${y + (ny - y) * k2}`;
  }
  let out = `<g fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"${dashed ? ' stroke-dasharray="10 10"' : ''}/>`;
  if (head) {
    const [x1, y1] = points[points.length - 2];
    const [x2, y2] = points[points.length - 1];
    const a = Math.atan2(y2 - y1, x2 - x1);
    const s = 13;
    out += `<path d="M${x2 - s * Math.cos(a - 0.6)} ${y2 - s * Math.sin(a - 0.6)} L${x2} ${y2} L${x2 - s * Math.cos(a + 0.6)} ${y2 - s * Math.sin(a + 0.6)}"/>`;
  }
  return `${out}</g>`;
}
const line = (points, color = C.dim) => path(points, { color, head: false });

// The endpoint of the Shared Namespace, without a divert header (blue) and
// with Cindy's divert header (teal, two lines).
// The baggage line is the detail of the request, so it's smaller than the URL.
const bluePill = (x, cy, w, url = MESSAGES) => box(x, cy - 24, w, 48, { color: C.blue, radius: 24, strokeWidth: 3 })
  + text(url, x + w / 2, cy + 6, 18, { color: C.blue });
const tealPill = (x, cy, w, url = MESSAGES) => box(x, cy - 38, w, 76, { color: C.teal, radius: 26, strokeWidth: 3 })
  + text(url, x + w / 2, cy - 7, 18, { color: C.teal }) + text('baggage: okteto-divert=cindy', x + w / 2, cy + 22, 16, { color: C.teal });

// A Namespace: Staging (the Shared Namespace) or Cindy (her Overlay
// Namespace), with the Kubernetes mark and its name on its top edge. The mark
// sits at the left of the edge, not in the middle, because the connections
// between the two Namespaces cross the middle of the edge.
// The mark and the name always go at the left of the top edge, in every
// diagram: arrows enter a Namespace through its left border, or through its
// top edge at the right of the name, never over it.
function ns(x, y, w, h, kind) {
  const label = kind === 'shared' ? 'Staging' : 'Cindy';
  let out = box(x, y, w, h, { color: C.blue, radius: 20 });
  out += `<rect x="${x + 22}" y="${y - 5}" width="${label.length * 15 + 72}" height="10" fill="${C.background}"/>`;
  // Both are Namespaces, so both carry the Kubernetes mark.
  out += logo('kubernetes', x + 50, y, 50);
  return out + text(label, x + 82, y + 9, 26, { anchor: 'start' });
}

// A dashed subsystem or database server inside a Namespace, titled on its top edge.
function group(x, y, w, h, title, { right = false, tx: left, color = C.dim } = {}) {
  const tw = title.length * 13.4 + 30;
  const tx = left ?? (right ? x + w - 20 - tw : x + 20);
  return box(x, y, w, h, { color, radius: 16, strokeWidth: 2.5, dashed: true })
    + `<rect x="${tx}" y="${y - 5}" width="${tw}" height="10" fill="${C.background}"/>`
    + text(title, tx + 12, y + 8, 22, { anchor: 'start', color: C.text });
}

// A service or a database: a row with a line icon. Cindy's rows are teal.
function svc(x, y, w, label, { teal = false, ic = 'box' } = {}) {
  const color = teal ? C.teal : C.dim;
  return box(x, y, w, ROW, { color, fill: teal ? '#e2f5f3' : C.row, radius: 12, strokeWidth: 2.5 })
    + icon(ic, x + 28, y + ROW / 2, 26, teal ? C.teal : C.blue) + text(label, x + 50, y + 34, 22, { anchor: 'start' });
}
const db = (x, y, w, label, teal = false) => svc(x, y, w, label, { teal, ic: 'database' });
const label = (string, x, y, { color = C.teal, anchor = 'start' } = {}) => text(string, x, y, 22, { color, anchor });

// ---------------------------------------------------------------------------
// Divert: requests with Cindy's divert header go through the shared
// delivery-api, and its calls to accounts-grpc reach Cindy's, which uses its
// own database.

function overviewWide() {
  const G = 175; // the row of the shared services
  const R = 425; // Cindy's row
  return bluePill(10, G - 50, 420) + tealPill(10, G + 50, 420)
    + ns(460, 80, 730, 190, 'shared')
    + svc(500, G - 26, 190, 'delivery-api') + svc(735, G - 26, 210, 'accounts-grpc') + db(965, G - 26, 190, 'PostgreSQL')
    + path([[430, G - 50], [496, G - 12]], { color: C.blue }) + path([[430, G + 50], [496, G + 12]], { color: C.teal })
    + path([[690, G], [731, G]]) + line([[945, G], [965, G]])
    + ns(460, 330, 730, 190, 'overlay')
    + svc(735, R - 26, 210, 'accounts-grpc', { teal: true }) + db(965, R - 26, 190, 'PostgreSQL', true) + line([[945, R], [965, R]], C.teal)
    + path([[655, G + 26], [655, R], [731, R]], { color: C.teal });
}

function overviewNarrow() {
  // The two endpoints overlap in the middle, and their arrows mirror each other.
  return bluePill(30, 50, 420) + tealPill(150, 135, 420)
    + path([[60, 74], [60, 190], [250, 190], [250, 266]], { color: C.blue }) + path([[540, 173], [540, 190], [350, 190], [350, 266]], { color: C.teal })
    + ns(30, 230, 540, 240, 'shared')
    + svc(170, 270, 260, 'delivery-api') + svc(80, 380, 220, 'accounts-grpc') + db(330, 380, 190, 'PostgreSQL')
    + path([[220, 322], [220, 376]]) + line([[300, 406], [330, 406]])
    + ns(30, 530, 540, 160, 'overlay')
    + svc(80, 584, 220, 'accounts-grpc', { teal: true }) + db(330, 584, 190, 'PostgreSQL', true) + line([[300, 610], [330, 610]], C.teal)
    + path([[430, 296], [545, 296], [545, 500], [250, 500], [250, 580]], { color: C.teal });
}

// ---------------------------------------------------------------------------
// Header Propagation: delivery-api forwards the baggage header, or not.

function propagationWide(propagates) {
  const G = 175; // the row of the shared services
  const R = 425; // Cindy's row
  let out = tealPill(10, G, 420) + path([[430, G], [506, G]], { color: C.teal })
    + ns(460, 80, 730, 190, 'shared') + svc(510, G - 26, 200, 'delivery-api') + svc(925, G - 26, 215, 'accounts-grpc')
    + ns(460, 330, 730, 190, 'overlay') + svc(925, R - 26, 215, 'accounts-grpc', { teal: true });
  if (propagates) {
    out += path([[660, G + 26], [660, R], [921, R]], { color: C.teal }) + label('baggage', 795, R - 16, { anchor: 'middle' });
  } else {
    out += path([[710, G], [921, G]]) + label('no baggage', 813, G - 16, { color: C.dim, anchor: 'middle' });
  }
  return out;
}

function propagationNarrow(propagates) {
  let out = tealPill(30, 55, 540) + path([[300, 93], [300, 196]], { color: C.teal })
    + ns(30, 150, 540, 262, 'shared') + svc(170, 200, 260, 'delivery-api') + svc(170, 310, 260, 'accounts-grpc')
    + ns(30, 472, 540, 152, 'overlay') + svc(170, 522, 260, 'accounts-grpc', { teal: true });
  if (propagates) {
    out += path([[430, 226], [500, 226], [500, 548], [434, 548]], { color: C.teal }) + label('baggage', 486, 450, { anchor: 'end' });
  } else {
    out += path([[300, 252], [300, 306]]) + label('no baggage', 316, 286, { color: C.dim });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Queue Splitting: the delivery subsystem owns its broker, and calls the
// accounts subsystem through its gRPC API.

// The delivery subsystem in a row: API, RabbitMQ, worker, and the database
// they share. It has the same padding on every side, and 50px between its
// dashed border and the services, so the arrows that enter it have room. The
// services are on the side of the accounts subsystem, which they call: at the
// bottom in Staging, and at the top in Cindy's Namespace.
function deliveryWide(y, teal = false) {
  const c = teal ? C.teal : C.dim;
  const r = teal ? y + 36 : y + 122; // the row of the services
  const d = teal ? y + 122 : y + 36; // the row of the database
  const edge = teal ? r + 52 : r;
  return group(150, y, 990, 210, 'Delivery subsystem', { color: c, tx: teal ? 510 : undefined })
    + svc(200, r, 235, 'delivery-api', { teal }) + db(555, r, 180, 'RabbitMQ', teal) + svc(855, r, 235, 'delivery-worker', { teal })
    + path([[435, r + 26], [551, r + 26]], { color: c }) + path([[735, r + 26], [851, r + 26]], { color: c })
    + db(545, d, 200, 'PostgreSQL', teal)
    + line([[270, edge], [270, d + 26], [545, d + 26]], c) + line([[1020, edge], [1020, d + 26], [745, d + 26]], c);
}

function queuesWide(overlay) {
  // Every Namespace keeps 50px above its first subsystem, and 40px below and
  // at the right of its subsystems.
  const T = 195;
  const A = T + 290; // the accounts subsystem
  let out = bluePill(20, 60, 420) + path([[50, 84], [50, T + 148], [196, T + 148]], { color: C.blue })
    + ns(90, 145, 1090, 504, 'shared') + deliveryWide(T)
    + group(150, A, 990, 124, 'Accounts subsystem') + svc(540, A + 36, 210, 'accounts-grpc') + db(890, A + 36, 200, 'PostgreSQL')
    + line([[750, A + 62], [890, A + 62]])
    + path([[317, T + 174], [317, T + 250], [600, T + 250], [600, A + 32]]) + path([[973, T + 174], [973, T + 250], [690, T + 250], [690, A + 32]]);
  if (overlay) {
    out += ns(90, 729, 1090, 300, 'overlay') + deliveryWide(779, true)
      + path([[317, 815], [317, 689], [600, 689], [600, A + 92]], { color: C.teal }) + path([[973, 815], [973, 689], [690, 689], [690, A + 92]], { color: C.teal })
      + tealPill(20, 1110, 420) + path([[50, 1072], [50, 841], [196, 841]], { color: C.teal });
  }
  return out;
}

// The delivery subsystem in a column, with the database on the right. In
// Cindy's Namespace it's upside down, with the worker next to the accounts
// subsystem.
function deliveryNarrow(y, teal = false) {
  const c = teal ? C.teal : C.dim;
  const r = y + 50;
  const [first, last] = teal ? ['delivery-worker', 'delivery-api'] : ['delivery-api', 'delivery-worker'];
  return group(50, y, 540, 312, 'Delivery subsystem', { right: true, color: c })
    + svc(100, r, 230, first, { teal }) + db(100, r + 80, 230, 'RabbitMQ', teal) + svc(100, r + 160, 230, last, { teal })
    + (teal
      ? path([[215, r + 160], [215, r + 136]], { color: c }) + path([[215, r + 80], [215, r + 56]], { color: c })
      : path([[215, r + 52], [215, r + 76]], { color: c }) + path([[215, r + 132], [215, r + 156]], { color: c }))
    + db(355, r + 80, 190, 'PostgreSQL', teal)
    + line([[330, r + 26], [450, r + 26], [450, r + 80]], c) + line([[330, r + 186], [450, r + 186], [450, r + 132]], c);
}

function queuesNarrow(overlay) {
  const A = 532; // the accounts subsystem
  let out = bluePill(110, 50, 420) + path([[260, 74], [260, 226]], { color: C.blue })
    + ns(30, 130, 580, 574, 'shared') + deliveryNarrow(180)
    + group(50, A, 540, 152, 'Accounts subsystem', { right: true }) + svc(100, A + 50, 230, 'accounts-grpc') + db(355, A + 50, 190, 'PostgreSQL')
    + line([[330, A + 76], [355, A + 76]])
    + path([[100, 256], [74, 256], [74, A + 76], [96, A + 76]]) + path([[215, 442], [215, A + 46]]);
  if (overlay) {
    out += ns(30, 784, 580, 382, 'overlay') + deliveryNarrow(834, true)
      + path([[270, 884], [270, A + 106]], { color: C.teal })
      + path([[100, 1070], [74, 1070], [74, 819], [205, 819], [205, A + 106]], { color: C.teal })
      + tealPill(110, 1254, 420) + path([[215, 1216], [215, 1100]], { color: C.teal });
  }
  return out;
}

// Message-level routing: both workers share the broker and filter by the header.
function routingWide() {
  // Both Namespaces have the same height and the same paddings, and the three
  // services of the row are evenly spaced. The endpoints enter through the
  // left border, clear of the name of the Namespace.
  const G = 231;
  return bluePill(20, 60, 420) + tealPill(460, 60, 420)
    + path([[50, 84], [50, G - 10], [146, G - 10]], { color: C.blue })
    + path([[480, 98], [480, 113], [70, 113], [70, G + 10], [146, G + 10]], { color: C.teal })
    + ns(90, 145, 1090, 190, 'shared')
    + svc(150, G - 26, 205, 'delivery-api') + db(545, G - 26, 150, 'Broker') + svc(885, G - 26, 235, 'delivery-worker')
    + path([[355, G], [541, G]]) + path([[695, G], [881, G]])
    + label('baggage in message headers', 640, 299, { color: C.dim, anchor: 'end' })
    + label('skips okteto-divert=cindy', 1002, 299, { color: C.dim, anchor: 'middle' })
    + ns(90, 395, 1090, 190, 'overlay')
    + svc(885, 455, 235, 'delivery-worker', { teal: true }) + label('only okteto-divert=cindy', 1002, 549, { anchor: 'middle' })
    + path([[665, G + 26], [665, 481], [881, 481]], { color: C.teal });
}

function routingNarrow() {
  return bluePill(30, 50, 420) + tealPill(190, 135, 420)
    + path([[60, 74], [60, 190], [270, 190], [270, 266]], { color: C.blue }) + path([[580, 173], [580, 190], [370, 190], [370, 266]], { color: C.teal })
    + ns(30, 230, 580, 370, 'shared')
    + svc(190, 270, 260, 'delivery-api') + db(190, 370, 260, 'Broker') + svc(190, 490, 260, 'delivery-worker')
    + path([[320, 322], [320, 366]]) + path([[320, 422], [320, 486]])
    + label('baggage in headers', 336, 462, { color: C.dim })
    + label('skips okteto-divert=cindy', 320, 574, { color: C.dim, anchor: 'middle' })
    + ns(30, 660, 580, 180, 'overlay')
    + svc(190, 710, 260, 'delivery-worker', { teal: true }) + label('only okteto-divert=cindy', 320, 810, { anchor: 'middle' })
    + path([[450, 396], [560, 396], [560, 736], [454, 736]], { color: C.teal });
}

// ---------------------------------------------------------------------------
// Data Cloning. Cindy's requests go to the services of her own Namespace, so
// each endpoint has its own row. In the stacked versions, the endpoint without
// a divert header is over Staging, and Cindy's is under her Namespace.

// Cindy's accounts-api only reads the shared database.
function sharedDataWide() {
  const G = 175; // the row of the shared services
  const R = 425; // Cindy's row
  return bluePill(10, G, 420, ACCOUNTS) + tealPill(10, R, 420, ACCOUNTS)
    + ns(460, 80, 730, 190, 'shared') + svc(550, G - 26, 210, 'accounts-api') + db(900, G - 26, 200, 'PostgreSQL') + line([[760, G], [900, G]])
    + ns(460, 330, 730, 190, 'overlay') + svc(550, R - 26, 210, 'accounts-api', { teal: true })
    + path([[430, G], [546, G]], { color: C.blue }) + path([[430, R], [546, R]], { color: C.teal })
    + path([[760, R], [1000, R], [1000, G + 30]], { color: C.teal }) + label('reads', 1015, 306);
}

function sharedDataNarrow() {
  return bluePill(90, 50, 420, ACCOUNTS) + path([[260, 74], [260, 180]], { color: C.blue })
    + ns(30, 130, 540, 160, 'shared') + svc(80, 184, 220, 'accounts-api') + db(330, 184, 190, 'PostgreSQL') + line([[300, 210], [330, 210]])
    + ns(30, 350, 540, 160, 'overlay') + svc(80, 404, 220, 'accounts-api', { teal: true })
    + path([[300, 430], [425, 430], [425, 240]], { color: C.teal }) + label('reads', 440, 328)
    + tealPill(90, 598, 420, ACCOUNTS) + path([[260, 560], [260, 460]], { color: C.teal });
}

// Cindy's delivery-api uses its own database, cloned from the shared one with
// a Volume Snapshot, and calls the shared accounts-grpc.
function cloneWide() {
  const A = 135; // the row of the shared delivery subsystem
  const B = 285; // the row of the shared accounts subsystem
  const R = 495; // Cindy's row
  return bluePill(10, A, 420) + tealPill(10, R, 420)
    + ns(460, 60, 730, 300, 'shared')
    + svc(550, A - 26, 210, 'delivery-api') + db(820, A - 26, 200, 'PostgreSQL') + line([[760, A], [820, A]])
    + svc(550, B - 26, 210, 'accounts-grpc') + db(820, B - 26, 200, 'PostgreSQL') + line([[760, B], [820, B]])
    + ns(460, 420, 730, 150, 'overlay')
    + svc(550, R - 26, 210, 'delivery-api', { teal: true }) + db(820, R - 26, 200, 'PostgreSQL', true) + line([[760, R], [820, R]], C.teal)
    + path([[430, A], [546, A]], { color: C.blue }) + path([[430, R], [546, R]], { color: C.teal })
    + path([[655, A + 26], [655, B - 30]]) + path([[655, R - 26], [655, B + 30]], { color: C.teal })
    + path([[1020, A], [1105, A], [1105, R], [1024, R]], { color: C.teal, dashed: true }) + label('Volume Snapshot', 1089, 398, { anchor: 'end' });
}

function cloneNarrow() {
  return bluePill(90, 50, 420) + path([[260, 74], [260, 180]], { color: C.blue })
    + ns(30, 130, 540, 280, 'shared')
    + svc(80, 184, 220, 'delivery-api') + db(330, 184, 190, 'PostgreSQL') + line([[300, 210], [330, 210]])
    + svc(80, 304, 220, 'accounts-grpc') + db(330, 304, 190, 'PostgreSQL') + line([[300, 330], [330, 330]])
    + path([[220, 236], [220, 300]])
    + ns(30, 490, 540, 160, 'overlay')
    + svc(80, 544, 220, 'delivery-api', { teal: true }) + db(330, 544, 190, 'PostgreSQL', true) + line([[300, 570], [330, 570]], C.teal)
    + path([[220, 544], [220, 360]], { color: C.teal })
    + path([[520, 210], [548, 210], [548, 570], [524, 570]], { color: C.teal, dashed: true }) + label('Volume Snapshot', 532, 458, { anchor: 'end' })
    + tealPill(90, 738, 420) + path([[260, 700], [260, 600]], { color: C.teal });
}

// The shared accounts-grpc selects the database by the divert header.
function multitenancyWide() {
  // The database server has the same padding on every side, and 40px to the
  // right and bottom borders of the Namespace. Its two databases sit at the
  // same distance from the row of the services.
  const G = 291; // the row of the shared services
  const R = 562; // Cindy's row
  return bluePill(20, 60, 420) + path([[50, 84], [50, G], [146, G]], { color: C.blue })
    + ns(90, 145, 1090, 282, 'shared')
    + svc(150, G - 26, 210, 'delivery-api') + svc(480, G - 26, 210, 'accounts-grpc')
    + group(820, G - 96, 320, 192, 'PostgreSQL') + db(860, G - 61, 240, 'accounts') + db(860, G + 9, 240, 'accounts__cindy', true)
    + path([[360, G], [476, G]])
    + path([[690, G - 10], [755, G - 10], [755, G - 35], [856, G - 35]]) + path([[690, G + 10], [755, G + 10], [755, G + 35], [856, G + 35]], { color: C.teal })
    + ns(90, 487, 1090, 150, 'overlay') + svc(150, R - 26, 210, 'delivery-api', { teal: true })
    + path([[360, R], [585, R], [585, G + 30]], { color: C.teal }) + label('okteto-divert=cindy', 601, 465)
    + tealPill(20, 718, 420) + path([[50, 680], [50, R], [146, R]], { color: C.teal });
}

function multitenancyNarrow() {
  return bluePill(110, 50, 420) + path([[245, 74], [245, 180]], { color: C.blue })
    + ns(30, 130, 580, 306, 'shared')
    + svc(60, 184, 210, 'delivery-api') + svc(60, 294, 210, 'accounts-grpc') + path([[165, 236], [165, 290]])
    + group(305, 224, 285, 192, 'PostgreSQL') + db(325, 259, 245, 'accounts') + db(325, 329, 245, 'accounts__cindy', true)
    + path([[270, 310], [287, 310], [287, 285], [321, 285]]) + path([[270, 330], [287, 330], [287, 355], [321, 355]], { color: C.teal })
    + ns(30, 516, 580, 160, 'overlay') + svc(60, 570, 210, 'delivery-api', { teal: true })
    + path([[210, 570], [210, 350]], { color: C.teal }) + label('okteto-divert=cindy', 226, 484)
    + tealPill(110, 764, 420) + path([[245, 726], [245, 626]], { color: C.teal });
}

// ---------------------------------------------------------------------------
// Volume Snapshots (the Volume Snapshots page of Application Environments). It
// uses the same Namespaces and rows as the Divert diagrams: a snapshot of the
// volume of Staging becomes the volume of Cindy's new environment. Every
// connection that crosses a Namespace runs along the row of the volumes.

const volume = (x, y, w, name, teal = false) => svc(x, y, w, name, { teal, ic: 'hard-drive' });

function snapshotWide() {
  const A = 166; // the row of the Deployments
  const V = 276; // the row of the volumes
  return ns(40, 80, 620, 262, 'shared')
    + db(80, A - 26, 240, 'mysql') + volume(80, V - 26, 240, 'mysql-pvc') + svc(380, V - 26, 240, 'mysql-snapshot', { ic: 'camera' })
    + line([[200, A + 26], [200, V - 26]]) + path([[320, V], [376, V]])
    + ns(780, 80, 380, 262, 'overlay')
    + db(840, A - 26, 260, 'mysql', true) + volume(840, V - 26, 260, 'pvc-from-snapshot', true)
    + line([[970, A + 26], [970, V - 26]], C.teal)
    + path([[620, V], [836, V]], { color: C.teal, dashed: true }) + label('restore', 720, V - 16, { anchor: 'middle' });
}

function snapshotNarrow() {
  return ns(40, 60, 520, 352, 'shared')
    + db(150, 120, 300, 'mysql') + volume(150, 220, 300, 'mysql-pvc') + svc(150, 320, 300, 'mysql-snapshot', { ic: 'camera' })
    + line([[300, 172], [300, 220]]) + path([[300, 272], [300, 316]])
    + ns(40, 492, 520, 252, 'overlay')
    + volume(150, 552, 300, 'pvc-from-snapshot', true) + db(150, 652, 300, 'mysql', true)
    + line([[300, 604], [300, 652]], C.teal)
    + path([[300, 372], [300, 548]], { color: C.teal, dashed: true }) + label('restore', 316, 462);
}

const SNAPSHOT_ALT = 'In the Staging Namespace, the mysql Deployment stores its data in the mysql-pvc volume, and the mysql-snapshot Volume Snapshot captures that volume. In Cindy\'s Namespace, a new environment, Okteto creates the pvc-from-snapshot volume from the snapshot, so her mysql Deployment starts with the same data';

// ---------------------------------------------------------------------------

const OVERVIEW_ALT = 'Requests to /v2/messages enter through the delivery-api of staging, which calls accounts-grpc. Without a divert header, the call reaches the accounts-grpc of staging. With baggage okteto-divert=cindy, it reaches Cindy\'s accounts-grpc, which uses its own PostgreSQL database';
const MISSING_ALT = 'delivery-api receives the baggage header but calls accounts-grpc without it, so the call reaches the shared accounts-grpc instead of Cindy\'s';
const PROPAGATION_ALT = 'delivery-api forwards the baggage header when it calls accounts-grpc, and the call reaches Cindy\'s accounts-grpc';
const QUEUES_ALT = 'The delivery subsystem has delivery-api, its own RabbitMQ, delivery-worker, and a PostgreSQL database used by both services. delivery-api publishes to RabbitMQ and delivery-worker consumes from it. Both call accounts-grpc, in the accounts subsystem, which has its own PostgreSQL database';
const QUEUES_OVERLAY_ALT = 'Requests with baggage okteto-divert=cindy go to Cindy\'s delivery-api. Cindy\'s Overlay Namespace runs the whole delivery subsystem: delivery-api, its own RabbitMQ, delivery-worker, and PostgreSQL. Both services call the accounts-grpc of staging';
const ROUTING_ALT = 'The delivery-api of staging publishes to the shared broker with the baggage in the message headers. The delivery-worker of staging skips the messages with okteto-divert=cindy. Cindy\'s delivery-worker processes only the messages with okteto-divert=cindy';
const SHARED_ALT = 'Cindy\'s accounts-api runs in her Overlay Namespace and only reads the PostgreSQL database of the Shared Namespace';
const CLONE_ALT = 'Cindy\'s delivery-api uses its own PostgreSQL database, cloned from the delivery database of the Shared Namespace with a Volume Snapshot, and calls the shared accounts-grpc';
const MULTITENANCY_ALT = 'The PostgreSQL server of the accounts subsystem, in the Shared Namespace, holds the accounts database and its clone for Cindy, accounts__cindy. Cindy\'s delivery-api calls the shared accounts-grpc with her divert header, and accounts-grpc uses accounts__cindy for that request';

// Draws the arrows over the boxes, so a Namespace drawn later doesn't hide them.
const ARROW = /<g fill="none" stroke="[^"]*" stroke-width="4"[^>]*>.*?<\/g>/gs;
const lift = (draw) => () => {
  const svg = draw();
  return svg.replace(ARROW, '') + (svg.match(ARROW) ?? []).join('');
};
// `suffix` is the version of the docs from which an image applies, such as +1.52.
const pair = (name, alt, wide, narrow, [wh, nw, nh], suffix = '') => [
  { out: `static/img/${name}${suffix}.webp`, background: 'white', height: wh, alt, svg: lift(wide) },
  { out: `static/img/${name}-mobile${suffix}.webp`, background: 'white', width: nw, height: nh, alt, svg: lift(narrow) },
];

export default [
  ...pair('divert-overview', OVERVIEW_ALT, overviewWide, overviewNarrow, [575, 600, 720], '+1.52'),
  ...pair('divert-propagation-missing', MISSING_ALT, () => propagationWide(false), () => propagationNarrow(false), [575, 600, 654], '+1.52'),
  ...pair('divert-propagation', PROPAGATION_ALT, () => propagationWide(true), () => propagationNarrow(true), [575, 600, 654], '+1.52'),
  ...pair('divert-queues', QUEUES_ALT, () => queuesWide(false), () => queuesNarrow(false), [685, 640, 734], '+1.52'),
  ...pair('divert-queues-overlay', QUEUES_OVERLAY_ALT, () => queuesWide(true), () => queuesNarrow(true), [1184, 640, 1318], '+1.52'),
  ...pair('divert-queues-routing', ROUTING_ALT, routingWide, routingNarrow, [621, 640, 870], '+1.52'),
  ...pair('divert-data-shared', SHARED_ALT, sharedDataWide, sharedDataNarrow, [575, 600, 662], '+1.52'),
  ...pair('divert-data-clone', CLONE_ALT, cloneWide, cloneNarrow, [630, 600, 802], '+1.52'),
  ...pair('divert-data-multitenancy', MULTITENANCY_ALT, multitenancyWide, multitenancyNarrow, [792, 640, 828], '+1.52'),
  ...pair('volume-snapshot', SNAPSHOT_ALT, snapshotWide, snapshotNarrow, [400, 600, 784]),
];
