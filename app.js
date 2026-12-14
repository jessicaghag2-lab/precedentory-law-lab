// Precedentory Law Lab — standalone static app logic.
// Ported from the Muse Space (slug precedentory-law-lab, built Dec 14, 2026):
// same screens, same words, same flows. The Space saved progress through a
// server; this version needs no backend — everything persists in the
// visitor's browser via localStorage, so it can run on Amplify Basic ($0)
// as plain static files with no build step.
"use strict";

/* ---------- storage ---------- */

var STORE_KEY = "precedentory-law-lab-v1";

function emptyState() {
  return { prefs: {}, progress: {}, attempts: [], notes: [], sections: {} };
}
function loadState() {
  try {
    var raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return emptyState();
    var parsed = JSON.parse(raw);
    var s = emptyState();
    if (parsed && typeof parsed === "object") {
      if (parsed.prefs) s.prefs = parsed.prefs;
      if (parsed.progress) s.progress = parsed.progress;
      if (Array.isArray(parsed.attempts)) s.attempts = parsed.attempts;
      if (Array.isArray(parsed.notes)) s.notes = parsed.notes;
      if (parsed.sections) s.sections = parsed.sections;
    }
    return s;
  } catch (e) {
    return emptyState();
  }
}
var state = loadState();
function saveState() {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    showNotice("This browser couldn't save just now — your work is still on screen.");
  }
}

/* ---------- tiny DOM helpers ---------- */

function h(tag, attrs) {
  var el = document.createElement(tag);
  if (attrs) {
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") el.setAttribute("style", v);
      else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : String(v));
    });
  }
  for (var i = 2; i < arguments.length; i++) {
    var child = arguments[i];
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      child.forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    } else {
      el.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
  }
  return el;
}
function wordCount(text) {
  var t = (text || "").trim();
  return t ? t.split(/\s+/).length : 0;
}
function courseOf(lesson) {
  return COURSES.find(function (c) { return c.id === lesson.courseId; }) || COURSES[0];
}
function lessonById(id) {
  return LESSONS.find(function (l) { return l.id === id; });
}
function bubbleColour(colour) {
  return colour === "#3B1F5E" ? "#FFC93C" : colour;
}

/* ---------- app shell ---------- */

var view = { tab: "home", lessonId: null };
var notice = "";

function showNotice(msg) {
  notice = msg;
  render(false);
}
function go(tab) {
  view.tab = tab;
  view.lessonId = null;
  render(true);
}
function openLesson(id) {
  view.lessonId = id;
  render(true);
}

var TABS = [
  ["home", "●", "Home"],
  ["courses", "§", "Courses"],
  ["connect", "✦", "Connect"],
  ["gym", "∴", "Gym"],
  ["chapter", "✎", "Chapter"],
];

function renderTabbar() {
  var nav = document.getElementById("tabbar");
  nav.innerHTML = "";
  var bar = h("div", { class: "bar" });
  TABS.forEach(function (t) {
    var active = view.tab === t[0] && !view.lessonId;
    bar.appendChild(h("button", {
      type: "button",
      class: "bubble-btn",
      "aria-label": "Go to " + t[2],
      "aria-current": active ? "page" : null,
      onclick: function () { go(t[0]); },
    }, h("span", { class: "g", "aria-hidden": "true", text: t[1] }), t[2]));
  });
  nav.appendChild(bar);
}

function render(scrollTop) {
  var app = document.getElementById("app");
  app.innerHTML = "";
  if (notice) {
    app.appendChild(h("div", { class: "notice", role: "status" },
      h("span", { text: notice }),
      h("button", {
        type: "button", "aria-label": "Dismiss message", text: "✕",
        onclick: function () { notice = ""; render(false); },
      })));
  }
  var lesson = view.lessonId ? lessonById(view.lessonId) : null;
  if (lesson) app.appendChild(LessonView(lesson));
  else if (view.tab === "home") app.appendChild(HomeView());
  else if (view.tab === "courses") app.appendChild(CoursesView());
  else if (view.tab === "connect") app.appendChild(ConnectView());
  else if (view.tab === "gym") app.appendChild(GymView());
  else if (view.tab === "chapter") app.appendChild(ChapterView());
  renderTabbar();
  if (scrollTop) window.scrollTo({ top: 0 });
}

/* ---------- home ---------- */

function recommendedLesson() {
  var goal = state.prefs["goal"];
  var mood = MOODS.find(function (m) { return m.id === state.prefs["mood"]; });
  function notDone(l) { return !(state.progress[l.id] && state.progress[l.id].done); }
  if (goal === "logic") return LESSONS.find(function (l) { return l.courseId === "logic" && notDone(l); }) || LESSONS[0];
  if (goal === "reading") return lessonById("reading-case");
  if (goal === "apply") return LESSONS.find(function (l) { return l.skill === "Applicability" && notDone(l); }) || LESSONS[0];
  var moodLesson = mood ? lessonById(mood.lessonId) : null;
  if (moodLesson && notDone(moodLesson)) return moodLesson;
  return LESSONS.find(notDone) || LESSONS[0];
}

