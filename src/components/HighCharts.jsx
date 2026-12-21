/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { getTicketDashboard, getTicketStatusDownload, getComplaintsDrill } from "../api";
import DetailPopup from "./DetailPopup";
import { useSelector } from "react-redux";
import { DNA } from "react-loader-spinner";
import { FaDownload, FaChevronDown, FaFileExcel, FaFilePdf } from "react-icons/fa";
import toast from "react-hot-toast";
import { RiPieChartFill } from "react-icons/ri";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import {
  AiOutlineAreaChart,
  AiOutlineBarChart,
  AiOutlineLineChart,
} from "react-icons/ai";
import { PiChartBarHorizontal } from "react-icons/pi";
import { getItemInLocalStorage } from "../utils/localStorage";
import { useNavigate } from "react-router-dom";

/** ✅ Multi-color palette (used across all charts) */
const CHART_PALETTE = [
  "#1D4ED8", // blue
  "#10B981", // emerald
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // violet
  "#06B6D4", // cyan
  "#EC4899", // pink  
  "#84CC16", // lime
  "#F97316", // orange
  "#14B8A6", // teal
  "#0EA5E9", // sky
  "#6366F1", // indigo
];

/** Highlight color you wanted earlier */
const HIGHLIGHT_LIGHT = "#93C5FD";
const companyId = getItemInLocalStorage("COMPANYID");

const chartIcon = (type) => {
  switch (type) {
    case "pie":
      return <RiPieChartFill />;
    case "bar":
      return <PiChartBarHorizontal />;
    case "column":
      return <AiOutlineBarChart />;
    case "line":
      return <AiOutlineLineChart />;
    case "area":
      return <AiOutlineAreaChart />;
    default:
      return <RiPieChartFill />;
  }
};

const TrendPill = ({ percent, direction = "down" }) => {
  if (percent === null || percent === undefined) return null;
  const isUp = direction === "up";
  return (
    <span
      className={[
        "inline-flex items-center gap-1",
        "px-3 py-1 rounded-full text-sm font-semibold",
        isUp ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700",
      ].join(" ")}
    >
      <span className="text-base leading-none">{isUp ? "↗" : "↘"}</span>
      {Math.abs(Number(percent) || 0).toFixed(1)}%
    </span>
  );
};

const LegendRow = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-6 mt-3">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-2 text-sm">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: it.color }}
          />
          <span className="text-gray-800 font-semibold">
            {it.label}:{" "}
            <span className="font-semibold text-gray-900">
              {it.value}
              {it.unit ? ` ${it.unit}` : ""}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
};

