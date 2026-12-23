import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  SubMateriMappingRow,
  SubMateriMappingSummary,
  formatJpValue
} from '../data/subMateriMappingStore.ts';

interface SubMateriMappingChartsProps {
  rows: SubMateriMappingRow[];
  summary: SubMateriMappingSummary;
  scopeLabel: string;
}

function shortSpeakerLabel(name: string): string {
  const base = name.split(',')[0].trim();
  const stripped = base
    .replace(/^Pemateri\s+Satker\s+/i, '')
    .replace(/^(Kolonel|Letkol|Mayor|Kapten|Lettu|Letda)\s+(Inf|Kav|Arh|Arm|Czi|Cke|Cpl|Cba|Ckm|Cku|Caj|Chk|Cpm|Laut|Kal|Lek|Pas|Sus|Pnb|Adm|Tek|Pom|Kes)(\s+\([A-Za-z/]+\))?\s+/i, '')
    .replace(/^(Pembina\s+Utama\s+Muda|Pembina\s+Tk\.\s*I|Pembina|Penata\s+Tk\.\s*I|Penata\s+Muda\s+Tk\.\s*I|Penata\s+Muda|Penata)\s+(IV\/[a-e]|III\/[a-d])\s+/i, '')
    .replace(/^(Drs\.|Dr\.|Ir\.|H\.|Hj\.)\s+/gi, '')
    .trim();
  return stripped.length > 16 ? `${stripped.slice(0, 15)}…` : stripped;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: { fullName?: string; jp?: number; utama?: number; cadangan?: number };
  }>;
  label?: string | number;
  suffix?: string;
  showSpeakerMeta?: boolean;
}