function HomeView() {
  var doneCount = LESSONS.filter(function (l) { return state.progress[l.id] && state.progress[l.id].done; }).length;
  var mood = MOODS.find(function (m) { return m.id === state.prefs["mood"]; });
  var goal = state.prefs["goal"];
  var recommended = recommendedLesson();
  var recCourse = courseOf(recommended);
  var words = Object.keys(state.sections).reduce(function (n, k) { return n + wordCount(state.sections[k].body); }, 0);
  var bestQuiz = state.attempts.length
    ? Math.max.apply(null, state.attempts.map(function (a) { return Math.round((a.correct / a.total) * 100); }))
    : null;

  var root = h("div", { style: "padding-top:1.25rem" });
  root.appendChild(h("p", { class: "eyebrow", text: "Hey Jazz — one bubble at a time." }));
  root.appendChild(h("h1", { class: "page-title" }, "What shall we", h("br"), "understand today?"));

  var constellation = h("section", { class: "constellation", "aria-label": "Concept constellation" });
  constellation.appendChild(h("p", { class: "hint", text: "Tap a bubble — every idea connects to another." }));
  var bubbles = h("div", { class: "bubbles" });
  CONCEPTS.slice(0, 10).forEach(function (c, i) {
    var size = i % 3 === 0 ? "lg" : i % 3 === 1 ? "md" : "sm";
    bubbles.appendChild(h("button", {
      type: "button",
      class: "bubble bubble-btn floaty " + size,
      style: "background-color:" + bubbleColour(c.color) + ";animation-delay:" + (i * 0.35) + "s",
      "aria-label": "Explore concept " + c.label,
      text: c.label,
      onclick: function () { if (c.lessonId) openLesson(c.lessonId); else go("connect"); },
    }));
  });
  bubbles.appendChild(h("button", {
    type: "button", class: "bubble bubble-btn ghost", text: "full map ✦",
    "aria-label": "See the full concept map",
    onclick: function () { go("connect"); },
  }));
  constellation.appendChild(bubbles);
  root.appendChild(constellation);

  var moodSection = h("section", { class: "mt", "aria-label": "How your brain feels today" });
  moodSection.appendChild(h("h2", { class: "section-title", text: "How does your brain feel today?" }));
  var moodRow = h("div", { class: "chip-row" });
  MOODS.forEach(function (m) {
    moodRow.appendChild(h("button", {
      type: "button",
      class: "chip bubble-btn" + (mood && mood.id === m.id ? " ring" : ""),
      style: "background-color:" + m.color,
      "aria-label": "Mood: " + m.label,
      "aria-pressed": mood && mood.id === m.id ? "true" : "false",
      text: m.label,
      onclick: function () { state.prefs["mood"] = m.id; saveState(); render(false); },
    }));
  });
  moodSection.appendChild(moodRow);
  if (mood) moodSection.appendChild(h("p", { class: "small dim", style: "margin-top:0.5rem", text: mood.note }));
  root.appendChild(moodSection);

  var goalSection = h("section", { class: "mt-sm", "aria-label": "Today's skill goal" });
  goalSection.appendChild(h("h2", { class: "section-title", text: "And what are we strengthening?" }));
  var goalRow = h("div", { class: "chip-row" });
  GOALS.forEach(function (g) {
    var on = goal === g.id;
    goalRow.appendChild(h("button", {
      type: "button",
      class: "chip goal bubble-btn" + (on ? " on" : ""),
      style: on
        ? "background-color:" + g.color + ";border-color:" + g.color
        : "border-color:" + g.color,
      "aria-label": "Goal: " + g.label,
      "aria-pressed": on ? "true" : "false",
      text: g.label,
      onclick: function () {
        if (g.id === "chapter") go("chapter");
        else { state.prefs["goal"] = g.id; saveState(); render(false); }
      },
    }));
  });
  goalSection.appendChild(goalRow);
  root.appendChild(goalSection);

  var hero = h("section", { class: "hero", "aria-label": "Recommended next lesson", style: "background-color:" + recCourse.soft });
  hero.appendChild(h("p", { class: "kicker", style: "color:" + recCourse.color, text: "Your next bubble · " + recCourse.title }));
  hero.appendChild(h("h2", { text: recommended.title }));
  hero.appendChild(h("p", { class: "hook", text: recommended.hook }));
  var heroActions = h("div", { class: "actions" });
  heroActions.appendChild(h("button", {
    type: "button", class: "btn primary big bubble-btn",
    "aria-label": "Start lesson " + recommended.title,
    text: "Start · " + recommended.minutes + " min →",
    onclick: function () { openLesson(recommended.id); },
  }));
  heroActions.appendChild(h("span", { class: "tag white", text: recommended.skill }));
  if (state.progress[recommended.id] && state.progress[recommended.id].done) {
    heroActions.appendChild(h("span", { class: "tag white", text: "✓ done — revisit anytime" }));
  }
  hero.appendChild(heroActions);
  root.appendChild(hero);

  var stats = h("section", { class: "stats", "aria-label": "Your progress" });
  [
    [doneCount + "/" + LESSONS.length, "lessons popped", "courses", "See courses and lesson progress"],
    [bestQuiz === null ? "—" : bestQuiz + "%", "best gym score", "gym", "Go to skills gym"],
    [String(words), "chapter words drafted", "chapter", "Go to textbook chapter studio"],
  ].forEach(function (s) {
    stats.appendChild(h("button", {
      type: "button", class: "stat bubble-btn", "aria-label": s[3],
      onclick: function () { go(s[2]); },
    }, h("span", { class: "num", text: s[0] }), h("span", { class: "lbl", text: s[1] })));
  });
  root.appendChild(stats);

  var coursesSection = h("section", { class: "mt", "aria-label": "Courses at a glance" });
  coursesSection.appendChild(h("h2", { class: "section-title", text: "Your courses" }));
  var grid = h("div", { class: "course-grid" });
  COURSES.forEach(function (c) {
    var ls = LESSONS.filter(function (l) { return l.courseId === c.id; });
    var done = ls.filter(function (l) { return state.progress[l.id] && state.progress[l.id].done; }).length;
    grid.appendChild(h("button", {
      type: "button", class: "course-card bubble-btn", "aria-label": "Open course " + c.title,
      onclick: function () { coursesOpen = c.id; go("courses"); },
    },
      h("span", { class: "glyph", "aria-hidden": "true", style: "background-color:" + c.color, text: c.glyph }),
      h("span", { class: "grow" },
        h("span", { class: "t", text: c.title }),
        h("span", { class: "s", text: done + "/" + ls.length + " lessons · " + c.tagline }))));
  });
  coursesSection.appendChild(grid);
  root.appendChild(coursesSection);
  root.appendChild(h("p", { class: "footnote", text: "Learning summaries in plain words — verify any rule at its primary source before relying on it." }));
  return root;
}

