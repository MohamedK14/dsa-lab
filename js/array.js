// Animation timings, in milliseconds. Change the speed of the Array page here.
const POP_IN_MS = 350;       // a new value landing in its slot
const POP_OUT_MS = 400;      // a popped value shrinking to a ghost
const POP_EASING = "cubic-bezier(.34, 1.56, .64, 1)"; // overshoot

const ARRAY_MAX = 15; // keep the row short so the layout stays readable

let data = [];
let capacity = 0;
let next = 1;
// Values left behind by pop_back. A real array does not erase them, it just
// ignores them, so they are drawn as ghosts until something overwrites them.
let stale = [];

// People who ask for less motion get no movement.
function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Draw the row. popIn is the index of a slot that just got a value, popOut is
// the index of one that was just emptied.
function draw(popIn, popOut) {
    document.getElementById("size").textContent = data.length;
    document.getElementById("cap").textContent = capacity;
    let html = "";
    for (let i = 0; i < capacity; i++) {
        // Every slot carries a small badge with its index above it.
        const idx = `<span class="idx">${i}</span>`;
        if (i < data.length) {
            html += `<div class="slot filled">${idx}${data[i]}</div>`;
        } else if (stale[i] !== undefined) {
            html += `<div class="slot ghosted">${idx}<span class="val">${stale[i]}</span></div>`;
        } else {
            html += `<div class="slot">${idx}</div>`;
        }
    }
    if (capacity === 0) {
        html = '<p class="empty">No slots yet. Press push_back.</p>';
    }
    const slots = document.getElementById("slots");
    slots.innerHTML = html;

    if (reduceMotion()) return;
    if (popIn !== undefined && slots.children[popIn]) {
        // scale 0.4 -> 1.15 -> 1, with a flash of white fading to the accent
        slots.children[popIn].animate([
            { transform: "scale(0.4)", backgroundColor: "var(--text)", offset: 0 },
            { transform: "scale(1.15)", backgroundColor: "var(--accent)", offset: 0.6 },
            { transform: "scale(1)", backgroundColor: "var(--accent)", offset: 1 }
        ], { duration: POP_IN_MS, easing: POP_EASING });
    }
    if (popOut !== undefined && slots.children[popOut]) {
        // the value shrinks and fades to its ghost
        const val = slots.children[popOut].querySelector(".val");
        val.animate([
            { transform: "scale(1.2)", opacity: 1, color: "var(--accent)" },
            { transform: "scale(0.85)", opacity: 0.55 }
        ], { duration: POP_OUT_MS, easing: "ease-out" });
    }
}

const msg = document.getElementById("msg");

document.getElementById("push").onclick = function () {
    if (data.length >= ARRAY_MAX) {
        msg.textContent = `This demo stops at ${ARRAY_MAX} items. Pop one or press Reset.`;
        return;
    }
    let note;
    if (data.length === capacity) {
        const oldCap = capacity;
        capacity = capacity === 0 ? 1 : capacity * 2;
        stale = []; // a new, bigger room has no leftovers
        note = oldCap === 0
            ? `The empty array has no room. Capacity went 0 → 1, then ${next} was added.`
            : `Array was full. Capacity grew ${oldCap} → ${capacity}, then ${next} was added.`;
    } else {
        note = `Free slot found. ${next} goes into index ${data.length}.`;
    }
    delete stale[data.length]; // the new value overwrites any ghost
    data.push(next);
    next++;
    msg.textContent = note;
    draw(data.length - 1);
};

document.getElementById("pop").onclick = function () {
    if (data.length === 0) {
        msg.textContent = "Nothing to remove. The array is empty.";
        return;
    }
    const removed = data.pop();
    stale[data.length] = removed;
    msg.textContent = `Removed ${removed}. Size dropped to ${data.length}; capacity stays ${capacity}.`;
    draw(undefined, data.length);
};

document.getElementById("reset").onclick = function () {
    data = [];
    capacity = 0;
    next = 1;
    stale = [];
    msg.textContent = "Fresh start. Press push_back to add a number.";
    draw();
};

draw();

document.getElementById("array-info-btn").onclick = function () {
    const panel = document.getElementById("array-info");
    panel.hidden = !panel.hidden;
    this.setAttribute("aria-expanded", String(!panel.hidden));
};