const ChartTypeMenu = ({ value, onChange, allowBar = false }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const items = [
    { key: "pie", label: "Pie" },
    ...(allowBar ? [{ key: "bar", label: "Bar" }] : []),
    { key: "column", label: "Column" },
    { key: "line", label: "Line" },
    { key: "area", label: "Area" },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="h-9 w-10 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 relative grid place-items-center"
        title="Change chart type"
      >
        <span className="text-base">{chartIcon(value)}</span>
        <FaChevronDown className="absolute right-1 bottom-1 text-[10px] opacity-70" />
      </button>

      {open && (
        <div className="absolute right-0 sm:right-0 left-auto mt-2 w-48 sm:w-52 bg-white border rounded-xl shadow-lg z-50 overflow-hidden">
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              onClick={() => {
                onChange(it.key);
                setOpen(false);
              }}
              className={[
                "w-full px-3 py-2 text-sm flex items-center gap-2",
                "hover:bg-gray-50",
                value === it.key ? "bg-gray-50 font-semibold" : "",
              ].join(" ")}
            >
              <span className="text-base">{chartIcon(it.key)}</span>
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const DownloadMenu = ({
  onExcelDownload,
  onChartDownload,
  downloading
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const closeMenu = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="h-9 w-10 grid place-items-center rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
        title="Download Options"
      >
        <FaDownload className="text-sm" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-white border rounded-xl shadow-lg z-50 overflow-hidden">
          <button
            onClick={() => {
              onExcelDownload();
              setOpen(false);
            }}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 font-medium"
          >
            <FaFileExcel className="inline-block mr-2" /> Export in Excel
          </button>

          <button
            onClick={() => {
              onChartDownload();
              setOpen(false);
            }}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 font-medium"
          >
            <FaFilePdf className="inline-block mr-2" />Export in Chart
          </button>
        </div>
      )}
    </div>
  );
};

const ChartCard = ({
  title,
  subtitle,
  trendPercent = null,
  trendDirection = "down",
  legendItems = [],
  footerText = "",
  footerDirection = "down",
  onExcelDownload,
  onChartDownload,
  chartType,
  setChartType,
  allowBar,
  downloading,
  children,
}) => {
  const footerArrow = footerDirection === "up" ? "↑" : "↓";
  const footerColor =
    footerDirection === "up" ? "text-red-600" : "text-emerald-700";

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] p-3 sm:p-5 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base sm:text-lg font-bold text-gray-900 break-words">{title}</p>
          {subtitle ? (
            <p className="text-sm text-gray-500 truncate mt-1">{subtitle}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          <TrendPill percent={trendPercent} direction={trendDirection} />

          <ChartTypeMenu
            value={chartType}
            onChange={setChartType}
            allowBar={allowBar}
          />

          <DownloadMenu
            onExcelDownload={onExcelDownload}
            onChartDownload={onChartDownload}
            downloading={downloading}
          />
        </div>
      </div>

      <LegendRow items={legendItems} />

      <div className="mt-2">{children}</div>

      {footerText ? (
        <div className="mt-2 text-center text-sm">
          <span className={footerColor}>
            {footerArrow} {footerText}
          </span>
        </div>
      ) : null}
    </div>
  );
};

/** -------------------- chart option builder -------------------- */
const safeObj = (v) => (v && typeof v === "object" ? v : {});

const sortEntries = (data, order = "descending") => {
  const obj = safeObj(data);
  return Object.entries(obj)
    .map(([k, v]) => [k, Number(v) || 0])
    .sort((a, b) =>
      order === "descending" ? b[1] - a[1] : a[1] - b[1]
    );
};

const normLabel = (v) => String(v ?? "").trim().toLowerCase();

const buildOptions = ({
  title,
  data,
  type,
  themeColor,
  order = "descending",
  showDataLabels = true,
  pieLabel = "{point.name}: {point.percentage:.1f}%",
  yTitle = null,
  palette = CHART_PALETTE,
  pointColorFn, // optional override per label
}) => {
  const entries = sortEntries(data, order);
  const categories = entries.map(([k]) => k);
  const values = entries.map(([, v]) => v);

  const isPie = type === "pie";
  const hcType =
    type === "line" ? "spline" : type === "area" ? "areaspline" : type;

  const isBarOrColumn = type === "bar" || type === "column";

  const seriesColor = themeColor || palette[0];

  const areaFill =
    type === "area"
      ? {
        linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
        stops: [
          [0, Highcharts.color(seriesColor).setOpacity(0.22).get("rgba")],
          [1, Highcharts.color(seriesColor).setOpacity(0).get("rgba")],
        ],
      }
      : undefined;

  const seriesData = isPie
    ? categories.map((name, i) => ({
      name,
      y: values[i],
      color: pointColorFn
        ? pointColorFn(name, i, values[i])
        : palette[i % palette.length],
    }))
    : isBarOrColumn
      ? categories.map((name, i) => ({
        y: values[i],
        color: pointColorFn
          ? pointColorFn(name, i, values[i])
          : palette[i % palette.length],
      }))
      : values;

  return {
    chart: {
      type: hcType,
      backgroundColor: "transparent",
      height:
        window.innerWidth < 640
          ? 240
          : 280,
      spacing: [8, 8, 8, 8],
    },

    title: { text: null },
    credits: { enabled: false },
    exporting: { enabled: false },
    legend: { enabled: false },

    xAxis: isPie
      ? undefined
      : {
        categories,
        lineColor: "#E5E7EB",
        tickColor: "#E5E7EB",
        labels: {
          style: {
            color: "#6B7280",
            fontSize:
              window.innerWidth < 640
                ? "10px"
                : "12px"
          }
        },
        title: { text: null },
      },
    yAxis: isPie
      ? undefined
      : {
        min: 0,
        title: { text: yTitle },
        gridLineColor: "#E5E7EB",
        gridLineDashStyle: "Dash",
        labels: {
          style: {
            color: "#6B7280",
            fontSize:
              window.innerWidth < 640
                ? "10px"
                : "12px"
          }
        },
      },

    tooltip: isPie
      ? {
        backgroundColor: "#FFFFFF",
        borderColor: "#E5E7EB",
        borderRadius: 10,
        shadow: false,
        pointFormat: "<b>{point.y}</b> ({point.percentage:.1f}%)",
      }
      : {
        backgroundColor: "#FFFFFF",
        borderColor: "#E5E7EB",
        borderRadius: 10,
        shadow: false,
        pointFormat: "<b>{point.y}</b>",
      },

    plotOptions: {
      pie: {
        allowPointSelect: false,
        cursor: "pointer",
        dataLabels: { enabled: showDataLabels, format: pieLabel },
      },

      column: {
        borderRadius: 10,
        pointPadding: 0.12,
        groupPadding: 0.22,
        dataLabels: {
          enabled: showDataLabels,
          formatter: function () {
            return `${this.y}`;
          },
          style: { textOutline: "none", fontSize: "10px" },
        },
      },

      bar: {
        dataLabels: {
          enabled: showDataLabels,
          formatter: function () {
            return `${this.y}`;
          },
          style: { textOutline: "none", fontSize: "10px" },
        },
      },

      series: {
        animation: true,
        lineWidth: 3,
        marker:
          type === "line" || type === "area"
            ? {
              enabled: true,
              radius: 4,
              lineWidth: 2,
              lineColor: seriesColor,
              fillColor: "#FFFFFF",
            }
            : { enabled: false },
      },
    },

    series: [
      isPie
        ? { name: title, colorByPoint: true, data: seriesData }
        : {
          name: title,
          color: seriesColor, // for line/area (and fallback)
          data: seriesData,
          fillColor: areaFill,
        },
    ],
  };
};

const TicketHighCharts = () => {
  useSelector((state) => state.theme.color);

  // ✅ Each chart gets a different base color (for line/area)
  const chartTheme = {
    status: CHART_PALETTE[0],
    category: CHART_PALETTE[2],
    type: CHART_PALETTE[4],
    floor: CHART_PALETTE[6],
    unit: CHART_PALETTE[8],
  };

  const [statusData, setStatusData] = useState(null);
  const [categoryData, setCategoryData] = useState(null);
  const [ticketTypes, setTicketTypes] = useState(null);
  const [floorTickets, setFloorTickets] = useState(null);
  const [unitTickets, setUnitTickets] = useState(null);

  const [statusChartType, setStatusChartType] = useState("pie");
  const [categoryChartType, setCategoryChartType] = useState("bar");
  const [ticketTypeChartType, setTicketTypeChartType] = useState("column");
  const [floorChartType, setFloorChartType] = useState("column");
  const [unitChartType, setUnitChartType] = useState("column");

  const [downloading, setDownloading] = useState(false);
  const [dashboardParams, setDashboardParams] = useState({ companyId: Number(companyId) || undefined });
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  const statusChartRef = useRef(null);
  const categoryChartRef = useRef(null);
  const typeChartRef = useRef(null);
  const floorChartRef = useRef(null);
  const unitChartRef = useRef(null);

  const dashboardRef = useRef(null);
  const navigate = useNavigate();

  const handleViewTicket = (record) => {
    if (!record?.id) {
      toast.error("Ticket ID not found");
      return;
    }

    navigate(`/tickets/details/${record.id}`);
  };

  const [detailPopup, setDetailPopup] = useState({
    open: false,
    title: "",
    records: [],
    loading: false,
  });

  const [detailPage, setDetailPage] = useState(1);
  const [detailTotalPages, setDetailTotalPages] = useState(1);
  const [detailFilter, setDetailFilter] = useState({
    countType: "",
    countValue: "",
  });

  const formatDateForApi = (isoDate) => {
    if (!isoDate) return "";
    const [year, month, day] = isoDate.split("-");
    if (!year || !month || !day) return "";
    return `${day}/${Number(month)}/${Number(year)}`;
  };

  const applyDateFilter = () => {
    if (!filterStartDate || !filterEndDate) {
      toast.error("Please select both start and end dates.");
      return;
    }

    setDashboardParams((prev) => ({
      ...prev,
      start_date_eq: formatDateForApi(filterStartDate),
      end_date_eq: formatDateForApi(filterEndDate),
    }));
    setFilterModalOpen(false);
  };

  const handleClearFilter = () => {
    setFilterStartDate("");
    setFilterEndDate("");
    setDashboardParams({ companyId: Number(companyId) || undefined });
  };

  const getBase64FromUrl = async (url) => {
    const data = await fetch(url);
    const blob = await data.blob();

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => resolve(reader.result);
    });
  };

  const handleDashboardPdfDownload = async () => {
    const toastId = toast.loading("Generating PDF...");
    try {
      if (!dashboardRef.current) {
        toast.error("Dashboard not found");
        return;
      }

      const canvas = await html2canvas(
        dashboardRef.current,
        {
          scale: 2,
          useCORS: true
        }
      );

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("p", "mm", "a4");

      const width = 210;
      const height =
        (canvas.height * width) /
        canvas.width;

      pdf.addImage(
        imgData,
        "PNG",
        0,
        0,
        width,
        height
      );


      /* Uploaded image add in PDF
         Replace with your actual uploaded image URL */
      const uploadedImage =
        statusData?.attachment_url ||
        categoryData?.attachment_url ||
        null;

      if (uploadedImage) {
        const base64Image =
          await getBase64FromUrl(uploadedImage);

        pdf.addPage();

        pdf.text(
          "Uploaded Image",
          15,
          20
        );

        pdf.addImage(
          base64Image,
          "PNG",
          15,
          30,
          180,
          120
        );
      }

      pdf.save(
        "TicketDashboard.pdf"
      );

      toast.dismiss(toastId);
      toast.success("PDF Downloaded");
    } catch (error) {
      console.error(error);
      toast.dismiss(toastId);
      toast.error("PDF download failed");
    }
  };

  const downloadSingleChartPdf = async (
    chartRef,
    fileName
  ) => {

    const toastId = toast.loading(
      "Generating chart PDF..."
    );

    try {

      if (!chartRef?.current) {
        toast.error("Chart not found");
        return;
      }

      const canvas = await html2canvas(
        chartRef.current,
        {
          scale: 2,
          useCORS: true
        }
      );

      const imgData =
        canvas.toDataURL("image/png");

      const pdf = new jsPDF(
        "p",
        "mm",
        "a4"
      );

      const width = 190;
      const height =
        (canvas.height * width) /
        canvas.width;

      pdf.addImage(
        imgData,
        "PNG",
        10,
        15,
        width,
        height
      );

      pdf.save(
        `${fileName}.pdf`
      );

      toast.dismiss(toastId);
      toast.success(
        "Chart PDF downloaded"
      );

    } catch (error) {
      console.error(error);
      toast.dismiss(toastId);
      toast.error(
        "Chart PDF download failed"
      );
    }

  };



  const getGroupKeyForType = (countType) => {
    if (!countType) return null;
    const map = {
      status: "by_status",
      category: "by_category",
      type: "by_type",
      floor: "by_floor",
      unit: "by_unit",
      tenant: "by_tenant",
    };
    return map[countType] || null;
  };

  const resolveRecordsFromResponse = (data, countType, countValue) => {
    if (!data) return { records: [], total: 0, perPage: 20 };

    if (Array.isArray(data.records) && data.records.length) {
      return {
        records: data.records,
        total: data.total || data.total_count || data.records.length,
        perPage: data.per_page || data.perPage || 20,
      };
    }

    const groupKey = getGroupKeyForType(countType);
    if (groupKey && data[groupKey]) {
      const bucket = data[groupKey][countValue] || data[groupKey][countValue?.toLowerCase()];

      if (bucket) {
        const records = Array.isArray(bucket.records) ? bucket.records : [];
        return {
          records,
          total: bucket.count || bucket.total || data.total || data.total_count || records.length,
          perPage: bucket.per_page || bucket.perPage || data.per_page || data.perPage || 20,
        };
      }
    }

    return {
      records: [],
      total: data.total || data.total_count || 0,
      perPage: data.per_page || data.perPage || 20,
    };
  };

  const fetchDetailRecords = async (countType, countValue, page = 1) => {
    const title = countType
      ? `Tickets - ${countType.charAt(0).toUpperCase() + countType.slice(1)}: ${countValue}`
      : "Tickets";

    setDetailPopup({ open: true, title, records: [], loading: true });
    setDetailFilter({ countType, countValue });
    setDetailPage(page);

    try {
      const drillResp = await getComplaintsDrill(
        countType,
        countValue,
        Number(companyId) || undefined,
        page,
        dashboardParams.start_date_eq,
        dashboardParams.end_date_eq
      );

      const {
        records,
        total,
        perPage,
      } = resolveRecordsFromResponse(drillResp?.data, countType, countValue);

      const totalPages = perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : 1;
      setDetailTotalPages(totalPages);
      setDetailPopup({ open: true, title, records, loading: false });
    } catch (err) {
      console.error("Error loading detail records:", err);
      toast.error("Failed to load ticket details");
      setDetailPopup((p) => ({ ...p, loading: false }));
    }
  };

  const openDetailForFilter = async (countType, countValue, page = 1) => {
    if (!countType || !countValue) return;
    await fetchDetailRecords(countType, countValue, page);
  };

  const onDetailPageChange = async (nextPage) => {
    if (!detailFilter.countType || !detailFilter.countValue) return;
    if (nextPage < 1 || nextPage > detailTotalPages) return;
    await fetchDetailRecords(detailFilter.countType, detailFilter.countValue, nextPage);
  };

  useEffect(() => {
    const fetchTicketInfo = async () => {
      try {
        const resp = await getTicketDashboard(dashboardParams);

        setStatusData(resp?.data?.by_status || {});
        setCategoryData(resp?.data?.by_category || {});
        setTicketTypes(resp?.data?.by_type || {});
        setFloorTickets(resp?.data?.by_floor || {});

        const currentcompanyId = getItemInLocalStorage("COMPANYID");

        if (Number(currentcompanyId) === 55) {
          setUnitTickets(resp?.data?.by_tenant || {});
        } else {
          setUnitTickets(resp?.data?.by_unit || {});
        }
      } catch (error) {
        console.log("Error fetching ticket info:", error);
      }
    };

    fetchTicketInfo();
  }, [dashboardParams]);
  const handleTicketStatusDownload = async (countType, countValue) => {
    const toastId = toast.loading("Downloading Please Wait...");
    setDownloading(true);

    try {
      const params = {
        companyId: Number(companyId) || undefined,
        start_date_eq: dashboardParams.start_date_eq,
        end_date_eq: dashboardParams.end_date_eq,

        // ✅ IMPORTANT (this is missing in your code)
        ...(countType && { count_type: countType }),
        ...(countValue && { count_value: countValue }),
      };

      const response = await getTicketStatusDownload(params);

      const url = window.URL.createObjectURL(
        new Blob([response.data], {
          type: response.headers["content-type"],
        })
      );

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "ticket_file.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.dismiss(toastId);
      toast.success("Filtered ticket downloaded");
    } catch (error) {
      toast.dismiss(toastId);
      console.error("Error downloading Ticket:", error);
      toast.error("Something went wrong");
    } finally {
      setDownloading(false);
    }
  };

  /** ✅ Special color rules (with multi-color default) */
  const categoryPointColor = (name, i) =>
    normLabel(name) === normLabel("Housekeeping")
      ? HIGHLIGHT_LIGHT
      : CHART_PALETTE[i % CHART_PALETTE.length];

  const typePointColor = (name, i) =>
    normLabel(name) === normLabel("Suggestion")
      ? HIGHLIGHT_LIGHT
      : CHART_PALETTE[i % CHART_PALETTE.length];

  const floorPointColor = (name, i) =>
    normLabel(name) === normLabel("2")
      ? HIGHLIGHT_LIGHT
      : CHART_PALETTE[i % CHART_PALETTE.length];

  const unitPointColor = (name, i) =>
    normLabel(name) === normLabel("VibeConnect")
      ? HIGHLIGHT_LIGHT
      : CHART_PALETTE[i % CHART_PALETTE.length];

  // ✅ Status colors can be meaningful
  const statusPointColor = (name, i) => {
    const k = normLabel(name);
    if (k === "overdue") return "#EF4444";
    if (k === "complete") return "#10B981";
    if (k === "pending") return "#F59E0B";
    if (k === "open") return "#3B82F6";
    if (k === "inprogress" || k === "in_progress") return "#6366F1";
    return CHART_PALETTE[i % CHART_PALETTE.length];
  };

  // options (memo)
  const statusOptions = useMemo(() => {
    const opts = buildOptions({
      title: "Tickets by Status",
      data: statusData,
      type: statusChartType,
      themeColor: chartTheme.status,
      palette: CHART_PALETTE,
      order: "descending",
      pointColorFn: statusPointColor, // ✅ multi-color
    });

    const handlePointClick = function () {
      const value = this.name || this.category || this.x || this.y;
      if (!value) return;
      openDetailForFilter("status", String(value));
    };

    opts.plotOptions = {
      ...opts.plotOptions,
      pie: {
        ...opts.plotOptions?.pie,
        point: {
          ...opts.plotOptions?.pie?.point,
          events: {
            ...(opts.plotOptions?.pie?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
      series: {
        ...opts.plotOptions?.series,
        point: {
          ...opts.plotOptions?.series?.point,
          events: {
            ...(opts.plotOptions?.series?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
    };

    return opts;
  }, [statusData, statusChartType, chartTheme.status, openDetailForFilter]);

  const categoryOptions = useMemo(() => {
    const opts = buildOptions({
      title: "Tickets by Category",
      data: categoryData,
      type: categoryChartType,
      themeColor: chartTheme.category,
      palette: CHART_PALETTE,
      order: "descending",
      pointColorFn: categoryPointColor, // ✅ multi-color + highlight
    });

    const handlePointClick = function () {
      const value = this.name || this.category || this.x || this.y;
      if (!value) return;
      openDetailForFilter("category", String(value));
    };

    opts.plotOptions = {
      ...opts.plotOptions,
      pie: {
        ...opts.plotOptions?.pie,
        point: {
          ...opts.plotOptions?.pie?.point,
          events: {
            ...(opts.plotOptions?.pie?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
      series: {
        ...opts.plotOptions?.series,
        point: {
          ...opts.plotOptions?.series?.point,
          events: {
            ...(opts.plotOptions?.series?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
    };

    return opts;
  }, [categoryData, categoryChartType, chartTheme.category, openDetailForFilter]);

  const typeOptions = useMemo(() => {
    const opts = buildOptions({
      title: "Tickets by Type",
      data: ticketTypes,
      type: ticketTypeChartType,
      themeColor: chartTheme.type,
      palette: CHART_PALETTE,
      order: "descending",
      pointColorFn: typePointColor, // ✅ multi-color + highlight
    });

    const handlePointClick = function () {
      const value = this.name || this.category || this.x || this.y;
      if (!value) return;
      openDetailForFilter("type", String(value));
    };

    opts.plotOptions = {
      ...opts.plotOptions,
      pie: {
        ...opts.plotOptions?.pie,
        point: {
          ...opts.plotOptions?.pie?.point,
          events: {
            ...(opts.plotOptions?.pie?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
      series: {
        ...opts.plotOptions?.series,
        point: {
          ...opts.plotOptions?.series?.point,
          events: {
            ...(opts.plotOptions?.series?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
    };

    return opts;
  }, [ticketTypes, ticketTypeChartType, chartTheme.type, openDetailForFilter]);

  const floorOptions = useMemo(() => {
    const opts = buildOptions({
      title: Number(companyId) === 55 ? "Tickets by Blook" : "Tickets by Floor",
      data: floorTickets,
      type: floorChartType,
      themeColor: chartTheme.floor,
      palette: CHART_PALETTE,
      order: "descending",
      pointColorFn: floorPointColor,
    });

    const handlePointClick = function () {
      const value = this.name || this.category || this.x || this.y;
      if (!value) return;
      openDetailForFilter("floor", String(value));
    };

    opts.plotOptions = {
      ...opts.plotOptions,
      pie: {
        ...opts.plotOptions?.pie,
        point: {
          ...opts.plotOptions?.pie?.point,
          events: {
            ...(opts.plotOptions?.pie?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
      series: {
        ...opts.plotOptions?.series,
        point: {
          ...opts.plotOptions?.series?.point,
          events: {
            ...(opts.plotOptions?.series?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
    };

    return opts;
  }, [floorTickets, floorChartType, chartTheme.floor, openDetailForFilter]);

  const unitOptions = useMemo(() => {
    const opts = buildOptions({
      title: Number(companyId) === 55 ? "Tickets by Tenant" : "Tickets by Unit",
      data: unitTickets,
      type: unitChartType,
      themeColor: chartTheme.unit,
      palette: CHART_PALETTE,
      order: "descending",
      pointColorFn: unitPointColor, // ✅ multi-color + highlight
    });

    const handlePointClick = function () {
      const value = this.name || this.category || this.x || this.y;
      if (!value) return;
      const countType = Number(companyId) === 55 ? "tenant" : "unit";
      openDetailForFilter(countType, String(value));
    };

    opts.plotOptions = {
      ...opts.plotOptions,
      pie: {
        ...opts.plotOptions?.pie,
        point: {
          ...opts.plotOptions?.pie?.point,
          events: {
            ...(opts.plotOptions?.pie?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
      series: {
        ...opts.plotOptions?.series,
        point: {
          ...opts.plotOptions?.series?.point,
          events: {
            ...(opts.plotOptions?.series?.point?.events || {}),
            click: handlePointClick,
          },
        },
      },
    };

    return opts;
  }, [unitTickets, unitChartType, chartTheme.unit, openDetailForFilter]);

  const Loader = () => (
    <div className="flex justify-center items-center py-12">
      <DNA visible={true} height="120" width="120" ariaLabel="dna-loading" />
    </div>
  );

  /** ✅ Legend colors match chart colors (top-2 of sorted order) */
  const legendTopTwo = (obj, colorFn) => {
    const entries = sortEntries(obj, "descending").slice(0, 2);
    return entries.map(([label, value], idx) => ({
      label,
      value,
      color: colorFn ? colorFn(label, idx, value) : CHART_PALETTE[idx],
    }));
    // Note: idx here is rank, not original index; good enough for legend dots.
  };

  return (
    <div className="  w-full  px-2  sm:px-3  lg:px-4  overflow-x-hidden" ref={dashboardRef} >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2 mb-4">
        <button
          type="button"
          onClick={() => setFilterModalOpen(true)}
          className="h-10 px-4 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition"
        >
          Filter by Date
        </button>
        <button
          type="button"
          onClick={handleClearFilter}
          className="h-10 px-4 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
        >
          Clear Filter
        </button>
        {/* <button
          onClick={handleDashboardPdfDownload}
          className="h-10 px-4 rounded-xl bg-indigo-600 text-white"
        >
          Download PDF
        </button> */}
      </div>

      {filterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-5">
            <h3 className="text-lg font-semibold text-gray-900">Filter Tickets by Date</h3>
            <p className="text-sm text-gray-500 mt-1">
              Choose start and end date to refresh dashboard.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="w-full h-10 px-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="w-full h-10 px-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="h-10 w-full sm:w-auto px-4 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyDateFilter}
                className="h-10 px-4 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        <ChartCard
          title="Tickets by Status"
          // subtitle="Overview of ticket lifecycle"
          trendPercent={null}
          trendDirection="down"
          // legendItems={legendTopTwo(statusData, statusPointColor)}
          onExcelDownload={() =>
            handleTicketStatusDownload("status")
          }

          onChartDownload={() =>
            downloadSingleChartPdf(
              statusChartRef,
              "Tickets_By_Status"
            )
          } chartType={statusChartType}
          setChartType={setStatusChartType}
          allowBar={true}
          downloading={downloading}
        >
          {statusData ? (
            <div ref={statusChartRef}>
              <HighchartsReact
                highcharts={Highcharts}
                options={statusOptions}
              />
            </div>) : (
            <Loader />
          )}
        </ChartCard>

        <ChartCard
          title="Tickets by Category"
          // subtitle="Where tickets are coming from"
          // legendItems={legendTopTwo(categoryData, categoryPointColor)}
          onExcelDownload={() =>
            handleTicketStatusDownload("category")
          }

          onChartDownload={() =>
            downloadSingleChartPdf(
              categoryChartRef,
              "Tickets_By_Category"
            )
          } chartType={categoryChartType}
          setChartType={setCategoryChartType}
          allowBar={true}
          downloading={downloading}
        >
          {categoryData ? (
            <div ref={categoryChartRef}>
              <HighchartsReact highcharts={Highcharts} options={categoryOptions} />
            </div>
          ) : (
            <Loader />
          )}
        </ChartCard>

        <ChartCard
          title="Tickets by Type"
          // subtitle="Distribution by ticket type"
          // legendItems={legendTopTwo(ticketTypes, typePointColor)}
          onExcelDownload={() =>
            handleTicketStatusDownload("type")
          }

          onChartDownload={() =>
            downloadSingleChartPdf(
              typeChartRef,
              "Tickets_By_Type"
            )
          } chartType={ticketTypeChartType}
          setChartType={setTicketTypeChartType}
          allowBar={true}
          downloading={downloading}
        >
          {ticketTypes ? (
            <div ref={typeChartRef}>
              <HighchartsReact highcharts={Highcharts} options={typeOptions} />
            </div>
          ) : (
            <Loader />
          )}
        </ChartCard>

        <ChartCard
          title={Number(companyId) === 55 ? "Tickets by Block" : "Tickets by Floor"}          // subtitle="Floor-wise ticket count"
          // legendItems={legendTopTwo(floorTickets, floorPointColor)}
          onExcelDownload={() =>
            handleTicketStatusDownload(
              Number(companyId) === 55
                ? "block"
                : "unit"
            )
          }

          onChartDownload={() =>
            downloadSingleChartPdf(
              floorChartRef,
              "Tickets_By_Floor"
            )
          } chartType={floorChartType}
          setChartType={setFloorChartType}
          allowBar={true}
          downloading={downloading}
        >
          {floorTickets ? (
            <div ref={floorChartRef}>
              <HighchartsReact highcharts={Highcharts} options={floorOptions} />
            </div>
          ) : (
            <Loader />
          )}
        </ChartCard>

        <div className="md:col-span-2">
          <ChartCard
            title={Number(companyId) === 55 ? "Tickets by Tenant" : "Tickets by Unit"}
            // subtitle="Unit-wise ticket count"
            // legendItems={legendTopTwo(unitTickets, unitPointColor)}
            onExcelDownload={() =>
              handleTicketStatusDownload(
                Number(companyId) === 55
                  ? "tenant"
                  : "unit"
              )
            }

            onChartDownload={() =>
              downloadSingleChartPdf(
                unitChartRef,
                "Tickets_By_Unit"
              )
            } chartType={unitChartType}
            setChartType={setUnitChartType}
            allowBar={true}
            downloading={downloading}
          >
            {unitTickets ? (
              <div ref={unitChartRef}>
                <HighchartsReact highcharts={Highcharts} options={unitOptions} />
              </div>
            ) : (
              <Loader />
            )}
          </ChartCard>
        </div>
      </div>

      <DetailPopup
        isOpen={detailPopup.open}
        onClose={() => setDetailPopup((p) => ({ ...p, open: false }))}
        title={detailPopup.title}
        subtitle={`${detailPopup.records.length} record(s)`}
        records={detailPopup.records}
        loading={detailPopup.loading}
        page={detailPage}
        totalPages={detailTotalPages}
        onPageChange={onDetailPageChange}
        onView={handleViewTicket}
        columns={[
          { key: "action", label: "Action" },
          { key: "id", label: "ID" },
          { key: "title", label: "Title", accessor: (r) => r.heading || r.subject || "—" },
          {
            key: "building",
            label: companyId === 55 ? "Block Name" : "Building Name",
            accessor: (r) => r.building_name || "—",
          }, { key: "priority", label: "Priority", accessor: (r) => r.priority },
          { key: "status", label: "Status", accessor: (r) => r.status || "—" },
          { key: "createdBy", label: "Created By", accessor: (r) => r.created_by || "—" },
          { key: "assigned_to", label: "Assigned To", accessor: (r) => r.assigned_to_name || r.assigned_to || "—" },
          { key: "created_at", label: "Created At", accessor: (r) => r.created_at || r.created_date || "—" },
        ]}
      />
    </div>
  );
};

export default TicketHighCharts;
