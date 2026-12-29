import React, { useEffect, useMemo, useState, useRef } from "react"; // ✅ Added useRef
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import toast from "react-hot-toast";
import ModalWrapper from "../../containers/modals/ModalWrapper";
import { getCalendarActivities } from "../../api";
import { fetchAllPages } from "../../api/pagination";
import "../style/Calendar.css";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaUserAlt,
  FaDownload,
  FaSearch,
  FaTimes,
} from "react-icons/fa";

/** ✅ small badge */
const Badge = ({ tone = "gray", children }) => {
  const toneMap = {
    green: "bg-emerald-100 text-emerald-800",
    yellow: "bg-amber-100 text-amber-800",
    red: "bg-rose-100 text-rose-800",
    blue: "bg-blue-100 text-blue-800",
    gray: "bg-gray-100 text-gray-800",
  };
  return (
    <span
      className={[
        "px-2 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1",
        toneMap[tone] || toneMap.gray,
      ].join(" ")}
    >
      {children}
    </span>
  );
};

const statusTone = (status = "") => {
  const s = String(status).toLowerCase();
  if (s === "complete" || s === "completed") return "green";
  if (s === "overdue") return "red";
  if (s === "pending") return "yellow";
  if (s === "inprogress" || s === "in_progress") return "blue";
  return "gray";
};

const statusIcon = (status = "") => {
  const s = String(status).toLowerCase();
  if (s === "complete" || s === "completed") return <FaCheckCircle />;
  if (s === "overdue") return <FaExclamationTriangle />;
  if (s === "pending") return <FaClock />;
  if (s === "inprogress" || s === "in_progress") return <FaClock />;
  return <FaClock />;
};

const normalizeStatus = (status = "") => {
  const value = String(status || "unknown")
    .toLowerCase()
    .trim();

  if (value === "complete" || value === "completed") {
    return "completed";
  }

  if (value === "in_progress" || value === "inprogress") {
    return "inprogress";
  }

  return value;
};

