/** Term report: males and females in register order, with times present against times school opened. */
import { AT_RISK_BELOW, TERM_START, WEEKS } from "../config.js";
import { downloadCsv, h, icon, mount } from "../dom.js";
import { termSummary, todayStr } from "../logic.js";
import { state } from "../store.js";
import { miniBar } from "./weekly.js";

const reportTable = (rows, totalLabel, totalValue) =>
  h(
    "div",
    { class: "table-wrap" },
    h(
      "table",
      { class: "term-table" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col", class: "num" }, "#"), h("th", { scope: "col" }, "Name"), h("th", { scope: "col", class: "col-bar" }, "Present / Opened"))),
      h("tbody", {}, rows),
      h("tfoot", {}, h("tr", {}, h("th", { scope: "row", colspan: 2 }, totalLabel), h("td", {}, totalValue))),
    ),
  );

export function renderTerm() {
  const s = termSummary({
    students: state.students,
    attendance: state.attendance,
    holidays: state.holidays,
    termStart: TERM_START,
    weeks: WEEKS,
    today: todayStr(),
    atRiskBelow: AT_RISK_BELOW,
  });

  const total = (actual, expected, pct) => `${actual} / ${expected} (${pct.toFixed(1)}%)`;
  const csvRows = [["#", "Gender", "Name", "Times present", "Times school opened", "Percent"]];
  const groupNodes = [];
  for (const [g, title] of [["M", "Males"], ["F", "Females"]]) {
    const group = s.groups[g];
    const rows = group.rows.map(({ st, pts, pct }, i) => {
      const shown = `${pct.toFixed(1)}%`;
      csvRows.push([i + 1, title, st.name, pts, s.maxPts, shown]);
      let tag = null;
      if (pct >= 99.5) tag = h("span", { class: "tag tag-star" }, "★ 100%");
      else if (pct < AT_RISK_BELOW) tag = h("span", { class: "tag tag-risk" }, "At risk");
      return h("tr", {}, h("td", { class: "num" }, i + 1), h("td", {}, st.name, tag ? " " : null, tag), h("td", {}, h("div", { class: "att-count" }, `${pts} / ${s.maxPts}`), miniBar(pct, shown)));
    });
    groupNodes.push(
      h("h2", { class: "group-title" }, title),
      rows.length ? reportTable(rows, `${title} total`, total(group.actual, group.expected, group.pct)) : h("p", { class: "note" }, "No students yet."),
    );
  }
  // Totals go after the student rows so the student list stays easy to sort in a spreadsheet.
  for (const [label, { actual, expected, pct }] of [
    ["Males total", s.groups.M],
    ["Females total", s.groups.F],
    ["Grand total", { actual: s.grandActual, expected: s.grandExpected, pct: s.grandPct }],
  ]) {
    csvRows.push(["", "", label, actual, expected, `${pct.toFixed(1)}%`]);
  }

  const exportBtn = h("button", { class: "btn btn-secondary btn-sm", type: "button", onclick: () => downloadCsv("term-attendance.csv", csvRows) }, icon("download", 16), " Export CSV");

  mount(
    document.getElementById("termOut"),
    h(
      "div",
      { class: "overview-grid overview-2" },
      h("div", { class: "stat-card" }, h("div", { class: "v" }, s.schoolDays), h("div", { class: "l" }, "School days")),
      h("div", { class: "stat-card" }, h("div", { class: "v" }, s.maxPts), h("div", { class: "l" }, "Times school opened")),
      h("div", { class: "stat-card" }, h("div", { class: "v" }, `${s.grandPct.toFixed(0)}%`), h("div", { class: "l" }, "Class average")),
      h("div", { class: "stat-card" }, h("div", { class: "v" }, s.atRisk), h("div", { class: "l" }, `Below ${AT_RISK_BELOW}%`)),
    ),
    h("p", { class: "note" }, "School opens twice a day (morning and afternoon). Weekends, holidays and future dates are not counted."),
    h("div", { class: "section-head section-head-end" }, exportBtn),
    s.rows.length
      ? [
          ...groupNodes,
          h("h2", { class: "group-title" }, "Whole class"),
          h(
            "div",
            { class: "table-wrap" },
            h(
              "table",
              { class: "term-table" },
              h(
                "tbody",
                {},
                [
                  ["Males", total(s.groups.M.actual, s.groups.M.expected, s.groups.M.pct)],
                  ["Females", total(s.groups.F.actual, s.groups.F.expected, s.groups.F.pct)],
                ].map(([label, value]) => h("tr", {}, h("th", { scope: "row" }, label), h("td", { class: "num" }, value))),
              ),
              h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Grand total"), h("td", { class: "num" }, total(s.grandActual, s.grandExpected, s.grandPct)))),
            ),
          ),
        ]
      : h("p", { class: "note" }, "No students yet."),
  );
}
