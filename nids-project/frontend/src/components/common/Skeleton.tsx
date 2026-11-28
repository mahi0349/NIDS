import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <div className={`animate-shimmer rounded-md ${className}`} />
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-slate-800/50">
          {Array.from({ length: cols }).map((_, cIdx) => (
            <td key={cIdx} className="py-3.5 px-4">
              <Skeleton
                className={`h-3.5 ${
                  cIdx === 0
                    ? 'w-14'
                    : cIdx === cols - 1
                    ? 'w-16 ml-auto'
                    : cIdx % 2 === 0
                    ? 'w-28'
                    : 'w-20'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
};

export const ChartSkeleton: React.FC<{ heightClass?: string }> = ({
  heightClass = 'h-64',
}) => (
  <div className={`${heightClass} w-full flex flex-col justify-between p-2`}>
    <div className="flex items-end gap-2.5 h-full pt-4">
      {[42, 68, 55, 85, 62, 92, 48, 76, 88, 60, 72, 50].map((h, i) => (
        <div key={i} className="flex-1 flex flex-col justify-end h-full">
          <div
            style={{ height: `${h}%` }}
            className="w-full animate-shimmer rounded-t-md opacity-70"
          />
        </div>
      ))}
    </div>
    <div className="flex justify-between pt-3 border-t border-slate-800/60 mt-2">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <Skeleton key={i} className="h-2.5 w-10" />
      ))}
    </div>
  </div>
);