/** ✅ Download helper (CSV -> Excel openable) */
const downloadCSV = (rows, filename = "ppm_calendar.csv") => {
  const headers = ["Title", "Start", "End", "Assigned To", "Status"];
  const esc = (v) => {
    const str = String(v ?? "");
    if (str.includes('"') || str.includes(",") || str.includes("\n")) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        esc(r.title),
        esc(r.start),
        esc(r.end || ""),
        esc(r.assignTo),
        esc(r.status),
      ].join(",")
    ),
  ].join("\n");

  const blob = new Blob([lines], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

function PPMCalendarDashboard() {
  const [modal, setModal] = useState(false);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // ✅ UI state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | inprogress | complete | overdue
  const [view, setView] = useState("dayGridMonth"); // dayGridMonth | timeGridWeek | timeGridDay

  // ✅ Reference to control FullCalendar API
  const calendarRef = useRef(null);
  const lastRangeRef = useRef({ start: null, end: null });

  const initialDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  //   const fetchCalendarEvents = React.useCallback(async (startStr, endStr) => {
  //     if (!startStr || !endStr) return;
  //     const toastId = toast.loading("Loading calendar...");
  //     try {
  //       const data = await getCalendarActivities(startStr, endStr);
  //       const rawList = Array.isArray(data?.data)
  //   ? data.data
  //   : (data?.data?.events ?? []);

  // // ✅ Only allow PPM and AMC
  //        const list = rawList.filter((item) => {
  //        const type = (item?.activity_type || item?.checklist_type || "")
  //        .toString()
  //        .toLowerCase();

  //       return type === "ppm" || type === "amc";
  //      });
  //       const parseDate = (val) => {
  //         if (!val) return null;
  //         const d = new Date(val);
  //         return isNaN(d.getTime()) ? null : d;
  //       };
  //       const formattedEvents = list.map((ev, idx) => {
  //         const startDate = ev.start || "";
  //         const startTime = ev.start_time || "00:00:00";
  //         const start = parseDate(startDate.includes("T") ? startDate : `${startDate}T${startTime}`) || new Date();
  //         let end = parseDate(ev.end);
  //         if (!end && ev.end_time) end = parseDate(`${ev.start || startDate}T${ev.end_time}`);
  //         const formatForCSV = (d) => (d ? d.toISOString() : "");
  //         return {
  //           id: String(ev?.id ?? idx),
  //           title: ev?.title || ev?.checklist_name || "Activity",
  //           start,
  //           end,
  //           extendedProps: {
  //             assignTo: ev?.assigned_to_name ?? ev?.assign_to ?? "—",
  //             status: normalizeStatus(ev?.status ?? ""),
  //             raw: ev,
  //             startStr: formatForCSV(start),
  //             endStr: formatForCSV(end),
  //           },
  //         };
  //       });
  //       setEvents(formattedEvents);
  //       toast.dismiss(toastId);
  //     } catch (error) {
  //       toast.dismiss(toastId);
  //       console.error(error);
  //       toast.error("Failed to load calendar");
  //     }
  //   }, []);

 const fetchCalendarEvents = React.useCallback(async (startStr, endStr) => {
  if (!startStr || !endStr) return;

  try {
    const response = await fetchAllPages((page) =>
      getCalendarActivities(startStr, endStr, null, page)
    );

    // Support both array and API object responses.
    const rawList = Array.isArray(response)
      ? response
      : response?.activities ||
        response?.data?.activities ||
        response?.data ||
        [];

    const parseDate = (value) => {
      if (!value) return null;

      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    };

    const formattedEvents = rawList
      .map((ev, idx) => {
        const start = parseDate(ev?.start_time);
        const end = parseDate(ev?.end_time);

        if (!start) return null;

        return {
          id: String(ev?.id ?? idx),
          title: ev?.checklist_name || "Activity",
          start,
          end,
          extendedProps: {
            assignTo: ev?.assigned_to_name || "—",
            status: normalizeStatus(ev?.status),
            raw: ev,
            startStr: start.toISOString(),
            endStr: end ? end.toISOString() : "",
          },
        };
      })
      .filter(Boolean);

    setEvents(formattedEvents);
  } catch (error) {
    console.error("Calendar API error:", error);
    toast.error("Failed to load calendar");
  }
}, []);


const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const handleDatesSet = React.useCallback(
  (arg) => {
    const startStr = formatLocalDate(arg.view.currentStart);

    // FullCalendar currentEnd is exclusive, so subtract one day.
    const actualEndDate = new Date(arg.view.currentEnd);
    actualEndDate.setDate(actualEndDate.getDate() - 1);

    const endStr = formatLocalDate(actualEndDate);

    const lastRange = lastRangeRef.current;

    if (lastRange.start === startStr && lastRange.end === endStr) return;

    lastRangeRef.current = {
      start: startStr,
      end: endStr,
    };

    fetchCalendarEvents(startStr, endStr);
  },
  [fetchCalendarEvents]
);

  const handleDateClick = (arg) => {
    const clickedDate = arg.dateStr; // YYYY-MM-DD

    const dayEvents = events.filter((e) => {
      const eventDate = new Date(e.start)
        .toISOString()
        .slice(0, 10);

      return eventDate === clickedDate;
    });

    console.log("Clicked Date:", clickedDate);
    console.log("Events:", dayEvents);

    // show in modal or state
  };

  // ✅ Fix: When 'view' state changes, tell FullCalendar to switch view
  useEffect(() => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi();
      if (calendarApi) {
        calendarApi.changeView(view);
      }
    }
  }, [view]);

 // First apply search filter only.
// Do not apply status filter here.
const searchedEvents = useMemo(() => {
  const q = search.trim().toLowerCase();

  return events.filter((event) => {
    const title = String(event?.title || "").toLowerCase();

    const assignTo = String(
      event?.extendedProps?.assignTo || ""
    ).toLowerCase();

    return (
      !q ||
      title.includes(q) ||
      assignTo.includes(q)
    );
  });
}, [events, search]);