/* ---------- courses ---------- */

var coursesOpen = COURSES[0].id;

function CoursesView() {
  var root = h("div", { style: "padding-top:1.25rem" });
  root.appendChild(h("h1", { class: "page-title", text: "Courses" }));
  root.appendChild(h("p", { class: "lede", text: "Six friendly doors into law school. Baby steps inside every one." }));
  var row = h("div", { class: "chip-row", style: "margin-top:1rem" });
  COURSES.forEach(function (c) {
    var on = coursesOpen === c.id;
    row.appendChild(h("button", {
      type: "button",
      class: "chip course bubble-btn" + (on ? " on" : ""),
      style: "background-color:" + (on ? c.color : c.soft),
      "aria-label": "Show course " + c.title,
      "aria-pressed": on ? "true" : "false",
      text: c.glyph + " " + c.short,
      onclick: function () { coursesOpen = c.id; render(false); },
    }));
  });
  root.appendChild(row);

  var course = COURSES.find(function (c) { return c.id === coursesOpen; }) || COURSES[0];
  var section = h("section", { "aria-label": course.title, style: "margin-top:1.25rem" });
  var head = h("div", { class: "hero", style: "background-color:" + course.soft + ";margin-top:0" });
  head.appendChild(h("h2", { text: course.title }));
  head.appendChild(h("p", { class: "hook", text: course.tagline }));
  section.appendChild(head);
  var list = h("div", { class: "course-grid", style: "grid-template-columns:1fr;margin-top:0.75rem" });
  LESSONS.filter(function (l) { return l.courseId === course.id; }).forEach(function (l, i) {
    var p = state.progress[l.id];
    var tags = h("span", { style: "margin-top:0.25rem;display:flex;flex-wrap:wrap;gap:0.375rem" });
    tags.appendChild(h("span", { class: "tag soft", style: "background-color:" + course.soft, text: l.minutes + " min" }));
    tags.appendChild(h("span", { class: "tag plain", text: l.skill }));
    if (p && p.confidence > 0) {
      tags.appendChild(h("span", {
        class: "tag plain",
        text: "confidence " + "●".repeat(p.confidence) + "○".repeat(5 - p.confidence),
      }));
    }
    list.appendChild(h("button", {
      type: "button", class: "course-card bubble-btn", "aria-label": "Open lesson " + l.title,
      onclick: function () { openLesson(l.id); },
    },
      h("span", {
        class: "glyph sm", "aria-hidden": "true",
        style: "background-color:" + (p && p.done ? "#14B8A6" : course.color),
        text: p && p.done ? "✓" : String(i + 1),
      }),
      h("span", { class: "grow" },
        h("span", { class: "t", text: l.title }),
        h("span", { class: "small dim", style: "display:block", text: l.hook }),
        tags),
      h("span", { class: "chev", "aria-hidden": "true", text: "›" })));
  });
  section.appendChild(list);
  root.appendChild(section);
  return root;
}

/* ---------- lesson ---------- */

