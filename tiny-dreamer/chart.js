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

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function motion() {
  if (reduce.matches) return false;
  try { return sessionStorage.getItem("wes.lemni.paused") !== "1"; }
  catch { return true; }
}

// Each fork is drawn only once its parent reaches the junction.
function growTree() {
  if (!motion()) return;
  const tree = document.querySelector(".tree");
  const lag = document.documentElement.hasAttribute("data-rebuild") ? 660 : 170;
  const stage = i => Math.floor(Math.log2(i + 1));
  tree.querySelectorAll(".paths path").forEach((el, i) => {
    const len = el.getTotalLength();
    el.animate([
      {strokeDasharray:String(len),strokeDashoffset:String(len)},
      {strokeDasharray:String(len),strokeDashoffset:"0"}
    ], {delay:lag+stage(i)*210,duration:250,fill:"backwards",easing:"ease-out"});
  });
  tree.querySelectorAll(".nodes circle").forEach((el, i) => {
    el.animate([{opacity:0},{opacity:1}],{delay:lag+stage(i)*210+126,duration:170,fill:"backwards"});
  });
  tree.querySelectorAll(".cuts path").forEach((el, i) => {
    el.animate([{opacity:0},{opacity:1}],{delay:lag+640+i*33,duration:230,fill:"backwards"});
  });
  tree.querySelectorAll(".crosses path").forEach((el, i) => {
    el.animate([{transform:"scale(0)"},{transform:"scale(1.14)",offset:.63},{transform:"scale(1)"}],
      {delay:lag+915+i*57,duration:234,fill:"backwards"});
  });
}
growTree();
const drawn = () => plot.getAnimations({subtree:true}).forEach(a=>a.cancel());
let pending = motion();
let observer;
function trace() {
  if (!pending) return;
  pending = false;
  observer?.disconnect();
  if (!motion()) return;
  const bounds = plot.getBoundingClientRect();
  if (bounds.bottom < 0) return;
  const duration=865;
  for (const line of plot.querySelectorAll("polyline")) {
    line.animate([{clipPath:"inset(-20% 100% -20% 0)"},{clipPath:"inset(-20% 0 -20% 0)"}],
      {duration,easing:"cubic-bezier(.32,.08,.32,1)",fill:"backwards"});
  }
  for (const marker of plot.querySelectorAll("circle")) {
    marker.animate([{opacity:0},{opacity:1}],{duration:188,delay:duration-125,fill:"backwards"});
  }
}
function stopTrace() {
  pending=false;
  observer?.disconnect();
  drawn();
}
function draw(reverse=false) {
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
    : "Both models after 16,000 steps. The filled dots mark measured test losses.";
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
  // The intervening observations carry the plain endpoint back along
  // its own measured line. Only the last, matched point is interpolated.
  const tail = [match, ...paths[0].filter(p => p[0] > match[0])];
  const walking = reverse === true && motion();
  const path = matched ? [...tail].reverse() : tail;
  const start = path[0][0], end = path.at(-1)[0];
  const progress = p => (p[0]-start)/(end-start);
  const timing = {duration:675,easing:"cubic-bezier(.36,.04,.25,1)",fill:"backwards"};
  if (matched || walking) {
    curve(tail,0,.18);
    // A user-space edge keeps the cut aligned with the marker in both
    // WebKit and Chrome, regardless of the width of the plot margins.
    const clip = svg("clipPath", {id:"plain-edge",clipPathUnits:"userSpaceOnUse"});
    const edge = svg("rect",{x:-w,y:0,width:w+x(pair[0][0])+1,height:h});
    clip.append(edge);
    curve([...paths[0].filter(p=>p[0]<match[0]), ...tail],0);
    plot.lastElementChild.setAttribute("clip-path","url(#plain-edge)");
    if (walking) edge.animate(path.map(p=>({
      offset:progress(p),transform:"translateX("+(x(p[0])-x(end))+"px)"
    })),timing);
  } else curve(paths[0],0);
  curve(paths[1],1);
  if (matched) {
    const marker=line(x(match[0]),y(match[2]),x(match[0]),bottom,colors[0],{"stroke-dasharray":"3 4"});
    const estimate=label(x(match[0]),y(match[2])-17,"≈"+fmt(match[0]));
    if(walking) for(const el of [marker,estimate]) el.animate([{opacity:0},{opacity:1}],{delay:496,duration:218,fill:"backwards"});
  }
  pair.forEach(([s, , test], i) => {
    const cx=x(s),cy=y(test);
    const halo=svg("circle",{cx,cy,r:8,fill:"var(--paper)"});
    const marker=svg("circle",{cx,cy,r:5,fill:matched&&!i?"var(--paper)":colors[i],stroke:colors[i],"stroke-width":2.25});
    if(walking&&!i){
      const frames=path.map(p=>({offset:progress(p),transform:"translate("+(x(p[0])-cx)+"px,"+(y(p[2])-cy)+"px)"}));
      for(const el of [halo,marker]) el.animate(frames,timing);
    }
  });
  if(walking){
    $("winner").animate([{opacity:.25,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],
      {duration:370,easing:"ease-out"});
  }
  const guide = line(0, top, 0, bottom, "#637180", {
    "stroke-dasharray": "2 3",
    visibility: "hidden",
  });
  let index=paths[0].length-1;
  function inspect(nearest,below){
    index=nearest;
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
      (below ? 12 : h - tip.offsetHeight - 22) +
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
  plot.onpointerdown = plot.onpointermove = event => {
    if (pending || plot.getAnimations({subtree:true}).length) stopTrace();
    const rect=plot.getBoundingClientRect(),mx=event.clientX-rect.left;
    const nearest=paths[0].reduce((best,p,i)=>Math.abs(x(p[0])-mx)<Math.abs(x(paths[0][best][0])-mx)?i:best,0);
    inspect(nearest,event.clientY-rect.top>h/2);
  };
  plot.onkeydown = event => {
    if(event.key==="Escape"){plot.onblur();return;}
    const next={Home:0,End:paths[0].length-1,ArrowLeft:index-1,ArrowRight:index+1}[event.key];
    if(next==null)return;
    stopTrace();event.preventDefault();
    inspect(Math.max(0,Math.min(paths[0].length-1,next)),true);
  };
  plot.onpointerleave = plot.onpointercancel = plot.onblur = () => {
    guide.setAttribute("visibility", "hidden");
    $("tip").hidden = true;
  };
}
function compare(next) {
  if (matched === next) return;
  stopTrace();
  matched = next;
  draw(true);
}
$("steps").onclick = () => compare(false);
$("loss").onclick = () => compare(true);
$("seed").onchange = () => {stopTrace();draw()};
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
let size=plot.clientWidth+":"+plot.clientHeight;
new ResizeObserver(()=>{
  const next=plot.clientWidth+":"+plot.clientHeight;
  if(size!==next){size=next;draw();}
}).observe(plot);
if(pending&&window.IntersectionObserver){
  observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting&&entry.intersectionRatio>=.23) trace();
  },{threshold:.23});
  observer.observe(plot);
}
reduce.addEventListener("change",()=>{
  stopTrace();
  for(const a of document.querySelector(".tree").getAnimations({subtree:true}))a.cancel();
});
window.addEventListener("pagehide",stopTrace);