const MappingTooltip: React.FC<TooltipProps> = ({
  active,
  payload,
  label,
  suffix = 'butir',
  showSpeakerMeta = false
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const meta = payload[0]?.payload;
  const title = showSpeakerMeta && meta?.fullName ? meta.fullName : label ?? payload[0]?.name ?? '';
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs shadow-sm max-w-64">
      <div className="font-semibold text-slate-900 leading-snug mb-1">{String(title)}</div>
      <div className="space-y-0.5 tabular-nums">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: entry.color || '#0f172a' }} />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold text-slate-900">
              {entry.value} {suffix}
            </span>
          </div>
        ))}
        {showSpeakerMeta && typeof meta?.jp === 'number' && (
          <div className="flex items-center justify-between gap-3 pt-1 mt-1 border-t border-slate-100 text-[11px] text-slate-500">
            <span>Estimasi JP utama</span>
            <span className="font-mono font-semibold text-slate-800">{formatJpValue(meta.jp)} JP</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const SubMateriMappingCharts: React.FC<SubMateriMappingChartsProps> = ({
  rows,
  summary,
  scopeLabel
}) => {
  // 1. Target jenjang vs pemateri efektif
  const gradeData = useMemo(
    () => [
      {
        grade: 'Madya',
        target: summary.targetGradeDistribution.Madya,
        efektif: summary.gradeDistribution.Madya
      },
      {
        grade: 'Muda',
        target: summary.targetGradeDistribution.Muda,
        efektif: summary.gradeDistribution.Muda
      },
      {
        grade: 'Pertama',
        target: summary.targetGradeDistribution.Pertama,
        efektif: summary.gradeDistribution.Pertama
      },
      {
        grade: 'Eksternal',
        target: 0,
        efektif: summary.gradeDistribution.Eksternal
      }
    ],
    [summary]
  );

  // 2. Top 10 speakers (Utama + Cadangan/Pendamping)
  const topSpeakers = useMemo(() => {
    const map = new Map<
      number,
      { id: number; shortName: string; fullName: string; utama: number; cadangan: number; jp: number }
    >();

    rows.forEach((row) => {
      const eff = row.effective;
      const cur = map.get(eff.lecturerId) || {
        id: eff.lecturerId,
        shortName: shortSpeakerLabel(eff.name),
        fullName: eff.name,
        utama: 0,
        cadangan: 0,
        jp: 0
      };
      cur.utama += 1;
      cur.jp += row.estimatedJp || 0;
      map.set(eff.lecturerId, cur);

      (row.backupSpeakers || []).forEach((b) => {
        const c = b.candidate;
        const bCur = map.get(c.lecturerId) || {
          id: c.lecturerId,
          shortName: shortSpeakerLabel(c.name),
          fullName: c.name,
          utama: 0,
          cadangan: 0,
          jp: 0
        };
        bCur.cadangan += 1;
        map.set(c.lecturerId, bCur);
      });
    });

    return Array.from(map.values())
      .sort((a, b) => b.utama + b.cadangan - (a.utama + a.cadangan) || b.utama - a.utama)
      .slice(0, 10);
  }, [rows]);

  // 3. Mutually exclusive status partition + backup slot coverage
  const statusSlices = useMemo(() => {
    let manual = 0;
    let autoInternal = 0;
    let autoExternal = 0;
    rows.forEach((r) => {
      if (r.isManualOverride) {
        manual += 1;
      } else if (r.effective.isExternal) {
        autoExternal += 1;
      } else {
        autoInternal += 1;
      }
    });
    return [
      { name: 'Otomatis WI', value: autoInternal, color: '#0f172a' },
      { name: 'Otomatis Ekst.', value: autoExternal, color: '#2563eb' },
      { name: 'Manual Utama', value: manual, color: '#d97706' }
    ].filter((s) => s.value > 0);
  }, [rows]);

  const backupPct =
    summary.totalRows > 0
      ? Math.round((summary.rowsWithBackupCount / summary.totalRows) * 100)
      : 0;
  const withoutBackupCount = Math.max(0, summary.totalRows - summary.rowsWithBackupCount);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Card 1: Target vs Efektif */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900">Target Jenjang vs Pemateri Efektif</h4>
            <p className="text-[11px] text-slate-500">{scopeLabel} · perbandingan jumlah butir</p>
          </div>
        </div>
        <div className="h-52 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={gradeData} margin={{ top: 6, right: 6, left: -20, bottom: 0 }} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="grade"
                tick={{ fontSize: 10, fill: '#334155', fontWeight: 500 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip cursor={{ fill: '#f8fafc' }} content={<MappingTooltip />} />
              <Bar dataKey="target" name="Target kurikulum" fill="#94a3b8" radius={[3, 3, 0, 0]} barSize={16} />
              <Bar dataKey="efektif" name="Pemateri efektif" fill="#0f172a" radius={[3, 3, 0, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-slate-400" />
              <span>Target</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-slate-900" />
              <span>Efektif</span>
            </span>
          </div>
          <span className="tabular-nums font-medium text-slate-700">
            {summary.tepatJenjangCount}/{summary.totalRows} tepat
          </span>
        </div>
      </div>

      {/* Card 2: Top 10 Pemateri */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <h4 className="text-xs font-bold text-slate-900">Top 10 Pemateri (Utama &amp; Cadangan)</h4>
            <p className="text-[11px] text-slate-500">Jumlah butir materi / sub-sub materi yang diampu</p>
          </div>
        </div>
        <div className="h-52 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={topSpeakers}
              layout="vertical"
              margin={{ top: 2, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fontSize: 10, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={98}
                tick={{ fontSize: 10, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip cursor={{ fill: '#f8fafc' }} content={<MappingTooltip showSpeakerMeta />} />
              <Bar dataKey="utama" name="Utama" stackId="s" fill="#0f172a" barSize={12} />
              <Bar
                dataKey="cadangan"
                name="Cadangan / Tim"
                stackId="s"
                fill="#d97706"
                radius={[0, 3, 3, 0]}
                barSize={12}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-slate-900" />
              <span>Utama</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-amber-600" />
              <span>Cadangan / Tim</span>
            </span>
          </div>
          <span className="tabular-nums font-medium text-slate-700">
            {summary.uniqueSpeakersCount} pemateri unik
          </span>
        </div>
      </div>

      {/* Card 3: Status Penetapan & Cakupan Cadangan */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
        <div>
          <h4 className="text-xs font-bold text-slate-900">Status Penetapan &amp; Slot Cadangan</h4>
          <p className="text-[11px] text-slate-500">Proporsi sumber pemateri dan kesiapan tim cadangan</p>
        </div>

        <div className="flex items-center gap-3 my-1">
          <div className="w-28 h-28 shrink-0 relative">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={statusSlices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={32}
                  outerRadius={48}
                  paddingAngle={2}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {statusSlices.map((s) => (
                    <Cell key={s.name} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip content={<MappingTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-sm font-black text-slate-900 tabular-nums">{summary.totalRows}</span>
              <span className="text-[9px] text-slate-500">butir</span>
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 text-[11px]">
            {statusSlices.map((s) => (
              <div key={s.name} className="py-1 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2 h-2 rounded-xs shrink-0" style={{ backgroundColor: s.color }} />
                  <span>{s.name}</span>
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between tabular-nums">
            <span className="font-semibold text-slate-800">Cakupan Slot Cadangan</span>
            <span className="font-mono font-bold text-amber-800">
              {summary.rowsWithBackupCount}/{summary.totalRows} ({backupPct}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
            <div
              className="h-full bg-amber-600 transition-all"
              style={{ width: `${backupPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
            <span>
              {summary.cadanganCount} Cadangan · {summary.pendampingCount} Pendamping
            </span>
            <span>{withoutBackupCount} belum ada cadangan</span>
          </div>
        </div>
      </div>
    </div>
  );
};