function LessonView(lesson) {
  var course = courseOf(lesson);
  var prog = state.progress[lesson.id] || { done: false, confidence: 0 };
  var picked = null;
  var confidence = prog.confidence || 0;
  var idx = LESSONS.findIndex(function (l) { return l.id === lesson.id; });
  var next = LESSONS[idx + 1];

  var root = h("div", { style: "padding-top:1rem" });
  root.appendChild(h("button", {
    type: "button", class: "btn soft bubble-btn", "aria-label": "Back to courses", text: "← Back",
    onclick: function () { view.lessonId = null; view.tab = "courses"; render(true); },
  }));

  var head = h("div", { class: "lesson-head", style: "background-color:" + course.soft });
  head.appendChild(h("p", {
    class: "kicker", style: "color:" + course.color,
    text: course.title + " · " + lesson.minutes + " min · " + lesson.skill,
  }));
  head.appendChild(h("h1", { text: lesson.title }));
  head.appendChild(h("p", { class: "hook", text: lesson.hook }));
  root.appendChild(head);

  var story = h("section", { class: "card", "aria-label": "The story first" });
  story.appendChild(h("h2", { text: "Story first" }));
  story.appendChild(h("p", { class: "body", text: lesson.story }));
  root.appendChild(story);

  var stepsSection = h("section", { class: "mt", "aria-label": "Baby steps" });
  stepsSection.appendChild(h("h2", { class: "section-title", text: "Baby steps" }));
  var ol = h("ol", { class: "steps" });
  lesson.steps.forEach(function (s, i) {
    ol.appendChild(h("li", null,
      h("span", { class: "glyph xs", "aria-hidden": "true", style: "background-color:" + course.color, text: String(i + 1) }),
      h("span", { text: s })));
  });
  stepsSection.appendChild(ol);
  root.appendChild(stepsSection);

  var rule = h("section", { class: "card rule-card", "aria-label": "The rule" });
  rule.appendChild(h("h2", { text: "The rule, plainly" }));
  rule.appendChild(h("p", { class: "body", text: lesson.rule }));
  if (lesson.source) {
    rule.appendChild(h("a", {
      class: "btn bubble-btn", href: lesson.source.url, target: "_blank", rel: "noreferrer",
      text: "Verify at the primary source ↗",
    }));
    rule.appendChild(h("p", { class: "src", text: lesson.source.label }));
  }
  root.appendChild(rule);

  var mem = h("section", { class: "card memonym", "aria-label": "Memonym", style: "background-color:" + course.soft });
  mem.appendChild(h("p", { class: "kicker", style: "color:" + course.color, text: "Your memonym" }));
  mem.appendChild(h("h2", { text: lesson.memonym.name }));
  mem.appendChild(h("p", { class: "phrase", text: lesson.memonym.phrase }));
  var letters = h("ul");
  lesson.memonym.letters.forEach(function (pair) {
    letters.appendChild(h("li", null,
      h("span", { class: "letter", "aria-hidden": "true", style: "background-color:" + course.color, text: pair[0] }),
      h("span", { text: pair[1] })));
  });
  mem.appendChild(letters);
  root.appendChild(mem);

  var connects = h("section", { class: "mt", "aria-label": "Connected concepts" });
  connects.appendChild(h("h2", { class: "section-title", text: "This connects to…" }));
  var chipRow = h("div", { class: "chip-row" });
  lesson.connects.forEach(function (cid) {
    var c = CONCEPTS.find(function (x) { return x.id === cid; });
    if (!c) return;
    chipRow.appendChild(h("button", {
      type: "button", class: "chip bubble-btn",
      style: "background-color:" + bubbleColour(c.color),
      "aria-label": "Connected concept " + c.label + (c.lessonId ? ", open its lesson" : ""),
      text: c.label + " →",
      onclick: function () { if (c.lessonId) openLesson(c.lessonId); },
    }));
  });
  connects.appendChild(chipRow);
  connects.appendChild(h("button", {
    type: "button", class: "chapter-cta bubble-btn",
    style: "border-color:" + course.color,
    "aria-label": "Use this in my textbook chapter",
    onclick: function () { go("chapter"); },
  },
    h("span", { class: "t", text: "✎ Into the textbook chapter" }),
    h("span", { class: "s", text: lesson.chapterUse })));
  root.appendChild(connects);

  /* pop quiz */
  var quiz = h("section", { class: "card", "aria-label": "Check your understanding" });
  quiz.appendChild(h("h2", { text: "Pop quiz bubble" }));
  quiz.appendChild(h("p", { class: "question", text: lesson.check.q }));
  var optionsBox = h("div", { class: "options" });
  var whyBox = h("div");
  function paintOptions() {
    optionsBox.innerHTML = "";
    lesson.check.options.forEach(function (opt, i) {
      var isAnswer = i === lesson.check.answer;
      var cls = "option bubble-btn";
      var prefix = "";
      if (picked !== null) {
        if (isAnswer) { cls += " correct"; prefix = "✓ "; }
        else if (picked === i) { cls += " wrong"; prefix = "✕ "; }
        else cls += " faded";
      }
      optionsBox.appendChild(h("button", {
        type: "button", class: cls,
        "aria-label": "Answer option " + (i + 1) + ": " + opt,
        "aria-pressed": picked === i ? "true" : "false",
        text: prefix + opt,
        onclick: function () { picked = i; paintOptions(); paintWhy(); },
      }));
    });
  }
  function paintWhy() {
    whyBox.innerHTML = "";
    if (picked === null) return;
    whyBox.appendChild(h("p", { class: "why", role: "status" },
      h("strong", { text: picked === lesson.check.answer ? "Yes! " : "Good try — here's the turn: " }),
      lesson.check.why));
  }
  paintOptions();
  quiz.appendChild(optionsBox);
  quiz.appendChild(whyBox);
  root.appendChild(quiz);

  /* apply it */
  var apply = h("section", { class: "card", "aria-label": "Apply it" });
  apply.appendChild(h("h2", { text: "Apply it to your world" }));
  apply.appendChild(h("p", { class: "body", text: lesson.apply }));
  apply.appendChild(h("label", { class: "field", for: "reflection", text: "Your reflection (saved to notes)" }));
  var reflection = h("textarea", {
    id: "reflection", rows: "3", maxlength: "4000",
    placeholder: "In your own words — that's where understanding lives…",
  });
  apply.appendChild(reflection);
  var reflError = h("div");
  apply.appendChild(reflError);
  apply.appendChild(h("button", {
    type: "button", class: "btn bubble-btn", style: "background-color:" + course.color + ";color:#fff;margin-top:0.625rem",
    "aria-label": "Save reflection to notes", text: "Save reflection",
    onclick: function () {
      var body = reflection.value.trim();
      reflError.innerHTML = "";
      if (!body) {
        reflError.appendChild(h("p", { class: "error", role: "alert", text: "Write a line or two first — even a fragment counts." }));
        return;
      }
      state.notes.unshift({
        id: Date.now(), lessonId: lesson.id,
        title: "Reflection · " + lesson.title, body: body, updatedAt: Date.now(),
      });
      saveState();
      reflection.value = "";
      showNotice("Reflection saved to your notes.");
    },
  }));
  root.appendChild(apply);

  /* confidence + done */
  var finish = h("section", { class: "card", "aria-label": "Confidence and completion" });
  finish.appendChild(h("h2", { text: "How solid does this feel?" }));
  var confRow = h("div", { class: "confidence" });
  var doneBtn;
  function paintConfidence() {
    confRow.innerHTML = "";
    [1, 2, 3, 4, 5].forEach(function (n) {
      confRow.appendChild(h("button", {
        type: "button",
        class: "bubble-btn" + (confidence >= n ? " on" : ""),
        style: confidence >= n ? "background-color:" + course.color : null,
        "aria-label": "Confidence " + n + " of 5",
        "aria-pressed": confidence === n ? "true" : "false",
        text: String(n),
        onclick: function () {
          confidence = n;
          state.progress[lesson.id] = { done: !!(state.progress[lesson.id] && state.progress[lesson.id].done), confidence: n };
          saveState();
          paintConfidence();
        },
      }));
    });
  }
  paintConfidence();
  finish.appendChild(confRow);
  function paintDone() {
    var done = !!(state.progress[lesson.id] && state.progress[lesson.id].done);
    doneBtn.className = "btn wide bubble-btn " + (done ? "done" : "go");
    doneBtn.textContent = done ? "✓ Popped! Tap to un-pop" : "Pop this bubble — lesson done ✓";
    doneBtn.setAttribute("aria-label", done ? "Mark lesson not done" : "Mark lesson done");
  }
  doneBtn = h("button", {
    type: "button", style: "margin-top:1rem",
    onclick: function () {
      var done = !!(state.progress[lesson.id] && state.progress[lesson.id].done);
      state.progress[lesson.id] = { done: !done, confidence: confidence };
      saveState();
      paintDone();
    },
  });
  paintDone();
  finish.appendChild(doneBtn);
  if (next) {
    finish.appendChild(h("button", {
      type: "button", class: "btn plain wide bubble-btn", style: "margin-top:0.625rem;font-size:1rem",
      "aria-label": "Next lesson: " + next.title,
      text: "Next bubble: " + next.title + " →",
      onclick: function () { openLesson(next.id); },
    }));
  }
  root.appendChild(finish);
  return root;
}

