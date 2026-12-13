"use client";

import React, { useCallback, useEffect, useState } from "react";
import HitlReviewModal from "@/components/hitl/HitlReviewModal";
import { getHitlQueue, clearAllHitlCases, reviewHitlCase } from "@/services/hitl.service";
import { HitlCaseResponse, HitlStatus } from "@/types/hitl";

const ALERT_TYPE_LABELS: Record<string, string> = {
  DROWSINESS: "Ngủ gật",
  DISTRACTION: "Mất tập trung",
  YAWN: "Ngáp liên tục",
  PHONE_USE: "Dùng điện thoại",
  SEATBELT: "Không thắt dây",
  NO_FACE: "Mất dấu khuôn mặt",
};

export default function HitlPage() {
  const [cases, setCases] = useState<HitlCaseResponse[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [selectedCase, setSelectedCase] = useState<HitlCaseResponse | null>(null);

  const fetchCases = useCallback(
    async (targetPage: number = 0) => {
      setIsLoading(true);
      try {
        const response = await getHitlQueue(undefined, targetPage, 10);
        setCases(response.content || []);
        setTotalPages(response.totalPages || 1);
        setTotalElements(response.totalElements || 0);
        setPage(response.number || 0);
      } catch (err) {
        console.error("Lỗi tải danh sách vi phạm:", err);
        setCases([]);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchCases(0);
  }, [fetchCases]);

  // Vi phạm được hệ thống tự ghi nhận (APPROVED). Manager có thể bác bỏ khi AI báo nhầm,
  // hoặc khôi phục lại; quyết định lưu ở backend (POST /hitl/{id}/review) kèm người duyệt.
  const handleReviewCase = async (caseId: string, decision: HitlStatus) => {
    if (decision === "REJECTED" && !window.confirm("Bác bỏ vi phạm này (AI báo nhầm)?")) {
      return;
    }
    try {
      const updated = await reviewHitlCase(caseId, {
        decision,
        notes: decision === "REJECTED" ? "Manager bác bỏ: AI báo nhầm" : "Manager khôi phục vi phạm",
      });
      setCases((prev) => prev.map((c) => (c.id === caseId ? updated : c)));
      if (selectedCase?.id === caseId) {
        setSelectedCase(updated);
      }
    } catch (err) {
      alert("Không thể cập nhật vi phạm: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa sạch toàn bộ dữ liệu lịch sử vi phạm cũ để test dữ liệu mới không?")) {
      return;
    }
    setIsClearing(true);
    try {
      await clearAllHitlCases();
      await fetchCases(0);
    } catch (err) {
      alert("Không thể xóa dữ liệu: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 text-gray-900 selection:bg-blue-500 selection:text-white">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-6 mb-8">
          <div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Lịch sử vi phạm
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Nhật ký vi phạm và cảnh báo an toàn được camera AI tự động ghi nhận trực tiếp từ App
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isClearing}
              onClick={handleClearAll}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 shadow-sm transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {isClearing ? "Đang xóa..." : "Xóa dữ liệu cũ"}
            </button>

            <button
              type="button"
              onClick={() => fetchCases(page)}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 shadow-sm transition-colors"
            >
              <svg
                className="w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Làm mới
            </button>
          </div>
        </div>

        {/* Content Table or Empty State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <svg
              className="h-8 w-8 animate-spin text-blue-600 mb-3"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-xs text-gray-500">Đang đồng bộ danh sách vi phạm...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-3xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4">
              <svg
                className="h-7 w-7"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900 mb-1">
              Chưa có vi phạm nào được ghi nhận
            </p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Hệ thống sẽ tự động cập nhật khi camera AI trên App phát hiện vi phạm của tài xế.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3.5">Thời gian</th>
                    <th className="px-4 py-3.5">Phương tiện</th>
                    <th className="px-4 py-3.5">Tài xế</th>
                    <th className="px-4 py-3.5">Hành vi vi phạm</th>
                    <th className="px-4 py-3.5">Mức độ</th>
                    <th className="px-4 py-3.5">Chỉ số AI</th>
                    <th className="px-4 py-3.5">Bằng chứng</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {cases.map((c) => {
                    const alert = c.alert;
                    const alertTypeStr = alert?.alert_type || "DROWSINESS";
                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-gray-50/80 transition-colors"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap text-gray-600 font-mono">
                          {alert?.timestamp
                            ? new Date(alert.timestamp).toLocaleTimeString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })
                            : new Date(c.created_at).toLocaleTimeString("vi-VN")}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-bold font-mono text-blue-600">
                          {alert?.plate_number || alert?.vehicle_id || "N/A"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-gray-800 font-medium">
                          {alert?.driver_name || alert?.driver_id || "Chưa xác định"}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-semibold text-rose-600">
                            {ALERT_TYPE_LABELS[alertTypeStr] || alertTypeStr}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${alert?.severity === "CRITICAL"
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : alert?.severity === "HIGH"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                              }`}
                          >
                            {alert?.severity || "MEDIUM"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-[11px] font-mono text-gray-500">
                          {alert?.ear_value !== undefined && (
                            <span className="mr-2">
                              EAR:{" "}
                              <strong
                                className={
                                  alert.ear_value < 0.22
                                    ? "text-red-600 font-bold"
                                    : "text-gray-800"
                                }
                              >
                                {alert.ear_value.toFixed(2)}
                              </strong>
                            </span>
                          )}
                          {alert?.perclos_value !== undefined && (
                            <span>
                              PERCLOS:{" "}
                              <strong
                                className={
                                  alert.perclos_value > 0.15
                                    ? "text-amber-600 font-bold"
                                    : "text-gray-800"
                                }
                              >
                                {(alert.perclos_value * 100).toFixed(0)}%
                              </strong>
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {alert?.snapshot_url ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                              MinIO S3
                            </span>
                          ) : (
                            <span className="text-[11px] text-gray-400">
                              Chưa có
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-2">
                            {c.status === "REJECTED" ? (
                              <button
                                type="button"
                                onClick={() => handleReviewCase(c.id, "APPROVED")}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 shadow-sm hover:bg-gray-50 active:scale-95 transition-all"
                              >
                                <span>Đã bác bỏ · Khôi phục</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleReviewCase(c.id, "REJECTED")}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 shadow-sm hover:bg-red-50 active:scale-95 transition-all"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                <span>Bác bỏ</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedCase(c)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
                            >
                              <span>Xem chi tiết</span>
                              <svg
                                className="w-3.5 h-3.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 5l7 7-7 7"
                                />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-2 text-xs text-gray-500">
              <span>
                Tổng cộng: <strong className="text-gray-900">{totalElements}</strong> ca vi phạm
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => fetchCases(page - 1)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-40 shadow-sm"
                >
                  Trang trước
                </button>
                <span>
                  Trang {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages - 1}
                  onClick={() => fetchCases(page + 1)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-40 shadow-sm"
                >
                  Trang sau
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Detail Modal Dialog */}
      <HitlReviewModal
        hitlCase={selectedCase}
        onClose={() => setSelectedCase(null)}
        onReview={handleReviewCase}
      />
    </div>
  );
}
