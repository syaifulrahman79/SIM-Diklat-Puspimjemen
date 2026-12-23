import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  PieChart,
  Pie
} from 'recharts';
import { WorkloadDistributionSummary } from '../data/assignmentStore.ts';
import { getWiGradeStandard } from '../data/lecturersData.ts';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';

interface LecturerWorkloadChartsProps {
  workloadSummary: WorkloadDistributionSummary;
  onSelectLecturer?: (lecturerId: number) => void;
}

type WorkloadFilterMode = 'top20' | 'bottom20' | 'Madya' | 'Muda' | 'Pertama' | 'all';

function shortenWiName(fullName: string): string {
  const base = fullName.split(',')[0].trim();
  const stripped = base
    .replace(/^(Kolonel|Letkol|Mayor|Kapten|Lettu|Letda)\s+(Inf|Kav|Arh|Arm|Czi|Cke|Cpl|Cba|Ckm|Cku|Caj|Chk|Cpm|Laut|Kal|Lek|Pas|Sus|Pnb|Adm|Tek|Pom|Kes)(\s+\([A-Za-z/]+\))?\s+/i, '')
    .replace(/^(Pembina\s+Utama\s+Muda|Pembina\s+Tk\.\s*I|Pembina|Penata\s+Tk\.\s*I|Penata\s+Muda\s+Tk\.\s*I|Penata\s+Muda|Penata)\s+(IV\/[a-e]|III\/[a-d])\s+/i, '')
    .replace(/^(Drs\.|Dr\.|Ir\.|H\.|Hj\.)\s+/gi, '')
    .trim();
  return stripped.length > 15 ? `${stripped.slice(0, 14)}…` : stripped;
}

const STATUS_COLOR: Record<'SEIMBANG' | 'KURANG_JP' | 'KELEBIHAN_JP', string> = {
  SEIMBANG: '#059669',
  KURANG_JP: '#2563eb',
  KELEBIHAN_JP: '#d97706'
};

interface BarDatum {
  lecturerId: number;
  shortName: string;
  fullName: string;
  rankTitle: string;
  gradeKey: string;
  category: string;
  totalJp: number;
  assignmentCount: number;
  backupCount: number;
  status: 'SEIMBANG' | 'KURANG_JP' | 'KELEBIHAN_JP';
  statusLabel: string;
}

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: BarDatum }>;
}

const WorkloadBarTooltip: React.FC<CustomBarTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs shadow-sm max-w-64">
      <div className="font-semibold text-slate-900 leading-snug">{d.fullName}</div>
      <div className="text-[11px] text-slate-500 mb-1.5">
        {d.category === 'Militer' ? 'TNI' : 'PNS'} · Ahli {d.gradeKey}
      </div>
      <div className="space-y-0.5 border-t border-slate-100 pt-1 tabular-nums">
        <div className="flex justify-between gap-3">
          <span className="text-slate-600">Total jam aktif</span>
          <span className="font-mono font-bold text-slate-900">{d.totalJp} JP</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-600">Penugasan aktif</span>
          <span className="font-mono font-semibold text-slate-800">{d.assignmentCount} sesi</span>
        </div>
        {d.backupCount > 0 && (
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Slot cadangan</span>
            <span className="font-mono font-semibold text-amber-800">{d.backupCount} sesi</span>
          </div>
        )}
        <div className="text-[10px] font-semibold pt-1" style={{ color: STATUS_COLOR[d.status] }}>
          {d.statusLabel}
        </div>
      </div>
    </div>
  );
};

interface SimpleTooltipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string | number;
}

