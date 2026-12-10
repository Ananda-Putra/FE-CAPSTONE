'use client';

// app/admin/dashboard/page.js
import { useEffect, useId, useState } from 'react';
import { apiFetch } from '@/lib/api';

function LineChart({ data = [], color = '#9c1457' }) {
  const gradId = `line-grad-${useId().replace(/:/g, '')}`;
  const list = Array.isArray(data) ? data : [];

  if (list.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-xs text-textGray font-body">
        Belum ada data untuk ditampilkan.
      </div>
    );
  }

  const values = list.map((d) => Number(d.nilai) || 0);
  const rawMax = Math.max(...values, 0);

  let top = 1;
  let ticks = [0, 1];
  if (rawMax > 1 && rawMax <= 4) {
    top = rawMax;
    ticks = Array.from({ length: rawMax + 1 }, (_, i) => i);
  } else if (rawMax > 4) {
    const step = Math.ceil(rawMax / 4);
    top = step * 4;
    ticks = [0, step, step * 2, step * 3, top];
  }

  const W = 480;
  const H = 220;
  const padL = 34;
  const padR = 16;
  const padT = 28;
  const padB = 12;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseY = padT + plotH;

  const points = list.map((item, idx) => {
    const value = Number(item.nilai) || 0;
    const x = padL + ((idx + 0.5) / list.length) * plotW;
    const y = baseY - (value / top) * plotH;
    return { x, y, value, label: item.label };
  });

  const linePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${baseY} ${points.map((p) => `L ${p.x},${p.y}`).join(' ')} L ${points[points.length - 1].x},${baseY} Z`
      : '';

  const isCrowded = list.length > 7;
  const padLeftPct = `${(padL / W) * 100}%`;
  const padRightPct = `${(padR / W) * 100}%`;

  return (
    <div className={`w-full pt-2 ${isCrowded ? 'overflow-x-auto' : ''}`}>
      <div style={isCrowded ? { minWidth: list.length * 76 } : undefined}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Garis bantu horizontal & angka sumbu Y */}
          {ticks.map((tick) => {
            const y = baseY - (tick / top) * plotH;
            const isBase = tick === 0;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={isBase ? '#ddd' : '#efefef'}
                  strokeWidth={isBase ? 1.2 : 1}
                  strokeDasharray={isBase ? undefined : '4 3'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#888"
                  fontSize="11"
                  className="font-body"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Area gradien & garis utama */}
          {points.length > 1 && (
            <>
              <path d={areaPath} fill={`url(#${gradId})`} />
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={linePoints}
              />
            </>
          )}

          {/* Garis vertikal bantu jika data hanya 1 titik */}
          {points.length === 1 && (
            <line
              x1={points[0].x}
              y1={points[0].y}
              x2={points[0].x}
              y2={baseY}
              stroke={color}
              strokeWidth="1.5"
              strokeDasharray="4 3"
              strokeOpacity="0.45"
            />
          )}

          {/* Titik data & angka nilai */}
          {points.map((p, idx) => (
            <g key={`pt-${p.label}-${idx}`}>
              <title>{`${p.label}: ${p.value}`}</title>
              <circle
                cx={p.x}
                cy={p.y}
                r="4.5"
                fill={color}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                fill="#222"
                fontSize="12"
                fontWeight="700"
                className="font-body"
              >
                {p.value}
              </text>
            </g>
          ))}
        </svg>

        {/* Label sumbu X sejajar dengan posisi titik */}
        <div
          className="grid gap-1 pt-2 items-start"
          style={{
            paddingLeft: padLeftPct,
            paddingRight: padRightPct,
            gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))`,
          }}
        >
          {list.map((item, idx) => (
            <span
              key={`label-${item.label}-${idx}`}
              className="min-w-0 text-[11px] text-textGray text-center font-body leading-tight wrap-break-word"
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white border border-border border-l-[3px] border-l-orange rounded-[3px] px-4 pt-4 pb-3.5">
      <p className="text-[11px] font-semibold tracking-[0.04em] text-textGray mb-2.5 uppercase">{label}</p>
      <p className="font-serif-custom text-xl sm:text-2xl font-semibold mb-1.5 leading-tight wrap-break-word">
        {value}
      </p>
      {sub && <p className="text-[11px] text-textGray font-body">{sub}</p>}
    </div>
  );
}

function formatRupiah(value) {
  return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch('/admin/dashboard');
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err?.message || 'Gagal memuat data dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { label: 'Total Pengguna', value: data?.total_user ?? 0 },
    { label: 'Total Event', value: data?.total_event ?? 0 },
    { label: 'Pendaftar Lunas', value: data?.pendaftar_lunas ?? 0 },
    { label: 'Pesanan Perlu Dikirim', value: data?.pesanan_perlu_dikirim ?? 0 },
    { label: 'Pendapatan Event', value: formatRupiah(data?.pendapatan_event) },
    { label: 'Pendapatan Buku', value: formatRupiah(data?.pendapatan_buku) },
  ];

  return (
    <div>
      <p className="text-xs font-bold text-pink mb-1">Ringkasan</p>
      <h1 className="font-serif-custom text-2xl font-semibold mb-1">Dashboard</h1>

      {loading ? (
        <p className="my-6 text-sm text-textGray font-body">Memuat data dashboard...</p>
      ) : error ? (
        <p className="my-6 text-red font-body">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 my-6">
            {stats.map((s) => (
              <StatCard key={s.label} {...s} />
            ))}
          </div>

          <p className="font-serif-custom text-lg font-semibold mb-3.5">Grafik</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-border rounded-[3px] px-5 pt-6 pb-4.5">
              <h3 className="mb-3.5 pb-3 border-b border-[#eee] font-body text-[13px] font-semibold text-textGray">
                Grafik Jumlah Peserta per Event
              </h3>
              <LineChart data={data?.peserta_per_event ?? []} color="#9c1457" />
            </div>
            <div className="bg-white border border-border rounded-[3px] px-5 pt-6 pb-4.5">
              <h3 className="mb-3.5 pb-3 border-b border-[#eee] font-body text-[13px] font-semibold text-textGray">
                Grafik Pembelian Buku
              </h3>
              <LineChart data={data?.pembelian_buku ?? []} color="#4a2c82" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}