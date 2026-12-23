import React, { useMemo, useState } from 'react';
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
  Cell,
  ReferenceLine
} from 'recharts';
import { TRAINING_PROGRAMS, getProgramTotalJp } from '../data/programsData.ts';
import { LECTURERS_DATA, getWiGradeStandard } from '../data/lecturersData.ts';
import {
  AssignmentRecord,
  WorkloadDistributionSummary
} from '../data/assignmentStore.ts';
import { SubMateriOverride } from '../data/subMateriMappingStore.ts';
import { ActiveTab } from './Header.tsx';
import { BarChart3 } from 'lucide-react';

interface AnalyticsChartsPanelProps {
  assignments: AssignmentRecord[];
  workloadSummary: WorkloadDistributionSummary;
  subMateriOverrides?: Record<string, SubMateriOverride>;
  onNavigateTab: (tab: ActiveTab) => void;
}

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface FlatTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  suffix?: string;
  labelKey?: string;
}

const FlatChartTooltip: React.FC<FlatTooltipProps> = ({
  active,
  payload,
  label,
  suffix = '',
  labelKey
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const heading =
    labelKey && payload[0]?.payload && payload[0].payload[labelKey]
      ? String(payload[0].payload[labelKey])
      : label !== undefined
      ? String(label)
      : payload[0]?.name
      ? String(payload[0].name)
      : '';

  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs shadow-sm">
      {heading && (
        <div className="font-semibold text-slate-900 mb-1 border-b border-slate-100 pb-1">
          {heading}
        </div>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color || '#0f172a' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {typeof entry.value === 'number'
                ? entry.value.toLocaleString('id-ID')
                : entry.value}
              {suffix ? ` ${suffix}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const PIE_COLORS = ['#0f172a', '#d97706', '#059669', '#2563eb'];

export const AnalyticsChartsPanel: React.FC<AnalyticsChartsPanelProps> = ({
  assignments,
  workloadSummary,
  subMateriOverrides,
  onNavigateTab
}) => {
  const [catMetric, setCatMetric] = useState<'count' | 'jp' | 'capacity'>('count');
  const [propMode, setPropMode] = useState<'method' | 'boarding' | 'unsur'>('method');
  const [gradeMode, setGradeMode] = useState<'status' | 'avgJp'>('status');

  // 1. Distribution by program category
  const categoryData = useMemo(() => {
    const map = new Map<string, { category: string; count: number; jp: number; capacity: number }>();
    TRAINING_PROGRAMS.forEach((prog) => {
      const existing = map.get(prog.category) || {
        category: prog.category,
        count: 0,
        jp: 0,
        capacity: 0
      };
      existing.count += 1;
      existing.jp += getProgramTotalJp(prog);
      existing.capacity += prog.capacity || 0;
      map.set(prog.category, existing);
    });
    return Array.from(map.values()).sort((a, b) => b[catMetric] - a[catMetric]);
  }, [catMetric]);

  const totalCatalogJp = useMemo(
    () => TRAINING_PROGRAMS.reduce((acc, p) => acc + getProgramTotalJp(p), 0),
    []
  );

  // 2. Monthly intensity across 2027 (wave-aware)
  const monthlyData = useMemo(() => {
    return MONTH_LABELS.map((month, idx) => {
      const mm = String(idx + 1).padStart(2, '0');
      const ym = `2027-${mm}`;
      let mulai = 0;
      let aktif = 0;

      TRAINING_PROGRAMS.forEach((prog) => {
        const windows =
          prog.waves && prog.waves.length > 0
            ? prog.waves.map((w) => ({ s: w.startDate.slice(0, 7), e: w.endDate.slice(0, 7) }))
            : [{ s: prog.startDate.slice(0, 7), e: prog.endDate.slice(0, 7) }];

        const startsHere = windows.some((w) => w.s === ym);
        const activeHere = windows.some((w) => w.s <= ym && w.e >= ym);
        if (startsHere) mulai += 1;
        if (activeHere) aktif += 1;
      });

      return { month, mulai, aktif };
    });
  }, []);

  const peakMonth = useMemo(() => {
    return monthlyData.reduce((best, cur) => (cur.aktif > best.aktif ? cur : best), monthlyData[0]);
  }, [monthlyData]);

  // 3. Proportion donut (Metode / Asrama / TNI vs PNS)
  const proportionData = useMemo(() => {
    if (propMode === 'method') {
      const klasikal = TRAINING_PROGRAMS.filter((p) => p.method === 'Klasikal').length;
      const blended = TRAINING_PROGRAMS.filter((p) => p.method === 'Blended Learning').length;
      const daring = TRAINING_PROGRAMS.filter((p) => p.method === 'Daring (PJJ)').length;
      return [
        { name: 'Klasikal', value: klasikal, detail: 'Tatap muka penuh', color: PIE_COLORS[0] },
        { name: 'Blended Learning', value: blended, detail: 'Daring & tatap muka', color: PIE_COLORS[1] },
        { name: 'Daring (PJJ)', value: daring, detail: 'Via Zoom / LMS', color: PIE_COLORS[2] }
      ];
    }
    if (propMode === 'boarding') {
      const diasramakan = TRAINING_PROGRAMS.filter((p) => p.boarding === 'Diasramakan').length;
      const tidak = TRAINING_PROGRAMS.filter((p) => p.boarding === 'Tidak Diasramakan').length;
      const online = TRAINING_PROGRAMS.filter((p) => p.boarding.includes('Daring')).length;
      return [
        { name: 'Diasramakan', value: diasramakan, detail: 'Wisma Salemba / Pd. Labu', color: PIE_COLORS[1] },
        { name: 'Tidak Diasramakan', value: tidak, detail: 'Pendidikan harian', color: PIE_COLORS[3] },
        { name: 'Online / PJJ', value: online, detail: 'Tanpa asrama fisik', color: PIE_COLORS[2] }
      ];
    }
    const tniWi = LECTURERS_DATA.filter((l) => l.category === 'Militer').length;
    const pnsWi = LECTURERS_DATA.filter((l) => l.category === 'Sipil (PNS)').length;
    return [
      {
        name: 'Militer (TNI)',
        value: tniWi,
        detail: `${workloadSummary.totalTniAssignments} sesi · avg ${workloadSummary.averageTniLoad}`,
        color: PIE_COLORS[0]
      },
      {
        name: 'Sipil (PNS)',
        value: pnsWi,
        detail: `${workloadSummary.totalSipilAssignments} sesi · avg ${workloadSummary.averageSipilLoad}`,
        color: PIE_COLORS[2]
      }
    ];
  }, [propMode, workloadSummary]);

  const proportionTotal = useMemo(
    () => proportionData.reduce((acc, d) => acc + d.value, 0),
    [proportionData]
  );

  // 4. WI workload by JF grade
  const gradeData = useMemo(() => {
    return (['Madya', 'Muda', 'Pertama'] as const).map((gKey) => {
      const stats = workloadSummary.lecturerStats.filter(
        (s) => getWiGradeStandard(s.grade).gradeKey === gKey
      );
      const count = stats.length;
      const kurang = stats.filter((s) => s.jpBalanceStatus === 'KURANG_JP').length;
      const seimbang = stats.filter((s) => s.jpBalanceStatus === 'SEIMBANG').length;
      const lebih = stats.filter((s) => s.jpBalanceStatus === 'KELEBIHAN_JP').length;
      const totalJp = stats.reduce((acc, s) => acc + s.totalJp, 0);
      const avgJp = count > 0 ? Number((totalJp / count).toFixed(1)) : 0;
      const totalBackup = stats.reduce((acc, s) => acc + (s.backupCount || 0), 0);
      return {
        grade: `Ahli ${gKey}`,
        count,
        kurang,
        seimbang,
        lebih,
        avgJp,
        totalJp,
        totalBackup
      };
    });
  }, [workloadSummary]);

  // Backup slot summary across both levels
  const backupMetrics = useMemo(() => {
    const subMateriEntries = Object.values(subMateriOverrides || {});
    let subMateriRows = 0;
    let subMateriSlots = 0;
    subMateriEntries.forEach((entry) => {
      const len = entry.backupSlots?.length || 0;
      if (len > 0) {
        subMateriRows += 1;
        subMateriSlots += len;
      }
    });
    const subjectCadangan = assignments.filter((a) => a.role === 'Cadangan').length;
    const subjectPendamping = assignments.filter((a) => a.role === 'Pendamping').length;
    return { subMateriRows, subMateriSlots, subjectCadangan, subjectPendamping };
  }, [subMateriOverrides, assignments]);

  const catMetricLabel = catMetric === 'count' ? 'Jumlah Diklat' : catMetric === 'jp' ? 'Total JP' : 'Alokasi Peserta';
  const catMetricSuffix = catMetric === 'count' ? 'diklat' : catMetric === 'jp' ? 'JP' : 'org';
  const catBarColor = catMetric === 'count' ? '#0f172a' : catMetric === 'jp' ? '#d97706' : '#059669';

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-slate-700" />
            <span>Visualisasi Data Diklat &amp; Beban Widyaiswara TA 2027</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Ringkasan {TRAINING_PROGRAMS.length} program ({totalCatalogJp.toLocaleString('id-ID')} JP kurikulum) · {workloadSummary.totalLecturers} WI · puncak {peakMonth.aktif} diklat aktif pada {peakMonth.month} 2027
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigateTab('submateri-mapping')}
            className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Mapping Sub-Sub Materi →
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('lecturers')}
            className="font-semibold text-slate-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Grafik Beban {workloadSummary.totalLecturers} WI →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Rumpun / Kategori Diklat */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Sebaran Rumpun Diklat</h4>
              <p className="text-xs text-slate-500">Perbandingan 6 kategori program TA 2027</p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px]">
              {(
                [
                  { id: 'count', label: 'Diklat' },
                  { id: 'jp', label: 'Total JP' },
                  { id: 'capacity', label: 'Peserta' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCatMetric(opt.id)}
                  className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    catMetric === opt.id
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={112}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={<FlatChartTooltip suffix={catMetricSuffix} />}
                />
                <Bar
                  dataKey={catMetric}
                  name={catMetricLabel}
                  fill={catBarColor}
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="tabular-nums">
              Terbesar: <strong className="text-slate-800">{categoryData[0]?.category}</strong> ({categoryData[0]?.[catMetric].toLocaleString('id-ID')} {catMetricSuffix})
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Buka Katalog →
            </button>
          </div>
        </div>

        {/* Chart 2: Intensitas per Bulan Jan–Des 2027 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Intensitas Pelaksanaan per Bulan</h4>
              <p className="text-xs text-slate-500">Menghitung seluruh gelombang aktif sepanjang 2027</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-0.5">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 shrink-0" />
                <span>Aktif berjalan</span>
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 shrink-0" />
                <span>Dibuka / mulai</span>
              </span>
            </div>
          </div>

          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={monthlyData} margin={{ top: 6, right: 8, left: -16, bottom: 2 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip cursor={{ fill: '#f8fafc' }} content={<FlatChartTooltip suffix="diklat" />} />
                <Bar dataKey="aktif" name="Aktif berjalan" fill="#cbd5e1" radius={[3, 3, 0, 0]} barSize={12} />
                <Bar dataKey="mulai" name="Dibuka / mulai" fill="#0f172a" radius={[3, 3, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="tabular-nums">
              Puncak kepadatan: <strong className="text-slate-800">{peakMonth.month} 2027</strong> ({peakMonth.aktif} aktif · {peakMonth.mulai} mulai)
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Kalender 2027 →
            </button>
          </div>
        </div>

        {/* Chart 3: Proporsi Metode / Asrama / TNI vs PNS */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Proporsi Penyelenggaraan</h4>
              <p className="text-xs text-slate-500">Komposisi metode, fasilitas asrama, dan unsur WI</p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px]">
              {(
                [
                  { id: 'method', label: 'Metode' },
                  { id: 'boarding', label: 'Asrama' },
                  { id: 'unsur', label: 'TNI vs PNS' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPropMode(opt.id)}
                  className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    propMode === opt.id
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 flex-1">
            <div className="sm:col-span-5 h-52 w-full min-w-0 relative">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={proportionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="#ffffff"
                    strokeWidth={2}
                  >
                    {proportionData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <FlatChartTooltip suffix={propMode === 'unsur' ? 'WI' : 'diklat'} />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-black text-slate-900 tabular-nums leading-none">
                  {proportionTotal}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  {propMode === 'unsur' ? 'Total WI' : 'Program'}
                </span>
              </div>
            </div>

            <div className="sm:col-span-7 divide-y divide-slate-100 border-t border-b border-slate-100 text-xs">
              {proportionData.map((row) => {
                const pct = proportionTotal > 0 ? Math.round((row.value / proportionTotal) * 100) : 0;
                return (
                  <div key={row.name} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex items-start gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0 mt-1"
                        style={{ backgroundColor: row.color }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 leading-tight">{row.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{row.detail}</div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="font-mono font-bold text-slate-900">{row.value}</span>
                      <span className="text-[11px] text-slate-500 ml-1.5">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              {propMode === 'unsur'
                ? `Sinergi TNI–PNS aktif: ${workloadSummary.tniSipilBalancedProgramsCount}/${workloadSummary.totalProgramsCount} diklat (${workloadSummary.tniSipilSynergyRatePercent}%)`
                : 'Peserta diasramakan memperoleh wisma, konsumsi, & sarana di Salemba / Pondok Labu.'}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab(propMode === 'boarding' ? 'registration' : propMode === 'unsur' ? 'lecturers' : 'catalog')}
              className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {propMode === 'boarding' ? 'Usulan Satker →' : propMode === 'unsur' ? 'Lihat Semua WI →' : 'Buka Katalog →'}
            </button>
          </div>
        </div>

        {/* Chart 4: Beban 65 WI per Jenjang JF WI */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Beban WI per Jenjang JF WI</h4>
              <p className="text-xs text-slate-500 tabular-nums">
                Target proporsional {workloadSummary.targetJpBandMin}–{workloadSummary.targetJpBandMax} JP · rata-rata {workloadSummary.averageJpPerLecturer} JP/WI
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setGradeMode('status')}
                className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  gradeMode === 'status'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                Status Beban
              </button>
              <button
                type="button"
                onClick={() => setGradeMode('avgJp')}
                className={`px-2 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  gradeMode === 'avgJp'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                Rata-Rata JP
              </button>
            </div>
          </div>

          <div className="h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              {gradeMode === 'status' ? (
                <BarChart data={gradeData} margin={{ top: 6, right: 12, left: -16, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="grade"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip cursor={{ fill: '#f8fafc' }} content={<FlatChartTooltip suffix="WI" />} />
                  <Bar dataKey="seimbang" name="Seimbang" stackId="a" fill="#059669" barSize={38} />
                  <Bar dataKey="kurang" name="Kurang JP" stackId="a" fill="#2563eb" barSize={38} />
                  <Bar dataKey="lebih" name="Lebih JP" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} barSize={38} />
                </BarChart>
              ) : (
                <BarChart data={gradeData} margin={{ top: 8, right: 16, left: -12, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="grade"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip cursor={{ fill: '#f8fafc' }} content={<FlatChartTooltip suffix="JP" />} />
                  <ReferenceLine
                    y={workloadSummary.targetJpBandMin}
                    stroke="#2563eb"
                    strokeDasharray="4 4"
                    label={{ value: `Min ${workloadSummary.targetJpBandMin}`, position: 'insideTopRight', fontSize: 10, fill: '#2563eb' }}
                  />
                  <ReferenceLine
                    y={workloadSummary.targetJpBandMax}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                    label={{ value: `Maks ${workloadSummary.targetJpBandMax}`, position: 'insideTopRight', fontSize: 10, fill: '#b45309' }}
                  />
                  <Bar dataKey="avgJp" name="Rata-rata JP / WI" fill="#0f172a" radius={[4, 4, 0, 0]} barSize={42} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="tabular-nums">
              {gradeMode === 'status' ? (
                <>
                  <strong className="text-emerald-700">{workloadSummary.balancedJpCount}</strong> seimbang ·{' '}
                  <strong className="text-blue-700">{workloadSummary.underJpCount}</strong> kurang ·{' '}
                  <strong className="text-amber-700">{workloadSummary.overJpCount}</strong> lebih
                </>
              ) : (
                <>
                  Slot cadangan: <strong className="text-slate-800">{backupMetrics.subMateriSlots}</strong> sub-sub materi ·{' '}
                  <strong className="text-slate-800">{backupMetrics.subjectCadangan + backupMetrics.subjectPendamping}</strong> mata diklat
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab(gradeMode === 'status' ? 'lecturers' : 'submateri-mapping')}
              className="font-semibold text-amber-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {gradeMode === 'status' ? `Lihat Semua ${workloadSummary.totalLecturers} WI →` : 'Kelola Slot Cadangan →'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
