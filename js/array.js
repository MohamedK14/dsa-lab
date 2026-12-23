// Animation timings, in milliseconds. Change the speed of the Array page here.
const POP_IN_MS = 350;       // a new value landing in its slot
const POP_OUT_MS = 400;      // a popped value shrinking to a ghost
const POP_EASING = "cubic-bezier(.34, 1.56, .64, 1)"; // overshoot

// Growing the array (push_back on a full array):
const RESIZE_PAUSE_MS = 500; // "Room is full!" before anything moves
const ROOM_SLIDE_MS = 400;   // the new row sliding in, and up into place
const COPY_MS = 450;         // one value travelling to the new row
const COPY_STAGGER_MS = 120; // gap between one value leaving and the next
const FREE_MS = 400;         // the old row fading away
const ARC_PX = 50;           // how high the copies arc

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

const runner = createRunner();
const stage = document.querySelector("#array-page .stage");
let busy = false; // true while a resize is animating

// The slots of one row. The first `filled` slots hold data, the rest are empty
// or show a ghost left by pop_back.
function rowHtml(cap, filled, ghosts) {
    let html = "";
    for (let i = 0; i < cap; i++) {
        // Every slot carries a small badge with its index above it.
        const idx = `<span class="idx">${i}</span>`;
        if (i < filled) {
            html += `<div class="slot filled">${idx}${data[i]}</div>`;
        } else if (ghosts[i] !== undefined) {
            html += `<div class="slot ghosted">${idx}<span class="val">${ghosts[i]}</span></div>`;
        } else {
            html += `<div class="slot">${idx}</div>`;
        }
    }
    return html;
}