/* ---------- connect map ---------- */

var connectSelected = "precedent";

function ConnectView() {
  var root = h("div", { style: "padding-top:1.25rem" });
  root.appendChild(h("h1", { class: "page-title", text: "Connect the ideas" }));
  root.appendChild(h("p", { class: "lede", text: "No concept lives alone. Tap a bubble, follow its threads." }));

  var map = h("div", { class: "constellation", style: "margin-top:1rem;padding:1rem" });
  var bubbles = h("div", { class: "bubbles", style: "margin-top:0" });
  CONCEPTS.forEach(function (c, i) {
    var selected = connectSelected === c.id;
    bubbles.appendChild(h("button", {
      type: "button",
      class: "bubble bubble-btn floaty " + (selected ? "selected" : "md"),
      style: "background-color:" + bubbleColour(c.color) + ";animation-delay:" + ((i % 6) * 0.4) + "s",
      "aria-label": "Concept " + c.label,
      "aria-pressed": selected ? "true" : "false",
      text: c.label,
      onclick: function () { connectSelected = c.id; render(false); },
    }));
  });
  map.appendChild(bubbles);
  root.appendChild(map);

  var concept = CONCEPTS.find(function (c) { return c.id === connectSelected; }) || CONCEPTS[0];
  var card = h("section", { class: "card", "aria-label": "About " + concept.label, style: "margin-top:1rem" });
  card.appendChild(h("h2", { style: "font-size:1.5rem", text: concept.label }));
  card.appendChild(h("p", { class: "body", text: concept.blurb }));
  if (concept.lessonId) {
    card.appendChild(h("button", {
      type: "button", class: "btn primary bubble-btn", style: "margin-top:0.75rem",
      "aria-label": "Open the " + concept.label + " lesson",
      text: "Learn it in baby steps →",
      onclick: function () { openLesson(concept.lessonId); },
    }));
  }
  card.appendChild(h("h3", { style: "margin:1.25rem 0 0;font-weight:800", text: "Threads from here" }));
  var threads = h("div", { class: "threads" });
  concept.links.forEach(function (link) {
    var target = CONCEPTS.find(function (c) { return c.id === link.to; });
    if (!target) return;
    threads.appendChild(h("button", {
      type: "button", class: "thread bubble-btn",
      "aria-label": "Follow thread to " + target.label,
      onclick: function () { connectSelected = link.to; render(false); },
    },
      h("span", { class: "dot", "aria-hidden": "true", style: "background-color:" + target.color }),
      h("span", null, h("strong", { text: target.label }), " — ",
        h("span", { class: "dim", text: link.why }))));
  });
  card.appendChild(threads);
  root.appendChild(card);
  return root;
}

/* ---------- skills gym ---------- */

var gymActive = null; // quiz id while a set is running
var gymRun = null;    // { i, picked, score, finished }

