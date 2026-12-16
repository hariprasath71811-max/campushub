/**
 * CampusHub — Student Management System
 * Modular Vanilla JS Application Controller
 *
 * Architecture:
 * - State management cloned from `mockData` for clean API replacement.
 * - `apiRoutes` map documents the corresponding REST endpoints (GET/POST/PUT/DELETE).
 * - `render*` functions handle pure DOM presentation per view.
 * - `handle*` functions handle user events, validation, state mutation, and feedback.
 */

(() => {
    "use strict";

    /* ==========================================================================
       1. State & API Route Mapping
       ========================================================================== */

    const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

    let state = deepClone(mockData);

    const viewMeta = {
        dashboard: {
            title: "Academic Dashboard",
            subtitle: "Real-time campus insights across departments, attendance & performance"
        },
        students: {
            title: "Students Directory",
            subtitle: "Search, filter, enroll, and inspect complete academic profiles"
        },
        departments: {
            title: "Academic Departments",
            subtitle: "Manage engineering streams, heads of department, and student capacity"
        },
        subjects: {
            title: "Curriculum & Subjects",
            subtitle: "Browse and configure course codes, credit weights, and semester mapping"
        },
        marks: {
            title: "Marks & Performance",
            subtitle: "Enter internal and end-semester scores with live grade computation"
        },
        attendance: {
            title: "Attendance Tracker",
            subtitle: "Record daily lecture attendance and audit historical session logs"
        },
        settings: {
            title: "Portal Settings",
            subtitle: "Configure administrator profile and campus-wide academic thresholds"
        }
    };

    // Maps cleanly to future REST endpoints
    const apiRoutes = {
        dashboard: "GET /api/v1/dashboard/summary",
        students: {
            list: "GET /api/v1/students",
            create: "POST /api/v1/students",
            update: "PUT /api/v1/students/:id",
            remove: "DELETE /api/v1/students/:id"
        },
        departments: {
            list: "GET /api/v1/departments",
            create: "POST /api/v1/departments",
            update: "PUT /api/v1/departments/:code",
            remove: "DELETE /api/v1/departments/:code"
        },
        subjects: {
            list: "GET /api/v1/subjects",
            create: "POST /api/v1/subjects",
            update: "PUT /api/v1/subjects/:id",
            remove: "DELETE /api/v1/subjects/:id"
        },
        marks: "PUT /api/v1/marks/bulk",
        attendance: {
            submit: "POST /api/v1/attendance/sessions",
            history: "GET /api/v1/attendance/history"
        },
        settings: "PUT /api/v1/settings"
    };

    const uiState = {
        activeView: "dashboard",
        calendarCursor: new Date(2026, 11, 1), // December 2026
        todayIso: getLocalTodayIso(),
        selectedCalendarIso: getLocalTodayIso(),
        chartSeries: {
            enrollment: true,
            performance: true,
            attendance: true
        },
        pulseTab: "activity",
        pageSize: 6,
        studentsPage: 1,
        studentsSort: { key: null, dir: "asc" },
        subjectsPage: 1,
        subjectsSort: { key: null, dir: "asc" },
        marksSort: { key: null, dir: "asc" },
        marksDraft: {},      // keyed by studentId -> { midSem, endSem }
        attendanceTab: "mark",
        attendanceDraft: {}, // keyed by studentId -> "Present" | "Absent"
        pendingDelete: null
    };

    /* ==========================================================================
       2. Shared Utility & UI Feedback Helpers
       ========================================================================== */

    function getLocalTodayIso() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, "0");
        const d = String(now.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getInitials(name) {
        const parts = String(name || "").trim().split(/\s+/);
        if (!parts.length) return "CH";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    const ICONS = {
        view: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
        edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
        trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`
    };

    const PRESET_DEPT_CODES = new Set(["CSE", "IT", "ECE", "ME", "AIDS", "CE"]);

    function renderDeptBadge(code) {
        const safeCode = escapeHtml(code);
        if (PRESET_DEPT_CODES.has(code)) {
            return `<span class="dept-badge" data-dept="${safeCode}">${safeCode}</span>`;
        }
        const dept = getDeptMeta(code);
        return `<span class="dept-badge" style="background:${dept.softBg}; color:${dept.color}; border-color:${dept.softBg};">${safeCode}</span>`;
    }

    function getDeptMeta(code) {
        return (
            state.departments.find((d) => d.code === code) || {
                code,
                name: code,
                color: "#4F46E5",
                softBg: "#EDE9FE"
            }
        );
    }

    function formatDateReadable(iso) {
        if (!iso) return "—";
        const [y, m, d] = iso.split("-").map(Number);
        if (!y || !m || !d) return iso;
        const dt = new Date(y, m - 1, d);
        return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    }

    function computeGrade(avgPercent) {
        const passLimit = Number(state.academicSettings.passingMarks) || 40;
        if (avgPercent < passLimit) {
            return { grade: "F", status: "Fail", statusClass: "fail" };
        }
        if (avgPercent >= 90) return { grade: "O", status: "Pass", statusClass: "pass" };
        if (avgPercent >= 80) return { grade: "A+", status: "Pass", statusClass: "pass" };
        if (avgPercent >= 70) return { grade: "A", status: "Pass", statusClass: "pass" };
        if (avgPercent >= 60) return { grade: "B+", status: "Pass", statusClass: "pass" };
        if (avgPercent >= 50) return { grade: "B", status: "Pass", statusClass: "pass" };
        return { grade: "C", status: "Pass", statusClass: "warn" };
    }

    function showToast(message, type = "success") {
        const container = document.getElementById("toastContainer");
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;
        const badgeChar = type === "error" ? "!" : type === "info" ? "i" : "✓";
        toast.innerHTML = `
            <span class="toast-badge">${badgeChar}</span>
            <span>${escapeHtml(message)}</span>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateY(8px)";
            toast.style.transition = "all 180ms ease";
            setTimeout(() => toast.remove(), 200);
        }, 3000);
    }

    /**
     * Loading skeleton helper ready for async fetch() integration.
     */
    function showLoadingSkeleton(container, lines = 4) {
        if (!container) return;
        const rowsHtml = Array.from({ length: lines }, () => `<div class="skeleton-line w-100"></div>`).join("");
        container.innerHTML = `
            <div class="skeleton-box" aria-busy="true">
                <div class="skeleton-line w-40"></div>
                ${rowsHtml}
            </div>
        `;
    }

    /**
     * Wraps future async data fetches with a brief skeleton transition.
     */
    function withSimulatedLoading(container, renderCallback, delayMs = 90) {
        showLoadingSkeleton(container, 3);
        setTimeout(() => {
            renderCallback();
        }, delayMs);
    }

    /**
     * Reusable Empty-State component when filters return zero results.
     */
    function renderEmptyState(container, { title, description, actionLabel, onAction }) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                </div>
                <h3>${escapeHtml(title)}</h3>
                <p>${escapeHtml(description)}</p>
                ${actionLabel ? `<button class="btn btn-ghost" id="emptyStateActionBtn">${escapeHtml(actionLabel)}</button>` : ""}
            </div>
        `;
        if (actionLabel && typeof onAction === "function") {
            const btn = container.querySelector("#emptyStateActionBtn");
            if (btn) btn.addEventListener("click", onAction);
        }
    }

    function pushActivity(title, detail, type = "student") {
        state.recentActivities.unshift({
            id: `ACT-${Date.now()}`,
            title,
            detail,
            time: "Just now",
            type
        });
        if (state.recentActivities.length > 8) {
            state.recentActivities.pop();
        }
    }

    function populateDeptSelect(selectEl, { includeAll = false, allLabel = "All Departments" } = {}) {
        if (!selectEl) return;
        const previousVal = selectEl.value;
        const options = [];
        if (includeAll) {
            options.push(`<option value="ALL">${escapeHtml(allLabel)}</option>`);
        }
        state.departments.forEach((dept) => {
            options.push(`<option value="${escapeHtml(dept.code)}">${escapeHtml(dept.code)} — ${escapeHtml(dept.name)}</option>`);
        });
        selectEl.innerHTML = options.join("");
        if (previousVal && Array.from(selectEl.options).some((o) => o.value === previousVal)) {
            selectEl.value = previousVal;
        }
    }

    function sortItems(items, sortState, getters) {
        if (!sortState || !sortState.key || !getters[sortState.key]) return items;
        const getter = getters[sortState.key];
        const factor = sortState.dir === "desc" ? -1 : 1;
        return [...items].sort((a, b) => {
            const va = getter(a);
            const vb = getter(b);
            if (typeof va === "number" && typeof vb === "number") {
                return (va - vb) * factor;
            }
            return String(va ?? "").localeCompare(String(vb ?? ""), "en", { numeric: true, sensitivity: "base" }) * factor;
        });
    }

    function renderSortTh(label, key, sortState) {
        const isSorted = sortState && sortState.key === key;
        const arrow = !isSorted ? "↕" : sortState.dir === "asc" ? "↑" : "↓";
        return `<th class="sortable-th ${isSorted ? "sorted" : ""}" data-sort-key="${key}">${label}<span class="sort-indicator">${arrow}</span></th>`;
    }

    function toggleSort(sortState, key) {
        if (sortState.key === key) {
            sortState.dir = sortState.dir === "asc" ? "desc" : "asc";
        } else {
            sortState.key = key;
            sortState.dir = "asc";
        }
    }

    function renderPagination(container, { page, totalItems, pageSize, onPageChange }) {
        if (!container) return;
        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        if (totalItems === 0) {
            container.innerHTML = "";
            return;
        }
        const safePage = Math.min(Math.max(1, page), totalPages);
        const startIdx = (safePage - 1) * pageSize + 1;
        const endIdx = Math.min(totalItems, safePage * pageSize);

        const pageButtons = Array.from({ length: totalPages }, (_, i) => i + 1)
            .map(
                (p) =>
                    `<button type="button" class="page-btn ${p === safePage ? "active" : ""}" data-page="${p}">${p}</button>`
            )
            .join("");

        container.innerHTML = `
            <span class="pagination-info">Showing ${startIdx}–${endIdx} of ${totalItems}</span>
            <div class="pagination-controls">
                <button type="button" class="page-btn" data-page="${safePage - 1}" ${safePage <= 1 ? "disabled" : ""}>Previous</button>
                ${pageButtons}
                <button type="button" class="page-btn" data-page="${safePage + 1}" ${safePage >= totalPages ? "disabled" : ""}>Next</button>
            </div>
        `;

        container.querySelectorAll("[data-page]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const targetPage = Number(btn.dataset.page);
                if (targetPage >= 1 && targetPage <= totalPages && targetPage !== safePage) {
                    onPageChange(targetPage);
                }
            });
        });
    }

    function animateCounter(el, target, { decimals = 0, suffix = "", formatLocale = false } = {}) {
        if (!el) return;
        const duration = 480;
        const start = performance.now();
        const endVal = Number(target) || 0;

        function tick(now) {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = endVal * eased;
            const text =
                decimals > 0
                    ? current.toFixed(decimals)
                    : formatLocale
                        ? Math.round(current).toLocaleString("en-IN")
                        : String(Math.round(current));
            el.textContent = text + suffix;
            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }
        requestAnimationFrame(tick);
    }

    /* ==========================================================================
       3. Navigation, Header Popovers & Modal Lifecycle
       ========================================================================== */

    function closeMobileSidebar() {
        const sidebar = document.getElementById("appSidebar");
        const backdrop = document.getElementById("sidebarBackdrop");
        const mobileBtn = document.getElementById("mobileMenuBtn");
        if (sidebar) sidebar.classList.remove("mobile-open");
        if (backdrop) backdrop.hidden = true;
        if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
    }

    function switchView(viewId) {
        if (!viewMeta[viewId]) return;
        uiState.activeView = viewId;

        // Update left sidebar active indicator
        document.querySelectorAll(".sidebar-link").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.view === viewId);
        });

        // Switch section visibility and replay 220ms fade + upward slide
        document.querySelectorAll(".view-section").forEach((sec) => {
            const isTarget = sec.id === `view-${viewId}`;
            sec.hidden = !isTarget;
            sec.classList.toggle("active", isTarget);
            sec.classList.remove("view-enter");
            if (isTarget) {
                void sec.offsetWidth;
                sec.classList.add("view-enter");
            }
        });

        // Update page header copy
        document.getElementById("pageTitle").textContent = viewMeta[viewId].title;
        document.getElementById("pageSubtitle").textContent = viewMeta[viewId].subtitle;

        closeMobileSidebar();

        // Render active view fresh
        renderActiveView();
    }

    function renderActiveView() {
        switch (uiState.activeView) {
            case "dashboard":
                renderDashboard();
                break;
            case "students":
                renderStudentsView();
                break;
            case "departments":
                renderDepartmentsView();
                break;
            case "subjects":
                renderSubjectsView();
                break;
            case "marks":
                renderMarksView();
                break;
            case "attendance":
                renderAttendanceView();
                break;
            case "settings":
                renderSettingsView();
                break;
        }
    }

    function renderHeaderChrome() {
        const { name, email, role } = state.adminProfile;
        const initials = getInitials(name);
        state.adminProfile.initials = initials;

        document.getElementById("headerAdminInitials").textContent = initials;
        document.getElementById("headerAdminName").textContent = name;
        document.getElementById("headerAdminRole").textContent = role.split("&")[0].trim();
        document.getElementById("menuAdminName").textContent = name;
        document.getElementById("menuAdminEmail").textContent = email;

        document.getElementById("contextSemLabel").textContent =
            `${state.academicSettings.semester} ${state.academicSettings.academicYear}`;
        const sidebarTermEl = document.getElementById("sidebarTermLabel");
        if (sidebarTermEl) {
            sidebarTermEl.textContent = `${state.academicSettings.semester.replace("Semester", "Sem")} ${state.academicSettings.academicYear}`;
        }

        // Notifications
        const unreadCount = state.notifications.filter((n) => n.unread).length;
        document.getElementById("notifBadge").hidden = unreadCount === 0;
        const notifList = document.getElementById("notifList");
        notifList.innerHTML = state.notifications
            .map(
                (n) => `
            <div class="notif-item ${n.unread ? "unread" : ""}">
                <span class="notif-item-title">${escapeHtml(n.title)}</span>
                <span class="notif-item-time">${escapeHtml(n.time)}</span>
            </div>`
            )
            .join("");
    }

    function openModal(modalId) {
        document.getElementById("modalBackdrop").hidden = false;
        document.getElementById(modalId).hidden = false;
    }

    function closeAllModals() {
        document.getElementById("modalBackdrop").hidden = true;
        document.querySelectorAll(".modal-dialog").forEach((m) => (m.hidden = true));
        document.getElementById("studentProfileDrawer").hidden = true;
    }

    /* ==========================================================================
       4. VIEW 1: Dashboard Renderers
       ========================================================================== */

    function renderDashboard() {
        renderDashboardKpis();
        renderOverviewChart();
        renderDepartmentDistribution();
        renderRecentRegistrations();
        renderMiniCalendar();
        renderActivityFeed();
        syncDashboardPulseTabs();

        // Re-trigger staggered entrance on dashboard Bento cards
        document.querySelectorAll("#view-dashboard .bento-card.stagger-item").forEach((card, idx) => {
            card.style.setProperty("--stagger", idx + 2);
            card.classList.remove("stagger-item");
            void card.offsetWidth;
            card.classList.add("stagger-item");
        });
    }

    function syncDashboardPulseTabs() {
        document.querySelectorAll("[data-pulse-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.pulseTab === uiState.pulseTab);
        });
        const actPane = document.getElementById("pulseActivityPane");
        const calPane = document.getElementById("pulseCalendarPane");
        if (actPane) actPane.hidden = uiState.pulseTab !== "activity";
        if (calPane) calPane.hidden = uiState.pulseTab !== "calendar";
    }

    function computeCampusMetrics() {
        const totalStudents = state.kpiBaselines.studentOffset + state.students.length;
        const totalDepartments = state.departments.length;
        const totalSubjects = state.kpiBaselines.subjectOffset + state.subjects.length;

        const avgAttendance = state.students.length
            ? (
                state.students.reduce((sum, s) => sum + Number(s.attendanceRate || 0), 0) /
                state.students.length
            ).toFixed(1)
            : "0.0";

        const markEntries = Object.values(state.marks);
        const avgMarks = markEntries.length
            ? (
                markEntries.reduce((sum, m) => sum + (Number(m.midSem) + Number(m.endSem)) / 2, 0) /
                markEntries.length
            ).toFixed(1)
            : "0.0";

        return { totalStudents, totalDepartments, totalSubjects, avgAttendance, avgMarks };
    }

    function renderDashboardKpis() {
        const { totalStudents, totalDepartments, totalSubjects, avgAttendance, avgMarks } = computeCampusMetrics();
        const container = document.getElementById("dashboardKpiStack");
        container.innerHTML = `
            <article class="kpi-card lavender stagger-item" style="--stagger:0;">
                <div class="kpi-top">
                    <span class="kpi-label">Total Students</span>
                    <span class="navy-badge-pill">+4.2% Sem</span>
                </div>
                <div class="kpi-value" id="kpiTotalStudents">0</div>
                <div class="kpi-foot">${state.students.length} active roster profiles</div>
            </article>

            <article class="kpi-card sky stagger-item" style="--stagger:1;">
                <div class="kpi-top">
                    <span class="kpi-label">Total Departments</span>
                    <span class="navy-badge-pill">Active</span>
                </div>
                <div class="kpi-value" id="kpiTotalDepartments">0</div>
                <div class="kpi-foot">Engineering &amp; Tech streams</div>
            </article>

            <article class="kpi-card mint stagger-item" style="--stagger:2;">
                <div class="kpi-top">
                    <span class="kpi-label">Total Subjects</span>
                    <span class="navy-badge-pill">UG / PG</span>
                </div>
                <div class="kpi-value" id="kpiTotalSubjects">0</div>
                <div class="kpi-foot">${state.subjects.length} core catalog subjects</div>
            </article>

            <article class="kpi-card peach stagger-item" style="--stagger:3;">
                <div class="kpi-top">
                    <span class="kpi-label">Campus Performance</span>
                    <span class="navy-badge-pill">Academic Avg</span>
                </div>
                <div class="kpi-dual-metrics">
                    <div class="kpi-dual-item">
                        <strong id="kpiAvgAttendance">0%</strong>
                        <span>Attendance</span>
                    </div>
                    <div class="kpi-dual-item">
                        <strong id="kpiAvgMarks">0%</strong>
                        <span>Avg Marks</span>
                    </div>
                </div>
                <div class="kpi-foot">Min attendance: ${state.academicSettings.minAttendancePercent}%</div>
            </article>
        `;

        animateCounter(document.getElementById("kpiTotalStudents"), totalStudents, { formatLocale: true });
        animateCounter(document.getElementById("kpiTotalDepartments"), totalDepartments);
        animateCounter(document.getElementById("kpiTotalSubjects"), totalSubjects);
        animateCounter(document.getElementById("kpiAvgAttendance"), avgAttendance, { decimals: 1, suffix: "%" });
        animateCounter(document.getElementById("kpiAvgMarks"), avgMarks, { decimals: 1, suffix: "%" });
    }

    function buildSmoothSvgPath(points) {
        if (!points.length) return "";
        if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
        let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i];
            const p1 = points[i + 1];
            const cx = ((p0.x + p1.x) / 2).toFixed(1);
            d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
        }
        return d;
    }

    function renderOverviewChart() {
        const wrap = document.getElementById("overviewChartContainer");
        const { labels, enrollmentIndex, performanceAvg, attendanceAvg } = state.overviewSeries;

        const w = 680;
        const h = 188;
        const padL = 36;
        const padR = 20;
        const padT = 18;
        const padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const minVal = 50;
        const maxVal = 100;

        const mapPoints = (arr) =>
            arr.map((val, idx) => ({
                x: padL + (idx / (arr.length - 1)) * plotW,
                y: padT + ((maxVal - val) / (maxVal - minVal)) * plotH,
                val,
                label: labels[idx]
            }));

        const seriesDefs = [
            { key: "enrollment", color: "#4F46E5", name: "Enrollment Index", pts: mapPoints(enrollmentIndex), fill: true },
            { key: "performance", color: "#059669", name: "Avg Marks (%)", pts: mapPoints(performanceAvg), fill: false },
            { key: "attendance", color: "#D97706", name: "Attendance (%)", pts: mapPoints(attendanceAvg), fill: false }
        ];

        // Horizontal Gridlines
        const ticks = [60, 70, 80, 90, 100];
        const gridHtml = ticks
            .map((t) => {
                const y = padT + ((maxVal - t) / (maxVal - minVal)) * plotH;
                return `
                    <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="4 4" />
                    <text x="4" y="${(y + 4).toFixed(1)}" font-size="11" fill="#94A3B8" font-weight="600">${t}%</text>
                `;
            })
            .join("");

        // X-axis Labels
        const xAxisHtml = labels
            .map((lbl, idx) => {
                const x = padL + (idx / (labels.length - 1)) * plotW;
                return `<text x="${x.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="11.5" fill="#64748B" font-weight="600">${lbl}</text>`;
            })
            .join("");

        // Curves + Area
        let curvesHtml = "";
        let pointsHtml = "";

        seriesDefs.forEach((s) => {
            if (!uiState.chartSeries[s.key]) return;
            const pathD = buildSmoothSvgPath(s.pts);
            if (s.fill) {
                const first = s.pts[0];
                const last = s.pts[s.pts.length - 1];
                const areaD = `${pathD} L ${last.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${first.x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
                curvesHtml += `<path d="${areaD}" fill="url(#indigoAreaGrad)" />`;
            }
            curvesHtml += `<path d="${pathD}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" />`;

            s.pts.forEach((pt, idx) => {
                pointsHtml += `
                    <circle class="chart-node" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5"
                        fill="#FFFFFF" stroke="${s.color}" stroke-width="2.5"
                        data-month-idx="${idx}" style="cursor:pointer;" />
                `;
            });
        });

        wrap.innerHTML = `
            <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Enrollment and Performance Chart">
                <defs>
                    <linearGradient id="indigoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#4F46E5" stop-opacity="0.18" />
                        <stop offset="100%" stop-color="#4F46E5" stop-opacity="0.0" />
                    </linearGradient>
                </defs>
                ${gridHtml}
                ${xAxisHtml}
                ${curvesHtml}
                ${pointsHtml}
            </svg>
            <div class="chart-tooltip" id="chartTooltip" hidden></div>
        `;

        // Interactive hover tooltip
        const tooltip = wrap.querySelector("#chartTooltip");
        wrap.querySelectorAll(".chart-node").forEach((node) => {
            node.addEventListener("mouseenter", (e) => {
                const idx = Number(e.target.dataset.monthIdx);
                const svgRect = wrap.getBoundingClientRect();
                const cx = Number(e.target.getAttribute("cx"));
                const cy = Number(e.target.getAttribute("cy"));
                const leftPct = (cx / w) * 100;
                const topPx = (cy / h) * svgRect.height;

                tooltip.innerHTML = `
                    <strong>${labels[idx]} 2026</strong><br/>
                    Enrollment: ${enrollmentIndex[idx]}% • Marks: ${performanceAvg[idx]}% • Att: ${attendanceAvg[idx]}%
                `;
                tooltip.style.left = `${leftPct}%`;
                tooltip.style.top = `${topPx}px`;
                tooltip.hidden = false;
            });
            node.addEventListener("mouseleave", () => {
                tooltip.hidden = true;
            });
        });
    }

    function renderDepartmentDistribution() {
        const container = document.getElementById("dashboardDeptDist");
        const maxCount = Math.max(...state.departments.map((d) => Number(d.enrolledCount) || 1), 1);

        container.innerHTML = state.departments
            .slice(0, 5)
            .map((dept) => {
                const pct = Math.round((dept.enrolledCount / maxCount) * 100);
                return `
                <div class="dept-dist-item">
                    <div class="dept-dist-top">
                        <div class="dept-dist-identity">
                            <span class="dept-avatar" style="background:${dept.softBg}; color:${dept.color};">${escapeHtml(dept.code.slice(0, 3))}</span>
                            <span class="dept-dist-name" title="${escapeHtml(dept.name)}">${escapeHtml(dept.name)}</span>
                        </div>
                        <span class="dept-dist-count">${dept.enrolledCount}</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" style="width:${pct}%; background:${dept.color};"></div>
                    </div>
                </div>`;
            })
            .join("");
    }

    function renderRecentRegistrations() {
        const container = document.getElementById("dashboardRecentRegs");
        const recent = [...state.students]
            .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
            .slice(0, 4);

        container.innerHTML = recent
            .map(
                (stu) => `
            <div class="recent-reg-item">
                <div class="reg-left">
                    <span class="reg-avatar">${escapeHtml(getInitials(stu.name))}</span>
                    <div class="reg-info">
                        <div class="reg-name">${escapeHtml(stu.name)}</div>
                        <div class="reg-roll">${escapeHtml(stu.id)} • ${escapeHtml(stu.department)}</div>
                    </div>
                </div>
                <button class="btn-pill-view" data-view-student="${escapeHtml(stu.id)}">View</button>
            </div>`
            )
            .join("");

        container.querySelectorAll("[data-view-student]").forEach((btn) => {
            btn.addEventListener("click", () => openStudentProfile(btn.dataset.viewStudent));
        });
    }

    function renderMiniCalendar() {
        const cursor = uiState.calendarCursor;
        const year = cursor.getFullYear();
        const month = cursor.getMonth();

        const monthLabel = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
        document.getElementById("calendarMonthLabel").textContent = monthLabel;

        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
            cells.push(`<span class="cal-day empty"></span>`);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const isToday = iso === uiState.todayIso;
            const isSelected = iso === uiState.selectedCalendarIso;
            const hasEvent = Boolean(state.academicEvents[iso]);
            const cls = [
                "cal-day",
                isToday ? "today" : "",
                isSelected ? "selected" : "",
                hasEvent ? "has-event" : ""
            ]
                .filter(Boolean)
                .join(" ");

            cells.push(`<button class="${cls}" data-cal-iso="${iso}" type="button">${day}</button>`);
        }

        const grid = document.getElementById("calendarDaysGrid");
        grid.innerHTML = cells.join("");

        grid.querySelectorAll("[data-cal-iso]").forEach((btn) => {
            btn.addEventListener("click", () => {
                uiState.selectedCalendarIso = btn.dataset.calIso;
                renderMiniCalendar();
            });
        });

        const noteEl = document.getElementById("calendarEventNote");
        const eventText = state.academicEvents[uiState.selectedCalendarIso];
        if (eventText) {
            noteEl.innerHTML = `<strong>${formatDateReadable(uiState.selectedCalendarIso)}:</strong> ${escapeHtml(eventText)}`;
        } else {
            noteEl.innerHTML = `<strong>${formatDateReadable(uiState.selectedCalendarIso)}:</strong> Regular academic classes &amp; lab schedule.`;
        }
    }

    function renderActivityFeed() {
        const container = document.getElementById("dashboardActivityFeed");
        container.innerHTML = state.recentActivities
            .slice(0, 4)
            .map(
                (act) => `
            <div class="activity-item">
                <span class="activity-dot ${escapeHtml(act.type)}"></span>
                <div>
                    <div class="activity-title">${escapeHtml(act.title)}</div>
                    <div class="activity-detail">${escapeHtml(act.detail)}</div>
                    <div class="activity-time">${escapeHtml(act.time)}</div>
                </div>
            </div>`
            )
            .join("");
    }

    /* ==========================================================================
       5. VIEW 2: Students Management (GET / POST / PUT / DELETE)
       ========================================================================== */

    function renderStudentsView() {
        const deptFilter = document.getElementById("studentDeptFilter");
        populateDeptSelect(deptFilter, { includeAll: true, allLabel: "All Departments" });

        const searchQ = (document.getElementById("studentSearchInput").value || "").trim().toLowerCase();
        const deptVal = deptFilter.value || "ALL";
        const yearVal = document.getElementById("studentYearFilter").value || "ALL";

        let filtered = state.students.filter((stu) => {
            const matchSearch =
                !searchQ ||
                stu.name.toLowerCase().includes(searchQ) ||
                stu.id.toLowerCase().includes(searchQ) ||
                stu.email.toLowerCase().includes(searchQ);
            const matchDept = deptVal === "ALL" || stu.department === deptVal;
            const matchYear = yearVal === "ALL" || stu.year === yearVal;
            return matchSearch && matchDept && matchYear;
        });

        filtered = sortItems(filtered, uiState.studentsSort, {
            id: (s) => s.id,
            name: (s) => s.name,
            department: (s) => s.department,
            year: (s) => s.year,
            admissionDate: (s) => s.admissionDate
        });

        const totalFiltered = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalFiltered / uiState.pageSize));
        uiState.studentsPage = Math.min(Math.max(1, uiState.studentsPage), totalPages);
        const start = (uiState.studentsPage - 1) * uiState.pageSize;
        const pageItems = filtered.slice(start, start + uiState.pageSize);

        document.getElementById("studentsCountLabel").textContent =
            `${totalFiltered} of ${state.students.length} enrolled profiles • Click any row to view full profile`;

        const wrap = document.getElementById("studentsTableWrap");
        const pagWrap = document.getElementById("studentsPagination");
        if (!totalFiltered) {
            if (pagWrap) pagWrap.innerHTML = "";
            renderEmptyState(wrap, {
                title: "No students match your filters",
                description: "Try clearing the search query or switching Department and Academic Year filters.",
                actionLabel: "Reset Filters",
                onAction: () => {
                    document.getElementById("studentSearchInput").value = "";
                    document.getElementById("studentDeptFilter").value = "ALL";
                    document.getElementById("studentYearFilter").value = "ALL";
                    uiState.studentsPage = 1;
                    renderStudentsView();
                }
            });
            return;
        }

        const rows = pageItems
            .map((stu, idx) => {
                return `
                <tr class="clickable-row stagger-item" style="--stagger:${idx};" data-row-student="${escapeHtml(stu.id)}">
                    <td><span class="roll-badge">${escapeHtml(stu.id)}</span></td>
                    <td>
                        <div class="student-cell">
                            <span class="table-avatar">${escapeHtml(getInitials(stu.name))}</span>
                            <strong>${escapeHtml(stu.name)}</strong>
                        </div>
                    </td>
                    <td>${escapeHtml(stu.email)}</td>
                    <td>+91 ${escapeHtml(stu.phone)}</td>
                    <td>${renderDeptBadge(stu.department)}</td>
                    <td>${escapeHtml(stu.year)}</td>
                    <td>${formatDateReadable(stu.admissionDate)}</td>
                    <td>
                        <div class="row-actions">
                            <button class="action-icon-btn edit" data-stu-edit="${escapeHtml(stu.id)}">${ICONS.edit}<span>Edit</span></button>
                            <button class="action-icon-btn danger" data-stu-del="${escapeHtml(stu.id)}">${ICONS.trash}<span>Delete</span></button>
                            <span class="row-chevron" aria-hidden="true">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>
                            </span>
                        </div>
                    </td>
                </tr>`;
            })
            .join("");

        wrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        ${renderSortTh("Student ID", "id", uiState.studentsSort)}
                        ${renderSortTh("Full Name", "name", uiState.studentsSort)}
                        <th>Email</th>
                        <th>Phone</th>
                        ${renderSortTh("Department", "department", uiState.studentsSort)}
                        ${renderSortTh("Year", "year", uiState.studentsSort)}
                        ${renderSortTh("Admission Date", "admissionDate", uiState.studentsSort)}
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;

        wrap.querySelectorAll("[data-sort-key]").forEach((th) => {
            th.addEventListener("click", () => {
                toggleSort(uiState.studentsSort, th.dataset.sortKey);
                uiState.studentsPage = 1;
                renderStudentsView();
            });
        });

        wrap.querySelectorAll("[data-row-student]").forEach((tr) => {
            tr.addEventListener("click", () => openStudentProfile(tr.dataset.rowStudent));
        });

        wrap.querySelectorAll("[data-stu-edit]").forEach((b) =>
            b.addEventListener("click", (e) => {
                e.stopPropagation();
                openStudentModal(b.dataset.stuEdit);
            })
        );
        wrap.querySelectorAll("[data-stu-del]").forEach((b) =>
            b.addEventListener("click", (e) => {
                e.stopPropagation();
                handleDeleteStudentPrompt(b.dataset.stuDel);
            })
        );

        renderPagination(pagWrap, {
            page: uiState.studentsPage,
            totalItems: totalFiltered,
            pageSize: uiState.pageSize,
            onPageChange: (nextPage) => {
                uiState.studentsPage = nextPage;
                renderStudentsView();
            }
        });
    }

    function clearStudentFormErrors() {
        ["errStuId", "errStuName", "errStuEmail", "errStuPhone", "errStuDept", "errStuDate"].forEach((id) => {
            document.getElementById(id).textContent = "";
        });
    }

    function openStudentModal(studentId = null) {
        clearStudentFormErrors();
        populateDeptSelect(document.getElementById("stuDeptInput"));

        const editIdField = document.getElementById("studentEditModeId");
        const idInput = document.getElementById("stuIdInput");

        if (studentId) {
            const stu = state.students.find((s) => s.id === studentId);
            if (!stu) return;
            document.getElementById("studentModalTitle").textContent = "Edit Student Record";
            document.getElementById("studentSubmitBtn").textContent = "Update Student";
            editIdField.value = stu.id;
            idInput.value = stu.id;
            idInput.disabled = true;
            document.getElementById("stuNameInput").value = stu.name;
            document.getElementById("stuEmailInput").value = stu.email;
            document.getElementById("stuPhoneInput").value = stu.phone;
            document.getElementById("stuDeptInput").value = stu.department;
            document.getElementById("stuYearInput").value = stu.year;
            document.getElementById("stuAdmissionInput").value = stu.admissionDate;
        } else {
            document.getElementById("studentModalTitle").textContent = "Add New Student";
            document.getElementById("studentSubmitBtn").textContent = "Enroll Student";
            editIdField.value = "";
            idInput.disabled = false;
            document.getElementById("studentForm").reset();
            document.getElementById("stuAdmissionInput").value = uiState.todayIso;
        }
        openModal("studentModal");
    }

    function handleStudentFormSubmit(e) {
        e.preventDefault();
        clearStudentFormErrors();

        const editId = document.getElementById("studentEditModeId").value;
        const id = document.getElementById("stuIdInput").value.trim().toUpperCase();
        const name = document.getElementById("stuNameInput").value.trim();
        const email = document.getElementById("stuEmailInput").value.trim();
        const phone = document.getElementById("stuPhoneInput").value.trim();
        const department = document.getElementById("stuDeptInput").value;
        const year = document.getElementById("stuYearInput").value;
        const admissionDate = document.getElementById("stuAdmissionInput").value;

        let valid = true;
        if (!id || id.length < 4) {
            document.getElementById("errStuId").textContent = "Enter a valid roll ID (min 4 chars).";
            valid = false;
        } else if (!editId && state.students.some((s) => s.id === id)) {
            document.getElementById("errStuId").textContent = "This Student ID already exists.";
            valid = false;
        }

        if (!name || name.length < 3) {
            document.getElementById("errStuName").textContent = "Enter student's full name.";
            valid = false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            document.getElementById("errStuEmail").textContent = "Enter a valid institutional email.";
            valid = false;
        }

        if (!/^\d{10}$/.test(phone)) {
            document.getElementById("errStuPhone").textContent = "Phone must be exactly 10 digits.";
            valid = false;
        }

        if (!department) {
            document.getElementById("errStuDept").textContent = "Select a department.";
            valid = false;
        }

        if (!admissionDate) {
            document.getElementById("errStuDate").textContent = "Select admission date.";
            valid = false;
        }

        if (!valid) return;

        if (editId) {
            // Maps to PUT /api/v1/students/:id
            const idx = state.students.findIndex((s) => s.id === editId);
            if (idx !== -1) {
                state.students[idx] = { ...state.students[idx], name, email, phone, department, year, admissionDate };
                pushActivity("Student profile updated", `${name} (${editId}) details modified`, "student");
                showToast(`Updated profile for ${name}`);
            }
        } else {
            // Maps to POST /api/v1/students
            state.students.unshift({
                id,
                name,
                email,
                phone,
                department,
                year,
                admissionDate,
                attendanceRate: 90
            });
            const deptObj = state.departments.find((d) => d.code === department);
            if (deptObj) deptObj.enrolledCount += 1;
            pushActivity("New student added", `${name} (${id}) enrolled in ${year} ${department}`, "student");
            showToast(`Enrolled ${name} (${id})`);
        }

        closeAllModals();
        renderActiveView();
    }

    function handleDeleteStudentPrompt(studentId) {
        const stu = state.students.find((s) => s.id === studentId);
        if (!stu) return;
        document.getElementById("deleteDialogTitle").textContent = "Delete Student Record";
        document.getElementById("deleteDialogMessage").textContent =
            `Are you sure you want to remove ${stu.name} (${stu.id}) from ${stu.department}? This will clear their marks and roster entry.`;

        uiState.pendingDelete = () => {
            // Maps to DELETE /api/v1/students/:id
            state.students = state.students.filter((s) => s.id !== studentId);
            const deptObj = state.departments.find((d) => d.code === stu.department);
            if (deptObj && deptObj.enrolledCount > 0) deptObj.enrolledCount -= 1;
            pushActivity("Student removed", `${stu.name} (${stu.id}) deleted from registry`, "student");
            showToast(`Removed ${stu.name} from CampusHub`, "info");
            renderActiveView();
        };
        openModal("deleteConfirmModal");
    }

    function openStudentProfile(studentId) {
        const stu = state.students.find((s) => s.id === studentId);
        if (!stu) return;

        const minAtt = Number(state.academicSettings.minAttendancePercent) || 75;
        const enrolledSubjects = state.subjects.filter(
            (sub) => sub.department === stu.department && sub.year === stu.year
        );

        let totalAvg = 0;
        let gradedCount = 0;

        const subjectRowsHtml = enrolledSubjects.length
            ? enrolledSubjects
                .map((sub) => {
                    const mark = state.marks[`${stu.id}::${sub.code}`];
                    if (mark) {
                        const avg = Math.round((Number(mark.midSem) + Number(mark.endSem)) / 2);
                        const g = computeGrade(avg);
                        totalAvg += avg;
                        gradedCount += 1;
                        return `
                        <div class="drawer-subject-item">
                            <div>
                                <strong>${escapeHtml(sub.code)}</strong> — ${escapeHtml(sub.name)}
                                <div class="activity-time">Mid: ${mark.midSem}/100 • End: ${mark.endSem}/100</div>
                            </div>
                            <span class="status-pill ${g.statusClass}">${avg}% (${g.grade})</span>
                        </div>`;
                    }
                    return `
                    <div class="drawer-subject-item">
                        <div>
                            <strong>${escapeHtml(sub.code)}</strong> — ${escapeHtml(sub.name)}
                            <div class="activity-time">${sub.credits} Credits • Evaluation pending</div>
                        </div>
                        <span class="soft-chip">Pending</span>
                    </div>`;
                })
                .join("")
            : `<p class="card-subtitle">No subjects assigned for ${escapeHtml(stu.year)} ${escapeHtml(stu.department)} yet.</p>`;

        const overallAvg = gradedCount ? `${Math.round(totalAvg / gradedCount)}%` : "N/A";
        const attWarning = stu.attendanceRate < minAtt;

        document.getElementById("profileDrawerAvatar").textContent = getInitials(stu.name);
        document.getElementById("profileDrawerName").textContent = stu.name;
        document.getElementById("profileDrawerMeta").textContent = `${stu.id} • ${stu.department} • ${stu.year}`;

        document.getElementById("studentProfileBody").innerHTML = `
            <div class="drawer-kpi-pair">
                <div class="drawer-kpi-box mint">
                    <span>Attendance Rate</span>
                    <strong>${stu.attendanceRate}%</strong>
                    <div style="margin-top:6px;">
                        <span class="status-pill ${attWarning ? "fail" : "pass"}">
                            ${attWarning ? `Below ${minAtt}% Limit` : "Good Standing"}
                        </span>
                    </div>
                </div>
                <div class="drawer-kpi-box lavender">
                    <span>Marks Average</span>
                    <strong>${overallAvg}</strong>
                    <div style="margin-top:6px;">
                        <span class="soft-chip indigo">${gradedCount} Graded Subjects</span>
                    </div>
                </div>
            </div>

            <div>
                <h3 class="drawer-section-title">Contact &amp; Enrollment</h3>
                <div class="drawer-info-list">
                    <div class="drawer-info-row"><span>Email</span><strong>${escapeHtml(stu.email)}</strong></div>
                    <div class="drawer-info-row"><span>Phone</span><strong>+91 ${escapeHtml(stu.phone)}</strong></div>
                    <div class="drawer-info-row"><span>Department</span><strong>${escapeHtml(getDeptMeta(stu.department).name)}</strong></div>
                    <div class="drawer-info-row"><span>Admission Date</span><strong>${formatDateReadable(stu.admissionDate)}</strong></div>
                </div>
            </div>

            <div>
                <h3 class="drawer-section-title">Enrolled Subjects &amp; Marks Summary</h3>
                <div class="drawer-subject-list">${subjectRowsHtml}</div>
            </div>
        `;

        document.getElementById("modalBackdrop").hidden = false;
        document.getElementById("studentProfileDrawer").hidden = false;
    }

    /* ==========================================================================
       6. VIEW 3: Departments (GET / POST / PUT / DELETE)
       ========================================================================== */

    function renderDepartmentsView() {
        const totalEnrolled = state.departments.reduce((sum, d) => sum + Number(d.enrolledCount || 0), 0);
        document.getElementById("deptSummaryPills").innerHTML = `
            <span class="page-context-pill">${state.departments.length} Active Departments</span>
            <span class="page-context-pill">${totalEnrolled.toLocaleString("en-IN")} Total Enrolled</span>
        `;

        const grid = document.getElementById("departmentsGrid");
        if (!state.departments.length) {
            renderEmptyState(grid, {
                title: "No departments configured",
                description: "Add an academic department to start assigning subjects and enrolling students.",
                actionLabel: "+ Add Department",
                onAction: () => openDepartmentModal()
            });
            return;
        }

        grid.innerHTML = state.departments
            .map((dept) => {
                const subCount = state.subjects.filter((s) => s.department === dept.code).length;
                return `
                <article class="dept-card">
                    <div class="dept-card-top">
                        <span class="dept-code-pill" style="background:${dept.softBg}; color:${dept.color};">${escapeHtml(dept.code)}</span>
                        <span class="soft-chip">${escapeHtml(dept.id)}</span>
                    </div>
                    <div>
                        <h3 class="dept-card-title">${escapeHtml(dept.name)}</h3>
                        <p class="dept-hod-line">HoD: <strong>${escapeHtml(dept.hod)}</strong></p>
                    </div>
                    <div class="dept-metrics-row">
                        <div class="dept-metric">
                            <strong>${subCount}</strong>
                            <span>Subjects</span>
                        </div>
                        <div class="dept-metric">
                            <strong>${dept.enrolledCount}</strong>
                            <span>Enrolled Students</span>
                        </div>
                    </div>
                    <div class="dept-card-actions">
                        <button class="action-icon-btn edit" data-dept-edit="${escapeHtml(dept.code)}">${ICONS.edit}<span>Edit</span></button>
                        <button class="action-icon-btn danger" data-dept-del="${escapeHtml(dept.code)}">${ICONS.trash}<span>Delete</span></button>
                    </div>
                </article>`;
            })
            .join("");

        grid.querySelectorAll("[data-dept-edit]").forEach((b) =>
            b.addEventListener("click", () => openDepartmentModal(b.dataset.deptEdit))
        );
        grid.querySelectorAll("[data-dept-del]").forEach((b) =>
            b.addEventListener("click", () => handleDeleteDepartmentPrompt(b.dataset.deptDel))
        );
    }

    function openDepartmentModal(deptCode = null) {
        document.getElementById("errDeptCode").textContent = "";
        document.getElementById("errDeptName").textContent = "";
        document.getElementById("errDeptHod").textContent = "";

        const origInput = document.getElementById("deptEditOriginalCode");
        const codeInput = document.getElementById("deptCodeInput");

        if (deptCode) {
            const dept = state.departments.find((d) => d.code === deptCode);
            if (!dept) return;
            document.getElementById("departmentModalTitle").textContent = "Edit Department";
            origInput.value = dept.code;
            codeInput.value = dept.code;
            codeInput.disabled = true;
            document.getElementById("deptNameInput").value = dept.name;
            document.getElementById("deptHodInput").value = dept.hod;
            document.getElementById("deptEnrolledInput").value = dept.enrolledCount;
        } else {
            document.getElementById("departmentModalTitle").textContent = "Add Department";
            origInput.value = "";
            codeInput.disabled = false;
            document.getElementById("departmentForm").reset();
            document.getElementById("deptEnrolledInput").value = 120;
        }
        openModal("departmentModal");
    }

    function handleDepartmentFormSubmit(e) {
        e.preventDefault();
        document.getElementById("errDeptCode").textContent = "";
        document.getElementById("errDeptName").textContent = "";
        document.getElementById("errDeptHod").textContent = "";

        const origCode = document.getElementById("deptEditOriginalCode").value;
        const code = document.getElementById("deptCodeInput").value.trim().toUpperCase();
        const name = document.getElementById("deptNameInput").value.trim();
        const hod = document.getElementById("deptHodInput").value.trim();
        const enrolledCount = Math.max(0, Number(document.getElementById("deptEnrolledInput").value) || 0);

        let valid = true;
        if (!code || code.length < 2) {
            document.getElementById("errDeptCode").textContent = "Enter a 2–8 letter code.";
            valid = false;
        } else if (!origCode && state.departments.some((d) => d.code === code)) {
            document.getElementById("errDeptCode").textContent = "Department code already exists.";
            valid = false;
        }

        if (!name) {
            document.getElementById("errDeptName").textContent = "Department name is required.";
            valid = false;
        }

        if (!hod) {
            document.getElementById("errDeptHod").textContent = "Head of Department is required.";
            valid = false;
        }

        if (!valid) return;

        const paletteCycle = [
            { color: "#4F46E5", softBg: "#EDE9FE" },
            { color: "#0284C7", softBg: "#E0F2FE" },
            { color: "#059669", softBg: "#DCFCE7" },
            { color: "#D97706", softBg: "#FFEDD5" }
        ];

        if (origCode) {
            // Maps to PUT /api/v1/departments/:code
            const idx = state.departments.findIndex((d) => d.code === origCode);
            if (idx !== -1) {
                state.departments[idx] = { ...state.departments[idx], name, hod, enrolledCount };
                pushActivity("Department updated", `${code} — ${name} details saved`, "subject");
                showToast(`Updated ${code} department`);
            }
        } else {
            // Maps to POST /api/v1/departments
            const theme = paletteCycle[state.departments.length % paletteCycle.length];
            state.departments.push({
                id: `DEPT-${code}`,
                code,
                name,
                hod,
                enrolledCount,
                ...theme
            });
            pushActivity("Department added", `New stream ${code} (${name}) created`, "subject");
            showToast(`Added ${code} department`);
        }

        closeAllModals();
        renderActiveView();
    }

    function handleDeleteDepartmentPrompt(code) {
        const dept = state.departments.find((d) => d.code === code);
        if (!dept) return;
        document.getElementById("deleteDialogTitle").textContent = "Delete Department";
        document.getElementById("deleteDialogMessage").textContent =
            `Delete ${dept.name} (${dept.code})? Existing students and subjects under this code will remain listed until reassigned.`;

        uiState.pendingDelete = () => {
            // Maps to DELETE /api/v1/departments/:code
            state.departments = state.departments.filter((d) => d.code !== code);
            pushActivity("Department deleted", `${dept.code} removed from catalog`, "subject");
            showToast(`Deleted ${dept.code} department`, "info");
            renderActiveView();
        };
        openModal("deleteConfirmModal");
    }

    /* ==========================================================================
       7. VIEW 4: Subjects (GET / POST / PUT / DELETE)
       ========================================================================== */

    function renderSubjectsView() {
        const deptFilter = document.getElementById("subjectDeptFilter");
        populateDeptSelect(deptFilter, { includeAll: true, allLabel: "All Departments" });

        const searchQ = (document.getElementById("subjectSearchInput").value || "").trim().toLowerCase();
        const deptVal = deptFilter.value || "ALL";
        const yearVal = document.getElementById("subjectYearFilter").value || "ALL";

        let filtered = state.subjects.filter((sub) => {
            const matchSearch =
                !searchQ ||
                sub.code.toLowerCase().includes(searchQ) ||
                sub.name.toLowerCase().includes(searchQ);
            const matchDept = deptVal === "ALL" || sub.department === deptVal;
            const matchYear = yearVal === "ALL" || sub.year === yearVal;
            return matchSearch && matchDept && matchYear;
        });

        filtered = sortItems(filtered, uiState.subjectsSort, {
            code: (s) => s.code,
            name: (s) => s.name,
            department: (s) => s.department,
            year: (s) => s.year,
            credits: (s) => Number(s.credits)
        });

        const totalFiltered = filtered.length;
        const totalPages = Math.max(1, Math.ceil(totalFiltered / uiState.pageSize));
        uiState.subjectsPage = Math.min(Math.max(1, uiState.subjectsPage), totalPages);
        const start = (uiState.subjectsPage - 1) * uiState.pageSize;
        const pageItems = filtered.slice(start, start + uiState.pageSize);

        document.getElementById("subjectsCountLabel").textContent =
            `${totalFiltered} of ${state.subjects.length} curriculum subjects`;

        const wrap = document.getElementById("subjectsTableWrap");
        const pagWrap = document.getElementById("subjectsPagination");
        if (!totalFiltered) {
            if (pagWrap) pagWrap.innerHTML = "";
            renderEmptyState(wrap, {
                title: "No subjects found",
                description: "No curriculum subjects match the search query or selected filters.",
                actionLabel: "Reset Filters",
                onAction: () => {
                    document.getElementById("subjectSearchInput").value = "";
                    document.getElementById("subjectDeptFilter").value = "ALL";
                    document.getElementById("subjectYearFilter").value = "ALL";
                    uiState.subjectsPage = 1;
                    renderSubjectsView();
                }
            });
            return;
        }

        wrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        ${renderSortTh("Subject Code", "code", uiState.subjectsSort)}
                        ${renderSortTh("Subject Name", "name", uiState.subjectsSort)}
                        ${renderSortTh("Assigned Department", "department", uiState.subjectsSort)}
                        ${renderSortTh("Academic Year", "year", uiState.subjectsSort)}
                        ${renderSortTh("Credits", "credits", uiState.subjectsSort)}
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${pageItems
                        .map((sub, idx) => {
                            return `
                            <tr class="stagger-item" style="--stagger:${idx};">
                                <td><span class="roll-badge">${escapeHtml(sub.code)}</span></td>
                                <td><strong>${escapeHtml(sub.name)}</strong></td>
                                <td>${renderDeptBadge(sub.department)}</td>
                                <td>${escapeHtml(sub.year)}</td>
                                <td><strong>${sub.credits}</strong> Credits</td>
                                <td>
                                    <div class="row-actions">
                                        <button class="action-icon-btn edit" data-sub-edit="${escapeHtml(sub.id)}">${ICONS.edit}<span>Edit</span></button>
                                        <button class="action-icon-btn danger" data-sub-del="${escapeHtml(sub.id)}">${ICONS.trash}<span>Delete</span></button>
                                    </div>
                                </td>
                            </tr>`;
                        })
                        .join("")}
                </tbody>
            </table>
        `;

        wrap.querySelectorAll("[data-sort-key]").forEach((th) => {
            th.addEventListener("click", () => {
                toggleSort(uiState.subjectsSort, th.dataset.sortKey);
                uiState.subjectsPage = 1;
                renderSubjectsView();
            });
        });

        wrap.querySelectorAll("[data-sub-edit]").forEach((b) =>
            b.addEventListener("click", () => openSubjectModal(b.dataset.subEdit))
        );
        wrap.querySelectorAll("[data-sub-del]").forEach((b) =>
            b.addEventListener("click", () => handleDeleteSubjectPrompt(b.dataset.subDel))
        );

        renderPagination(pagWrap, {
            page: uiState.subjectsPage,
            totalItems: totalFiltered,
            pageSize: uiState.pageSize,
            onPageChange: (nextPage) => {
                uiState.subjectsPage = nextPage;
                renderSubjectsView();
            }
        });
    }

    function openSubjectModal(subjectId = null) {
        document.getElementById("errSubCode").textContent = "";
        document.getElementById("errSubName").textContent = "";
        populateDeptSelect(document.getElementById("subDeptInput"));

        const editInput = document.getElementById("subjectEditId");
        if (subjectId) {
            const sub = state.subjects.find((s) => s.id === subjectId);
            if (!sub) return;
            document.getElementById("subjectModalTitle").textContent = "Edit Subject";
            editInput.value = sub.id;
            document.getElementById("subCodeInput").value = sub.code;
            document.getElementById("subNameInput").value = sub.name;
            document.getElementById("subDeptInput").value = sub.department;
            document.getElementById("subYearInput").value = sub.year;
            document.getElementById("subCreditsInput").value = sub.credits;
        } else {
            document.getElementById("subjectModalTitle").textContent = "Add Subject";
            editInput.value = "";
            document.getElementById("subjectForm").reset();
            document.getElementById("subCreditsInput").value = 4;
        }
        openModal("subjectModal");
    }

    function handleSubjectFormSubmit(e) {
        e.preventDefault();
        document.getElementById("errSubCode").textContent = "";
        document.getElementById("errSubName").textContent = "";

        const editId = document.getElementById("subjectEditId").value;
        const code = document.getElementById("subCodeInput").value.trim().toUpperCase();
        const name = document.getElementById("subNameInput").value.trim();
        const department = document.getElementById("subDeptInput").value;
        const year = document.getElementById("subYearInput").value;
        const credits = Math.min(6, Math.max(1, Number(document.getElementById("subCreditsInput").value) || 3));

        let valid = true;
        if (!code || code.length < 3) {
            document.getElementById("errSubCode").textContent = "Enter a valid subject code (e.g. CS401).";
            valid = false;
        } else if (!editId && state.subjects.some((s) => s.code === code)) {
            document.getElementById("errSubCode").textContent = "Subject code already exists.";
            valid = false;
        }

        if (!name) {
            document.getElementById("errSubName").textContent = "Subject name is required.";
            valid = false;
        }

        if (!valid) return;

        if (editId) {
            // Maps to PUT /api/v1/subjects/:id
            const idx = state.subjects.findIndex((s) => s.id === editId);
            if (idx !== -1) {
                state.subjects[idx] = { ...state.subjects[idx], code, name, department, year, credits };
                pushActivity("Subject updated", `${code} — ${name} modified`, "subject");
                showToast(`Updated subject ${code}`);
            }
        } else {
            // Maps to POST /api/v1/subjects
            state.subjects.unshift({
                id: `SUB-${code}`,
                code,
                name,
                department,
                year,
                credits
            });
            pushActivity("New subject added", `${code} (${name}) assigned to ${department}`, "subject");
            showToast(`Added subject ${code}`);
        }

        closeAllModals();
        renderActiveView();
    }

    function handleDeleteSubjectPrompt(subjectId) {
        const sub = state.subjects.find((s) => s.id === subjectId);
        if (!sub) return;
        document.getElementById("deleteDialogTitle").textContent = "Delete Subject";
        document.getElementById("deleteDialogMessage").textContent =
            `Are you sure you want to remove ${sub.code} — ${sub.name} from the curriculum?`;

        uiState.pendingDelete = () => {
            // Maps to DELETE /api/v1/subjects/:id
            state.subjects = state.subjects.filter((s) => s.id !== subjectId);
            pushActivity("Subject deleted", `${sub.code} removed from curriculum`, "subject");
            showToast(`Removed subject ${sub.code}`, "info");
            renderActiveView();
        };
        openModal("deleteConfirmModal");
    }

    /* ==========================================================================
       8. VIEW 5: Marks & Performance (Live Calculations & Bulk Save)
       ========================================================================== */

    function syncMarksSubjectDropdown() {
        const deptEl = document.getElementById("marksDeptFilter");
        const yearEl = document.getElementById("marksYearFilter");
        const subEl = document.getElementById("marksSubjectFilter");

        populateDeptSelect(deptEl);
        const dept = deptEl.value;
        const year = yearEl.value;

        let matchingSubjects = state.subjects.filter((s) => s.department === dept && s.year === year);
        if (!matchingSubjects.length) {
            matchingSubjects = state.subjects.filter((s) => s.department === dept);
        }

        const prevSub = subEl.value;
        if (!matchingSubjects.length) {
            subEl.innerHTML = `<option value="">No subjects available</option>`;
            return;
        }

        subEl.innerHTML = matchingSubjects
            .map((s) => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`)
            .join("");

        if (prevSub && matchingSubjects.some((s) => s.code === prevSub)) {
            subEl.value = prevSub;
        }
    }

    function renderMarksView() {
        syncMarksSubjectDropdown();

        const dept = document.getElementById("marksDeptFilter").value;
        const year = document.getElementById("marksYearFilter").value;
        const subjectCode = document.getElementById("marksSubjectFilter").value;
        const searchQ = (document.getElementById("marksSearchInput").value || "").trim().toLowerCase();
        const wrap = document.getElementById("marksTableWrap");

        const fullRoster = state.students.filter((s) => s.department === dept && s.year === year);
        const roster = fullRoster.filter(
            (s) => !searchQ || s.name.toLowerCase().includes(searchQ) || s.id.toLowerCase().includes(searchQ)
        );

        if (!subjectCode || !roster.length) {
            document.getElementById("marksSummaryStrip").innerHTML = "";
            renderEmptyState(wrap, {
                title: "No roster available for grading",
                description: searchQ
                    ? `No students matching "${searchQ}" found in ${year} ${dept}.`
                    : `No enrolled students or subjects found for ${year} ${dept}. Select another combination.`,
                actionLabel: searchQ ? "Clear Search" : "Load 3rd Year CSE",
                onAction: () => {
                    if (searchQ) {
                        document.getElementById("marksSearchInput").value = "";
                    } else {
                        document.getElementById("marksDeptFilter").value = "CSE";
                        document.getElementById("marksYearFilter").value = "3rd Year";
                    }
                    renderMarksView();
                }
            });
            return;
        }

        // Preserve unsaved edits in marksDraft for this roster or initialize from state.marks
        const nextDraft = {};
        fullRoster.forEach((stu) => {
            if (uiState.marksDraft[stu.id] && uiState.marksContextKey === `${dept}::${year}::${subjectCode}`) {
                nextDraft[stu.id] = uiState.marksDraft[stu.id];
            } else {
                const existing = state.marks[`${stu.id}::${subjectCode}`] || { midSem: 75, endSem: 80 };
                nextDraft[stu.id] = {
                    midSem: Number(existing.midSem),
                    endSem: Number(existing.endSem)
                };
            }
        });
        uiState.marksContextKey = `${dept}::${year}::${subjectCode}`;
        uiState.marksDraft = nextDraft;

        const sortedRoster = sortItems(roster, uiState.marksSort, {
            id: (s) => s.id,
            name: (s) => s.name,
            total: (s) => (uiState.marksDraft[s.id]?.midSem || 0) + (uiState.marksDraft[s.id]?.endSem || 0),
            avg: (s) => Math.round(((uiState.marksDraft[s.id]?.midSem || 0) + (uiState.marksDraft[s.id]?.endSem || 0)) / 2)
        });

        wrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        ${renderSortTh("Roll ID", "id", uiState.marksSort)}
                        ${renderSortTh("Student Name", "name", uiState.marksSort)}
                        <th>Mid-Sem (/100)</th>
                        <th>End-Sem (/100)</th>
                        ${renderSortTh("Total (/200)", "total", uiState.marksSort)}
                        ${renderSortTh("Average", "avg", uiState.marksSort)}
                        <th>Grade &amp; Status</th>
                    </tr>
                </thead>
                <tbody id="marksTableBody">
                    ${sortedRoster
                        .map((stu, idx) => {
                            const draft = uiState.marksDraft[stu.id];
                            return `
                            <tr class="stagger-item" style="--stagger:${idx};" data-marks-row="${escapeHtml(stu.id)}">
                                <td><span class="roll-badge">${escapeHtml(stu.id)}</span></td>
                                <td>
                                    <div class="student-cell">
                                        <span class="table-avatar">${escapeHtml(getInitials(stu.name))}</span>
                                        <strong>${escapeHtml(stu.name)}</strong>
                                    </div>
                                </td>
                                <td>
                                    <input class="mark-input" type="number" min="0" max="100"
                                        data-mark-stu="${escapeHtml(stu.id)}" data-mark-field="midSem" value="${draft.midSem}" />
                                </td>
                                <td>
                                    <input class="mark-input" type="number" min="0" max="100"
                                        data-mark-stu="${escapeHtml(stu.id)}" data-mark-field="endSem" value="${draft.endSem}" />
                                </td>
                                <td class="marks-total-cell"><strong>0</strong> / 200</td>
                                <td class="marks-avg-cell"><strong>0%</strong></td>
                                <td class="marks-grade-cell"></td>
                            </tr>`;
                        })
                        .join("")}
                </tbody>
            </table>
        `;

        wrap.querySelectorAll("[data-sort-key]").forEach((th) => {
            th.addEventListener("click", () => {
                toggleSort(uiState.marksSort, th.dataset.sortKey);
                renderMarksView();
            });
        });

        // Attach real-time calculation listeners
        wrap.querySelectorAll(".mark-input").forEach((inp) => {
            inp.addEventListener("input", () => {
                let val = Number(inp.value);
                if (Number.isNaN(val)) val = 0;
                val = Math.min(100, Math.max(0, val));
                if (inp.value !== "" && Number(inp.value) !== val) {
                    inp.value = val;
                }
                const stuId = inp.dataset.markStu;
                const field = inp.dataset.markField;
                uiState.marksDraft[stuId][field] = val;
                updateMarksCalculations(sortedRoster);
            });
        });

        updateMarksCalculations(sortedRoster);
    }

    function updateMarksCalculations(roster) {
        let sumTotals = 0;
        let passCount = 0;

        roster.forEach((stu) => {
            const draft = uiState.marksDraft[stu.id] || { midSem: 0, endSem: 0 };
            const total = draft.midSem + draft.endSem;
            const avg = Math.round(total / 2);
            const g = computeGrade(avg);

            sumTotals += avg;
            if (g.status === "Pass") passCount += 1;

            const row = document.querySelector(`[data-marks-row="${stu.id}"]`);
            if (row) {
                row.querySelector(".marks-total-cell").innerHTML = `<strong>${total}</strong> / 200`;
                row.querySelector(".marks-avg-cell").innerHTML = `<strong>${avg}%</strong>`;
                row.querySelector(".marks-grade-cell").innerHTML =
                    `<span class="status-pill ${g.statusClass}">${g.grade} • ${g.status}</span>`;
            }
        });

        const classAvg = roster.length ? (sumTotals / roster.length).toFixed(1) : "0.0";
        const passRate = roster.length ? Math.round((passCount / roster.length) * 100) : 0;

        document.getElementById("marksSummaryStrip").innerHTML = `
            <div class="mini-stat-box"><span>Students in Roster</span><strong>${roster.length}</strong></div>
            <div class="mini-stat-box"><span>Class Average</span><strong>${classAvg}%</strong></div>
            <div class="mini-stat-box"><span>Pass Rate (>= ${state.academicSettings.passingMarks}%)</span><strong>${passRate}%</strong></div>
            <div class="mini-stat-box"><span>Passing Count</span><strong>${passCount} / ${roster.length}</strong></div>
        `;
    }

    function handleSaveMarks() {
        const subjectCode = document.getElementById("marksSubjectFilter").value;
        const entries = Object.entries(uiState.marksDraft);
        if (!subjectCode || !entries.length) {
            showToast("No student marks to save for current selection.", "error");
            return;
        }

        // Maps to PUT /api/v1/marks/bulk
        entries.forEach(([stuId, vals]) => {
            state.marks[`${stuId}::${subjectCode}`] = {
                midSem: vals.midSem,
                endSem: vals.endSem
            };
        });

        pushActivity("Marks updated for " + subjectCode, `Saved evaluation scores for ${entries.length} students`, "marks");
        showToast(`Saved marks for ${entries.length} students in ${subjectCode}`);
    }

    /* ==========================================================================
       9. VIEW 6: Attendance Tracker (Mark & History Tabs)
       ========================================================================== */

    function syncAttendanceSelectors() {
        const dateEl = document.getElementById("attDateInput");
        if (!dateEl.value) dateEl.value = uiState.todayIso;

        const deptEl = document.getElementById("attDeptFilter");
        populateDeptSelect(deptEl);

        const subEl = document.getElementById("attSubjectFilter");
        const dept = deptEl.value;
        const deptSubjects = state.subjects.filter((s) => s.department === dept);
        const prevSub = subEl.value;

        subEl.innerHTML = deptSubjects.length
            ? deptSubjects
                .map((s) => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`)
                .join("")
            : `<option value="">No subjects</option>`;

        if (prevSub && deptSubjects.some((s) => s.code === prevSub)) {
            subEl.value = prevSub;
        }
    }

    function renderAttendanceView() {
        syncAttendanceSelectors();

        // Update tab UI
        document.querySelectorAll("[data-att-tab]").forEach((btn) => {
            const active = btn.dataset.attTab === uiState.attendanceTab;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        });

        document.getElementById("attMarkPane").hidden = uiState.attendanceTab !== "mark";
        document.getElementById("attHistoryPane").hidden = uiState.attendanceTab !== "history";

        if (uiState.attendanceTab === "mark") {
            renderAttendanceMarkRoster();
        } else {
            renderAttendanceHistory();
        }
    }

    function renderAttendanceMarkRoster() {
        const dept = document.getElementById("attDeptFilter").value;
        const roster = state.students.filter((s) => s.department === dept);
        const wrap = document.getElementById("attRosterWrap");
        const minAtt = Number(state.academicSettings.minAttendancePercent) || 75;

        if (!roster.length) {
            document.getElementById("liveAttendanceStat").innerHTML = "";
            renderEmptyState(wrap, {
                title: "No students in this department",
                description: "Enroll students in this department or switch to another branch.",
                actionLabel: "Switch to CSE",
                onAction: () => {
                    document.getElementById("attDeptFilter").value = "CSE";
                    renderAttendanceMarkRoster();
                }
            });
            return;
        }

        // Preserve existing toggles for unchanged roster or default to Present
        const nextDraft = {};
        roster.forEach((stu) => {
            nextDraft[stu.id] = uiState.attendanceDraft[stu.id] || "Present";
        });
        uiState.attendanceDraft = nextDraft;

        wrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Roll ID</th>
                        <th>Student Name</th>
                        <th>Academic Year</th>
                        <th>Current Overall %</th>
                        <th>Session Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${roster
                        .map((stu) => {
                            const status = uiState.attendanceDraft[stu.id];
                            const lowAtt = stu.attendanceRate < minAtt;
                            return `
                            <tr>
                                <td><span class="roll-badge">${escapeHtml(stu.id)}</span></td>
                                <td>
                                    <div class="student-cell">
                                        <span class="table-avatar">${escapeHtml(getInitials(stu.name))}</span>
                                        <strong>${escapeHtml(stu.name)}</strong>
                                    </div>
                                </td>
                                <td>${escapeHtml(stu.year)}</td>
                                <td>
                                    <span class="status-pill ${lowAtt ? "fail" : "pass"}">
                                        ${stu.attendanceRate}% ${lowAtt ? "• Warning" : ""}
                                    </span>
                                </td>
                                <td>
                                    <div class="att-toggle-group">
                                        <button type="button" class="att-pill-btn present ${status === "Present" ? "active" : ""}"
                                            data-att-set="${escapeHtml(stu.id)}" data-att-val="Present">Present</button>
                                        <button type="button" class="att-pill-btn absent ${status === "Absent" ? "active" : ""}"
                                            data-att-set="${escapeHtml(stu.id)}" data-att-val="Absent">Absent</button>
                                    </div>
                                </td>
                            </tr>`;
                        })
                        .join("")}
                </tbody>
            </table>
        `;

        wrap.querySelectorAll("[data-att-set]").forEach((btn) => {
            btn.addEventListener("click", () => {
                uiState.attendanceDraft[btn.dataset.attSet] = btn.dataset.attVal;
                renderAttendanceMarkRoster();
            });
        });

        updateLiveAttendanceStat(roster);
    }

    function updateLiveAttendanceStat(roster) {
        const presentCount = roster.filter((s) => uiState.attendanceDraft[s.id] === "Present").length;
        const pct = roster.length ? Math.round((presentCount / roster.length) * 100) : 0;
        const statusCls = pct >= state.academicSettings.minAttendancePercent ? "pass" : "warn";

        document.getElementById("liveAttendanceStat").innerHTML = `
            <span class="soft-chip">Present: ${presentCount} / ${roster.length}</span>
            <span class="status-pill ${statusCls}">Session Rate: ${pct}%</span>
        `;
    }

    function handleSubmitAttendance() {
        const date = document.getElementById("attDateInput").value || uiState.todayIso;
        const department = document.getElementById("attDeptFilter").value;
        const subjectCode = document.getElementById("attSubjectFilter").value;
        const subjectObj = state.subjects.find((s) => s.code === subjectCode);
        const roster = state.students.filter((s) => s.department === department);

        if (!roster.length || !subjectCode) {
            showToast("Select a valid department and subject with enrolled students.", "error");
            return;
        }

        // Maps to POST /api/v1/attendance/sessions
        const records = roster.map((stu) => {
            const status = uiState.attendanceDraft[stu.id] || "Present";
            // Gently adjust student's overall attendance rate for live feedback
            const delta = status === "Present" ? 1 : -2;
            stu.attendanceRate = Math.min(100, Math.max(40, stu.attendanceRate + delta));
            return {
                studentId: stu.id,
                studentName: stu.name,
                status
            };
        });

        state.attendanceHistory.unshift({
            id: `ATT-${Date.now()}`,
            date,
            department,
            subjectCode,
            subjectName: subjectObj ? subjectObj.name : subjectCode,
            records
        });

        const presentCount = records.filter((r) => r.status === "Present").length;
        pushActivity(
            `Attendance submitted for ${subjectCode}`,
            `${presentCount}/${records.length} students marked Present on ${formatDateReadable(date)}`,
            "attendance"
        );
        showToast(`Attendance saved for ${subjectCode} (${presentCount}/${records.length} Present)`);
        renderAttendanceMarkRoster();
    }

    function renderAttendanceHistory() {
        const searchQ = (document.getElementById("attHistoryStudentSearch").value || "").trim().toLowerCase();
        const dateFilter = document.getElementById("attHistoryDateFilter").value;

        // Flatten history records for crisp filtering
        const flatRows = [];
        state.attendanceHistory.forEach((session) => {
            if (dateFilter && session.date !== dateFilter) return;
            session.records.forEach((rec) => {
                const matchStudent =
                    !searchQ ||
                    rec.studentName.toLowerCase().includes(searchQ) ||
                    rec.studentId.toLowerCase().includes(searchQ);
                if (matchStudent) {
                    flatRows.push({
                        date: session.date,
                        department: session.department,
                        subjectCode: session.subjectCode,
                        subjectName: session.subjectName,
                        ...rec
                    });
                }
            });
        });

        document.getElementById("liveAttendanceStat").innerHTML =
            `<span class="soft-chip indigo">${flatRows.length} Log Entries</span>`;

        const wrap = document.getElementById("attHistoryWrap");
        if (!flatRows.length) {
            renderEmptyState(wrap, {
                title: "No attendance logs found",
                description: "No attendance records match the selected student search or date.",
                actionLabel: "Clear History Filters",
                onAction: () => {
                    document.getElementById("attHistoryStudentSearch").value = "";
                    document.getElementById("attHistoryDateFilter").value = "";
                    renderAttendanceHistory();
                }
            });
            return;
        }

        wrap.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Student ID</th>
                        <th>Student Name</th>
                        <th>Department</th>
                        <th>Subject</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${flatRows
                        .map((row) => {
                            const isPresent = row.status === "Present";
                            return `
                            <tr>
                                <td>${formatDateReadable(row.date)}</td>
                                <td><span class="roll-badge">${escapeHtml(row.studentId)}</span></td>
                                <td><strong>${escapeHtml(row.studentName)}</strong></td>
                                <td>${renderDeptBadge(row.department)}</td>
                                <td><span class="roll-badge">${escapeHtml(row.subjectCode)}</span> ${escapeHtml(row.subjectName)}</td>
                                <td><span class="status-pill ${isPresent ? "pass" : "fail"}">${escapeHtml(row.status)}</span></td>
                            </tr>`;
                        })
                        .join("")}
                </tbody>
            </table>
        `;
    }

    /* ==========================================================================
       10. VIEW 7: Settings (Admin Profile & Academic Thresholds)
       ========================================================================== */

    function renderSettingsView() {
        document.getElementById("settingAdminName").value = state.adminProfile.name;
        document.getElementById("settingAdminEmail").value = state.adminProfile.email;
        document.getElementById("settingAdminRole").value = state.adminProfile.role;

        document.getElementById("settingMinAttendance").value = state.academicSettings.minAttendancePercent;
        document.getElementById("settingPassingMarks").value = state.academicSettings.passingMarks;
        document.getElementById("settingAcademicYear").value = state.academicSettings.academicYear;
        document.getElementById("settingSemester").value = state.academicSettings.semester;

        updateThresholdPreview();
    }

    function updateThresholdPreview() {
        const minAtt = Number(document.getElementById("settingMinAttendance").value) || 75;
        const passMarks = Number(document.getElementById("settingPassingMarks").value) || 40;
        const flaggedStudents = state.students.filter((s) => s.attendanceRate < minAtt).length;

        document.getElementById("thresholdPreviewBox").innerHTML = `
            <strong>Live Policy Impact:</strong> With a <strong>${minAtt}%</strong> attendance minimum,
            <strong>${flaggedStudents}</strong> student(s) currently trigger an attendance warning.
            Any subject score below <strong>${passMarks}/100</strong> will display as <strong>Fail</strong>.
        `;
    }

    function handleAdminProfileSubmit(e) {
        e.preventDefault();
        const name = document.getElementById("settingAdminName").value.trim();
        const email = document.getElementById("settingAdminEmail").value.trim();
        const role = document.getElementById("settingAdminRole").value.trim();
        const curPwd = document.getElementById("settingCurrentPassword").value;
        const newPwd = document.getElementById("settingNewPassword").value;

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !role) {
            showToast("Please complete valid Name, Email, and Role fields.", "error");
            return;
        }

        if (newPwd) {
            if (!curPwd) {
                showToast("Enter your current password to set a new password.", "error");
                return;
            }
            if (newPwd.length < 8) {
                showToast("New password must be at least 8 characters.", "error");
                return;
            }
        }

        // Maps to PUT /api/v1/settings (profile)
        state.adminProfile.name = name;
        state.adminProfile.email = email;
        state.adminProfile.role = role;

        document.getElementById("settingCurrentPassword").value = "";
        document.getElementById("settingNewPassword").value = "";
        renderHeaderChrome();
        showToast(newPwd ? "Admin profile & password updated" : "Admin profile updated");
    }

    function handleAcademicThresholdsSubmit(e) {
        e.preventDefault();
        const minAtt = Number(document.getElementById("settingMinAttendance").value);
        const passMarks = Number(document.getElementById("settingPassingMarks").value);
        const academicYear = document.getElementById("settingAcademicYear").value.trim();
        const semester = document.getElementById("settingSemester").value;

        if (Number.isNaN(minAtt) || minAtt < 50 || minAtt > 95) {
            showToast("Minimum attendance must be between 50% and 95%.", "error");
            return;
        }
        if (Number.isNaN(passMarks) || passMarks < 25 || passMarks > 75) {
            showToast("Passing marks threshold must be between 25 and 75.", "error");
            return;
        }
        if (!academicYear) {
            showToast("Academic session year is required.", "error");
            return;
        }

        // Maps to PUT /api/v1/settings (thresholds)
        state.academicSettings = {
            minAttendancePercent: minAtt,
            passingMarks: passMarks,
            academicYear,
            semester
        };

        renderHeaderChrome();
        updateThresholdPreview();
        pushActivity("Academic thresholds updated", `Attendance limit: ${minAtt}% • Passing: ${passMarks}/100`, "subject");
        showToast("Academic thresholds updated across CampusHub");
    }

    /* ==========================================================================
       11. Global Command Search (Ctrl + K) & Event Wiring
       ========================================================================== */

    function openGlobalSearch() {
        openModal("globalSearchModal");
        const input = document.getElementById("globalSearchInput");
        input.value = "";
        renderGlobalSearchResults("");
        setTimeout(() => input.focus(), 40);
    }

    function renderGlobalSearchResults(query) {
        const q = (query || "").trim().toLowerCase();
        const container = document.getElementById("globalSearchResults");

        const navItems = Object.entries(viewMeta)
            .filter(([id, meta]) => !q || meta.title.toLowerCase().includes(q) || id.includes(q))
            .slice(0, q ? 4 : 5);

        const matchingStudents = state.students
            .filter((s) => !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.department.toLowerCase().includes(q))
            .slice(0, 5);

        const matchingSubjects = state.subjects
            .filter((sub) => !q || sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q))
            .slice(0, 4);

        const sections = [];
        if (matchingStudents.length) {
            sections.push(`
                <div class="command-group-title">Students</div>
                ${matchingStudents
                    .map(
                        (s) => `
                    <button type="button" class="command-item" data-cmd-student="${escapeHtml(s.id)}">
                        <span><strong>${escapeHtml(s.name)}</strong> <span class="roll-badge" style="margin-left:6px;">${escapeHtml(s.id)}</span></span>
                        <span class="command-item-meta">${escapeHtml(s.department)} • ${escapeHtml(s.year)}</span>
                    </button>`
                    )
                    .join("")}
            `);
        }

        if (matchingSubjects.length) {
            sections.push(`
                <div class="command-group-title">Subjects</div>
                ${matchingSubjects
                    .map(
                        (sub) => `
                    <button type="button" class="command-item" data-cmd-subject="${escapeHtml(sub.code)}">
                        <span><span class="roll-badge" style="margin-right:6px;">${escapeHtml(sub.code)}</span> ${escapeHtml(sub.name)}</span>
                        <span class="command-item-meta">${escapeHtml(sub.department)} • ${sub.credits} Cr</span>
                    </button>`
                    )
                    .join("")}
            `);
        }

        if (navItems.length) {
            sections.push(`
                <div class="command-group-title">Navigation</div>
                ${navItems
                    .map(
                        ([id, meta]) => `
                    <button type="button" class="command-item" data-cmd-view="${escapeHtml(id)}">
                        <span>Go to <strong>${escapeHtml(meta.title)}</strong></span>
                        <span class="command-item-meta">View</span>
                    </button>`
                    )
                    .join("")}
            `);
        }

        if (!sections.length) {
            container.innerHTML = `<div class="empty-state" style="padding:28px 16px;"><p>No matching students, subjects, or views for "${escapeHtml(query)}".</p></div>`;
            return;
        }

        container.innerHTML = sections.join("");

        container.querySelectorAll("[data-cmd-student]").forEach((btn) => {
            btn.addEventListener("click", () => {
                closeAllModals();
                openStudentProfile(btn.dataset.cmdStudent);
            });
        });
        container.querySelectorAll("[data-cmd-subject]").forEach((btn) => {
            btn.addEventListener("click", () => {
                closeAllModals();
                document.getElementById("subjectSearchInput").value = btn.dataset.cmdSubject;
                uiState.subjectsPage = 1;
                switchView("subjects");
            });
        });
        container.querySelectorAll("[data-cmd-view]").forEach((btn) => {
            btn.addEventListener("click", () => {
                closeAllModals();
                switchView(btn.dataset.cmdView);
            });
        });
    }

    function bindEvents() {
        // Navigation links (sidebar, brand logo, and jump links)
        document.querySelectorAll("[data-view]").forEach((el) => {
            el.addEventListener("click", (e) => {
                e.preventDefault();
                switchView(el.dataset.view);
            });
        });
        document.querySelectorAll("[data-nav]").forEach((el) => {
            el.addEventListener("click", (e) => {
                e.preventDefault();
                switchView(el.dataset.nav);
            });
        });
        document.querySelectorAll("[data-jump-view]").forEach((el) => {
            el.addEventListener("click", () => {
                document.getElementById("adminMenu").hidden = true;
                switchView(el.dataset.jumpView);
            });
        });

        // Desktop Sidebar Collapse & Mobile Slide-out Drawer
        const appLayout = document.getElementById("appLayout");
        const appSidebar = document.getElementById("appSidebar");
        const sidebarBackdrop = document.getElementById("sidebarBackdrop");
        const mobileBtn = document.getElementById("mobileMenuBtn");

        document.getElementById("sidebarToggleBtn").addEventListener("click", () => {
            appLayout.classList.toggle("sidebar-collapsed");
        });

        mobileBtn.addEventListener("click", () => {
            const willOpen = !appSidebar.classList.contains("mobile-open");
            appSidebar.classList.toggle("mobile-open", willOpen);
            sidebarBackdrop.hidden = !willOpen;
            mobileBtn.setAttribute("aria-expanded", String(willOpen));
        });

        document.getElementById("sidebarCloseMobileBtn").addEventListener("click", closeMobileSidebar);
        sidebarBackdrop.addEventListener("click", closeMobileSidebar);

        // Global Command Search (Ctrl + K)
        document.getElementById("globalSearchTrigger").addEventListener("click", openGlobalSearch);
        document.getElementById("globalSearchInput").addEventListener("input", (e) => {
            renderGlobalSearchResults(e.target.value);
        });

        // Dashboard Campus Pulse Tabs
        document.querySelectorAll("[data-pulse-tab]").forEach((btn) => {
            btn.addEventListener("click", () => {
                uiState.pulseTab = btn.dataset.pulseTab;
                syncDashboardPulseTabs();
            });
        });

        // Header Popovers
        const notifBtn = document.getElementById("notifBellBtn");
        const notifMenu = document.getElementById("notifMenu");
        const adminBtn = document.getElementById("adminDropdownBtn");
        const adminMenu = document.getElementById("adminMenu");

        notifBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            adminMenu.hidden = true;
            notifMenu.hidden = !notifMenu.hidden;
            notifBtn.setAttribute("aria-expanded", String(!notifMenu.hidden));
        });

        adminBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            notifMenu.hidden = true;
            adminMenu.hidden = !adminMenu.hidden;
            adminBtn.setAttribute("aria-expanded", String(!adminMenu.hidden));
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".dropdown-wrap")) {
                notifMenu.hidden = true;
                adminMenu.hidden = true;
            }
        });

        document.getElementById("markAllReadBtn").addEventListener("click", () => {
            state.notifications.forEach((n) => (n.unread = false));
            renderHeaderChrome();
            showToast("All notifications marked as read", "info");
        });

        document.getElementById("demoResetBtn").addEventListener("click", () => {
            state = deepClone(mockData);
            adminMenu.hidden = true;
            renderHeaderChrome();
            renderActiveView();
            showToast("Demo dataset restored to defaults", "info");
        });

        // Dashboard Chart Legend Toggles
        document.querySelectorAll("#chartLegend .legend-pill").forEach((pill) => {
            pill.addEventListener("click", () => {
                const key = pill.dataset.series;
                uiState.chartSeries[key] = !uiState.chartSeries[key];
                pill.classList.toggle("active", uiState.chartSeries[key]);
                renderOverviewChart();
            });
        });

        // Dashboard Mini Calendar Navigation
        document.getElementById("calPrevBtn").addEventListener("click", () => {
            uiState.calendarCursor = new Date(
                uiState.calendarCursor.getFullYear(),
                uiState.calendarCursor.getMonth() - 1,
                1
            );
            renderMiniCalendar();
        });
        document.getElementById("calNextBtn").addEventListener("click", () => {
            uiState.calendarCursor = new Date(
                uiState.calendarCursor.getFullYear(),
                uiState.calendarCursor.getMonth() + 1,
                1
            );
            renderMiniCalendar();
        });

        // Dashboard Quick Actions
        document.getElementById("qaAddStudent").addEventListener("click", () => openStudentModal());
        document.getElementById("qaMarkAttendance").addEventListener("click", () => switchView("attendance"));
        document.getElementById("qaEnterMarks").addEventListener("click", () => switchView("marks"));

        // Students View Controls (reset to page 1 on filter changes)
        document.getElementById("studentSearchInput").addEventListener("input", () => {
            uiState.studentsPage = 1;
            renderStudentsView();
        });
        document.getElementById("studentDeptFilter").addEventListener("change", () => {
            uiState.studentsPage = 1;
            renderStudentsView();
        });
        document.getElementById("studentYearFilter").addEventListener("change", () => {
            uiState.studentsPage = 1;
            renderStudentsView();
        });
        document.getElementById("addStudentBtn").addEventListener("click", () => openStudentModal());
        document.getElementById("studentForm").addEventListener("submit", handleStudentFormSubmit);

        // Departments View Controls
        document.getElementById("addDepartmentBtn").addEventListener("click", () => openDepartmentModal());
        document.getElementById("departmentForm").addEventListener("submit", handleDepartmentFormSubmit);

        // Subjects View Controls (reset to page 1 on filter changes)
        document.getElementById("subjectSearchInput").addEventListener("input", () => {
            uiState.subjectsPage = 1;
            renderSubjectsView();
        });
        document.getElementById("subjectDeptFilter").addEventListener("change", () => {
            uiState.subjectsPage = 1;
            renderSubjectsView();
        });
        document.getElementById("subjectYearFilter").addEventListener("change", () => {
            uiState.subjectsPage = 1;
            renderSubjectsView();
        });
        document.getElementById("addSubjectBtn").addEventListener("click", () => openSubjectModal());
        document.getElementById("subjectForm").addEventListener("submit", handleSubjectFormSubmit);

        // Marks View Controls
        document.getElementById("marksSearchInput").addEventListener("input", renderMarksView);
        document.getElementById("marksDeptFilter").addEventListener("change", () => {
            withSimulatedLoading(document.getElementById("marksTableWrap"), renderMarksView);
        });
        document.getElementById("marksYearFilter").addEventListener("change", () => {
            withSimulatedLoading(document.getElementById("marksTableWrap"), renderMarksView);
        });
        document.getElementById("marksSubjectFilter").addEventListener("change", renderMarksView);
        document.getElementById("saveMarksBtn").addEventListener("click", handleSaveMarks);

        // Attendance View Controls
        document.querySelectorAll("[data-att-tab]").forEach((btn) => {
            btn.addEventListener("click", () => {
                uiState.attendanceTab = btn.dataset.attTab;
                renderAttendanceView();
            });
        });
        document.getElementById("attDeptFilter").addEventListener("change", () => {
            uiState.attendanceDraft = {};
            renderAttendanceView();
        });
        document.getElementById("attSubjectFilter").addEventListener("change", renderAttendanceMarkRoster);
        document.getElementById("markAllPresentBtn").addEventListener("click", () => {
            Object.keys(uiState.attendanceDraft).forEach((id) => {
                uiState.attendanceDraft[id] = "Present";
            });
            renderAttendanceMarkRoster();
            showToast("Marked all roster students Present", "info");
        });
        document.getElementById("submitAttendanceBtn").addEventListener("click", handleSubmitAttendance);
        document.getElementById("attHistoryStudentSearch").addEventListener("input", renderAttendanceHistory);
        document.getElementById("attHistoryDateFilter").addEventListener("change", renderAttendanceHistory);
        document.getElementById("clearAttHistoryFiltersBtn").addEventListener("click", () => {
            document.getElementById("attHistoryStudentSearch").value = "";
            document.getElementById("attHistoryDateFilter").value = "";
            renderAttendanceHistory();
        });

        // Settings Forms
        document.getElementById("adminProfileForm").addEventListener("submit", handleAdminProfileSubmit);
        document.getElementById("academicThresholdsForm").addEventListener("submit", handleAcademicThresholdsSubmit);
        document.getElementById("settingMinAttendance").addEventListener("input", updateThresholdPreview);
        document.getElementById("settingPassingMarks").addEventListener("input", updateThresholdPreview);

        // Modal & Drawer Close Handlers
        document.getElementById("modalBackdrop").addEventListener("click", closeAllModals);
        document.getElementById("closeProfileDrawerBtn").addEventListener("click", closeAllModals);
        document.querySelectorAll("[data-close-modal]").forEach((btn) => {
            btn.addEventListener("click", closeAllModals);
        });
        document.getElementById("confirmDeleteBtn").addEventListener("click", () => {
            const action = uiState.pendingDelete;
            uiState.pendingDelete = null;
            closeAllModals();
            if (typeof action === "function") action();
        });

        document.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                openGlobalSearch();
                return;
            }
            if (e.key === "Escape") {
                closeAllModals();
                closeMobileSidebar();
            }
        });
    }

    function init() {
        // Expose route catalog for future API integration inspection
        window.CampusHubAPI = apiRoutes;

        renderHeaderChrome();
        bindEvents();
        switchView("dashboard");
    }

    document.addEventListener("DOMContentLoaded", init);
})();