// Draw the row. popIn is the index of a slot that just got a value, popOut is
// the index of one that was just emptied.
function draw(popIn, popOut) {
    document.getElementById("size").textContent = data.length;
    document.getElementById("cap").textContent = capacity;
    let html = rowHtml(capacity, data.length, stale);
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

// Remove everything a resize put on the stage.
function clearStage() {
    stage.querySelectorAll(".fly, .room-label, .new-room").forEach(function (el) { el.remove(); });
    const slots = document.getElementById("slots");
    slots.style.display = "";
    slots.getAnimations().forEach(function (a) { a.cancel(); });
}

// Cancel a resize in progress (Reset, or leaving the page).
function stopResize() {
    runner.cancel();
    busy = false;
    clearStage();
    setDisabled(["push", "pop"], false);
}

// push_back on a full array: build a room twice the size, copy every value
// across, give the old room back, then add the new value.
async function growAndPush() {
    const token = runner.start();
    busy = true;
    setDisabled(["push", "pop"], true);
    const oldCap = capacity;
    const newCap = capacity * 2;
    const count = data.length;
    const slots = document.getElementById("slots");
    try {
        msg.textContent = "Room is full! Getting a bigger one...";
        await sleep(RESIZE_PAUSE_MS);
        if (!runner.alive(token)) return;

        if (!reduceMotion()) {
            const oldLabel = document.createElement("div");
            oldLabel.className = "room-label";
            oldLabel.textContent = "old room";
            slots.before(oldLabel);

            const newRoom = document.createElement("div");
            newRoom.className = "new-room";
            newRoom.innerHTML = `<div class="room-label">new room (capacity ${newCap})</div>` +
                `<div class="row">${rowHtml(newCap, 0, [])}</div>`;
            slots.after(newRoom);
            await newRoom.animate([
                { opacity: 0, transform: "translateY(-24px)" },
                { opacity: 1, transform: "none" }
            ], { duration: ROOM_SLIDE_MS, easing: "ease-out" }).finished;
            if (!runner.alive(token)) return;

            // FLIP: measure where each value is and where it will land, then
            // animate a copy of the slot along an arc between the two.
            const oldSlots = slots.children;
            const newSlots = newRoom.querySelector(".row").children;
            const box = stage.getBoundingClientRect();
            let copied = 0;
            const landings = [];
            msg.textContent = `Copying ${copied} of ${count}`;
            for (let i = 0; i < count; i++) {
                const from = oldSlots[i].getBoundingClientRect();
                const to = newSlots[i].getBoundingClientRect();
                const dx = to.left - from.left;
                const dy = to.top - from.top;
                const fly = oldSlots[i].cloneNode(true);
                fly.querySelector(".idx").remove();
                fly.classList.add("fly");
                fly.style.left = (from.left - box.left - stage.clientLeft) + "px";
                fly.style.top = (from.top - box.top - stage.clientTop) + "px";
                stage.appendChild(fly);
                oldSlots[i].classList.add("lifted");

                const frames = [];
                for (let k = 0; k <= 8; k++) {
                    const t = k / 8;
                    const x = dx * t;
                    const y = dy * t - 4 * ARC_PX * t * (1 - t);
                    const grow = 1 + 0.15 * Math.sin(Math.PI * t);
                    frames.push({ transform: `translate(${x}px, ${y}px) scale(${grow})` });
                }
                const flight = fly.animate(frames, { duration: COPY_MS, easing: "ease-in-out", fill: "forwards" });
                landings.push(flight.finished.then(function () {
                    if (!runner.alive(token)) return;
                    fly.remove();
                    newSlots[i].classList.add("filled");
                    newSlots[i].insertAdjacentText("beforeend", String(data[i]));
                    copied++;
                    msg.textContent = `Copying ${copied} of ${count}`;
                }, function () { }));
                await sleep(COPY_STAGGER_MS);
                if (!runner.alive(token)) return;
            }
            await Promise.all(landings);
            if (!runner.alive(token)) return;

            // The old room is given back, and the new one takes its place.
            oldLabel.textContent = "old room freed";
            msg.textContent = `Copied all ${count}. The old room is freed.`;
            await slots.animate([
                { opacity: 1, transform: "scale(1)" },
                { opacity: 0, transform: "scale(0.8)" }
            ], { duration: FREE_MS, easing: "ease-in", fill: "forwards" }).finished;
            if (!runner.alive(token)) return;
            const before = newRoom.getBoundingClientRect().top;
            slots.style.display = "none";
            oldLabel.remove();
            const after = newRoom.getBoundingClientRect().top;
            await newRoom.animate([
                { transform: `translateY(${before - after}px)` },
                { transform: "none" }
            ], { duration: ROOM_SLIDE_MS, easing: "ease-out" }).finished;
            if (!runner.alive(token)) return;
            clearStage();
        }

        capacity = newCap;
        stale = [];
        data.push(next);
        msg.textContent = `Array was full. Capacity grew ${oldCap} → ${capacity}, then ${next} was added.`;
        next++;
        draw(data.length - 1);
        if (reduceMotion()) {
            slots.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        }
    } finally {
        if (runner.alive(token)) {
            busy = false;
            setDisabled(["push", "pop"], false);
        }
    }
}

document.getElementById("push").onclick = function () {
    if (data.length >= ARRAY_MAX) {
        msg.textContent = `This demo stops at ${ARRAY_MAX} items. Pop one or press Reset.`;
        return;
    }
    if (busy) return;
    if (data.length === capacity && capacity > 0) {
        growAndPush();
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
    if (busy) return;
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
    stopResize();
    data = [];
    capacity = 0;
    next = 1;
    stale = [];
    msg.textContent = "Fresh start. Press push_back to add a number.";
    draw();
};

draw();
onLeavePage("array-page", function () {
    if (!busy) return;
    stopResize();
    msg.textContent = "Press push_back to add a number.";
    draw();
});

document.getElementById("array-info-btn").onclick = function () {
    const panel = document.getElementById("array-info");
    panel.hidden = !panel.hidden;
    this.setAttribute("aria-expanded", String(!panel.hidden));
};
