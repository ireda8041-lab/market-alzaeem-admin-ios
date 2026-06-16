"use client";

interface PaginationProps {
  page: number;
  setPage: (page: number) => void;
  total: number;
  pageSize: number;
}

export default function Pagination({ page, setPage, total, pageSize }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}
        className="btn btn-secondary btn-sm">
        السابق
      </button>
      <span className="text-sm text-on-surface-variant">
        صفحة {page} من {totalPages}
      </span>
      <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}
        className="btn btn-secondary btn-sm">
        التالي
      </button>
    </div>
  );
}