function GymView() {
  var root = h("div", { style: "padding-top:1.25rem" });
  root.appendChild(h("h1", { class: "page-title", text: "Skills Gym" }));
  root.appendChild(h("p", { class: "lede", text: "Short, friendly reps for logic, reading, and applying law to life." }));

  var quiz = gymActive ? QUIZZES.find(function (q) { return q.id === gymActive; }) : null;
  if (!quiz) {
    var list = h("div", { style: "margin-top:1rem;display:grid;gap:0.75rem" });
    QUIZZES.forEach(function (q) {
      var attempts = state.attempts.filter(function (a) { return a.quizId === q.id; });
      var best = attempts.length
        ? Math.max.apply(null, attempts.map(function (a) { return Math.round((a.correct / a.total) * 100); }))
        : null;
      list.appendChild(h("button", {
        type: "button", class: "card gym-card bubble-btn", style: "margin-top:0",
        "aria-label": "Start " + q.title,
        onclick: function () {
          gymActive = q.id;
          gymRun = { i: 0, picked: null, score: 0, finished: false };
          render(true);
        },
      },
        h("span", { class: "skill", style: "background-color:" + q.color, text: q.skill }),
        h("span", { class: "t", text: q.title }),
        h("span", { class: "intro", text: q.intro }),
        h("span", {
          class: "meta",
          text: q.questions.length + " questions" + (best !== null
            ? " · best " + best + "% · " + attempts.length + " attempt" + (attempts.length === 1 ? "" : "s")
            : " · not tried yet"),
        })));
    });
    root.appendChild(list);
    return root;
  }

  root.appendChild(QuizRunner(quiz));
  return root;
}

function QuizRunner(quiz) {
  var run = gymRun;
  if (run.finished) {
    var pct = Math.round((run.score / quiz.questions.length) * 100);
    var card = h("section", { class: "card result", "aria-label": "Quiz result", style: "margin-top:1rem" });
    card.appendChild(h("p", { class: "mark", "aria-hidden": "true", text: pct >= 80 ? "✦" : pct >= 50 ? "●" : "○" }));
    card.appendChild(h("h2", { text: run.score + "/" + quiz.questions.length + " · " + pct + "%" }));
    card.appendChild(h("p", {
      class: "msg",
      text: pct >= 80
        ? "Strong and steady — that's a foundation."
        : pct >= 50
          ? "Growing nicely. The explanations are where the gold is."
          : "Every rep counts. Revisit the lessons and pop it again.",
    }));
    var actions = h("div", { class: "actions" });
    actions.appendChild(h("button", {
      type: "button", class: "btn primary bubble-btn", "aria-label": "Back to gym sets", text: "Back to the Gym",
      onclick: function () { gymActive = null; gymRun = null; render(true); },
    }));
    card.appendChild(actions);
    return card;
  }

  var q = quiz.questions[run.i];
  var section = h("section", { "aria-label": quiz.title });
  var top = h("div", { class: "quiz-top" });
  top.appendChild(h("button", {
    type: "button", class: "btn soft bubble-btn", "aria-label": "Leave quiz", text: "← Gym",
    onclick: function () { gymActive = null; gymRun = null; render(true); },
  }));
  top.appendChild(h("span", {
    class: "where",
    text: "Question " + (run.i + 1) + " of " + quiz.questions.length + " · score " + run.score,
  }));
  section.appendChild(top);

  var dots = h("div", { class: "progress-dots", "aria-hidden": "true" });
  quiz.questions.forEach(function (_, n) {
    dots.appendChild(h("span", {
      style: "background-color:" + (n < run.i ? quiz.color : n === run.i ? "#FFC93C" : "var(--border)"),
    }));
  });
  section.appendChild(dots);

  if (quiz.passage) {
    var passage = h("div", { class: "card", style: "margin-top:1rem" });
    passage.appendChild(h("h2", { text: "The passage" }));
    passage.appendChild(h("p", { class: "body", text: quiz.passage }));
    section.appendChild(passage);
  }

  var card2 = h("div", { class: "card", style: "margin-top:1rem" });
  card2.appendChild(h("p", { class: "question big", style: "margin-top:0", text: q.q }));
  var optionsBox = h("div", { class: "options" });
  q.options.forEach(function (opt, n) {
    var isAnswer = n === q.answer;
    var cls = "option bubble-btn";
    var prefix = "";
    if (run.picked !== null) {
      if (isAnswer) { cls += " correct"; prefix = "✓ "; }
      else if (run.picked === n) { cls += " wrong"; prefix = "✕ "; }
      else cls += " faded";
    }
    var btn = h("button", {
      type: "button", class: cls,
      "aria-label": "Option " + (n + 1) + ": " + opt,
      "aria-pressed": run.picked === n ? "true" : "false",
      text: prefix + opt,
      onclick: function () {
        if (run.picked !== null) return;
        run.picked = n;
        if (isAnswer) run.score += 1;
        render(false);
      },
    });
    if (run.picked !== null) btn.disabled = true;
    optionsBox.appendChild(btn);
  });
  card2.appendChild(optionsBox);

  if (run.picked !== null) {
    card2.appendChild(h("p", { class: "why", role: "status" },
      h("strong", { text: run.picked === q.answer ? "Yes! " : "Here's the turn: " }),
      q.why));
    var last = run.i + 1 === quiz.questions.length;
    card2.appendChild(h("button", {
      type: "button", class: "btn wide bubble-btn",
      style: "margin-top:0.75rem;background-color:" + quiz.color + ";color:#fff",
      "aria-label": last ? "See my result" : "Next question",
      text: last ? "See my result" : "Next bubble →",
      onclick: function () {
        if (last) {
          state.attempts.push({ quizId: quiz.id, correct: run.score, total: quiz.questions.length, at: Date.now() });
          saveState();
          run.finished = true;
        } else {
          run.i += 1;
          run.picked = null;
        }
        render(false);
      },
    }));
  }
  section.appendChild(card2);
  return section;
}