const SimpleTooltip: React.FC<SimpleTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-sm">
      {label !== undefined && <div className="font-semibold text-slate-900 mb-0.5">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: p.color || '#0f172a' }} />
            <span>{p.name}</span>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export const LecturerWorkloadCharts: React.FC<LecturerWorkloadChartsProps> = ({
  workloadSummary,
  onSelectLecturer
}) => {
  const [expanded, setExpanded] = useState(true);
  const [filterMode, setFilterMode] = useState<WorkloadFilterMode>('top20');

  const barData = useMemo<BarDatum[]>(() => {
    let list = [...workloadSummary.lecturerStats];
    if (filterMode === 'Madya' || filterMode === 'Muda' || filterMode === 'Pertama') {
      list = list.filter((s) => getWiGradeStandard(s.grade).gradeKey === filterMode);
      list.sort((a, b) => b.totalJp - a.totalJp);
    } else if (filterMode === 'top20') {
      list.sort((a, b) => b.totalJp - a.totalJp);
      list = list.slice(0, 20);
    } else if (filterMode === 'bottom20') {
      list.sort((a, b) => a.totalJp - b.totalJp);
      list = list.slice(0, 20);
    } else {
      list.sort((a, b) => b.totalJp - a.totalJp);
    }

    return list.map((s) => ({
      lecturerId: s.lecturerId,
      shortName: shortenWiName(s.lecturerName),
      fullName: s.lecturerName,
      rankTitle: s.rankTitle,
      gradeKey: getWiGradeStandard(s.grade).gradeKey,
      category: s.category,
      totalJp: s.totalJp,
      assignmentCount: s.assignmentCount,
      backupCount: s.backupCount || 0,
      status: s.jpBalanceStatus,
      statusLabel: s.jpBalanceLabel
    }));
  }, [workloadSummary.lecturerStats, filterMode]);

  const statusSlices = useMemo(
    () => [
      { name: 'Seimbang', value: workloadSummary.balancedJpCount, color: STATUS_COLOR.SEIMBANG },
      { name: 'Kurang JP', value: workloadSummary.underJpCount, color: STATUS_COLOR.KURANG_JP },
      { name: 'Lebih JP', value: workloadSummary.overJpCount, color: STATUS_COLOR.KELEBIHAN_JP }
    ],
    [workloadSummary]
  );

  const unsurComparison = useMemo(() => {
    const tniStats = workloadSummary.lecturerStats.filter((s) => s.category === 'Militer');
    const pnsStats = workloadSummary.lecturerStats.filter((s) => s.category === 'Sipil (PNS)');
    const tniJp = tniStats.reduce((sum, s) => sum + s.totalJp, 0);
    const pnsJp = pnsStats.reduce((sum, s) => sum + s.totalJp, 0);
    return {
      rows: [
        {
          unsur: 'TNI',
          wi: tniStats.length,
          sesi: workloadSummary.totalTniAssignments,
          avgJp: tniStats.length > 0 ? Number((tniJp / tniStats.length).toFixed(1)) : 0
        },
        {
          unsur: 'PNS',
          wi: pnsStats.length,
          sesi: workloadSummary.totalSipilAssignments,
          avgJp: pnsStats.length > 0 ? Number((pnsJp / pnsStats.length).toFixed(1)) : 0
        }
      ],
      tniJp,
      pnsJp
    };
  }, [workloadSummary]);

  const innerChartWidth = barData.length > 24 ? Math.max(680, barData.length * 24) : undefined;

  const filterOptions: Array<{ id: WorkloadFilterMode; label: string }> = [
    { id: 'top20', label: 'Top 20' },
    { id: 'bottom20', label: '20 Terendah' },
    { id: 'Madya', label: 'Madya' },
    { id: 'Muda', label: 'Muda' },
    { id: 'Pertama', label: 'Pertama' },
    { id: 'all', label: `Semua (${workloadSummary.totalLecturers})` }
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-slate-700" />
            <span>Grafik Distribusi Beban Mengajar &amp; JP Widyaiswara</span>
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            Rentang ideal {workloadSummary.targetJpBandMin}–{workloadSummary.targetJpBandMax} JP · rata-rata {workloadSummary.averageJpPerLecturer} JP/WI · slot cadangan tidak menambah beban JP aktif
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{expanded ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Per-WI JP distribution */}
          <div className="xl:col-span-8 flex flex-col min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex flex-wrap items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px]">
                {filterOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilterMode(opt.id)}
                    className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      filterMode === opt.id
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600">
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" />
                  <span>Seimbang</span>
                </span>
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 shrink-0" />
                  <span>Kurang JP</span>
                </span>
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 shrink-0" />
                  <span>Lebih JP</span>
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto pb-1">
              <div
                className="h-72 min-w-0"
                style={{ width: innerChartWidth ? `${innerChartWidth}px` : '100%' }}
              >
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={barData} margin={{ top: 10, right: 16, left: -12, bottom: 52 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="shortName"
                      interval={0}
                      angle={-38}
                      textAnchor="end"
                      height={58}
                      tick={{ fontSize: 10, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{ fill: '#f8fafc' }} content={<WorkloadBarTooltip />} />
                    <ReferenceLine
                      y={workloadSummary.averageJpPerLecturer}
                      stroke="#0f172a"
                      strokeDasharray="4 3"
                    />
                    <ReferenceLine
                      y={workloadSummary.targetJpBandMin}
                      stroke="#2563eb"
                      strokeDasharray="2 3"
                    />
                    <ReferenceLine
                      y={workloadSummary.targetJpBandMax}
                      stroke="#d97706"
                      strokeDasharray="2 3"
                    />
                    <Bar
                      dataKey="totalJp"
                      name="Total JP"
                      radius={[3, 3, 0, 0]}
                      className={onSelectLecturer ? 'cursor-pointer' : undefined}
                      onClick={(entry) => {
                        if (!onSelectLecturer) return;
                        const rec = entry as unknown as { lecturerId?: number; payload?: BarDatum };
                        const id = rec?.payload?.lecturerId ?? rec?.lecturerId;
                        if (typeof id === 'number') onSelectLecturer(id);
                      }}
                    >
                      {barData.map((item) => (
                        <Cell key={item.lecturerId} fill={STATUS_COLOR[item.status]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center justify-between gap-2">
              <span>Klik salah satu batang untuk membuka detail penugasan Widyaiswara tersebut.</span>
              <span className="tabular-nums">
                Rentang aktual: {workloadSummary.minJp}–{workloadSummary.maxJp} JP
              </span>
            </div>
          </div>

          {/* Right: Status donut + TNI vs PNS */}
          <div className="xl:col-span-4 xl:border-l xl:border-slate-100 xl:pl-6 flex flex-col justify-between gap-5 min-w-0">
            <div>
              <h5 className="text-xs font-bold text-slate-900 mb-2">Rekap Status Keseimbangan JP</h5>
              <div className="flex items-center gap-4">
                <div className="w-32 h-32 shrink-0 relative">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                      <Pie
                        data={statusSlices}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={36}
                        outerRadius={54}
                        paddingAngle={2}
                        stroke="#ffffff"
                        strokeWidth={2}
                      >
                        {statusSlices.map((s) => (
                          <Cell key={s.name} fill={s.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<SimpleTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-sm font-black text-slate-900 tabular-nums">
                      {workloadSummary.jpBalanceIndexPercent}%
                    </span>
                    <span className="text-[9px] text-slate-500">Ideal</span>
                  </div>
                </div>
                <div className="flex-1 divide-y divide-slate-100 text-xs">
                  {statusSlices.map((s) => {
                    const pct =
                      workloadSummary.totalLecturers > 0
                        ? Math.round((s.value / workloadSummary.totalLecturers) * 100)
                        : 0;
                    return (
                      <div key={s.name} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: s.color }} />
                          <span>{s.name}</span>
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {s.value} <span className="font-sans font-normal text-slate-500">({pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h5 className="text-xs font-bold text-slate-900">Perbandingan Unsur TNI vs PNS</h5>
                <div className="flex items-center gap-2.5 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-slate-900" />
                    <span>Avg JP</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-slate-400" />
                    <span>Personel</span>
                  </span>
                </div>
              </div>
              <div className="h-32 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={unsurComparison.rows} margin={{ top: 4, right: 8, left: -20, bottom: 0 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="unsur" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} content={<SimpleTooltip />} />
                    <Bar dataKey="avgJp" name="Rata-rata JP/WI" fill="#0f172a" radius={[3, 3, 0, 0]} barSize={22} />
                    <Bar dataKey="wi" name="Jumlah WI" fill="#94a3b8" radius={[3, 3, 0, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-500 flex items-center justify-between tabular-nums">
                <span>TNI: {unsurComparison.tniJp} JP ({workloadSummary.totalTniAssignments} sesi)</span>
                <span>PNS: {unsurComparison.pnsJp} JP ({workloadSummary.totalSipilAssignments} sesi)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
