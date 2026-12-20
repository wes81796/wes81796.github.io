"use strict";
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const fixed = (n) => n.toFixed(3);
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const average = (points) =>
  points[0].map((_, i) => mean(points.map((p) => p[i])));
const seeds = Object.keys(records);
const arms = ["plain", "permanent"];
const names = ["PLAIN", "PRUNED"];
const colors = ["--plain", "--pruned"].map(key => getComputedStyle(document.body).getPropertyValue(key).trim());
const plot = $("plot");
let matched = false;

function svg(tag, attrs, text) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [attr, value] of Object.entries(attrs))
    el.setAttribute(attr, value);
  if (text != null) el.textContent = text;
  plot.append(el);
  return el;
}

function draw() {
  const runs =
    $("seed").value === "all"
      ? Object.values(records)
      : [records[$("seed").value]];
  const paths = arms.map((arm) =>
    runs[0][arm].map((_, i) => average(runs.map((r) => r[arm][i]))),
  );
  const match = average(runs.map((r) => r.crossing));
  const pair = [matched ? match : paths[0].at(-1), paths[1].at(-1)];
  const diff = pair[1][2] - pair[0][2];
  const winner = diff > 0 ? 0 : 1;
  $("winner").textContent = winner ? "Pruned" : "Plain";
  $("winner").style.color = colors[winner];
  $("margin").textContent = "by " + fixed(Math.abs(diff)) + " nats per token";
  $("scores").innerHTML = pair
    .map(
      ([s, , test], i) =>
        '<tr><td style="color:' +
        colors[i] +
        '">' +
        names[i] +
        "</td><td>" +
        (matched && !i ? "≈" : "") +
        fmt(s) +
        "</td><td>" +
        fixed(test) +
        "</td></tr>",
    )
    .join("");
  $("note").textContent = matched
    ? "At training loss " +
      fixed(match[1]) +
      ", PLAIN reached the same fit about " +
      fmt(16000 - match[0]) +
      " steps earlier and scored better on unseen stories."
    : "After 16,000 steps, the pruned model scores better on unseen stories. Its training loss is higher, too (" +
      fixed(pair[1][1]) +
      " vs. " +
      fixed(pair[0][1]) +
      ").";
  $("caption").textContent = matched
    ? "The hollow marker estimates where PLAIN matched the pruned model’s training loss."
    : "Both markers show measured endpoints. Switch to equal training loss to move PLAIN earlier.";
  $("steps").setAttribute("aria-pressed", !matched);
  $("loss").setAttribute("aria-pressed", matched);
  $("tip").hidden = true;
  plot.replaceChildren();
  const w = plot.clientWidth,
    h = plot.clientHeight;
  const l = w < 450 ? 32 : 44,
    r = w - 26,
    top = 25,
    bottom = h - 32;
  const x = (n) => l + ((n - 5120) / 10880) * (r - l);
  const y = (n) => bottom - ((n - 2.2) / 0.7) * (bottom - top);
  plot.setAttribute("viewBox", "0 0 " + w + " " + h);
  plot.setAttribute(
    "aria-label",
    "Test loss by training step, " +
      $("seed").selectedOptions[0].text +
      ". " +
      $("note").textContent,
  );
  const line = (x1, y1, x2, y2, stroke, attrs = {}) =>
    svg("line", { x1, y1, x2, y2, stroke, ...attrs });
  const label = (x, y, text, anchor = "middle") =>
    svg("text", { x, y, fill: "#536477", "text-anchor": anchor }, text);
  for (let i = 0; i <= 7; i++) {
    const v = 2.2 + i / 10;
    line(l, y(v), r, y(v), "#e1e3df");
    label(l - 8, y(v) + 4, v.toFixed(1), "end");
  }
  const ticks =
    w < 450
      ? [5120, 8192, 12288, 16000]
      : [5120, 7168, 9216, 11264, 13312, 16000];
  for (const t of ticks) label(x(t), bottom + 21, fmt(t));
  function curve(pts, i, opacity = 1) {
    svg("polyline", {
      points: pts.map((p) => x(p[0]) + "," + y(p[2])).join(" "),
      fill: "none",
      stroke: colors[i],
      "stroke-width": w < 450 ? 2.2 : 2.8,
      "stroke-linejoin": "round",
      "stroke-dasharray": i ? "7 4" : "none",
      opacity,
    });
  }
  if (matched) {
    curve([match, ...paths[0].filter((p) => p[0] > match[0])], 0, 0.2);
    curve([...paths[0].filter((p) => p[0] < match[0]), match], 0);
    line(x(match[0]), y(match[2]), x(match[0]), bottom, colors[0], {
      "stroke-dasharray": "3 4",
    });
    label(x(match[0]), y(match[2]) - 16, "≈" + fmt(match[0]));
  } else curve(paths[0], 0);
  curve(paths[1], 1);
  pair.forEach(([s, , test], i) => {
    const cx = x(s),
      cy = y(test);
    svg("circle", { cx, cy, r: 8, fill: "#fffefa" });
    svg("circle", {
      cx,
      cy,
      r: 5,
      fill: matched && !i ? "white" : colors[i],
      stroke: colors[i],
      "stroke-width": 2.5,
    });
  });
  const guide = line(0, top, 0, bottom, "#637180", {
    "stroke-dasharray": "2 3",
    visibility: "hidden",
  });
  plot.onpointermove = (event) => {
    const rect = plot.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const nearest = paths[0].reduce(
      (a, p, i) =>
        Math.abs(x(p[0]) - mx) < Math.abs(x(paths[0][a][0]) - mx) ? i : a,
      0,
    );
    const step = paths[0][nearest][0],
      px = x(step);
    guide.setAttribute("x1", px);
    guide.setAttribute("x2", px);
    guide.setAttribute("visibility", "visible");
    const tip = $("tip");
    tip.textContent =
      "Step " +
      fmt(step) +
      "\n         Train   Test\n" +
      paths
        .map(
          (p, i) =>
            names[i].padEnd(9) +
            fixed(p[nearest][1]) +
            "  " +
            fixed(p[nearest][2]),
        )
        .join("\n");
    tip.hidden = false;
    tip.style.top =
      (event.clientY - rect.top > h / 2 ? 12 : h - tip.offsetHeight - 22) +
      "px";
    tip.style.left =
      Math.max(
        0,
        Math.min(
          w - tip.offsetWidth,
          px + (px > w / 2 ? -tip.offsetWidth - 8 : 8),
        ),
      ) + "px";
  };
  plot.onpointerleave = plot.onpointercancel = () => {
    guide.setAttribute("visibility", "hidden");
    $("tip").hidden = true;
  };
}
$("steps").onclick = () => {
  matched = false;
  draw();
};
$("loss").onclick = () => {
  matched = true;
  draw();
};
$("seed").onchange = draw;
const csv = [
  "seed,training_loss_target,plain_step_estimate,plain_test_estimate,plain_final_test,pruned_final_test",
];
for (const seed of seeds) {
  const {
    plain,
    permanent,
    crossing: [step, loss, test],
  } = records[seed];
  const p = plain.at(-1)[2],
    q = permanent.at(-1)[2];
  csv.push([seed, loss, step, test, p, q].join(","));
  const row = document.querySelector("#audit tbody").insertRow();
  for (const value of [seed, fixed(p), fixed(test), fixed(q)])
    row.insertCell().textContent = value;
}
$("download").href = URL.createObjectURL(
  new Blob([csv.join("\n") + "\n"], { type: "text/csv" }),
);
draw();
new ResizeObserver(draw).observe(plot);