/* ---------- textbook chapter studio ---------- */

var openSections = {}; // section key -> true while editor open

function ChapterView() {
  var root = h("div", { style: "padding-top:1.25rem" });
  var titleRow = h("div", { class: "title-row" });
  titleRow.appendChild(h("h1", { class: "page-title", text: "Textbook Chapter Studio" }));
  titleRow.appendChild(h("span", { class: "draft-badge", text: "DRAFT — publish only when 100% sure" }));
  root.appendChild(titleRow);

  var totalWords = CHAPTER_SECTIONS.reduce(function (n, s) {
    var sec = state.sections[s.key];
    return n + wordCount(sec ? sec.body : "");
  }, 0);
  root.appendChild(h("p", {
    class: "lede",
    text: "Your chapter, section by section, in your proof standard's shape. " + totalWords + " words so far.",
  }));
  root.appendChild(h("button", {
    type: "button", class: "btn primary bubble-btn", style: "margin-top:0.75rem",
    "aria-label": "Download chapter draft as Markdown",
    text: "↓ Download draft (.md)",
    onclick: downloadChapter,
  }));

  var editors = h("div", { style: "margin-top:0.5rem" });
  CHAPTER_SECTIONS.forEach(function (s) { editors.appendChild(SectionEditor(s)); });
  root.appendChild(editors);

  var checksDone = PROOF_CHECKLIST.filter(function (_, i) { return state.prefs["check:" + i] === "1"; }).length;
  var checklist = h("section", { class: "card", "aria-label": "Proof checklist", style: "margin-top:1.5rem" });
  checklist.appendChild(h("h2", { style: "font-size:1.25rem", text: "Proof checklist · " + checksDone + "/" + PROOF_CHECKLIST.length }));
  checklist.appendChild(h("p", {
    class: "small dim", style: "margin-top:0.25rem",
    text: "Logical Correctness · Clarity · Opening · State Conclusion · Reasons · Overall Valuation.",
  }));
  var items = h("div", { class: "checklist" });
  PROOF_CHECKLIST.forEach(function (item, i) {
    var on = state.prefs["check:" + i] === "1";
    items.appendChild(h("button", {
      type: "button", class: "check-item bubble-btn" + (on ? " on" : ""),
      "aria-label": "Checklist: " + item,
      "aria-pressed": on ? "true" : "false",
      onclick: function () {
        state.prefs["check:" + i] = on ? "0" : "1";
        saveState();
        render(false);
      },
    },
      h("span", { class: "box", "aria-hidden": "true", text: on ? "✓" : "" }),
      h("span", { text: item })));
  });
  checklist.appendChild(items);
  root.appendChild(checklist);

  root.appendChild(NotesView());
  return root;
}

function downloadChapter() {
  var lines = ["# Textbook Chapter — Draft", ""];
  CHAPTER_SECTIONS.forEach(function (s) {
    var sec = state.sections[s.key];
    lines.push("## " + (sec && sec.title ? sec.title : s.title));
    lines.push("");
    lines.push(sec && sec.body && sec.body.trim() ? sec.body : "_(not drafted yet)_");
    lines.push("");
  });
  var url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
  var a = document.createElement("a");
  a.href = url;
  a.download = "precedentory-textbook-chapter-draft.md";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showNotice("Chapter draft downloaded as Markdown.");
}

function SectionEditor(section) {
  var saved = state.sections[section.key] || { title: section.title, body: "" };
  var open = !!openSections[section.key];
  var wrap = h("section", { class: "section-editor", "aria-label": section.title });

  var titleInput = h("input", {
    type: "text", class: "bold", id: "title-" + section.key, maxlength: "200", value: saved.title,
  });
  titleInput.value = saved.title;
  var bodyInput = h("textarea", {
    id: "body-" + section.key, rows: "7", maxlength: "30000",
    placeholder: "Baby steps. Story first, then the rule, then the proof…",
  });
  bodyInput.value = saved.body || "";

  var meta = h("span", { class: "s" });
  var status = h("span", { class: "status", "aria-hidden": "true" });
  var titleLabel = h("span", { class: "t", text: saved.title });
  var saveBtn = h("button", {
    type: "button", class: "btn bubble-btn",
    style: "background-color:#E9A100;color:#fff;margin-top:0.625rem",
    "aria-label": "Save section " + section.title,
    text: "Save section",
    onclick: function () {
      state.sections[section.key] = { title: titleInput.value.trim(), body: bodyInput.value };
      saveState();
      showNotice("Section saved — draft, always, until you're 100% sure.");
    },
  });

  function paintMeta() {
    var words = wordCount(bodyInput.value);
    var dirty = titleInput.value !== saved.title || bodyInput.value !== (saved.body || "");
    meta.textContent = words + " words" + (dirty ? " · unsaved changes" : "");
    status.textContent = words > 0 ? "✓" : "○";
    status.className = "status" + (words > 0 ? " has" : "");
    titleLabel.textContent = titleInput.value || section.title;
    saveBtn.disabled = !dirty || !titleInput.value.trim();
  }
  titleInput.addEventListener("input", paintMeta);
  bodyInput.addEventListener("input", paintMeta);

  var head = h("button", {
    type: "button", class: "head bubble-btn",
    "aria-label": (open ? "Close" : "Open") + " section " + section.title,
    "aria-expanded": open ? "true" : "false",
    onclick: function () {
      openSections[section.key] = !open;
      render(false);
    },
  },
    status,
    h("span", { class: "grow" }, titleLabel, meta),
    h("span", { "aria-hidden": "true", text: open ? "▾" : "›" }));
  wrap.appendChild(head);

  if (open) {
    var editor = h("div", { class: "editor" });
    editor.appendChild(h("p", { class: "prompt", text: section.prompt }));
    editor.appendChild(h("label", { class: "field", for: "title-" + section.key, text: "Section title" }));
    editor.appendChild(titleInput);
    editor.appendChild(h("label", { class: "field", for: "body-" + section.key, text: "Draft" }));
    editor.appendChild(bodyInput);
    editor.appendChild(saveBtn);
    wrap.appendChild(editor);
  }
  paintMeta();
  return wrap;
}