// Calculate status counts from all searched activities
// in the currently loaded Month / Week / Day date range.
const counts = useMemo(() => {
  const result = {
    all: searchedEvents.length,
    pending: 0,
    inprogress: 0,
    complete: 0,
    overdue: 0,
  };

  searchedEvents.forEach((event) => {
    const status = normalizeStatus(
      event?.extendedProps?.status
    );

    if (status === "pending") {
      result.pending++;
    } else if (status === "inprogress") {
      result.inprogress++;
    } else if (status === "completed") {
      result.complete++;
    } else if (status === "overdue") {
      result.overdue++;
    }
  });

  return result;
}, [searchedEvents]);

// Apply status filter separately.
// Counts will remain unchanged when a status is selected.
const filteredEvents = useMemo(() => {
  if (statusFilter === "all") {
    return searchedEvents;
  }

  const selectedStatus =
    statusFilter === "complete"
      ? "completed"
      : statusFilter;

  return searchedEvents.filter(
    (event) =>
      normalizeStatus(event?.extendedProps?.status) ===
      selectedStatus
  );
}, [searchedEvents, statusFilter]);

  const handleEventClick = (info) => {
    setSelectedEvent(info.event);
    setModal(true);
  };

  const oncloseModal = () => {
    setSelectedEvent(null);
    setModal(false);
  };

  /** ✅ event color class */
  const eventClassNames = (arg) => {
    const s = normalizeStatus(arg?.event?.extendedProps?.status);
    if (s === "complete" || s === "completed") return ["green"];
    if (s === "pending") return ["yellow"];
    if (s === "inprogress" || s === "in_progress") return ["blue"];
    if (s === "overdue") return ["red"];
    return ["gray"];
  };

  /** ✅ modern compact event UI */
  const renderEventContent = (eventInfo) => {
    const assignTo = eventInfo?.event?.extendedProps?.assignTo;
    const status = normalizeStatus(eventInfo?.event?.extendedProps?.status);
    const tone = statusTone(status);

    return (
      <div className="px-2 py-1">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-[10px] sm:text-[12px] leading-4 truncate">
            {eventInfo.event.title}
          </div>
          <span className="text-[10px] opacity-90 shrink-0">
            {eventInfo.timeText}
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="text-[9px] sm:text-[11px] opacity-90 truncate">
            <FaUserAlt className="text-[10px]" />
            {assignTo}
          </span>

          {/* <Badge tone={tone}>
            {statusIcon(status)}
            <span className="capitalize">{status}</span>
          </Badge> */}
        </div>
      </div>
    );
  };

  const exportRows = useMemo(() => {
    return filteredEvents.map((e) => ({
      title: e.title,
      // Use stored string props for CSV to ensure clean formatting
      start: e.extendedProps?.startStr || e.start,
      end: e.extendedProps?.endStr || e.end,
      assignTo: e.extendedProps?.assignTo,
      status: e.extendedProps?.status,
    }));
  }, [filteredEvents]);

  return (
    <div className="w-full px-2 sm:px-3 md:px-4">
      {/* ✅ NEW UI: header + toolbar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_24px_rgba(15,23,42,0.06)] p-4 mb-3">
        <div className="flex flex-col gap-3">
          {/* top row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 grid place-items-center">
                <FaCalendarAlt />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  PPM Calendar
                </h2>
                <p className="text-xs text-gray-500 truncate">
                  Search, filter by status, switch views, and export tasks
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Badge tone="blue">{counts.all} tasks</Badge>

              <button
                type="button"
                onClick={() => downloadCSV(exportRows, "ppm_calendar.csv")}
                className="h-10 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 transition flex items-center justify-center gap-2 text-gray-800 w-full sm:w-auto" title="Export CSV"
              >
                <FaDownload className="text-sm" />
                <span className="text-sm font-medium">Export</span>
              </button>
            </div>
          </div>

          {/* controls row */}
          <div className="flex flex-col xl:flex-row xl:items-center gap-3">
            {/* search */}
            <div className="w-full xl:flex-1">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title or assignee..."
                  className="w-full pl-9 pr-9 h-10 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:ring-2 focus:ring-blue-200"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title="Clear"
                  >
                    <FaTimes />
                  </button>
                ) : null}
              </div>
            </div>

            {/* status pills */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide w-full">
              {[
                { k: "all", label: "All", tone: "gray", n: counts.all },
                { k: "pending", label: "Pending", tone: "yellow", n: counts.pending },
                { k: "inprogress", label: "In Progress", tone: "blue", n: counts.inprogress },
                { k: "complete", label: "Completed", tone: "green", n: counts.complete },
                { k: "overdue", label: "Overdue", tone: "red", n: counts.overdue },
              ].map((t) => {
                const active = statusFilter === t.k;
                return (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setStatusFilter(t.k)}
                    className={[
                      "h-10 px-3 rounded-xl border text-sm font-medium whitespace-nowrap transition",
                      active
                        ? "border-gray-300 bg-gray-100 text-gray-900"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50",
                    ].join(" ")}
                  >
                    <span className="mr-2">{t.label}</span>
                    <Badge tone={t.tone}>{t.n}</Badge>
                  </button>
                );
              })}
            </div>

            {/* View Switch */}
            <div className="grid grid-cols-3 gap-1 w-full sm:w-[240px] shrink-0">
              {[
                { v: "dayGridMonth", label: "Month" },
                { v: "timeGridWeek", label: "Week" },
                { v: "timeGridDay", label: "Day" },
              ].map((x) => {
                const active = view === x.v;

                return (
                  <button
                    key={x.v}
                    type="button"
                    onClick={() => setView(x.v)}
                    className={[
                      "h-11 min-w-0 px-2 rounded-xl text-sm font-semibold",
                      "whitespace-nowrap text-center transition",
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-200",
                    ].join(" ")}
                  >
                    {x.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ✅ NEW UI: calendar inside clean card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_24px_rgba(15,23,42,0.06)] p-2 sm:p-3 overflow-hidden">
        <FullCalendar
          timeZone="local"
          dateClick={handleDateClick}
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={view}
          initialDate={initialDate}
          height={window.innerWidth < 768 ? "65vh" : "78vh"}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "",
          }}
          events={filteredEvents}
          datesSet={handleDatesSet}
          eventClick={handleEventClick}
          eventClassNames={eventClassNames}
          eventContent={renderEventContent}
          eventTextColor="white"
          allDayText="All Day"
          nowIndicator
          selectable
          dayMaxEvents={1}
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: true }}
          slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: true }}
        />
      </div>

      {/* ✅ Modern modal */}
      {modal && selectedEvent && (
        <ModalWrapper onclose={oncloseModal}>
          <div className="flex flex-col gap-y-4 w-[95vw] sm:w-[500px] min-h-[300px] max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-gray-900 truncate">
                  {selectedEvent.title}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Task details & schedule
                </p>
              </div>

              <Badge tone={statusTone(selectedEvent.extendedProps?.status)}>
                {statusIcon(selectedEvent.extendedProps?.status)}
                <span className="capitalize">
                  {selectedEvent.extendedProps?.status}
                </span>
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Assigned To</p>
                <p className="text-sm font-semibold text-gray-900 mt-1 break-words whitespace-normal">
                  {selectedEvent.extendedProps?.assignTo}
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Start</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">
                  {selectedEvent.start
                    ? new Date(selectedEvent.start).toLocaleString()
                    : "-"}
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 sm:col-span-2">
                <p className="text-xs text-gray-500">End</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">
                  {selectedEvent.end
                    ? new Date(selectedEvent.end).toLocaleString()
                    : "-"}
                </p>
              </div>
            </div>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}

export default PPMCalendarDashboard;