/* ---------- study notes ---------- */

var noteEditing = null;       // note id being edited
var noteConfirmDelete = null; // note id awaiting delete confirmation

function NotesView() {
  var card = h("section", { class: "card", "aria-label": "Study notes", style: "margin-top:1.5rem" });
  card.appendChild(h("h2", { style: "font-size:1.25rem", text: "Study notes & reflections" }));

  var editingNote = noteEditing
    ? state.notes.find(function (n) { return n.id === noteEditing; })
    : null;

  card.appendChild(h("label", { class: "field", for: "note-title", text: "Note title" }));
  var titleInput = h("input", {
    type: "text", id: "note-title", maxlength: "160",
    placeholder: "e.g. Idea for the fairness section",
  });
  if (editingNote) titleInput.value = editingNote.title;
  card.appendChild(titleInput);

  card.appendChild(h("label", { class: "field", for: "note-body", text: "Note" }));
  var bodyInput = h("textarea", {
    id: "note-body", rows: "3", maxlength: "8000",
    placeholder: "Catch the thought before it floats away…",
  });
  if (editingNote) bodyInput.value = editingNote.body;
  card.appendChild(bodyInput);

  var errorBox = h("div");
  card.appendChild(errorBox);

  var row = h("div", { class: "btn-row", style: "margin-top:0.625rem" });
  row.appendChild(h("button", {
    type: "button", class: "btn bubble-btn", style: "background-color:#FF6B8A;color:#fff",
    "aria-label": editingNote ? "Save edited note" : "Add note",
    text: editingNote ? "Save note" : "Add note",
    onclick: function () {
      var title = titleInput.value.trim();
      var body = bodyInput.value.trim();
      errorBox.innerHTML = "";
      if (!title || !body) {
        errorBox.appendChild(h("p", {
          class: "error", role: "alert",
          text: "Give it a title and a line or two — fragments welcome, blanks aren't.",
        }));
        return;
      }
      if (editingNote) {
        editingNote.title = title;
        editingNote.body = body;
        editingNote.updatedAt = Date.now();
        noteEditing = null;
      } else {
        state.notes.unshift({ id: Date.now(), title: title, body: body, updatedAt: Date.now() });
      }
      saveState();
      showNotice("Note saved.");
    },
  }));
  if (editingNote) {
    row.appendChild(h("button", {
      type: "button", class: "btn plain bubble-btn", "aria-label": "Cancel editing note", text: "Cancel",
      onclick: function () { noteEditing = null; render(false); },
    }));
  }
  card.appendChild(row);

  var list = h("div", { style: "margin-top:0.5rem" });
  if (!state.notes.length) {
    list.appendChild(h("p", { class: "dim", style: "margin-top:1rem", text: "No notes yet — lesson reflections land here too." }));
  }
  state.notes.forEach(function (n) {
    var note = h("article", { class: "note" });
    note.appendChild(h("h3", { text: n.title }));
    note.appendChild(h("p", { class: "body", text: n.body }));
    note.appendChild(h("p", {
      class: "date",
      text: new Date(n.updatedAt).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" }),
    }));
    var actions = h("div", { class: "actions" });
    actions.appendChild(h("button", {
      type: "button", class: "btn soft small bubble-btn",
      "aria-label": "Edit note " + n.title, text: "Edit",
      onclick: function () { noteEditing = n.id; render(false); },
    }));
    if (noteConfirmDelete === n.id) {
      actions.appendChild(h("button", {
        type: "button", class: "btn danger small bubble-btn",
        "aria-label": "Confirm delete note " + n.title, text: "Yes, delete",
        onclick: function () {
          state.notes = state.notes.filter(function (x) { return x.id !== n.id; });
          noteConfirmDelete = null;
          if (noteEditing === n.id) noteEditing = null;
          saveState();
          showNotice("Note deleted.");
        },
      }));
      actions.appendChild(h("button", {
        type: "button", class: "btn soft small bubble-btn",
        "aria-label": "Keep note", text: "Keep it",
        onclick: function () { noteConfirmDelete = null; render(false); },
      }));
    } else {
      actions.appendChild(h("button", {
        type: "button", class: "btn soft small bubble-btn",
        "aria-label": "Delete note " + n.title, text: "Delete",
        onclick: function () { noteConfirmDelete = n.id; render(false); },
      }));
    }
    note.appendChild(actions);
    list.appendChild(note);
  });
  card.appendChild(list);
  return card;
}

/* ---------- go ---------- */

render(true);
